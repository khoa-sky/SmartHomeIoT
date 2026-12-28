using System.Net;
using System.Net.Http.Json;
using System.Net.Http.Headers;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using SmartHome.Api.Security;
using Xunit;
using OtpNet;

namespace SmartHome.Api.Tests;

public class AccountAccessTests
{
    sealed class Mail : IAccountMailer {
        public string Code="";
        public Task Send(string email,string code){ Code=code; return Task.CompletedTask; }
    }
    sealed class DatabaseFactAttribute : FactAttribute
    {
        public DatabaseFactAttribute()
        {
            if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable("SORA_ACCESS_TEST_DB")))
                Skip = "Set SORA_ACCESS_TEST_DB to an isolated local PostgreSQL database.";
        }
    }
    static async Task MobileLifecycle(Uri origin, string password, string totpSecret)
    {
        HttpClient Client(string kind)
        {
            var c = new HttpClient(new HttpClientHandler { UseCookies = false }) { BaseAddress = origin };
            c.DefaultRequestHeaders.Add("X-Sora-Client", kind);
            c.DefaultRequestHeaders.Add("Sec-Fetch-Site", "cross-site");
            return c;
        }
        static async Task<JsonNode> Send(HttpClient client, string action, object body, int expected = 200)
        {
            using var response = await client.PostAsJsonAsync("/api/" + action, body);
            Assert.True((int)response.StatusCode == expected, action + " returned " + response.StatusCode);
            Assert.False(response.Headers.Contains("Set-Cookie"));
            var text = await response.Content.ReadAsStringAsync();
            return text.Length == 0 ? new JsonObject() : JsonNode.Parse(text)!;
        }
        static string Token(JsonNode data, string name)
        {
            var token = data[name]!.GetValue<string>();
            Assert.Matches("^[A-Fa-f0-9]{64}$", token);
            return token;
        }
        using var user = Client("mobile");
        using var admin = Client("mobile");
        using var web = Client("web");
        using var invalid = Client("unknown");
        var login = new { username = "user", password, device = "Android Native" };
        await Send(invalid, "auth/login", login, 403);
        await Send(web, "auth/login", login, 403);
        user.DefaultRequestHeaders.Add("Origin", "https://wrong.example");
        await Send(user, "auth/login", login, 403);
        user.DefaultRequestHeaders.Remove("Origin");
        var first = await Send(user, "auth/login", login);
        var previous = Token(first, "approvalToken");
        var second = await Send(user, "auth/login", new { login.username, password, approvalToken = previous });
        var cancelled = new { id = second["id"]!.ToString(), approvalToken = Token(second,"approvalToken") };
        var old = await Send(user, "auth/approval/status", new { id = first["id"]!.ToString(), approvalToken = previous });
        Assert.Equal("cancelled", old["status"]!.ToString());
        await Send(user, "auth/approval/cancel", cancelled);
        var pending = await Send(user, "auth/login", login);
        Assert.Equal("pending", pending["status"]!.ToString());
        Assert.Null(pending["accessToken"]);
        var id = pending["id"]!.ToString();
        var approvalToken = Token(pending, "approvalToken");
        // The Web test already consumed the current time step. Simulate a phone one step ahead.
        var code = new Totp(Base32Encoding.ToBytes(totpSecret)).ComputeTotp(DateTime.UtcNow.AddSeconds(30));
        var authenticated = await Send(admin, "auth/login", new { username = "admin", password, code });
        Token(authenticated, "deviceToken");
        Assert.Null(authenticated["refreshToken"]);
        admin.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", authenticated["accessToken"]!.ToString());
        await Send(admin, "admin/approve", new { id });
        user.DefaultRequestHeaders.Add("Cookie", "__Host-sora-approval=" + approvalToken);
        await Send(user, "auth/approval/status", new { id }, 409);
        user.DefaultRequestHeaders.Remove("Cookie");
        var grant = await Send(user, "auth/approval/status", new { id, approvalToken, remember = "true" });
        var deviceToken = Token(grant, "deviceToken");
        var refreshToken = Token(grant, "refreshToken");
        user.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", grant["accessToken"]!.ToString());
        Assert.Equal(HttpStatusCode.OK, (await user.GetAsync("/control")).StatusCode);
        var me = await user.GetFromJsonAsync<JsonNode>("/api/auth/me");
        var deviceId = me!["devices"]!.AsArray().Single(d => d!["current"]?.GetValue<bool>() == true)!["id"]!.ToString();
        var rotated = await Send(user, "auth/refresh", new { deviceToken, refreshToken });
        var fresh = Token(rotated, "refreshToken");
        Assert.NotEqual(refreshToken, fresh);
        await Send(user, "auth/refresh", new { deviceToken, refreshToken }, 401);
        Assert.Equal(HttpStatusCode.Unauthorized,(await user.GetAsync("/control")).StatusCode);
        var trusted = await Send(user, "auth/login", new { username = "user", password, deviceToken });
        Assert.Null(trusted["approvalToken"]);
        Assert.Null(trusted["refreshToken"]);
        user.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", trusted["accessToken"]!.ToString());
        Assert.Equal(HttpStatusCode.OK, (await user.GetAsync("/control")).StatusCode);
        await Send(admin, "admin/devices/revoke", new { id = deviceId });
        Assert.Equal(HttpStatusCode.Unauthorized, (await user.GetAsync("/control")).StatusCode);
        user.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", rotated["accessToken"]!.ToString());
        Assert.Equal(HttpStatusCode.Unauthorized, (await user.GetAsync("/control")).StatusCode);
        await Send(user, "auth/refresh", new { deviceToken, refreshToken = fresh }, 401);
    }

    [DatabaseFact]
    public async Task AccountLifecycle()
    {
        var connection=Environment.GetEnvironmentVariable("SORA_ACCESS_TEST_DB");
        Assert.NotNull(connection);
        var cs=new Npgsql.NpgsqlConnectionStringBuilder(connection);
        Assert.Equal("127.0.0.1",cs.Host);
        Assert.StartsWith("sora_test_",cs.Database);
        var builder=WebApplication.CreateBuilder();
        builder.Logging.ClearProviders();
        builder.WebHost.UseUrls("http://127.0.0.1:0");
        var cfg=builder.Configuration;
        cfg["Accounts:Enabled"]="true";
        cfg["Accounts:Bootstrap"]="true";
        cfg["Accounts:TotpSecret"]=Base32Encoding.ToString(KeyGeneration.GenerateRandomKey(20));
        cfg["Accounts:Mail:Host"]="mock.invalid";
        cfg["Storage:Provider"]="Postgres";
        cfg["ConnectionStrings:SmartHome"]=connection;
        foreach(var k in new[]{"Accounts:Pepper","Accounts:BackupCode","Auth:SigningKey"})cfg[k]=AccountStore.Secret();
        string pwd=AccountStore.Secret();
        foreach(var role in new[]{"admin","user"}){
            cfg[$"Accounts:{role}:Username"]=role;
            cfg[$"Accounts:{role}:Password"]=pwd;
            cfg[$"Accounts:{role}:Email"]=role+"@example.test";
        }
        var mail=new Mail();
        builder.Services.AddSingleton<IAccountMailer>(mail);
        builder.Services.AddSingleton<AccountStore>();
        builder.Services.AddSingleton<AccountConnections>();
        builder.AddSmartHomeAuth();
        await using var app=builder.Build();
        var db=app.Services.GetRequiredService<AccountStore>();
        await db.Initialize(); await db.Initialize();
        app.UseAuthentication();app.UseAuthorization();
        app.MapSmartHomeAuth();
        app.MapGet("/api/system/info",()=>new {authRequired=true,accountAccess=true,emailRecoveryEnabled=!string.IsNullOrWhiteSpace(cfg["Accounts:Mail:Host"])}).AllowAnonymous();
        app.MapGet("/control",()=>"ok").RequireAuthorization(SmartHomeAuth.OperatorPolicy);
        await app.StartAsync();
        cfg["Public:BaseUrl"]=app.Urls.Single();
        HttpClient Client(){
            var client=new HttpClient(new HttpClientHandler{UseCookies=false}){BaseAddress=new Uri(app.Urls.Single())};
            client.DefaultRequestHeaders.Add("X-Sora-Client","web");
            return client;
        }
        async Task<JsonNode> Post(HttpClient client,string path,object body,int expected=200){
            var response=await client.PostAsJsonAsync("/api/"+path,body);
            Assert.True((int)response.StatusCode==expected,path+" got "+response.StatusCode);
            if(response.Headers.TryGetValues("Set-Cookie",out var values)){
                var cookies=client.DefaultRequestHeaders.TryGetValues("Cookie",out var old)?old.Single().Split("; ").ToList():new List<string>();
                foreach(var value in values){
                    Assert.Contains("httponly",value.ToLowerInvariant());
                    Assert.Contains("secure",value.ToLowerInvariant());
                    cookies.RemoveAll(c=>c.Split('=')[0]==value.Split('=')[0]);
                    cookies.Add(value.Split(';')[0]);
                }
                client.DefaultRequestHeaders.Remove("Cookie");
                client.DefaultRequestHeaders.Add("Cookie",string.Join("; ",cookies));
            }
            var data=await response.Content.ReadAsStringAsync();
            var json=data.StartsWith("{")?JsonNode.Parse(data)!:new JsonObject();
            foreach(var secret in new[]{"approvalToken","deviceToken","refreshToken"})
                Assert.False(json.AsObject().ContainsKey(secret));
            if(json["accessToken"]!=null)client.DefaultRequestHeaders.Authorization=new AuthenticationHeaderValue("Bearer",json["accessToken"]!.ToString());
            return json;
        }
        using var admin=Client();using var laptop=Client();using var phone=Client();
        var auth=await Post(admin,"auth/login",new{username="admin",password=pwd});
        Assert.Equal("mfa_required",auth["status"]!.ToString());
        var otp=new Totp(Base32Encoding.ToBytes(cfg["Accounts:TotpSecret"]!)).ComputeTotp();
        await Post(admin,"auth/login",new{username="admin",password=pwd,code=otp});
        Assert.Equal(HttpStatusCode.OK,(await admin.GetAsync("/control")).StatusCode);
        using var teacher=Client(); using var student=Client();
        var signup=new{username="teacher",name="Giảng viên",password=pwd,remember="true",role="admin"};
        await Post(teacher,"auth/register",signup);
        await Post(teacher,"auth/register",signup,409);
        Assert.Equal("awaiting_approval",(await Post(teacher,"auth/login",signup))["status"]!.ToString());
        await Post(student,"auth/register",new{username="student",name="Member",password=pwd});
        var list=JsonNode.Parse(await admin.GetStringAsync("/api/admin/members"))!["members"]!.AsArray();
        Assert.Equal(2,list.Count);
        var teacherId=list.Single(x=>x!["username"]!.ToString()=="teacher")!["id"]!.ToString();
        foreach(var member in list)await Post(admin,"admin/members/manage",new{id=member!["id"]!.ToString(),action="approve"});
        await db.Initialize();
        Assert.Equal("user",(await Post(teacher,"auth/login",signup))["role"]!.ToString());
        using var stale=Client();
        stale.DefaultRequestHeaders.Authorization=teacher.DefaultRequestHeaders.Authorization;
        await Post(teacher,"auth/login",signup);
        Assert.Equal(HttpStatusCode.Unauthorized,(await stale.GetAsync("/control")).StatusCode);
        var ownDevices=(await teacher.GetFromJsonAsync<JsonNode>("/api/auth/me"))!["devices"]!.AsArray();
        Assert.Single(ownDevices);
        using var otherBrowser=Client();
        await Post(otherBrowser,"auth/login",signup);
        await Post(teacher,"auth/login",signup);
        Assert.Equal(HttpStatusCode.OK,(await otherBrowser.GetAsync("/control")).StatusCode);
        Assert.Equal(2,(await teacher.GetFromJsonAsync<JsonNode>("/api/auth/me"))!["devices"]!.AsArray().Count);
        await Post(student,"auth/login",new{username="student",password=pwd});
        await Post(student,"auth/devices/revoke",new{id=ownDevices[0]!["id"]!.ToString()},409);
        await Post(student,"auth/sessions/end",new{id=ownDevices[0]!["session"]!.ToString()},409);
        Assert.Equal(HttpStatusCode.Forbidden,(await student.GetAsync("/api/admin/overview")).StatusCode);
        await Post(student,"admin/reset",new{},403);
        Assert.Equal(HttpStatusCode.OK,(await teacher.GetAsync("/control")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden,(await teacher.GetAsync("/api/admin/members")).StatusCode);
        await Post(teacher,"admin/members/manage",new{id=teacherId,action="lock"},403);
        await Post(admin,"admin/members/manage",new{id=teacherId,action="lock"});
        Assert.Equal(HttpStatusCode.Unauthorized,(await teacher.GetAsync("/control")).StatusCode);
        Assert.Equal(HttpStatusCode.OK,(await student.GetAsync("/control")).StatusCode);
        await Post(admin,"admin/members/manage",new{id=teacherId,action="unlock"});
        await Post(teacher,"auth/refresh",new{},401);
        await Post(teacher,"auth/login",signup);
        Assert.Contains("teacher",await teacher.GetStringAsync("/api/auth/me"));
        var login=new{username="user",password=pwd,remember="true"};
        var first=await Post(laptop,"auth/login",login);
        Assert.Null(first["accessToken"]);
        Assert.Equal(HttpStatusCode.Unauthorized,(await laptop.GetAsync("/control")).StatusCode);
        var request=new{id=first["id"]!.ToString(),remember="true"};
        await Post(admin,"admin/approve",request);
        await Post(admin,"admin/reject",request,409);
        await Post(phone,"auth/approval/status",request,409);
        await Post(laptop,"auth/approval/status",request);
        await Post(laptop,"auth/refresh",new{});
        Assert.Equal(HttpStatusCode.OK,(await laptop.GetAsync("/control")).StatusCode);
        await Post(laptop,"admin/lock",new{},403);
        var second=await Post(phone,"auth/login",login);
        var req2=new{id=second["id"]!.ToString()};
        await Post(admin,"admin/approve",req2);
        await Post(phone,"auth/approval/status",req2);
        var me=await phone.GetFromJsonAsync<JsonNode>("/api/auth/me");
        var device=me!["devices"]!.AsArray().Single(x=>x!["current"]?.ToString()=="true")!["id"]!.ToString();
        await Post(admin,"admin/devices/revoke",new{id=device});
        Assert.Equal(HttpStatusCode.Unauthorized,(await phone.GetAsync("/control")).StatusCode);
        Assert.Equal(HttpStatusCode.OK,(await laptop.GetAsync("/control")).StatusCode);
        await Post(admin,"admin/lock",new{});
        await Post(laptop,"auth/refresh",new{},401);
        await Post(admin,"admin/unlock",new{});
        Assert.Equal(HttpStatusCode.Unauthorized,(await laptop.GetAsync("/control")).StatusCode);
        var reset=await Post(admin,"admin/reset",new{password=pwd});
        var temp=new{username="user",password=reset["temporaryPassword"]!.ToString()};
        var change=await Post(laptop,"auth/login",temp);
        Assert.Null(change["accessToken"]);
        await Post(laptop,"auth/login",temp,401);
        await Post(laptop,"auth/temporary",new{username="user",ticket=change["ticket"]!.ToString(),newPassword=AccountStore.Secret()});
        await Post(laptop,"auth/recovery/request",new{username="user"});
        var verify=new{username="user",code=mail.Code};
        var ticket=await Post(laptop,"auth/recovery/verify",verify);
        await Post(laptop,"auth/recovery/verify",verify,401);
        await Post(laptop,"auth/recovery/reset",new{username="user",ticket=ticket["ticket"]!.ToString(),newPassword=pwd});
        var audit=await admin.GetStringAsync("/api/admin/overview");
        Assert.DoesNotContain(pwd,audit);
        Assert.DoesNotContain(mail.Code,audit);
        await MobileLifecycle(new Uri(app.Urls.Single()), pwd, cfg["Accounts:TotpSecret"]!);
        const string disabled = "Khôi phục qua email đang tắt. Chủ nhà vui lòng liên hệ Admin để nhận mật khẩu tạm.";
        foreach(var host in new[]{"", "   "})
        {
            cfg["Accounts:Mail:Host"]=host;
            mail.Code="";
            foreach(var username in new[]{"user","unknown"})
            {
                var recovery = await Post(laptop,"auth/recovery/request",new{username},501);
                Assert.Equal(disabled,recovery["error"]!.ToString());
            }
            var changeEmail = await Post(admin,"auth/email/request",new{password=pwd,email="new@example.test"},501);
            Assert.Equal(disabled,changeEmail["error"]!.ToString());
            Assert.Empty(mail.Code);
        }
        if(Environment.GetEnvironmentVariable("SORA_BROWSER_TEST")=="1"){
            var start=new System.Diagnostics.ProcessStartInfo("node"){
                UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true
            };
            start.ArgumentList.Add(Path.GetFullPath(Path.Combine(AppContext.BaseDirectory,Environment.GetEnvironmentVariable("SORA_BROWSER_TEST_KIND")=="members"?"../../../MemberBrowser.cjs":"../../../AccountBrowser.cjs")));
            start.Environment.Remove("PGPASSWORD");
            start.Environment.Remove("SORA_ACCESS_TEST_DB");
            start.Environment["TEST_URL"]=app.Urls.Single();
            start.Environment["TEST_PASSWORD"]=pwd;
            start.Environment["TEST_BACKUP"]=cfg["Accounts:BackupCode"];
            using var browser=System.Diagnostics.Process.Start(start)!;
            using var timeout = new CancellationTokenSource(TimeSpan.FromMinutes(2));
            await browser.WaitForExitAsync(timeout.Token);
            var output=await browser.StandardOutput.ReadToEndAsync();
            Assert.True(browser.ExitCode==0, "browser check: "+output);
        }
        await using (var isolated=await db.Open()){
            await using var cleanup=new Npgsql.NpgsqlCommand("""
                delete from access_v2.sessions where device in (select id from access_v2.devices where role='user');
                delete from access_v2.devices where role='user';
                delete from access_v2.recovery where role='user';
                delete from access_v2.accounts where role='user';
                """,isolated);
            await cleanup.ExecuteNonQueryAsync();
        }
        await db.Initialize();
        Assert.True((await admin.GetFromJsonAsync<JsonNode>("/api/admin/overview"))!["legacyRemoved"]!.GetValue<bool>());
        var memberDevices=(await admin.GetFromJsonAsync<JsonNode>("/api/admin/members"))!["devices"]!.AsArray();
        Assert.Contains(memberDevices,d=>d!["member"]!.ToString()==teacherId && d["active"]!.GetValue<bool>());
        Assert.Equal(HttpStatusCode.OK,(await teacher.GetAsync("/control")).StatusCode);
        await Post(laptop,"auth/login",login,401);
        await app.StopAsync();
    }
}
