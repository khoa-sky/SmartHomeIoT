using System.Net;
using System.Net.Sockets;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using SmartHome.Api.Controllers;
using SmartHome.Api.DTOs;
using Xunit;

namespace SmartHome.Api.Tests;

public class DeviceControllerTests
{
    [Theory]
    [InlineData("LIGHT", "ON")]
    [InlineData("LIGHT", "OFF")]
    [InlineData("LIGHT", "TOGGLE")]
    [InlineData("PIR_LOCK", "LOCK")]
    [InlineData("PIR_LOCK", "UNLOCK")]
    [InlineData("PIR_LOCK", "TOGGLE")]
    [InlineData("SERVO", "AUTO")]
    [InlineData("SERVO", "OUT")]
    [InlineData("SERVO", "IN")]
    [InlineData("PUMP", "START")]
    [InlineData("PUMP", "STOP")]
    [InlineData("ALARM_TEST", "ON")]
    [InlineData("ALARM_TEST", "OFF")]
    public async Task SendCommand_AllContractCombinations_AreValidatedBeforeBrokerCheck(string cmd, string value)
    {
        using var fixture = new RepositoryFixture();
        var controller = new DeviceController(fixture.Repository, fixture.Mqtt);

        var result = await controller.SendCommand(new CommandDto { Cmd = cmd, Value = value });

        var unavailable = Assert.IsType<ObjectResult>(result);
        Assert.Equal(503, unavailable.StatusCode);
        var json = TestJson.Serialize(unavailable.Value);
        Assert.False(json.GetProperty("success").GetBoolean());
        Assert.False(json.GetProperty("brokerDelivered").GetBoolean());
    }

    [Theory]
    [InlineData("user")]
    [InlineData("admin")]
    public async Task OnlyAdminCanResetPump(string role)
    {
        using var fixture = new RepositoryFixture();
        var controller = new DeviceController(fixture.Repository,fixture.Mqtt);
        var context = new Microsoft.AspNetCore.Http.DefaultHttpContext();
        context.User = new(new System.Security.Claims.ClaimsIdentity(
            [new System.Security.Claims.Claim(System.Security.Claims.ClaimTypes.Role,role)],"test"));
        controller.ControllerContext = new ControllerContext { HttpContext=context };
        var result=await controller.SendCommand(new CommandDto {Cmd=" pump ",Value=" unlock "});
        if(role=="admin") Assert.Equal(503,Assert.IsType<ObjectResult>(result).StatusCode);
        else Assert.IsType<ForbidResult>(result);
        foreach(var cmd in new[]{"ON","OFF"})
            Assert.Equal(503,Assert.IsType<ObjectResult>(await controller.SendCommand(new CommandDto {Cmd="ALARM_TEST",Value=cmd})).StatusCode);
    }

    [Fact]
    public async Task SendCommand_DoesNotInventDeviceStateWhenBrokerIsOffline()
    {
        using var fixture = new RepositoryFixture();
        var controller = new DeviceController(fixture.Repository, fixture.Mqtt);

        var result = await controller.SendCommand(new CommandDto { Cmd = " light ", Value = " on " });

        Assert.Equal(503, Assert.IsType<ObjectResult>(result).StatusCode);
        Assert.False(fixture.Repository.LatestTelemetry.LightOn);
        Assert.Empty(fixture.Repository.GetLogs("DIEU_KHIEN"));
    }

    [Fact]
    public async Task SendCommand_MissingBody_ReturnsBadRequestWithSupportedCommands()
    {
        using var fixture = new RepositoryFixture();
        var controller = new DeviceController(fixture.Repository, fixture.Mqtt);

        var result = await controller.SendCommand(null!);

        var badRequest = Assert.IsType<BadRequestObjectResult>(result);
        var json = TestJson.Serialize(badRequest.Value);
        Assert.False(json.GetProperty("success").GetBoolean());
        Assert.True(json.GetProperty("supportedCommands").GetArrayLength() > 0);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public async Task SendCommand_EmptyCmd_ReturnsBadRequest(string cmd)
    {
        using var fixture = new RepositoryFixture();
        var controller = new DeviceController(fixture.Repository, fixture.Mqtt);

        var result = await controller.SendCommand(new CommandDto { Cmd = cmd, Value = "ON" });

        Assert.IsType<BadRequestObjectResult>(result);
    }

    [Fact]
    public async Task SendCommand_UnknownCmd_ReturnsBadRequestWithoutSideEffects()
    {
        using var fixture = new RepositoryFixture();
        var controller = new DeviceController(fixture.Repository, fixture.Mqtt);
        bool initialLight = fixture.Repository.LatestTelemetry.LightOn;

        var result = await controller.SendCommand(new CommandDto { Cmd = "DOOR", Value = "ON" });

        var badRequest = Assert.IsType<BadRequestObjectResult>(result);
        var json = TestJson.Serialize(badRequest.Value);
        Assert.False(json.GetProperty("success").GetBoolean());
        Assert.Equal(initialLight, fixture.Repository.LatestTelemetry.LightOn);
        Assert.Empty(fixture.Repository.GetLogs("DIEU_KHIEN"));
    }

    [Theory]
    [InlineData("LIGHT", "BANANA")]
    [InlineData("PUMP", "ON")]
    [InlineData("ALARM_TEST", "TOGGLE")]
    [InlineData("SERVO", "")]
    public async Task SendCommand_InvalidValueForCmd_ReturnsBadRequestWithoutSideEffects(string cmd, string value)
    {
        using var fixture = new RepositoryFixture();
        var controller = new DeviceController(fixture.Repository, fixture.Mqtt);
        bool initialLight = fixture.Repository.LatestTelemetry.LightOn;

        var result = await controller.SendCommand(new CommandDto { Cmd = cmd, Value = value });

        var badRequest = Assert.IsType<BadRequestObjectResult>(result);
        var json = TestJson.Serialize(badRequest.Value);
        Assert.False(json.GetProperty("success").GetBoolean());
        Assert.True(json.GetProperty("allowedValues").GetArrayLength() > 0);
        Assert.Equal(initialLight, fixture.Repository.LatestTelemetry.LightOn);
        Assert.Empty(fixture.Repository.GetLogs("DIEU_KHIEN"));
    }

    [Fact]
    public async Task SendCommand_WhenBrokerUnavailable_Returns503WithoutSideEffects()
    {
        using var fixture = new RepositoryFixture();
        var controller = new DeviceController(fixture.Repository, fixture.Mqtt);

        var result = await controller.SendCommand(new CommandDto { Cmd = "PUMP", Value = "START" });

        var unavailable = Assert.IsType<ObjectResult>(result);
        Assert.Equal(503, unavailable.StatusCode);
        var json = TestJson.Serialize(unavailable.Value);
        Assert.False(json.GetProperty("success").GetBoolean());
        Assert.False(json.GetProperty("brokerDelivered").GetBoolean());
        Assert.False(json.GetProperty("deviceConfirmed").GetBoolean());
        Assert.False(fixture.Repository.LatestTelemetry.PumpOn);
        Assert.Empty(fixture.Repository.GetLogs("DIEU_KHIEN"));
    }

    [Fact]
    public async Task SendCommand_WhenLocalBrokerSocketOpen_ReportsDeliveredTrueAndWritesPublishFrame()
    {
        using var fixture = new RepositoryFixture();
        using var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        using var client = new TcpClient();

        try
        {
            await client.ConnectAsync(IPAddress.Loopback, ((IPEndPoint)listener.LocalEndpoint).Port);
            using var accepted = await listener.AcceptTcpClientAsync();
            using var serverStream = accepted.GetStream();

            TestJson.SetPrivateField(fixture.Mqtt, "_readyStream", client.GetStream());

            var controller = new DeviceController(fixture.Repository, fixture.Mqtt);
            var result = await controller.SendCommand(new CommandDto { Cmd = "LIGHT", Value = "ON" });

            var acceptedResult = Assert.IsType<AcceptedResult>(result);
            var json = TestJson.Serialize(acceptedResult.Value);
            Assert.True(json.GetProperty("brokerDelivered").GetBoolean());
            Assert.False(json.GetProperty("deviceConfirmed").GetBoolean());
            Assert.False(fixture.Repository.LatestTelemetry.LightOn);
            Assert.Single(fixture.Repository.GetLogs("DIEU_KHIEN"));

            using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(3));
            var payload = new StringBuilder();
            var buffer = new byte[256];
            while (!payload.ToString().Contains("\"value\":\"ON\"}"))
            {
                int read = await serverStream.ReadAsync(buffer.AsMemory(), timeout.Token);
                if (read == 0) break;
                payload.Append(Encoding.UTF8.GetString(buffer, 0, read));
            }

            string frame = payload.ToString();
            Assert.Contains("smarthome/test/command", frame);
            Assert.Contains("\"cmd\":\"LIGHT\"", frame);
            Assert.Contains("\"value\":\"ON\"", frame);
        }
        finally
        {
            listener.Stop();
        }
    }
}
