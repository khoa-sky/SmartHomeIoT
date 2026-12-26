using System.Text;
using System.Globalization;
using Microsoft.EntityFrameworkCore;
using SmartHome.Api.Data.Entities;
using Microsoft.AspNetCore.Mvc;
using SmartHome.Api.Data;
using SmartHome.Api.DTOs;

namespace SmartHome.Api.Controllers;

/// <summary>
/// Lớp 1 (Presentation Layer): API Thống kê Dashboard, Lịch sử biểu đồ, Nhật ký sự kiện & Xuất báo cáo Excel (.CSV).
/// </summary>
[ApiController]
[Route("api/analytics")]
public class AnalyticsController : ControllerBase
{
    private readonly SmartHomeRepository _repo;

    private readonly IDbContextFactory<SmartHomeDbContext>? _factory;

    public AnalyticsController(SmartHomeRepository repo, IDbContextFactory<SmartHomeDbContext>? factory = null)
    {
        _repo = repo;
        _factory = factory;
    }

    [HttpGet("summary")]
    public ActionResult<SummaryDto> GetSummary()
    {
        return Ok(_repo.GetSummary());
    }

    [HttpGet("history")]
    public IActionResult GetHistory([FromQuery] int limit = 40)
    {
        return Ok(_repo.GetReadings(limit));
    }

    [HttpGet("logs")]
    public IActionResult GetLogs([FromQuery] string category = "ALL", [FromQuery] int limit = 100)
    {
        return Ok(_repo.GetLogs(category, limit));
    }

    [HttpGet("report")]
    [HttpGet("export-csv")]
    public async Task<IActionResult> Report(DateOnly? from, DateOnly? to, CancellationToken token)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(7));
        var first = from ?? today;
        var last = to ?? today;
        int days = last.DayNumber - first.DayNumber + 1;
        if (days is < 1 or > 31 || last > today || first.Year < 2000)
            return BadRequest("Chọn khoảng thời gian từ 1 đến 31 ngày, đến hết hôm nay.");
        var start = first.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc).AddHours(-7);
        var end = start.AddDays(days);
        await using var db = _factory == null ? null : await _factory.CreateDbContextAsync(token);
        IQueryable<SensorReading> readings = db == null ? _repo.GetReadings(500).AsQueryable() : db.Readings.AsNoTracking();
        IQueryable<EventLog> events = db == null ? _repo.GetLogs("ALL",500).AsQueryable() : db.Logs.AsNoTracking();
        events = events.Where(x => x.Timestamp >= start && x.Timestamp < end);
        // Group in Vietnam time. SQL only sends at most 168 points to the browser.
        var points = readings.Where(x => x.Timestamp >= start && x.Timestamp < end)
            .GroupBy(x => new {
                Day = x.Timestamp.AddHours(7).Date,
                Hour = days <= 7 ? x.Timestamp.AddHours(7).Hour : 0,
                Quarter = days == 1 ? x.Timestamp.Minute / 15 : 0
            })
            .Select(g => new {
                Timestamp = g.Min(x => x.Timestamp), Latest = g.Max(x => x.Timestamp),
                Count = g.Count(), Temp = g.Average(x => x.Temp), Hum = g.Average(x => x.Hum),
                Soil = g.Average(x => (double)x.Soil), Low = g.Min(x => x.Temp), High = g.Max(x => x.Temp)
            }).OrderBy(x => x.Timestamp);
        var history = db == null ? points.ToList() : await points.ToListAsync(token);
        var totals = events.GroupBy(x => 1).Select(g => new {
            Pumps = g.Count(x => x.Category == "TUOI_CAY" && x.Source == "MAY_BOM"),
            Motion = g.Count(x => x.Category == "PIR" && x.Source == "CAM_BIEN_PIR"),
            Fire = g.Count(x => x.Category == "BAO_CHAY" && x.Message.StartsWith("KHẨN CẤP")),
            Rain = g.Count(x => x.Source == "CAM_BIEN_MUA" && x.Message.StartsWith("Phát hiện")),
            Total = g.Count()
        });
        var counts = db == null ? totals.FirstOrDefault() : await totals.FirstOrDefaultAsync(token);
        var query = events.OrderByDescending(x => x.Id).Take(2000);
        var rows = db == null ? query.ToList() : await query.ToListAsync(token);
        var logs = rows.Select(ReportText.Describe).ToArray();
        if (!Request.Path.Value!.EndsWith("/export-csv", StringComparison.OrdinalIgnoreCase))
            return Ok(new { history, logs, counts });
        var csv = new StringBuilder();
        void Row(params object[] cells) => csv.AppendLine(string.Join(",", cells.Select(ReportText.Cell)));
        var simulated = HttpContext.RequestServices.GetRequiredService<IConfiguration>().GetValue<bool>("Push:Simulation");
        Row(simulated ? "Sora Home · Dữ liệu mô phỏng" : "Sora Home", first.ToString("dd/MM/yyyy"),last.ToString("dd/MM/yyyy"),"Giờ Việt Nam (UTC+7)");
        Row("Lần tưới","Lần phát hiện chuyển động","Lần phát hiện mưa","Lần báo cháy");
        Row(counts?.Pumps ?? 0, counts?.Motion ?? 0, counts?.Rain ?? 0, counts?.Fire ?? 0);
        Row($"Nhật ký hoạt động · {logs.Length}/{counts?.Total ?? 0} sự kiện gần nhất");
        Row("Thời gian","Nhóm","Nguồn","Hoạt động");
        foreach (var log in logs)
            Row(ReportText.Time(log.Timestamp), log.Group, log.Source, log.Message);
        Row("Các lần đo", "Nhiệt độ phòng (°C)", "Độ ẩm không khí (%)", "Độ ẩm đất (%)", "Báo cháy", "Mưa", "Máy bơm");
        var detail = readings.Where(x => x.Timestamp >= start && x.Timestamp < end).OrderBy(x => x.Timestamp);
        async IAsyncEnumerable<SensorReading> Stream()
        {
            if (db == null) { foreach (var r in detail) yield return r; }
            else await foreach (var r in detail.AsAsyncEnumerable().WithCancellation(token)) yield return r;
        }
        Response.ContentType = "text/csv; charset=utf-8";
        Response.Headers.ContentDisposition = $"attachment; filename=Sora_{first:yyyyMMdd}_{last:yyyyMMdd}.csv";
        await Response.Body.WriteAsync(Encoding.UTF8.GetPreamble(), token);
        await foreach (var r in Stream())
        {
            Row(ReportText.Time(r.Timestamp),r.Temp,r.Hum,r.Soil,r.FireAlert ? "Có cảnh báo" : "Không ghi nhận báo cháy",
                r.Rain ? "Có mưa" : "Không phát hiện mưa",r.PumpOn ? "Bật" : "Tắt");
            if (csv.Length >= 65536) { await Response.WriteAsync(csv.ToString(), token); csv.Clear(); }
        }
        await Response.WriteAsync(csv.ToString(), token);
        return new EmptyResult();
    }
}
