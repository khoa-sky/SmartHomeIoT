using Microsoft.AspNetCore.Mvc;
using SmartHome.Api.Controllers;
using SmartHome.Api.Data.Entities;
using SmartHome.Api.DTOs;
using Xunit;

namespace SmartHome.Api.Tests;

public class AnalyticsControllerTests
{
    [Fact]
    public void GetHistory_RespectsLimitAndReturnsNewestReadingsInOrder()
    {
        using var fixture = new RepositoryFixture();
        for (int i = 1; i <= 5; i++)
            fixture.Repository.AddReading(new TelemetryDto { Temp = 40 + i });
        var controller = new AnalyticsController(fixture.Repository);

        var result = controller.GetHistory(3);

        var ok = Assert.IsType<OkObjectResult>(result);
        var readings = Assert.IsType<List<SensorReading>>(ok.Value);
        Assert.Equal(3, readings.Count);
        Assert.Equal(new[] { 43.0, 44.0, 45.0 }, readings.Select(x => x.Temp).ToArray());
    }

    [Fact]
    public void GetHistory_DefaultLimitReturnsAtMostFortyReadings()
    {
        using var fixture = new RepositoryFixture();
        for (int i = 0; i < 60; i++)
            fixture.Repository.AddReading(new TelemetryDto { Temp = 30 + i });
        var controller = new AnalyticsController(fixture.Repository);

        var result = controller.GetHistory();

        var ok = Assert.IsType<OkObjectResult>(result);
        var readings = Assert.IsType<List<SensorReading>>(ok.Value);
        Assert.Equal(40, readings.Count);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    public void GetHistory_NonPositiveLimitReturnsEmptyWithoutThrowing(int limit)
    {
        using var fixture = new RepositoryFixture();
        for (int i = 0; i < 60; i++)
            fixture.Repository.AddReading(new TelemetryDto { Temp = 30 + i });
        var controller = new AnalyticsController(fixture.Repository);

        var result = controller.GetHistory(limit);

        var ok = Assert.IsType<OkObjectResult>(result);
        var readings = Assert.IsType<List<SensorReading>>(ok.Value);
        Assert.Empty(readings);
    }

    [Fact]
    public void GetHistory_LimitLargerThanStoredReadingsReturnsAllStoredReadings()
    {
        using var fixture = new RepositoryFixture();
        for (int i = 0; i < 60; i++)
            fixture.Repository.AddReading(new TelemetryDto { Temp = 30 + i });
        var controller = new AnalyticsController(fixture.Repository);

        var result = controller.GetHistory(10_000);

        var ok = Assert.IsType<OkObjectResult>(result);
        var readings = Assert.IsType<List<SensorReading>>(ok.Value);
        Assert.Equal(70, readings.Count);
    }

    [Fact]
    public void GetLogs_FiltersByCategoryAndLimitWithNewestFirst()
    {
        using var fixture = new RepositoryFixture();
        fixture.Repository.AddLog("PIR", "TEST", "pir-1");
        fixture.Repository.AddLog("DEN", "TEST", "den-1");
        fixture.Repository.AddLog("PIR", "TEST", "pir-2");
        fixture.Repository.AddLog("PIR", "TEST", "pir-3");
        var controller = new AnalyticsController(fixture.Repository);

        var result = controller.GetLogs("PIR", 2);

        var ok = Assert.IsType<OkObjectResult>(result);
        var logs = Assert.IsType<List<EventLog>>(ok.Value);
        Assert.Equal(2, logs.Count);
        Assert.All(logs, log => Assert.Equal("PIR", log.Category));
        Assert.Equal(new[] { "pir-3", "pir-2" }, logs.Select(x => x.Message).ToArray());
    }

    [Fact]
    public void GetLogs_UnknownCategoryReturnsEmptyList()
    {
        using var fixture = new RepositoryFixture();
        fixture.Repository.AddLog("PIR", "TEST", "pir-1");
        var controller = new AnalyticsController(fixture.Repository);

        var result = controller.GetLogs("KHONG_TON_TAI", 100);

        var ok = Assert.IsType<OkObjectResult>(result);
        var logs = Assert.IsType<List<EventLog>>(ok.Value);
        Assert.Empty(logs);
    }

    [Fact]
    public void GetLogs_BlankCategoryReturnsAllCategories()
    {
        using var fixture = new RepositoryFixture();
        fixture.Repository.AddLog("PIR", "TEST", "pir-1");
        fixture.Repository.AddLog("DEN", "TEST", "den-1");
        var controller = new AnalyticsController(fixture.Repository);

        var result = controller.GetLogs("", 100);

        var ok = Assert.IsType<OkObjectResult>(result);
        var logs = Assert.IsType<List<EventLog>>(ok.Value);
        Assert.Contains(logs, log => log.Category == "PIR");
        Assert.Contains(logs, log => log.Category == "DEN");
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-10)]
    public void GetLogs_NonPositiveLimitReturnsEmptyWithoutThrowing(int limit)
    {
        using var fixture = new RepositoryFixture();
        for (int i = 0; i < 105; i++)
            fixture.Repository.AddLog("PIR", "TEST", $"pir-{i}");
        var controller = new AnalyticsController(fixture.Repository);

        var result = controller.GetLogs("ALL", limit);

        var ok = Assert.IsType<OkObjectResult>(result);
        var logs = Assert.IsType<List<EventLog>>(ok.Value);
        Assert.Empty(logs);
    }

    [Fact]
    public void GetLogs_LimitLargerThanStoredLogsReturnsAllStoredLogs()
    {
        using var fixture = new RepositoryFixture();
        for (int i = 0; i < 20; i++)
            fixture.Repository.AddLog("PIR", "TEST", $"pir-{i}");
        var controller = new AnalyticsController(fixture.Repository);

        var result = controller.GetLogs("ALL", 10_000);

        var ok = Assert.IsType<OkObjectResult>(result);
        var logs = Assert.IsType<List<EventLog>>(ok.Value);
        Assert.Equal(21, logs.Count);
    }

    [Fact]
    public void Repository_CapsStoredReadingsAtFiveHundred()
    {
        using var fixture = new RepositoryFixture();
        for (int i = 0; i < 505; i++)
            fixture.Repository.AddReading(new TelemetryDto { Temp = i });

        var readings = fixture.Repository.GetReadings(10_000);

        Assert.Equal(500, readings.Count);
    }

    [Fact]
    public void Repository_CapsStoredLogsAtFiveHundred()
    {
        using var fixture = new RepositoryFixture();
        for (int i = 0; i < 505; i++)
            fixture.Repository.AddLog("PIR", "TEST", $"log-{i}");

        var logs = fixture.Repository.GetLogs("ALL", 10_000);

        Assert.Equal(500, logs.Count);
    }
}
