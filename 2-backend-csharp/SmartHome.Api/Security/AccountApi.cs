using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Npgsql;
using OtpNet;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Net.Mail;
using System.Net;
using System.Security.Cryptography;
using static SmartHome.Api.Security.AccountStore;

namespace SmartHome.Api.Security;

public interface IAccountMailer { Task Send(string email,string code); }
public sealed class AccountMailer(IConfiguration cfg) : IAccountMailer
{
    public async Task Send(string email,string code){
        using var client=new SmtpClient(cfg["Accounts:Mail:Host"],cfg.GetValue("Accounts:Mail:Port",587)){
            EnableSsl=true,Credentials=new NetworkCredential(cfg["Accounts:Mail:Username"],cfg["Accounts:Mail:Password"])
        };
        using var msg=new MailMessage(cfg["Accounts:Mail:From"]!,email,"Sora Home · Mã xác minh",
            $"Mã xác minh của bạn là {code}. Mã có hiệu lực 5 phút. Không chia sẻ mã này.");
        await client.SendMailAsync(msg);
    }
}

public static class AccountApi
{
    public static IEndpointRouteBuilder MapAccounts(this IEndpointRouteBuilder routes){
        routes.MapPost("/api/auth/register",Run).AllowAnonymous().RequireRateLimiting("registration");
        foreach(var path in new[]{"login","recovery/request","recovery/verify","recovery/reset","temporary"})
            routes.MapPost("/api/auth/"+path,Run).AllowAnonymous().RequireRateLimiting("login");
        foreach(var path in new[]{"approval/status","approval/cancel","refresh"})
            routes.MapPost("/api/auth/"+path,Run).AllowAnonymous();
        foreach(var path in new[]{"logout","password","profile","email/request","email/verify","sessions/end","sessions/others","devices/revoke"})
        {
            var endpoint=routes.MapPost("/api/auth/"+path,Run).RequireAuthorization();
            if(path is "password" or "email/request" or "email/verify")endpoint.RequireRateLimiting("login");
        }
        routes.MapGet("/api/auth/me",Run).RequireAuthorization();
        var admin=routes.MapGroup("/api/admin").RequireAuthorization(policy=>policy.RequireRole("admin"));
        admin.MapGet("/overview",Run);
        admin.MapGet("/members",Run);
        admin.MapPost("/members/manage",Run).RequireRateLimiting("membership");
        foreach(var path in new[]{"approve","reject","lock","unlock","reset","sessions/end","devices/revoke"})
        {
            var endpoint=admin.MapPost("/"+path,Run);
            if(path=="reset")endpoint.RequireRateLimiting("login");
        }
        return routes;
    }
    static async Task<IResult> Run(HttpContext http, AccountStore store, AccountConnections connections,
        SmartHomeAuth.AuthRuntime runtime, IConfiguration cfg,IAccountMailer mail){
        http.Response.Headers.CacheControl="no-store";
        var post=http.Request.Method=="POST";
        var client = http.Request.Headers["X-Sora-Client"].ToString();
        if(post && (client is not ("web" or "mobile") ||
           (client == "web" && http.Request.Headers["Sec-Fetch-Site"].ToString() is ("cross-site" or "same-site")) ||
           (http.Request.Headers.Origin.Count>0 && http.Request.Headers.Origin.ToString().TrimEnd('/')!=cfg["Public:BaseUrl"]?.TrimEnd('/'))))
            return Results.StatusCode(403);
        var data=new Dictionary<string,string>();
        if(post){
            if(!http.Request.HasJsonContentType()||http.Request.ContentLength>8192)return Results.BadRequest();
            try{data=await http.Request.ReadFromJsonAsync<Dictionary<string,string>>()??new();}
            catch(System.Text.Json.JsonException){return Results.BadRequest();}
            if(data.Values.Any(v=>v==null||v.Length>256))return Results.BadRequest();
        }
        await using var db=await store.Open();
        await using var tx=await db.BeginTransactionAsync();
        await db.Exec("select pg_advisory_xact_lock(641712)");
        var scope=new AccountOperation(http,db,store,runtime,cfg,data,mail);
        var result=await scope.Execute();
        await tx.CommitAsync();
        if(scope.Revoked)await connections.Recheck();
        return result;
    }
}

internal sealed class AccountOperation(HttpContext http,NpgsqlConnection db, AccountStore store,SmartHomeAuth.AuthRuntime runtime,
    IConfiguration cfg,Dictionary<string,string> input,IAccountMailer mail)
{
    public bool Revoked {get;private set;}
    const string Trust="__Host-sora-device", Refresh="__Host-sora-refresh", Pending="__Host-sora-approval";
    string Get(string key)=>input.GetValueOrDefault(key,"");
    bool Mobile => http.Request.Headers["X-Sora-Client"] == "mobile";
    string? newDeviceToken;
    string Proof(string cookie, string field) => Mobile ? Get(field) : http.Request.Cookies[cookie] ?? "";
    void Set(string name,string value,DateTime expires)=>http.Response.Cookies.Append(name,value,
        new CookieOptions{HttpOnly=true,Secure=true,SameSite=SameSiteMode.Strict,Path="/",Expires=expires});
    static IResult Deny()=>Results.Json(new{error="Thông tin xác thực không hợp lệ hoặc đã hết hạn."},statusCode:401);
    static IResult Conflict()=>Results.Json(new{error="Yêu cầu không còn hiệu lực."},statusCode:409);
    static string Permission(string key)=>key=="admin"?"admin":"user";
    string Actor=>http.User.FindFirstValue("account_id")??http.User.FindFirstValue(ClaimTypes.Role)??"anonymous";
    Task<int> Log(string action,string target,string result="ok",string? actor=null)=>db.Exec(
        "insert into access_v2.audit(actor,action,target,result) values($1,$2,$3,$4)",actor??Actor,action,target,result);
    async Task Close(string role){
        await db.Exec("update access_v2.sessions set revoked=true where device in (select id from access_v2.devices where role=$1)",role);
        if(role=="user")await db.Exec("update access_v2.requests set status='cancelled' where status in ('pending','approved')");
        await db.Exec("delete from access_v2.recovery where role=$1 and purpose<>'backup'",role);
        Revoked=true;
    }
    async Task<IResult> Issue(string role,Guid device,bool remember,DateTime? limit=null,Guid? previous=null){
        var sid=Guid.NewGuid();
        var expires=limit??DateTime.UtcNow.AddMinutes(remember?43200:30);
        var refresh=Secret();
        // Account operations hold the transaction advisory lock. A new login
        // replaces only sessions tied to this verified device proof.
        if (await db.Exec("""
            update access_v2.sessions set revoked=true,refresh_hash=null
            where device=$1 and not revoked
            """,device)>0) Revoked=true;
        await db.Exec("update access_v2.devices set last_seen=now() where id=$1",device);
        await db.Exec("insert into access_v2.sessions(id,device,refresh_hash,expires) values($1,$2,nullif($3,''),$4)",sid,device,remember?Hash(refresh):"",expires);
        if (previous.HasValue && http.RequestServices.GetService<SmartHome.Api.Services.PushWorker>()?.Enabled == true)
            await db.Exec("update sora_push.subscriptions set session_id=$1 where session_id=$2",sid,previous.Value);
        if (!Mobile) Set(Refresh,remember?refresh:"",remember?expires:DateTime.UnixEpoch);
        var account=(await db.Rows("select username from access_v2.accounts where role=$1",role)).Single();
        var username=(string)account["username"];
        var end=DateTime.UtcNow.AddMinutes(30);
        if(end>expires)end=expires;
        var jwt=new JwtSecurityToken(runtime.Issuer,runtime.Audience,
            [new Claim("sub",username),new Claim("sid",sid.ToString()),new Claim("account_id",role),new Claim(ClaimTypes.Role,Permission(role)),new Claim(ClaimTypes.Name,username)],
            expires:end,signingCredentials:new SigningCredentials(runtime.SigningKey,SecurityAlgorithms.HmacSha256));
        await Log(limit==null?"login":"refresh",device.ToString(),"ok",role);
        var response = new Dictionary<string, object> {
            ["accessToken"] = new JwtSecurityTokenHandler().WriteToken(jwt),
            ["expiresAt"] = end, ["tokenType"] = "Bearer", ["role"] = Permission(role), ["username"] = username
        };
        if (Mobile && newDeviceToken != null) response["deviceToken"] = newDeviceToken;
        if (Mobile && remember) response["refreshToken"] = refresh;
        return Results.Ok(response);
    }
    async Task<Guid> Device(string role,string label){
        var device=Guid.NewGuid();
        var proof=Secret();
        await db.Exec("insert into access_v2.devices(id,role,proof,label) values($1,$2,$3,$4)",device,role,Hash(proof),label);
        if (Mobile) newDeviceToken = proof;
        else Set(Trust,proof,DateTime.UtcNow.AddDays(365));
        return device;
    }
    async Task<IResult> Login(){
        var rows=await db.Rows("select * from access_v2.accounts where username=$1",Get("username").Trim().ToLowerInvariant());
        if(rows.Count==0)return Deny();
        var a=rows[0]; var role=(string)a["role"];
        if(a["retry_after"] is DateTime until&&until>DateTime.UtcNow)return Results.StatusCode(429);
        if((bool)a["locked"])return Deny();
        async Task<IResult> Fail(){
            await db.Exec("""
               update access_v2.accounts set failures=(failures+1)%5,
               retry_after=case when failures>=4 then now()+interval '1 minute' else null end where role=$1
               """,role);
            await Log("login",role,"denied",role);
            return Deny();
        }
        if(!Verify(role,(string)a["password_hash"],Get("password")))return await Fail();
        if(!(bool)a["approved"])return Results.Ok(new{status="awaiting_approval"});
        if(a["temporary_until"] is DateTime deadline){
            if(deadline<=DateTime.UtcNow)return Deny();
            var ticket=Secret();
            await Put(role,"temporary",ticket,deadline);
            await db.Exec("update access_v2.accounts set password_hash=$1 where role=$2",Hasher.HashPassword(role,Secret()),role);
            return Results.Ok(new{status="change_required",ticket});
        }
        var devices=await db.Rows("select id from access_v2.devices where role=$1 and proof=$2 and not revoked",role,Hash(Proof(Trust, "deviceToken")));
        var label=Get("device").Trim();
        if(label.Length is <1 or >80)label="Trình duyệt Web";
#if SORA_PREVIEW
        // This opt-in is valid only for the isolated simulator deployment.
        var previewLogin = !Mobile && (string)a["username"] == "preview"
            && cfg.GetValue<bool>("Preview:PasswordOnly")
            && cfg["Public:BaseUrl"] == "https://preview.smarthome-4ae.duckdns.org"
            && cfg["MqttSettings:Host"] == "preview-broker"
            && cfg["MqttSettings:CommandTopic"] == "preview/command"
            && cfg["MqttSettings:TelemetryTopic"] == "preview/telemetry"
            && cfg["Network:Enabled"] == "false" && cfg.GetValue<bool>("Push:Simulation");
#else
        const bool previewLogin = false;
#endif
        if(role=="admin"&&devices.Count==0&&!previewLogin){
            var code=Get("code");
            if(code=="")return Results.Ok(new{status="mfa_required"});
            var totp=new Totp(Base32Encoding.ToBytes(cfg["Accounts:TotpSecret"]!));
            if(code.Length==6&&totp.VerifyTotp(code,out long step,VerificationWindow.RfcSpecifiedNetworkDelay)&&step>(long)a["last_step"])
                await db.Exec("update access_v2.accounts set last_step=$1 where role='admin'",step);
            else if(await db.Exec("delete from access_v2.recovery where role='admin' and purpose='backup' and digest=$1",store.Digest(code))!=1)
                return await Fail();
        }
        await db.Exec("update access_v2.accounts set failures=0,retry_after=null where role=$1",role);
        if(role=="user"&&devices.Count==0){
            var id=Guid.NewGuid(); var code=Code(); var proof=Secret(); var expires=DateTime.UtcNow.AddMinutes(15);
            await db.Exec("update access_v2.requests set status='cancelled' where proof=$1 and status in ('pending','approved')",Hash(Proof(Pending, "approvalToken")));
            await db.Exec("insert into access_v2.requests(id,proof,code,label,expires,status) values($1,$2,$3,$4,$5,'pending')",id,Hash(proof),code,label,expires);
            if (!Mobile) Set(Pending,proof,expires);
            await Log("request",id.ToString(),"pending",role);
            if (Mobile) return Results.Ok(new { status = "pending", id, code, label, expires, approvalToken = proof });
            return Results.Ok(new{status="pending",id,code,label,expires});
        }
        var device=devices.Count==0?await Device(role,label):(Guid)devices[0]["id"];
        return await Issue(role,device,Get("remember")=="true");
    }
    Task<int> Put(string role,string purpose,string value,DateTime end,string dest="")=>db.Exec("""
        insert into access_v2.recovery(role,purpose,digest,expires,destination) values($1,$2,$3,$4,$5)
        on conflict(role,purpose) do update set digest=excluded.digest,expires=excluded.expires,attempts=0,destination=excluded.destination
        """,role,purpose,store.Digest(value),end,dest);
    async Task<string?> Consume(string role,string purpose,string value){
        var hits=await db.Rows("""
            delete from access_v2.recovery where role=$1 and purpose=$2 and digest=$3 and expires>now() and attempts<5 returning destination
            """,role,purpose,store.Digest(value));
        if(hits.Count==1)return hits[0]["destination"] as string;
        await db.Exec("update access_v2.recovery set attempts=attempts+1 where role=$1 and purpose=$2 and attempts<5",role,purpose);
        return null;
    }
    async Task<IResult> Password(string path,string role,Dictionary<string,object> a){
        var next=Get("newPassword");
        if(next.Length<12||next.Trim().Length<12)return Results.BadRequest();
        if(path=="password"){
            if(!Verify(role,(string)a["password_hash"],Get("password")))return Deny();
        }else if(await Consume(role,path=="temporary"?"temporary":"reset",Get("ticket"))==null)return Deny();
        await Close(role);
        await db.Exec("update access_v2.accounts set password_hash=$1,temporary_until=null where role=$2",Hasher.HashPassword(role,next),role);
        await Log(path,role,"ok",role);
        return Results.Ok();
    }
    Task<List<Dictionary<string,object>>> History(bool admin,string role) =>
        db.Rows("""
                    select at, coalesce(u.username,case when actor='anonymous' then 'Khách' else 'Thành viên' end) as actor,
                        action, coalesce(t.username,'') as target, result
                    from access_v2.audit e left join access_v2.accounts u on u.role=e.actor
                    left join access_v2.accounts t on t.role=e.target
                    where $1 or (actor=$2 and action='login') order by e.id desc limit 100
                    """,admin,role);
    public async Task<IResult> Execute(){
        string path=http.Request.Path.Value!.ToLowerInvariant().TrimEnd('/');
        bool admin=path.StartsWith("/api/admin/");
        path=path[(admin?11:10)..];
        if(path=="login")return await Login();
        if(path=="register"){
            var name=Get("name").Trim();
            var username=Get("username").Trim().ToLowerInvariant();
            var pass=Get("password");
            if(username is "admin" or "user" or "sora_home" || name.Length is <1 or >80 || name.Any(char.IsControl) || pass.Trim().Length<12 ||
                !System.Text.RegularExpressions.Regex.IsMatch(username,@"^[a-z0-9][a-z0-9._-]{2,31}$"))
                return Results.Json(new{error="Kiểm tra họ tên, tên đăng nhập và mật khẩu."},statusCode:400);
            var key=Guid.NewGuid().ToString();
            var inserted=await db.Exec("""
                insert into access_v2.accounts(role,username,display_name,password_hash,approved)
                select $1,$2,$3,$4,false where (select count(*) from access_v2.accounts where not approved)<100
                on conflict(username) do nothing
                """,key,username,name,Hasher.HashPassword(key,pass));
            if(inserted!=1)return Results.Json(new{error="Tên đăng nhập đã dùng hoặc danh sách chờ đã đầy."},statusCode:409);
            await Log("register",key,"pending","anonymous");
            return Results.Ok(new{status="awaiting_approval"});
        }
        Guid.TryParse(Get("id"),out var id);
        if(path is "approval/status" or "approval/cancel"){
            var rows=await db.Rows("""
                select status,label from access_v2.requests where id=$1 and proof=$2 and expires>now()
                and exists(select 1 from access_v2.accounts where role='user' and not locked and temporary_until is null)
                """,id,Hash(Proof(Pending, "approvalToken")));
            if(rows.Count==0)return Conflict();
            var status=(string)rows[0]["status"];
            if(path=="approval/cancel"){
                if(status!="pending")return Conflict();
                await db.Exec("update access_v2.requests set status='cancelled' where id=$1",id);
                await Log("cancel",id.ToString(),"ok","user");
                return Results.Ok(new{status="cancelled"});
            }
            if(status!="approved")return Results.Ok(new{status});
            await db.Exec("update access_v2.requests set status='used' where id=$1",id);
            if (!Mobile) Set(Pending,"",DateTime.UnixEpoch);
            return await Issue("user",await Device("user",(string)rows[0]["label"]),Get("remember")=="true");
        }
        if(path=="refresh"){
            var rows=await db.Rows("""
                update access_v2.sessions s set revoked=true,refresh_hash=null from access_v2.devices d,access_v2.accounts a
                where s.device=d.id and d.role=a.role and a.approved and not a.locked and a.temporary_until is null
                and not d.revoked and not s.revoked and s.expires>now() and s.refresh_hash=$1 and d.proof=$2
                returning d.role,d.id,s.expires,s.id as previous
                """,Hash(Proof(Refresh, "refreshToken")),Hash(Proof(Trust, "deviceToken")));
            if(rows.Count==0)return Deny();
            Revoked=true;
            var row=rows[0];
            return await Issue((string)row["role"],(Guid)row["id"],true,(DateTime)row["expires"],(Guid)row["previous"]);
        }
        var recovery=path.StartsWith("recovery/")||path=="temporary";
        var role=admin?"user":Actor;
        Guid.TryParse(http.User.FindFirstValue("sid"),out var sid);
        if(!recovery&&(await db.Rows(ValidSql,sid,Actor)).Count==0)return Deny();
        if (path is "recovery/request" or "email/request" && string.IsNullOrWhiteSpace(cfg["Accounts:Mail:Host"]))
            return Results.Json(new { error = "Khôi phục qua email đang tắt. Chủ nhà vui lòng liên hệ Admin để nhận mật khẩu tạm." }, statusCode: 501);
        if(admin && path=="members"){
            var members=await db.Rows("""
                select role as id,username,display_name as name,approved,locked
                from access_v2.accounts where role not in ('admin','user') order by approved, username
                """);
            var devices=await db.Rows("""
                select d.role as member,d.label,d.last_seen,
                    exists(select 1 from access_v2.sessions s where s.device=d.id
                        and not s.revoked and s.expires>now()) as active
                from access_v2.devices d where d.role not in ('admin','user') and not d.revoked
                order by d.last_seen desc
                """);
            return Results.Ok(new{members,devices});
        }
        if(admin && path=="members/manage"){
            if(id==Guid.Empty)return Results.BadRequest();
            role=id.ToString();
            path=Get("action");
            if(path is "approve" or "reject"){
                var sql=path=="approve"?"update access_v2.accounts set approved=true":"delete from access_v2.accounts";
                if(await db.Exec(sql+" where role=$1 and not approved",role)!=1)return Conflict();
                await Log(path,role);
                return Results.Ok();
            }
            if(path is not ("lock" or "unlock" or "reset"))return Results.BadRequest();
        }
        var accounts=recovery?await db.Rows("select * from access_v2.accounts where username=$1",Get("username").ToLowerInvariant()):
            await db.Rows("select * from access_v2.accounts where role=$1",role);
        if(admin && path=="overview" && accounts.Count==0)
            return Results.Ok(new{legacyRemoved=true,history=await History(true,Actor),
                requests=Array.Empty<object>(),devices=Array.Empty<object>(),locked=true});
        if(accounts.Count==0)return path=="recovery/request"?Results.Ok():Deny();
        var a=accounts.Single();
        role=(string)a["role"];
        if(!(bool)a["approved"])return Deny();
        switch(path){
            case "recovery/request": case "email/request":{
                var email=a["email"] as string??"";
                if(!recovery){
                    if(!Verify(role,(string)a["password_hash"],Get("password")))return Deny();
                    email=Get("email").Trim().ToLowerInvariant();
                    if(!MailAddress.TryCreate(email,out var address)||address.Address!=email)return Results.BadRequest();
                }
                if(recovery && email=="")return Results.Ok();
                if(recovery)await db.Exec("delete from access_v2.recovery where role=$1 and purpose='reset'",role);
                var code=Code();
                await Put(role,recovery?"otp":"email",code,DateTime.UtcNow.AddMinutes(5),email);
                try{await mail.Send(email,code);}
                catch(Exception){
                    await db.Exec("delete from access_v2.recovery where role=$1 and purpose=$2",role,recovery?"otp":"email");
                    await Log(path,role,"delivery_failed");
                    if(!recovery)return Results.StatusCode(503);
                }
                return Results.Ok();
            }
            case "email/verify":{
                var email=await Consume(role,"email",Get("code"));
                if(email==null)return Deny();
                if((await db.Rows("select role from access_v2.accounts where email=$1",email)).Count!=0)return Conflict();
                await db.Exec("update access_v2.accounts set email=$1 where role=$2",email,role);
                await db.Exec("delete from access_v2.recovery where role=$1 and purpose in ('otp','reset')",role);
                break;
            }
            case "recovery/verify":{
                if(await Consume(role,"otp",Get("code"))==null)return Deny();
                var ticket=Secret();
                await Put(role,"reset",ticket,DateTime.UtcNow.AddMinutes(5));
                return Results.Ok(new{ticket});
            }
            case "password": case "temporary": case "recovery/reset":return await Password(path,role,a);
            case "profile":
                var display=Get("name").Trim();
                if(display.Length is <1 or >80)return Results.BadRequest();
                await db.Exec("update access_v2.accounts set display_name=$1 where role=$2",display,role);
                break;
            case "me": case "overview":{
                var devices=await db.Rows("""
                    select d.id,d.label,d.last_seen,s.id as session,s.id=$2 as current,s.expires
                    from access_v2.devices d left join access_v2.sessions s on d.id=s.device and not s.revoked and s.expires>now()
                    where d.role=$1 and not d.revoked order by d.last_seen desc
                    """,role,sid);
                var history=await History(admin,role);
                var email=a["email"] as string??"";
                if(admin)email=email[..1]+"•••"+email[email.IndexOf('@')..];
                var requests=admin?await db.Rows("select id,label,code,created,expires from access_v2.requests where status='pending' and expires>now() order by created"):null;
                return Results.Ok(new{role=Permission(role),username=a["username"],name=a["display_name"],email,locked=a["locked"],history,devices,requests});
            }
            case "approve":case "reject":
                if((bool)a["locked"]||await db.Exec("update access_v2.requests set status=$1 where id=$2 and expires>now() and status='pending'",path=="approve"?"approved":"rejected",id)!=1)return Conflict();
                break;
            case "lock":case "unlock":
                await db.Exec("update access_v2.accounts set locked=$1 where role=$2",path=="lock",role);
                if(path=="lock")await Close(role);
                break;
            case "reset":{
                var hash=(string)(await db.Rows("select password_hash from access_v2.accounts where role='admin'")).Single()["password_hash"];
                if(!Verify("admin",hash,Get("password")))return Deny();
                var password=Secret()[..24];
                await Close(role);
                await db.Exec("update access_v2.accounts set password_hash=$1,temporary_until=now()+interval '15 minutes' where role=$2",Hasher.HashPassword(role,password),role);
                await Log(path,role);
                return Results.Ok(new{temporaryPassword=password});
            }
            case "logout":case "sessions/end":case "sessions/others":case "devices/revoke":
                if(path=="logout" || (path=="sessions/end" && id==sid)){id=sid;if (!Mobile) Set(Refresh,"",DateTime.UnixEpoch);}
                if(path=="devices/revoke"){
                    if(await db.Exec("update access_v2.devices set revoked=true where role=$1 and id=$2",role,id)!=1)return Conflict();
                    await db.Exec("update access_v2.sessions set revoked=true where device=$1",id);
                }else if(path=="sessions/others")
                    await db.Exec("update access_v2.sessions set revoked=true where id<>$1 and device in (select id from access_v2.devices where role=$2)",sid,role);
                else if(await db.Exec("update access_v2.sessions set revoked=true where id=$1 and device in (select id from access_v2.devices where role=$2)",id,role)!=1)return Conflict();
                Revoked=true;
                break;
            default:return Results.NotFound();
        }
        await Log(path,id==Guid.Empty?role:id.ToString());
        return Results.Ok();
    }
}
