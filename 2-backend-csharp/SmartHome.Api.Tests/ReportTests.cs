using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Configuration;
using SmartHome.Api.Controllers;
using SmartHome.Api.Data;
using SmartHome.Api.Data.Entities;
using System.Text;
using System.Text.Json;
using Xunit;

namespace SmartHome.Api.Tests;

public class ReportTests
{
    [Fact]
    public void PublicMessagesDoNotOverstateSensorReadings()
    {
        Assert.Equal("Phát hiện chuyển động.",ReportText.Describe(new EventLog { Category="PIR", Source="CAM_BIEN_PIR" }).Message);
        Assert.Contains("Chưa xác nhận",ReportText.Describe(new EventLog { Category="BAO_CHAY",Message="Đám cháy đã được dập tắt" }).Message);
        Assert.Contains("tắt đèn",ReportText.Describe(new EventLog { Category="DIEU_KHIEN", Message="broker: [LIGHT = OFF]" }).Message);
        Assert.Equal("01/01/2026 00:00:00",ReportText.Time(new DateTime(2025,12,31,17,0,0,DateTimeKind.Utc)));
    }

    sealed class ReportDbAttribute : FactAttribute
    {
        public ReportDbAttribute() { if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable("SORA_REPORT_TEST_DB"))) Skip="Requires isolated report database"; }
    }

    [ReportDb]
    public async Task VietnamDayAndCsvUseSameEvents()
    {
        var connection=new Npgsql.NpgsqlConnectionStringBuilder(Environment.GetEnvironmentVariable("SORA_REPORT_TEST_DB"));
        Assert.Equal("127.0.0.1",connection.Host);
        Assert.Equal("sora_test_reports",connection.Database);
        using var provider=new ServiceCollection().AddDbContextFactory<SmartHomeDbContext>(o=>o.UseNpgsql(connection.ConnectionString))
            .AddSingleton<IConfiguration>(new ConfigurationBuilder().Build()).BuildServiceProvider();
        var factory=provider.GetRequiredService<IDbContextFactory<SmartHomeDbContext>>();
        await using var db=await factory.CreateDbContextAsync();
        await db.Database.MigrateAsync();
        var start=new DateTime(2025,12,31,17,0,0,DateTimeKind.Utc);
        foreach (int minutes in new[]{-1,0,2,15,1440}) {
            db.Readings.Add(new SensorReading{ Timestamp=start.AddMinutes(minutes), Temp=minutes });
            db.Logs.Add(new EventLog{ Timestamp=start.AddMinutes(minutes), Category="PIR", Source="CAM_BIEN_PIR", Message="PIR: CO" });
        }
        await db.SaveChangesAsync();
        using var fixture=new RepositoryFixture();
        var context=new DefaultHttpContext{ RequestServices=provider };
        context.Response.Body=new MemoryStream();
        var controller=new AnalyticsController(fixture.Repository,factory){ControllerContext=new ControllerContext{HttpContext=context}};
        var day=new DateOnly(2026,1,1);
        context.Request.Path="/api/analytics/report";
        Assert.IsType<BadRequestObjectResult>(await controller.Report(day,day.AddDays(31),default));
        foreach(int span in new[]{1,7,30}) {
            var result=Assert.IsType<OkObjectResult>(await controller.Report(day,day.AddDays(span-1),default));
            var json=JsonSerializer.SerializeToElement(result.Value);
            Assert.Equal(span==1 ? 3 : 4,json.GetProperty("counts").GetProperty("Motion").GetInt32());
            Assert.Equal(2,json.GetProperty("history").GetArrayLength());
        }
        Assert.Equal(JsonValueKind.Null,JsonSerializer.SerializeToElement(((OkObjectResult)await controller.Report(day,day,default)).Value)
            .GetProperty("observed").GetProperty("LightCoverage").ValueKind);
        foreach (var sec in new[]{-3,2,7,60,65})
            db.Readings.Add(new SensorReading { Timestamp=start.AddDays(4).AddSeconds(sec), LightOn=sec<65, PumpOn=sec==2 });
        await db.SaveChangesAsync();
        var lights=Assert.IsType<OkObjectResult>(await controller.Report(day.AddDays(4),day.AddDays(4),default));
        var measured=JsonSerializer.SerializeToElement(lights.Value).GetProperty("observed");
        Assert.Equal(12,measured.GetProperty("LightSeconds").GetDouble());
        Assert.Equal(5,measured.GetProperty("PumpSeconds").GetDouble());
        context.Request.Path="/api/analytics/export-csv";
        await controller.Report(day,day,default);
        var csv=Encoding.UTF8.GetString(((MemoryStream)context.Response.Body).ToArray());
        Assert.Contains("01/01/2026 00:00:00",csv);
        Assert.DoesNotContain("PIR",csv);
        Assert.DoesNotContain("02/01/2026",csv);
    }
}
