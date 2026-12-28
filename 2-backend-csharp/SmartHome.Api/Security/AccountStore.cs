using System.Security.Cryptography;
using System.Text;
using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Npgsql;
using OtpNet;
using System.Collections.Concurrent;
using Microsoft.AspNetCore.SignalR;

namespace SmartHome.Api.Security;

public sealed class AccountStore(IConfiguration config)
{
    public static bool Enabled(IConfiguration c) => c.GetValue<bool>("Accounts:Enabled");
    public static string Secret() => Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
    public static string Hash(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
    public static string Code() => RandomNumberGenerator.GetInt32(100000,1000000).ToString();
    public static readonly PasswordHasher<string> Hasher = new();
    public static bool Verify(string role,string hash,string password) =>
        password.Length <= 256 && Hasher.VerifyHashedPassword(role,hash,password)!=PasswordVerificationResult.Failed;
    public string Digest(string value) => Convert.ToHexString(HMACSHA256.HashData(
        Encoding.UTF8.GetBytes(config["Accounts:Pepper"]!),Encoding.UTF8.GetBytes(value)));
    public async Task<NpgsqlConnection> Open()
    {
        var db = new NpgsqlConnection(config.GetConnectionString("SmartHome"));
        await db.OpenAsync();
        return db;
    }
    public async Task Initialize()
    {
        if(config["Storage:Provider"]!="Postgres" || config["Accounts:Pepper"]?.Length is not >=32 ||
           config["Accounts:Pepper"]==config["Auth:SigningKey"] ||
           Base32Encoding.ToBytes(config["Accounts:TotpSecret"]??"").Length<20)
            throw new InvalidOperationException("Accounts require Postgres, a distinct pepper and TOTP key.");
        await using var db=await Open();
        await using var tx=await db.BeginTransactionAsync();
        await db.Exec("select pg_advisory_xact_lock(641712)");
        using var sql=new StreamReader(typeof(AccountStore).Assembly.GetManifestResourceStream("SmartHome.Api.Security.Accounts.sql")!);
        await db.Exec(await sql.ReadToEndAsync());
        var existing=await db.Rows("select role from access_v2.accounts where role in ('admin','user')");
        if(existing.Count==0 && config.GetValue<bool>("Accounts:Bootstrap"))
        {
            foreach(var role in new[]{"admin","user"})
            {
                var settings=config.GetSection("Accounts:"+role);
                string username=settings["Username"]?.Trim().ToLowerInvariant()??"";
                string password=settings["Password"]??"";
                string email=settings["Email"]?.Trim().ToLowerInvariant()??"";
                if(username.Length is <1 or >64 || password.Length is <12 or >256 ||
                    !System.Net.Mail.MailAddress.TryCreate(email,out var address)||address.Address!=email)
                    throw new InvalidOperationException("Invalid account bootstrap configuration.");
                await db.Exec("insert into access_v2.accounts(role,username,display_name,email,password_hash) values($1,$2,$2,$3,$4)",
                    role,username,email,Hasher.HashPassword(role,password));
            }
            var backup=config["Accounts:BackupCode"]??"";
            if(backup.Length<20)throw new InvalidOperationException("Provide an offline recovery code.");
            await db.Exec("insert into access_v2.recovery(role,purpose,digest,expires) values('admin','backup',$1,'infinity')",Digest(backup));
        }
        else if(!existing.Any(row => (string)row["role"]=="admin"))throw new InvalidOperationException("Explicit account bootstrap required.");
        await tx.CommitAsync();
    }
    public async Task<bool> Valid(ClaimsPrincipal? principal)
    {
        if(!Guid.TryParse(principal?.FindFirstValue("sid"),out var sid))return false;
        var role=principal!.FindFirstValue(ClaimTypes.Role);
        if(role is not ("admin" or "user"))return false;
        await using var db=await Open();
        return (await db.Rows(ValidSql,sid,principal.FindFirstValue("account_id")??role)).Count==1;
    }
    public const string ValidSql="""
        select d.id,d.label from access_v2.sessions s join access_v2.devices d on s.device=d.id
        join access_v2.accounts a on a.role=d.role where s.id=$1 and d.role=$2
        and a.approved and not a.locked and a.temporary_until is null and not s.revoked and not d.revoked and s.expires>now()
        """;
}

internal static class AccountSql
{
    static NpgsqlCommand Command(NpgsqlConnection db,string sql,object[] args)
    {
        var command=new NpgsqlCommand(sql,db);
        foreach(var arg in args)command.Parameters.Add(new NpgsqlParameter{Value=arg});
        return command;
    }
    public static async Task<int> Exec(this NpgsqlConnection db,string sql,params object[] args)
    {
        await using var cmd=Command(db,sql,args);
        return await cmd.ExecuteNonQueryAsync();
    }
    public static async Task<List<Dictionary<string,object>>> Rows(this NpgsqlConnection db,string sql,params object[] args)
    {
        await using var cmd=Command(db,sql,args);
        await using var reader=await cmd.ExecuteReaderAsync();
        var rows=new List<Dictionary<string,object>>();
        while(await reader.ReadAsync()){
            var row=new Dictionary<string,object>();
            for(int i=0;i<reader.FieldCount;i++)row[reader.GetName(i)]=reader.IsDBNull(i)?null!:reader.GetValue(i);
            rows.Add(row);
        }
        return rows;
    }
}

// Single API instance. Recheck on connect and after each account mutation.
public sealed class AccountConnections(AccountStore store)
{
    readonly ConcurrentDictionary<string,HubCallerContext> active=new();
    public async Task Add(HubCallerContext c){
        active[c.ConnectionId]=c;
        if(!await store.Valid(c.User))c.Abort();
    }
    public void Remove(HubCallerContext c)=>active.TryRemove(c.ConnectionId,out _);
    public async Task Recheck(){
        foreach(var c in active.Values)
            if(!await store.Valid(c.User))c.Abort();
    }
}
