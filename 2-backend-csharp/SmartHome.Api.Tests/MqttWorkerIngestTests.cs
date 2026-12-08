using System.Net;
using System.Net.Sockets;
using System.Text;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using SmartHome.Api.Data;
using SmartHome.Api.Hubs;
using SmartHome.Api.Services;
using Xunit;

namespace SmartHome.Api.Tests;

public class MqttWorkerIngestTests
{
    private const string TelemetryTopic = "smarthome/khoa2026/telemetry";
    private const string Synthetic15FieldTelemetry = """
        {
          "temp": 32.4,
          "hum": 67.0,
          "soil": 38,
          "flame": 45,
          "fireAlert": false,
          "pir": false,
          "pirLocked": false,
          "rain": false,
          "servoAngle": 15,
          "servoMode": "AUTO",
          "lightOn": true,
          "redLedOn": false,
          "pumpOn": false,
          "pumpLocked": false,
          "pumpCount": 0
        }
        """;

    [Fact]
    public async Task ProcessIncomingTelemetryAsync_Persists15FieldContractAndMarksOnline()
    {
        using var fixture = new RepositoryFixture();
        int beforeCount = fixture.Repository.GetReadings(100).Count;

        await fixture.Mqtt.ProcessIncomingTelemetryAsync(Synthetic15FieldTelemetry);

        Assert.True(fixture.Repository.LatestTelemetry.Online);
        Assert.Equal(32.4, fixture.Repository.LatestTelemetry.Temp, 1);
        Assert.Equal(67.0, fixture.Repository.LatestTelemetry.Hum, 1);
        Assert.Equal(38, fixture.Repository.LatestTelemetry.Soil);
        Assert.Equal(45, fixture.Repository.LatestTelemetry.Flame);
        Assert.False(fixture.Repository.LatestTelemetry.FireAlert);
        Assert.True(fixture.Repository.LatestTelemetry.LightOn);
        Assert.Equal(15, fixture.Repository.LatestTelemetry.ServoAngle);
        Assert.Equal("AUTO", fixture.Repository.LatestTelemetry.ServoMode);

        var readings = fixture.Repository.GetReadings(100);
        Assert.Equal(beforeCount + 1, readings.Count);
        var latest = readings[^1];
        Assert.Equal(32.4, latest.Temp, 1);
        Assert.Equal(67.0, latest.Hum, 1);
        Assert.Equal(38, latest.Soil);
        Assert.Equal(45, latest.Flame);
    }

    [Fact]
    public async Task ReadMqttLoop_IngestsSynthetic15FieldTelemetry_AfterIdlePollWindow()
    {
        string rootPath = Path.Combine(Path.GetTempPath(), "SmartHome.MqttIngestTests", Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(rootPath);

        using var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        int port = ((IPEndPoint)listener.LocalEndpoint).Port;

        using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(10));
        var brokerTask = Task.Run(
            () => RunFakeBrokerAsync(listener, TelemetryTopic, Synthetic15FieldTelemetry, delayBeforePublishMs: 600, cts.Token),
            cts.Token);

        var env = new Mock<IWebHostEnvironment>();
        env.SetupGet(x => x.ContentRootPath).Returns(rootPath);
        var repo = new SmartHomeRepository(env.Object);

        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["MqttSettings:Host"] = "127.0.0.1",
                ["MqttSettings:Port"] = port.ToString(),
                ["MqttSettings:UseTls"] = "false",
                ["MqttSettings:TelemetryTopic"] = TelemetryTopic,
                ["MqttSettings:CommandTopic"] = "smarthome/khoa2026/command"
            })
            .Build();

        var clientProxy = new Mock<IClientProxy>();
        clientProxy
            .Setup(x => x.SendCoreAsync(It.IsAny<string>(), It.IsAny<object?[]>(), It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);
        var clients = new Mock<IHubClients>();
        clients.SetupGet(x => x.All).Returns(clientProxy.Object);
        var hub = new Mock<IHubContext<SmartHomeHub>>();
        hub.SetupGet(x => x.Clients).Returns(clients.Object);

        var worker = new MqttWorkerService(NullLogger<MqttWorkerService>.Instance, config, repo, hub.Object);

        try
        {
            int beforeCount = repo.GetReadings(100).Count;
            await worker.StartAsync(cts.Token);

            var deadline = DateTime.UtcNow.AddSeconds(5);
            while (DateTime.UtcNow < deadline && !repo.LatestTelemetry.Online)
            {
                await Task.Delay(50, cts.Token);
            }

            await worker.StopAsync(CancellationToken.None);
            await brokerTask;

            Assert.True(repo.LatestTelemetry.Online, "Expected device telemetry to be marked Online after MQTT PUBLISH.");
            Assert.Equal(32.4, repo.LatestTelemetry.Temp, 1);
            Assert.Equal(67.0, repo.LatestTelemetry.Hum, 1);
            Assert.Equal(38, repo.LatestTelemetry.Soil);
            Assert.Equal(45, repo.LatestTelemetry.Flame);
            Assert.True(repo.LatestTelemetry.LightOn);
            Assert.Equal("AUTO", repo.LatestTelemetry.ServoMode);

            var readings = repo.GetReadings(100);
            Assert.Equal(beforeCount + 1, readings.Count);
            Assert.Equal(32.4, readings[^1].Temp, 1);
            Assert.Equal(38, readings[^1].Soil);
        }
        finally
        {
            worker.Dispose();
            try
            {
                if (Directory.Exists(rootPath))
                    Directory.Delete(rootPath, recursive: true);
            }
            catch
            {
            }
        }
    }

    [Fact]
    public async Task PendingBrokerHandshake_CommandsRemainUnavailable()
    {
        using var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        using var fixture = new RepositoryFixture(((IPEndPoint)listener.LocalEndpoint).Port);
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(10));
        await fixture.Mqtt.StartAsync(timeout.Token);
        try
        {
            using var broker = await listener.AcceptTcpClientAsync(timeout.Token);
            using var stream = broker.GetStream();
            await ReadPacketAsync(stream, timeout.Token);
            Assert.False(await fixture.Mqtt.PublishCommandAsync(new() { Cmd = "LIGHT", Value = "ON" }));
            Assert.False(fixture.Mqtt.IsBrokerConnected);
            await stream.WriteAsync(new byte[] { 0x20, 2, 0, 0 }, timeout.Token);
            await ReadPacketAsync(stream, timeout.Token);
            Assert.False(fixture.Mqtt.IsBrokerConnected);
            await stream.WriteAsync(new byte[] { 0x90, 3, 0, 1, 0 }, timeout.Token);
            while (!fixture.Mqtt.IsBrokerConnected)
                await Task.Delay(10, timeout.Token);
            Assert.True(await fixture.Mqtt.PublishCommandAsync(new() { Cmd = "LIGHT", Value = "ON" }));
            await ReadPacketAsync(stream, timeout.Token);
        }
        finally
        {
            await fixture.Mqtt.StopAsync(CancellationToken.None);
            fixture.Mqtt.Dispose();
        }
    }

    [Fact]
    public async Task BrokerDisconnect_ClearsDeviceOnlineWhileBrokerIsUnavailable()
    {
        using var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        using var fixture = new RepositoryFixture(((IPEndPoint)listener.LocalEndpoint).Port);
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(10));
        await fixture.Mqtt.StartAsync(timeout.Token);
        try
        {
            await RunFakeBrokerAsync(listener, fixture.Mqtt.TelemetryTopic, Synthetic15FieldTelemetry, 0, timeout.Token);
            listener.Stop();
            Assert.Equal(32.4, fixture.Repository.LatestTelemetry.Temp, 1);
            while (fixture.Repository.LatestTelemetry.Online && !timeout.IsCancellationRequested)
                await Task.Delay(25);
            Assert.False(fixture.Repository.LatestTelemetry.Online);
        }
        finally
        {
            await fixture.Mqtt.StopAsync(CancellationToken.None);
            fixture.Mqtt.Dispose();
        }
    }

    private static async Task RunFakeBrokerAsync(
        TcpListener listener,
        string topic,
        string payloadJson,
        int delayBeforePublishMs,
        CancellationToken ct)
    {
        using var client = await listener.AcceptTcpClientAsync(ct);
        using var stream = client.GetStream();

        await ReadPacketAsync(stream, ct);
        await stream.WriteAsync(new byte[] { 0x20, 0x02, 0x00, 0x00 }, ct); // CONNACK
        await stream.FlushAsync(ct);

        await ReadPacketAsync(stream, ct);
        await stream.WriteAsync(new byte[] { 0x90, 0x03, 0x00, 0x01, 0x00 }, ct); // SUBACK
        await stream.FlushAsync(ct);

        await Task.Delay(delayBeforePublishMs, ct);

        byte[] topicBytes = Encoding.UTF8.GetBytes(topic);
        byte[] payloadBytes = Encoding.UTF8.GetBytes(payloadJson);
        int remLen = 2 + topicBytes.Length + payloadBytes.Length;

        using var ms = new MemoryStream();
        ms.WriteByte(0x30); // PUBLISH QoS 0
        WriteVarInt(ms, remLen);
        ms.WriteByte((byte)((topicBytes.Length >> 8) & 0xFF));
        ms.WriteByte((byte)(topicBytes.Length & 0xFF));
        ms.Write(topicBytes);
        ms.Write(payloadBytes);

        await stream.WriteAsync(ms.ToArray(), ct);
        await stream.FlushAsync(ct);

        await Task.Delay(300, ct);
    }

    private static async Task ReadPacketAsync(Stream stream, CancellationToken ct)
    {
        byte[] header = new byte[1];
        await stream.ReadExactlyAsync(header, ct);
        int mult = 1, remLen = 0;
        byte enc;
        do
        {
            byte[] b = new byte[1];
            await stream.ReadExactlyAsync(b, ct);
            enc = b[0];
            remLen += (enc & 127) * mult;
            mult *= 128;
        } while ((enc & 128) != 0);

        byte[] body = new byte[remLen];
        if (remLen > 0)
            await stream.ReadExactlyAsync(body, ct);
    }

    private static void WriteVarInt(Stream s, int len)
    {
        do
        {
            byte d = (byte)(len % 128);
            len /= 128;
            if (len > 0) d |= 0x80;
            s.WriteByte(d);
        } while (len > 0);
    }
}
