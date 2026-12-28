using Microsoft.EntityFrameworkCore;
using SmartHome.Api.Data.Entities;
using Microsoft.AspNetCore.Mvc;
using SmartHome.Api.Data;
using SmartHome.Api.DTOs;

namespace SmartHome.Api.Controllers;

/// <summary>
/// Lớp 1 (Presentation Layer): API Thống kê Dashboard, Lịch sử biểu đồ, Nhật ký sự kiện & Xuất báo cáo Excel và PDF.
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
    [HttpGet("export-pdf")]
    [HttpGet("export-xlsx")]
    public async Task<IActionResult> Report(DateOnly? from, DateOnly? to, CancellationToken token)
    {
        var endpoint = Request.Path.Value!.TrimEnd('/').Split('/').Last().ToLowerInvariant();
        if (endpoint is "export-pdf" or "export-xlsx" && !User.IsInRole("admin"))
            return Forbid();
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
        // A reading is written on change or every five seconds. Never extend a state
        // through a gap, beyond the final sample, or outside the selected dates.
        var observed = new ReportCoverage();
        if (db != null && history.Count > 0)
        {
            var lower = start.AddSeconds(-10);
            var upper = end.AddSeconds(10);
            observed = await db.Database.SqlQuery<ReportCoverage>($"""
                WITH pairs AS (
                    SELECT "Timestamp" AS t, "LightOn" AS light, "PumpOn" AS pump,
                           lead("Timestamp") OVER (ORDER BY "Timestamp","Id") AS next_t
                    FROM "Readings" WHERE "Timestamp" >= {lower} AND "Timestamp" < {upper}
                ), spans AS (
                    SELECT light, pump, extract(epoch FROM least(next_t,{end}) - greatest(t,{start})) AS seconds
                    FROM pairs WHERE t < {end} AND next_t > {start}
                        AND next_t - t <= interval '10 seconds'
                )
                SELECT coalesce(sum(seconds),0)::float8 AS "Observed",
                       sum(seconds) FILTER (WHERE light IS NOT NULL)::float8 AS "LightCoverage",
                       coalesce(sum(seconds) FILTER (WHERE light),0)::float8 AS "LightSeconds",
                       coalesce(sum(seconds) FILTER (WHERE pump),0)::float8 AS "PumpSeconds"
                FROM spans
                """).SingleAsync(token);
        }
        var elapsed = ((end < DateTime.UtcNow ? end : DateTime.UtcNow) - start).TotalSeconds;
        var partial = history.Count == 0 || elapsed - observed.Observed > 10;
        var totals = events.GroupBy(x => 1).Select(g => new {
            Lights = g.Count(x => x.Category == "DEN" && x.Message.Contains("BẬT SÁNG")),
            RackIn = g.Count(x => x.Source == "RACK_IN"),
            RackOut = g.Count(x => x.Source == "RACK_OUT"),
            Locks = g.Count(x => x.Source == "BAO_VE_BOM"),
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
        if (endpoint is not ("export-pdf" or "export-xlsx"))
            return Ok(new { history, logs, counts, observed, partial });
        var simulated = HttpContext.RequestServices.GetRequiredService<IConfiguration>().GetValue<bool>("Push:Simulation");
        Response.Headers.CacheControl = "no-store";
        var samples = history.Select(h => new ReportPoint(h.Timestamp,h.Latest,h.Count,h.Temp,h.Hum,h.Soil,h.Low,h.High)).ToList();
        var metrics = new ReportTotals(counts?.Lights,counts?.Pumps,counts?.RackIn,counts?.RackOut,
            counts?.Motion,counts?.Rain,counts?.Fire,counts?.Locks,counts?.Total ?? 0);
        var name = $"SoraHome_{first:yyyyMMdd}_{last:yyyyMMdd}";
        if (endpoint == "export-pdf")
            return File(ReportPdf.Create(first,last,simulated,partial,observed,metrics,samples,logs,token),
                "application/pdf",name+".pdf");
        return File(ReportWorkbook.Create(first,last,simulated,partial,observed,metrics,samples,logs),
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", name+".xlsx");
    }
}

public sealed class ReportCoverage
{
    public double Observed { get; set; }
    public double? LightCoverage { get; set; }
    public double LightSeconds { get; set; }
    public double PumpSeconds { get; set; }
}
