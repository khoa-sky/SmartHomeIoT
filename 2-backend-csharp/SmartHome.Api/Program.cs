using System.Net;
using System.Net.Sockets;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.HttpOverrides;
using SmartHome.Api.Data;
using SmartHome.Api.Hubs;
using SmartHome.Api.Security;
using SmartHome.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// 1. Đăng ký Controllers, SignalR và bảo vệ API khi chạy Production.
builder.Services.AddControllers();
builder.Services.AddSignalR();
if(AccountStore.Enabled(builder.Configuration)){
    builder.Services.AddSingleton<AccountStore>();
    builder.Services.AddSingleton<AccountConnections>();
    builder.Services.AddSingleton<IAccountMailer,AccountMailer>();
}
bool authRequired = builder.AddSmartHomeAuth();
if (authRequired &&
    (!builder.Configuration.GetValue<bool>("MqttSettings:UseTls") ||
     string.IsNullOrWhiteSpace(builder.Configuration["MqttSettings:Username"]) ||
     string.IsNullOrWhiteSpace(builder.Configuration["MqttSettings:Password"]) ||
     builder.Configuration["MqttSettings:Password"]!.StartsWith("REPLACE", StringComparison.OrdinalIgnoreCase) ||
     builder.Configuration["MqttSettings:Host"]?.EndsWith(".example.com", StringComparison.OrdinalIgnoreCase) == true ||
     builder.Configuration["Public:BaseUrl"]?.Contains("example.com", StringComparison.OrdinalIgnoreCase) == true))
{
    throw new InvalidOperationException("Internet mode requires MQTT TLS, username and password.");
}
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("push-test", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit=3, Window=TimeSpan.FromMinutes(1), QueueLimit=0 }));
    options.AddPolicy("wifi", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit=80, Window=TimeSpan.FromMinutes(1), QueueLimit=0 }));
    foreach(var policy in new[]{"registration","membership"})
        options.AddPolicy(policy, context => RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions { PermitLimit=policy=="registration"?15:30, Window=TimeSpan.FromMinutes(1), QueueLimit=0 }));
    options.AddPolicy("login", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 5,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0
        }));
});
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.ForwardLimit = 1;
});

// 2. Production only admits explicit Web origins; native mobile does not use CORS.
builder.Services.AddCors(options =>
{
    options.AddPolicy("SmartHomeClients", policy =>
    {
        if (authRequired)
        {
            var origins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>();
            if (origins == null || origins.Length == 0 || origins.Any(o => !Uri.TryCreate(o, UriKind.Absolute, out var u) || u.Scheme != "https"))
                throw new InvalidOperationException("Production requires HTTPS Cors:AllowedOrigins entries.");
            policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod();
        }
        else
        {
            policy.SetIsOriginAllowed(_ => true).AllowAnyHeader().AllowAnyMethod();
        }
    });
});

// 3. Đăng ký Kiến trúc 3 Lớp (Data Access Layer & Business Service Layer)
builder.Services.AddSmartHomeStorage(builder.Configuration);
builder.Services.AddSingleton<PushWorker>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<PushWorker>());
builder.Services.AddSingleton<MqttWorkerService>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<MqttWorkerService>());

var app = builder.Build();
app.Services.InitializeSmartHomeStorage();
if(AccountStore.Enabled(builder.Configuration))await app.Services.GetRequiredService<AccountStore>().Initialize();

app.UseForwardedHeaders();
app.UseRouting();
app.UseCors("SmartHomeClients");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHub<SmartHomeHub>("/hubs/smarthome", options => options.CloseOnAuthenticationExpiration = authRequired);
app.MapSmartHomeAuth();
app.MapWifiRelay();
app.MapPush();

// Tự động tìm địa chỉ IPv4 mạng LAN hiện tại của Laptop để kết nối từ Điện thoại
string lanIp = GetLocalLanIp();

Func<HttpContext, IResult> systemInfo = context => Results.Ok(new
{
    system = "Smart Home & Smart Garden IoT Backend (C# ASP.NET Core 3-Layer)",
    status = "RUNNING",
    authRequired,
    accountAccess = AccountStore.Enabled(builder.Configuration),
    emailRecoveryEnabled = !string.IsNullOrWhiteSpace(builder.Configuration["Accounts:Mail:Host"]),
    lanIpAddress = authRequired && !context.User.IsInRole("admin") ? null : lanIp,
    publicUrl = builder.Configuration["Public:BaseUrl"] ?? $"{context.Request.Scheme}://{context.Request.Host}",
    mobileLanUrl = authRequired ? null : $"http://{lanIp}:5000",
    endpoints = new[]
    {
        "POST /api/auth/login (Production)",
        "GET  /api/device/status",
        "GET  /api/device/connection",
        "POST /api/device/command",
        "GET  /api/analytics/summary",
        "GET  /api/analytics/history",
        "GET  /api/analytics/logs",
        "GET  /api/analytics/export-xlsx",
        "GET  /api/analytics/export-pdf",
        "WS   /hubs/smarthome (SignalR Real-time Hub)"
    }
});
app.MapGet("/", systemInfo).AllowAnonymous();
app.MapGet("/api/system/info", systemInfo).AllowAnonymous();

app.Lifetime.ApplicationStarted.Register(() =>
{
    Console.WriteLine();
    Console.WriteLine("==================================================================");
    Console.WriteLine("  [SMART HOME & GARDEN IOT - BACKEND C# ASP.NET CORE 3-LAYER]");
    Console.WriteLine($"  - Binding: {string.Join(", ", app.Urls)}");
    Console.WriteLine(authRequired ? "  - Production auth: enabled" : $"  - LAN IP: {lanIp}");
    Console.WriteLine("==================================================================");
    Console.WriteLine();
});

app.Run();

static string GetLocalLanIp()
{
    try
    {
        using var socket = new Socket(AddressFamily.InterNetwork, SocketType.Dgram, 0);
        socket.Connect("8.8.8.8", 65530);
        if (socket.LocalEndPoint is IPEndPoint endPoint)
        {
            return endPoint.Address.ToString();
        }
    }
    catch
    {
        // Fallback nếu không có Internet
    }

    try
    {
        foreach (var ip in Dns.GetHostEntry(Dns.GetHostName()).AddressList)
        {
            if (ip.AddressFamily == AddressFamily.InterNetwork && !IPAddress.IsLoopback(ip))
            {
                return ip.ToString();
            }
        }
    }
    catch { }

    return "127.0.0.1";
}
