using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.WebUtilities;
using SmartHome.Api.Security;
using System.Security.Claims;
using System.Security.Cryptography;

namespace SmartHome.Api.Services;

public sealed record PushKeys(string P256dh, string Auth);
public sealed record PushRegistration(string Endpoint, PushKeys Keys);
public sealed record PushPrefs(bool Fire = true, bool Offline = true, bool Online = true);
public sealed record PushTest(Guid Id);

public static class PushApi
{
    public static void MapPush(this WebApplication app)
    {
        var push = app.Services.GetRequiredService<PushWorker>();
        var group = app.MapGroup("/api/push").RequireAuthorization()
            .WithMetadata(new RequestSizeLimitAttribute(4096));
        group.AddEndpointFilter(async (ctx,next) =>
        {
            ctx.HttpContext.Response.Headers.CacheControl = "no-store";
            return await next(ctx);
        });
        group.MapGet("/public-key", () => Results.Ok(new { enabled = push.Enabled, publicKey = push.PublicKey }));
        group.MapPost("/subscriptions", async (PushRegistration input, ClaimsPrincipal user) =>
        {
            if (!push.Enabled) return Results.StatusCode(503);
            if (!Valid(input)) return Results.BadRequest();
            var id = await push.Register(user, input);
            return id is null ? Results.Forbid() : Results.Ok(new { id });
        });
        group.MapDelete("/subscriptions/{id:guid}", async (Guid id, ClaimsPrincipal user) =>
        {
            if (!push.Enabled) return Results.StatusCode(503);
            await push.Remove(user,id);
            return Results.NoContent();
        });
        group.MapGet("/preferences", async (ClaimsPrincipal user) =>
            push.Enabled ? Results.Ok(await push.Preferences(user)) : Results.StatusCode(503));
        group.MapPut("/preferences", async (PushPrefs prefs, ClaimsPrincipal user) =>
            push.Enabled ? Results.Ok(await push.Preferences(user,prefs)) : Results.StatusCode(503));
        group.MapPost("/test", async (PushTest input, ClaimsPrincipal user, CancellationToken ct) =>
        {
            if (!push.Enabled) return Results.StatusCode(503);
            return (await push.SendTest(user,input.Id,ct)) switch
            {
                200 => Results.Ok(new { accepted = true }),
                int status => Results.StatusCode(status)
            };
        }).RequireRateLimiting("push-test");
    }

    public static bool Valid(PushRegistration? sub)
    {
        if (sub?.Endpoint is not { Length: > 0 and <= 2048 } endpoint ||
            !Uri.TryCreate(endpoint, UriKind.Absolute, out var uri) ||
            uri.Scheme != Uri.UriSchemeHttps || uri.Port != 443 || uri.UserInfo != "" ||
            uri.Fragment != "" || uri.AbsolutePath.Length < 2 || uri.AbsoluteUri != endpoint ||
            sub.Keys?.P256dh is not { Length: 87 } || sub.Keys.Auth is not { Length: 22 })
            return false;
        // Only allow browser push providers. Never forward requests to arbitrary subscription hosts.
        var host = uri.IdnHost;
        if (host is not ("fcm.googleapis.com" or "updates.push.services.mozilla.com" or "web.push.apple.com")
            && !host.EndsWith(".notify.windows.com", StringComparison.OrdinalIgnoreCase)
            && !host.EndsWith(".push.apple.com", StringComparison.OrdinalIgnoreCase)) return false;
        try
        {
            var point = WebEncoders.Base64UrlDecode(sub.Keys.P256dh);
            if (point.Length != 65 || point[0] != 4 || WebEncoders.Base64UrlDecode(sub.Keys.Auth).Length != 16)
                return false;
            using var key = ECDiffieHellman.Create(new ECParameters {
                Curve = ECCurve.NamedCurves.nistP256,
                Q = new ECPoint { X = point[1..33], Y = point[33..] }
            });
            return true;
        }
        catch (Exception ex) when (ex is FormatException or ArgumentException or CryptographicException)
        {
            return false;
        }
    }
}
