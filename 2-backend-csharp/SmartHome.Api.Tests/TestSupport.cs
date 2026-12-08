using System.Reflection;
using System.Text.Json;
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

internal sealed class RepositoryFixture : IDisposable
{
    public string RootPath { get; }
    public SmartHomeRepository Repository { get; }
    public MqttWorkerService Mqtt { get; }

    public RepositoryFixture(int brokerPort = 1)
    {
        RootPath = Path.Combine(Path.GetTempPath(), "SmartHome.Api.Tests", Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(RootPath);

        var environment = new Mock<IWebHostEnvironment>();
        environment.SetupGet(x => x.ContentRootPath).Returns(RootPath);
        Repository = new SmartHomeRepository(environment.Object);

        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["MqttSettings:Host"] = "127.0.0.1",
                ["MqttSettings:Port"] = brokerPort.ToString(),
                ["MqttSettings:TelemetryTopic"] = "smarthome/test/telemetry",
                ["MqttSettings:CommandTopic"] = "smarthome/test/command"
            })
            .Build();

        var clientProxy = new Mock<IClientProxy>();
        clientProxy
            .Setup(x => x.SendCoreAsync(
                It.IsAny<string>(),
                It.IsAny<object?[]>(),
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);

        var clients = new Mock<IHubClients>();
        clients.SetupGet(x => x.All).Returns(clientProxy.Object);

        var hub = new Mock<IHubContext<SmartHomeHub>>();
        hub.SetupGet(x => x.Clients).Returns(clients.Object);

        Mqtt = new MqttWorkerService(
            NullLogger<MqttWorkerService>.Instance,
            configuration,
            Repository,
            hub.Object);
    }

    public void Dispose()
    {
        try
        {
            if (Directory.Exists(RootPath))
                Directory.Delete(RootPath, recursive: true);
        }
        catch
        {
        }
    }
}

internal static class TestJson
{
    public static JsonElement Serialize(object? value)
    {
        using var document = JsonDocument.Parse(JsonSerializer.Serialize(value));
        return document.RootElement.Clone();
    }

    public static void SetPrivateField(object target, string fieldName, object? value)
    {
        var field = target.GetType().GetField(fieldName, BindingFlags.Instance | BindingFlags.NonPublic);
        Assert.NotNull(field);
        field!.SetValue(target, value);
    }
}
