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
    public async Task VietnamDayAndExportsUseSameEvents()
    {
        var connection=new Npgsql.NpgsqlConnectionStringBuilder(Environment.GetEnvironmentVariable("SORA_REPORT_TEST_DB"));
        Assert.Equal("127.0.0.1",connection.Host);
        Assert.Equal("sora_test_reports",connection.Database);
        using var provider=new ServiceCollection().AddDbContextFactory<SmartHomeDbContext>(o=>o.UseNpgsql(connection.ConnectionString))
            .AddSingleton<IConfiguration>(new ConfigurationBuilder().AddInMemoryCollection().Build()).BuildServiceProvider();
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
        void SignIn(string role) => context.User = new(new System.Security.Claims.ClaimsIdentity(
            [new System.Security.Claims.Claim(System.Security.Claims.ClaimTypes.Role,role)],"test"));
        SignIn("user");
        Assert.IsType<OkObjectResult>(await controller.Report(day,day,default));
        foreach(var path in new[]{"export-pdf","export-xlsx","EXPORT-PDF/","EXPORT-XLSX/"})
        {
            context.Request.Path="/api/analytics/"+path;
            Assert.IsType<ForbidResult>(await controller.Report(day,day,default));
        }
        SignIn("admin");
        var excel=Assert.IsType<FileContentResult>(await controller.Report(day,day,default));
        using var zip=new System.IO.Compression.ZipArchive(new MemoryStream(excel.FileContents));
        foreach(var entry in zip.Entries){
            using var stream=entry.Open();
            _=System.Xml.Linq.XDocument.Load(stream);
        }
        Assert.NotNull(zip.GetEntry("xl/worksheets/sheet3.xml"));
        if(Environment.GetEnvironmentVariable("SORA_SAMPLE_XLSX") is string sample)
            await File.WriteAllBytesAsync(sample,excel.FileContents);
        using var reader=new StreamReader(zip.GetEntry("xl/worksheets/sheet3.xml")!.Open());
        var log=await reader.ReadToEndAsync();
        Assert.Contains("01/01/2026 00:00:00",log);
        Assert.DoesNotContain("PIR",log);
        Assert.DoesNotContain("02/01/2026",log);
        context.Request.Path="/api/analytics/export-pdf";
        var pdf=Assert.IsType<FileContentResult>(await controller.Report(day,day,default));
        Assert.Equal("application/pdf",pdf.ContentType);
        Assert.StartsWith("%PDF-",Encoding.ASCII.GetString(pdf.FileContents,0,5));
        if(Environment.GetEnvironmentVariable("SORA_SAMPLE_XLSX") is string file)
            await File.WriteAllBytesAsync(Path.ChangeExtension(file,"pdf"),pdf.FileContents);

        // A full day spans several printed pages. Use only isolated synthetic readings.
        provider.GetRequiredService<IConfiguration>()["Push:Simulation"]="true";
        var demoDay=day.AddDays(10);
        for(int i=0;i<96;i++){
            var at=start.AddDays(10).AddMinutes(i*15);
            db.Readings.Add(new SensorReading {Timestamp=at, Temp=28-3*Math.Cos((i-12)*Math.PI/48),
                Hum=69+6*Math.Cos((i-12)*Math.PI/48), Soil=65-i%32,LightOn=i>=72});
            if(i%3==0){
                var (category,source,message)=(i%12) switch{
                    0=>("PIR","CAM_BIEN_PIR","Phát hiện chuyển động"),
                    3=>("DEN","HE_THONG","Đèn Trắng phòng khách BẬT SÁNG"),
                    6=>("GIAN_PHOI","RACK_IN","Thu vào"),
                    _=>("GIAN_PHOI","RACK_OUT","Đưa ra")
                };
                db.Logs.Add(new EventLog{Timestamp=at,Category=category,Source=source,Message=message});
            }
        }
        await db.SaveChangesAsync();
        var longPdf=Assert.IsType<FileContentResult>(await controller.Report(demoDay,demoDay,default));
        using var parsed=PdfSharp.Pdf.IO.PdfReader.Open(new MemoryStream(longPdf.FileContents), PdfSharp.Pdf.IO.PdfDocumentOpenMode.Import);
        Assert.True(parsed.PageCount>=7);
        context.Request.Path="/api/analytics/export-xlsx";
        var longExcel=Assert.IsType<FileContentResult>(await controller.Report(demoDay,demoDay,default));
        if(Environment.GetEnvironmentVariable("SORA_SAMPLE_XLSX") is string destination){
            await File.WriteAllBytesAsync(Path.ChangeExtension(destination,"demo.pdf"),longPdf.FileContents);
            await File.WriteAllBytesAsync(Path.ChangeExtension(destination,"demo.xlsx"),longExcel.FileContents);
        }
    }
}
