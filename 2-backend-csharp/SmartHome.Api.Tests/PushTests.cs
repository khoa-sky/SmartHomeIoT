using System.Net;
using System.Net.Http.Json;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Npgsql;
using OtpNet;
using SmartHome.Api.Data;
using SmartHome.Api.Security;
using SmartHome.Api.Services;
using Xunit;

namespace SmartHome.Api.Tests;

public sealed class PushTests
{
    private static (string Public,string Private) Pair()
    {
        using var key = ECDsa.Create(ECCurve.NamedCurves.nistP256);
        var raw = key.ExportParameters(true);
        return (WebEncoders.Base64UrlEncode(new byte[]{4}.Concat(raw.Q.X!).Concat(raw.Q.Y!).ToArray()),
                WebEncoders.Base64UrlEncode(raw.D!));
    }

    private static PushRegistration Registration(string endpoint) =>
        new(endpoint,new(Pair().Public,WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(16))));

    [Theory]
    [InlineData("https://web.push.apple.com/test",true)]
    [InlineData("https://fcm.googleapis.com/test",true)]
    [InlineData("https://updates.push.services.mozilla.com/test",true)]
    [InlineData("https://x.notify.windows.com/test",true)]
    [InlineData("https://example.invalid/test",false)]
    [InlineData("http://web.push.apple.com/test",false)]
    [InlineData("https://web.push.apple.com:8443/test",false)]
    public void CheckPushDestination(string endpoint,bool expected)
    {
        var sub = Registration(endpoint);
        Assert.Equal(expected,PushApi.Valid(sub));
        Assert.False(PushApi.Valid(sub with {Keys=new("bad",sub.Keys.Auth)}));
    }

    [Fact]
    public void DoNotUsePartialStatusFramesForAlerts()
    {
        Assert.False(MqttWorkerService.IsLiveSensorFrame(JsonSerializer.SerializeToElement(new { online=false, fireAlert=true, temp=32 })));
        Assert.True(MqttWorkerService.IsLiveSensorFrame(JsonSerializer.SerializeToElement(new SmartHome.Api.DTOs.TelemetryDto())));
    }

    [Fact]
    public void FireEdgesRestartOfflineAndRecovery()
    {
        var t = DateTime.UtcNow;
        var s = new PushState();
        Assert.Null(s.Check(t));
        Assert.True(s.Observe(t,true));
        Assert.False(s.Observe(t,true));
        s = new PushState(s.LastSeen,s.Fire,s.Offline);
        Assert.False(s.Observe(t,true));
        Assert.Null(s.Check(t.AddSeconds(59)));
        Assert.Equal("offline",s.Check(t.AddSeconds(60)));
        Assert.Null(s.Check(t.AddSeconds(65)));
        Assert.False(s.Observe(t.AddSeconds(70),false));
        Assert.Null(s.Check(t.AddSeconds(80)));
        for(int i=81;i<91;i++){
            s.Observe(t.AddSeconds(i),false);
            Assert.Null(s.Check(t.AddSeconds(i)));
        }
        s.Observe(t.AddSeconds(91),false);
        Assert.Equal("online",s.Check(t.AddSeconds(91)));
        Assert.Null(s.Check(t.AddSeconds(92)));
        Assert.True(s.Observe(t.AddSeconds(93),true));
    }

    private sealed class DbTestAttribute : FactAttribute
    {
        public DbTestAttribute()
        {
            if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable("SORA_PUSH_TEST_DB")))
                Skip="Set SORA_PUSH_TEST_DB to an empty, disposable local test database.";
        }
    }

    private sealed class FakeService : HttpMessageHandler
    {
        public int Accepted;
        public HttpStatusCode Status = HttpStatusCode.Created;
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage req,CancellationToken token)
        {
            Assert.Equal("web.push.apple.com",req.RequestUri!.Host);
            Assert.Equal(HttpMethod.Post,req.Method);
            Assert.Equal("vapid",req.Headers.Authorization!.Scheme.ToLowerInvariant());
            Assert.Contains("aes128gcm",req.Content!.Headers.ContentEncoding);
            Assert.True((await req.Content.ReadAsByteArrayAsync(token)).Length>100);
            Interlocked.Increment(ref Accepted);
            return new HttpResponseMessage(Status);
        }
    }

    [DbTest]
    public async Task SubscriptionRoundTripAndSessionRevocation()
    {
        var conn=Environment.GetEnvironmentVariable("SORA_PUSH_TEST_DB")!;
        var cs=new NpgsqlConnectionStringBuilder(conn);
        Assert.Equal("127.0.0.1",cs.Host);
        Assert.StartsWith("sora_test_",cs.Database);
        var builder=WebApplication.CreateBuilder();
        builder.Logging.ClearProviders();
        builder.WebHost.UseUrls("http://127.0.0.1:0");
        var cfg=builder.Configuration;
        cfg["Storage:Provider"]="Postgres";
        cfg["ConnectionStrings:SmartHome"]=conn;
        cfg["Accounts:Enabled"]="true";
        cfg["Accounts:Bootstrap"]="true";
        cfg["Accounts:TotpSecret"]=Base32Encoding.ToString(KeyGeneration.GenerateRandomKey(20));
        foreach(var k in new[]{"Accounts:Pepper","Accounts:BackupCode","Auth:SigningKey"})cfg[k]=AccountStore.Secret();
        string pwd=AccountStore.Secret();
        foreach(var role in new[]{"admin","user"}){
            cfg[$"Accounts:{role}:Username"]=role;
            cfg[$"Accounts:{role}:Password"]=pwd;
            cfg[$"Accounts:{role}:Email"]=role+"@example.test";
        }
        (cfg["Push:PublicKey"],cfg["Push:PrivateKey"])=Pair();
        cfg["Push:Subject"]="https://preview.smarthome-4ae.duckdns.org/";
        cfg["Push:Simulation"]="true";
        var fake=new FakeService();
        builder.Services.AddSingleton<HttpMessageHandler>(fake);
        builder.Services.AddSingleton<PushWorker>();
        builder.Services.AddHostedService(sp=>sp.GetRequiredService<PushWorker>());
        builder.Services.AddSingleton<AccountStore>();
        builder.Services.AddSingleton<AccountConnections>();
        builder.Services.AddSingleton<IAccountMailer,AccountMailer>();
        builder.AddSmartHomeAuth();
        builder.Services.AddSmartHomeStorage(cfg);
        await using var app=builder.Build();
        app.Services.InitializeSmartHomeStorage();
        var store=app.Services.GetRequiredService<AccountStore>();
        await store.Initialize();
        app.UseAuthentication();
        app.UseAuthorization();
        app.MapSmartHomeAuth();
        app.MapPush();
        await app.StartAsync();
        cfg["Public:BaseUrl"]=app.Urls.Single();
        using var client=new HttpClient{BaseAddress=new Uri(app.Urls.Single())};
        client.DefaultRequestHeaders.Add("X-Sora-Client","mobile");
        Assert.Equal(HttpStatusCode.Unauthorized,(await client.GetAsync("/api/push/public-key")).StatusCode);
        async Task<JsonElement> Post(string path,object data){
            using var rsp=await client.PostAsJsonAsync("/api/"+path,data);
            rsp.EnsureSuccessStatusCode();
            return await rsp.Content.ReadFromJsonAsync<JsonElement>();
        }
        var login=await Post("auth/login",new{username="admin",password=pwd,code=cfg["Accounts:BackupCode"],remember="true",device="test"});
        client.DefaultRequestHeaders.Authorization=new AuthenticationHeaderValue("Bearer",login.GetProperty("accessToken").GetString());
        var key=await client.GetFromJsonAsync<JsonElement>("/api/push/public-key");
        Assert.True(key.GetProperty("enabled").GetBoolean());
        var registration=Registration("https://web.push.apple.com/test");
        var id=(await Post("push/subscriptions",registration)).GetProperty("id").GetGuid();
        Assert.Equal(id,(await Post("push/subscriptions",registration)).GetProperty("id").GetGuid());
        var prefs=new PushPrefs(true,false,true);
        (await client.PutAsJsonAsync("/api/push/preferences",prefs)).EnsureSuccessStatusCode();
        Assert.Equal(prefs,await client.GetFromJsonAsync<PushPrefs>("/api/push/preferences"));
        await Post("push/test",new{id});
        Assert.Equal(1,fake.Accepted);
        var worker=app.Services.GetRequiredService<PushWorker>();
        worker.Observe(true);
        worker.Observe(true);
        await Task.Delay(1600);
        Assert.Equal(2,fake.Accepted);
        var refresh=await Post("auth/refresh",new {refreshToken=login.GetProperty("refreshToken").GetString(),deviceToken=login.GetProperty("deviceToken").GetString()});
        client.DefaultRequestHeaders.Authorization=new AuthenticationHeaderValue("Bearer",refresh.GetProperty("accessToken").GetString());
        await Post("push/test",new{id});
        Assert.Equal(3,fake.Accepted);
        fake.Status=HttpStatusCode.Gone;
        Assert.Equal(HttpStatusCode.Gone,(await client.PostAsJsonAsync("/api/push/test",new{id})).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound,(await client.PostAsJsonAsync("/api/push/test",new{id})).StatusCode);
        fake.Status=HttpStatusCode.Created;
        var next=await Post("push/subscriptions",registration);
        Assert.NotEqual(id,next.GetProperty("id").GetGuid());
        (await client.DeleteAsync("/api/push/subscriptions/"+next.GetProperty("id").GetGuid())).EnsureSuccessStatusCode();
        await Post("push/subscriptions",registration);
        (await client.PostAsJsonAsync("/api/auth/logout",new{})).EnsureSuccessStatusCode();
        worker.Observe(false);
        worker.Observe(true);
        await Task.Delay(1600);
        Assert.Equal(4,fake.Accepted);
        await app.StopAsync();
        await using var context=app.Services.GetRequiredService<IDbContextFactory<SmartHomeDbContext>>().CreateDbContext();
        await context.GetService<IMigrator>().MigrateAsync("20261202161059_InitialPostgres");
        await context.Database.MigrateAsync();
    }
}
