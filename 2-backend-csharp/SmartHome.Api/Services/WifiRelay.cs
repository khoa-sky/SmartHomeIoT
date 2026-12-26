using System.Text;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Mvc;
using SmartHome.Api.Security;

namespace SmartHome.Api.Services;

// Single-controller installation. No credentials or cleartext network data on the relay.
public static class WifiRelay
{
    public sealed record Packet(string Id, string Envelope);
    public static bool IsId(string? id) => id is { Length: 32 } && id.All(c => c is >= 'a' and <= 'f' or >= '0' and <= '9');
    public static bool IsEnvelope(string? value, int limit) =>
        value is { Length: >= 40 } && value.Length <= limit && value.Length % 4 == 0 &&
        Regex.IsMatch(value, @"\A[A-Za-z0-9+/]+={0,2}\z",RegexOptions.NonBacktracking);
    public static void MapWifiRelay(this WebApplication app)
    {
        if (!AccountStore.Enabled(app.Configuration)) return;
        app.MapPost("/api/devices/{id}/network/requests", async (string id, Packet packet,
            HttpContext http, MqttWorkerService worker, CancellationToken ct) =>
        {
            http.Response.Headers.CacheControl = "no-store";
            if (!http.Request.Headers.Authorization.ToString().StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
                return Results.Forbid();
            if (worker.NetworkDevice != id) return Results.NotFound();
            if (!IsId(packet.Id) || !IsEnvelope(packet.Envelope,1064)) return Results.BadRequest();
            try
            {
                var reply = await worker.ExchangeAsync(packet, ct);
                return reply is null ? Results.StatusCode(503) : Results.Ok(reply);
            }
            catch (TimeoutException) { return Results.StatusCode(504); }
            catch (IOException) { return Results.StatusCode(503); }
        }).WithMetadata(new RequestSizeLimitAttribute(2048))
          .RequireAuthorization(p => p.RequireAuthenticatedUser().RequireRole("admin"))
          .RequireRateLimiting("wifi");
    }
}

public partial class MqttWorkerService
{
    public string? NetworkDevice =>
        _config.GetValue<bool>("Network:Enabled") && _config.GetValue<bool>("MqttSettings:UseTls") &&
        _config["Network:Device"] is string id && Regex.IsMatch(id, @"\ASoraHome-[0-9A-F]{4}\z") ? id : null;
    private string NetworkTopic(string direction) => $"smarthome/khoa2026/network/{NetworkDevice}/{direction}";
    private readonly SemaphoreSlim _networkGate = new(1, 1);
    private sealed record Waiter(string Id, TaskCompletionSource<WifiRelay.Packet> Completion);
    private volatile Waiter? _waiting;
    private void ReceiveNetwork(string text)
    {
        var waiting = _waiting;
        if (waiting == null || text.Length < 34 || text[32] != '.' || text[..32] != waiting.Id) return;
        var envelope = text[33..];
        if (WifiRelay.IsEnvelope(envelope,2048))
            waiting.Completion.TrySetResult(new(waiting.Id,envelope));
    }

    public async Task<WifiRelay.Packet?> ExchangeAsync(WifiRelay.Packet packet, CancellationToken ct)
    {
        if (NetworkDevice is null || !await _networkGate.WaitAsync(0,ct)) return null;
        try
        {
            var stream = _readyStream;
            if (stream == null) return null;
            var waiter = new Waiter(packet.Id,new(TaskCreationOptions.RunContinuationsAsynchronously));
            _waiting = waiter;
            var topic = Encoding.ASCII.GetBytes(NetworkTopic("request"));
            var body = Encoding.ASCII.GetBytes(packet.Id+"."+packet.Envelope);
            using var frame = new MemoryStream();
            frame.WriteByte(0x30);
            WriteVariableLength(frame,2+topic.Length+body.Length);
            frame.WriteByte(0);
            frame.WriteByte((byte)topic.Length);
            frame.Write(topic);
            frame.Write(body);
            await _writeLock.WaitAsync(ct);
            try
            {
                if (stream != _readyStream) return null;
                await stream.WriteAsync(frame.ToArray(),ct);
                await stream.FlushAsync(ct);
            }
            finally { _writeLock.Release(); }
            return await waiter.Completion.Task.WaitAsync(TimeSpan.FromSeconds(6),ct);
        }
        finally { _waiting = null; _networkGate.Release(); }
    }
}
