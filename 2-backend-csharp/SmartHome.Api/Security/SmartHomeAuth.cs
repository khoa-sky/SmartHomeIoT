using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.IdentityModel.Tokens;

namespace SmartHome.Api.Security;

public static class SmartHomeAuth
{
    public const string OperatorPolicy = "SmartHomeOperator";

    public static bool AddSmartHomeAuth(this WebApplicationBuilder builder)
    {
        bool accounts = AccountStore.Enabled(builder.Configuration);
        bool required = accounts || !builder.Environment.IsDevelopment() ||
                        builder.Configuration.GetValue<bool>("Auth:Enabled");
        var config = builder.Configuration;
        var issuer = config["Auth:Issuer"] ?? "SmartHomeIoT";
        var audience = config["Auth:Audience"] ?? "SmartHomeIoTClients";
        var rawKey = config["Auth:SigningKey"];
        var operatorUser = config["Auth:OperatorUser"];
        var operatorPassword = config["Auth:OperatorPassword"];
        var viewerUser = config["Auth:ViewerUser"];
        var viewerPassword = config["Auth:ViewerPassword"];

        if (required && ((!accounts && (string.IsNullOrWhiteSpace(operatorUser) ||
                         string.IsNullOrWhiteSpace(operatorPassword) || operatorPassword.Length < 12 ||
                         operatorPassword.StartsWith("REPLACE", StringComparison.OrdinalIgnoreCase))) ||
                         string.IsNullOrWhiteSpace(rawKey) || Encoding.UTF8.GetByteCount(rawKey) < 32 ||
                         rawKey.StartsWith("REPLACE", StringComparison.OrdinalIgnoreCase)))
        {
            throw new InvalidOperationException(
                "Internet auth requires Auth:OperatorUser, a 12+ character Auth:OperatorPassword, and a 32+ byte Auth:SigningKey from environment secrets.");
        }
        if (!accounts && required && ((!string.IsNullOrWhiteSpace(viewerUser) &&
                          (string.IsNullOrWhiteSpace(viewerPassword) || viewerPassword.Length < 12 ||
                           viewerPassword.StartsWith("REPLACE", StringComparison.OrdinalIgnoreCase))) ||
                         (string.IsNullOrWhiteSpace(viewerUser) && !string.IsNullOrWhiteSpace(viewerPassword))))
        {
            throw new InvalidOperationException("Viewer account requires both username and a 12+ character password.");
        }

        // Local development keeps its existing workflow. Production fails closed
        // above and never uses this ephemeral development signing key.
        rawKey ??= Convert.ToBase64String(RandomNumberGenerator.GetBytes(48));
        var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(rawKey));

        builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.MapInboundClaims = false;
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = issuer,
                    ValidateAudience = true,
                    ValidAudience = audience,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = signingKey,
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.FromSeconds(30),
                    NameClaimType = ClaimTypes.Name,
                    RoleClaimType = ClaimTypes.Role
                };
                options.Events = new JwtBearerEvents
                {
                    OnTokenValidated = async context =>
                    {
                        if (accounts && !await context.HttpContext.RequestServices.GetRequiredService<AccountStore>().Valid(context.Principal))
                            context.Fail("Session expired.");
                    },
                    OnMessageReceived = context =>
                    {
                        // Browser WebSockets cannot set Authorization headers.
                        // Restrict query-string tokens to this one SignalR hub.
                        if (context.Request.Path.StartsWithSegments("/hubs/smarthome") &&
                            !string.IsNullOrEmpty(context.Request.Query["access_token"]))
                        {
                            context.Token = context.Request.Query["access_token"];
                        }
                        return Task.CompletedTask;
                    }
                };
            });

        builder.Services.AddAuthorization(options =>
        {
            if (required)
            {
                options.FallbackPolicy = new AuthorizationPolicyBuilder(JwtBearerDefaults.AuthenticationScheme)
                    .RequireAuthenticatedUser().Build();
                options.AddPolicy(OperatorPolicy, new AuthorizationPolicyBuilder(JwtBearerDefaults.AuthenticationScheme)
                    .RequireAuthenticatedUser().RequireRole(accounts ? new[] { "admin", "user" } : new[] { "operator" }).Build());
            }
            else
            {
                options.AddPolicy(OperatorPolicy, policy => policy.RequireAssertion(_ => true));
            }
        });

        builder.Services.AddSingleton(new AuthRuntime(required, issuer, audience, signingKey));
        return required;
    }

    public static IEndpointRouteBuilder MapSmartHomeAuth(this IEndpointRouteBuilder endpoints)
    {
        if(AccountStore.Enabled(endpoints.ServiceProvider.GetRequiredService<IConfiguration>()))
            return endpoints.MapAccounts();
        endpoints.MapPost("/api/auth/login", (LoginRequest request, IConfiguration config,
            AuthRuntime auth, HttpContext context) =>
        {
            if (!auth.Required) return Results.NotFound();
            context.Response.Headers.CacheControl = "no-store";

            string username = request.Username?.Trim() ?? "";
            string password = request.Password ?? "";
            string? role = null;
            if (Matches(username, password, config["Auth:OperatorUser"], config["Auth:OperatorPassword"]))
                role = "operator";
            else if (Matches(username, password, config["Auth:ViewerUser"], config["Auth:ViewerPassword"]))
                role = "viewer";

            if (role is null)
                return Results.Json(new { error = "Tên đăng nhập hoặc mật khẩu không đúng." }, statusCode: 401);

            var now = DateTime.UtcNow;
            var expires = now.AddMinutes(30);
            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, username),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString("N")),
                new Claim(ClaimTypes.Name, username),
                new Claim(ClaimTypes.Role, role)
            };
            var token = new JwtSecurityToken(auth.Issuer, auth.Audience, claims,
                notBefore: now, expires: expires,
                signingCredentials: new SigningCredentials(auth.SigningKey, SecurityAlgorithms.HmacSha256));
            return Results.Ok(new
            {
                accessToken = new JwtSecurityTokenHandler().WriteToken(token),
                tokenType = "Bearer",
                expiresAt = expires,
                role
            });
        }).AllowAnonymous().RequireRateLimiting("login");

        endpoints.MapGet("/api/auth/me", (ClaimsPrincipal user) => Results.Ok(new
        {
            username = user.Identity?.Name,
            role = user.FindFirstValue(ClaimTypes.Role)
        }));

        return endpoints;
    }

    private static bool Matches(string username, string password, string? expectedUser, string? expectedPassword)
    {
        if (string.IsNullOrWhiteSpace(expectedUser) || string.IsNullOrEmpty(expectedPassword) ||
            !string.Equals(username, expectedUser, StringComparison.Ordinal)) return false;
        var supplied = SHA256.HashData(Encoding.UTF8.GetBytes(password));
        var expected = SHA256.HashData(Encoding.UTF8.GetBytes(expectedPassword));
        return CryptographicOperations.FixedTimeEquals(supplied, expected);
    }

    public sealed record LoginRequest(string? Username, string? Password);
    public sealed record AuthRuntime(bool Required, string Issuer, string Audience, SymmetricSecurityKey SigningKey);
}
