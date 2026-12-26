using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using SmartHome.Api.Data.Entities;
using SmartHome.Api.DTOs;

namespace SmartHome.Api.Data;

internal sealed class PostgresSmartHomeStore : ISmartHomeStore
{
    private readonly IDbContextFactory<SmartHomeDbContext> _factory;
    private readonly object _gate = new();
    // Existing worker increments a counter immediately before AddLog. Commit both together.
    private readonly int[] _pending = new int[4];
    public TelemetryDto LatestTelemetry { get; set; }

    public PostgresSmartHomeStore(IDbContextFactory<SmartHomeDbContext> factory)
    {
        _factory = factory;
        using var db = factory.CreateDbContext();
        var state = db.State.AsNoTracking().Single();
        LatestTelemetry = JsonSerializer.Deserialize<TelemetryDto>(state.LatestTelemetryJson) ?? new();
        LatestTelemetry.Online = false;
        LatestTelemetry.LastUpdated = Utc(LatestTelemetry.LastUpdated);
    }

    private static DateTime Utc(DateTime value) => value.Kind == DateTimeKind.Utc ? value : value.ToUniversalTime();
    private static int[] Counters(RepositoryState state) =>
        [state.TotalPumpRuns, state.TotalPirDetections, state.TotalRainEvents, state.TotalFireAlerts];
    private int Counter(int index)
    {
        lock (_gate)
        {
            using var db = _factory.CreateDbContext();
            return checked(Counters(db.State.AsNoTracking().Single())[index] + _pending[index]);
        }
    }
    private void Counter(int index, int value)
    {
        ArgumentOutOfRangeException.ThrowIfNegative(value);
        lock (_gate)
        {
            using var db = _factory.CreateDbContext();
            _pending[index] = checked(value - Counters(db.State.AsNoTracking().Single())[index]);
        }
    }
    public int TotalPumpRuns { get => Counter(0); set => Counter(0, value); }
    public int TotalPirDetections { get => Counter(1); set => Counter(1, value); }
    public int TotalRainEvents { get => Counter(2); set => Counter(2, value); }
    public int TotalFireAlerts { get => Counter(3); set => Counter(3, value); }

    private void Write(Action<SmartHomeDbContext> action, string? telemetryJson = null)
    {
        using var db = _factory.CreateDbContext();
        using var transaction = db.Database.BeginTransaction();
        // SQL arithmetic avoids overwriting counters committed by another repository instance.
        var updated = db.State.Where(x => x.Id == 1).ExecuteUpdate(setters => setters
            .SetProperty(x => x.TotalPumpRuns, x => x.TotalPumpRuns + _pending[0])
            .SetProperty(x => x.TotalPirDetections, x => x.TotalPirDetections + _pending[1])
            .SetProperty(x => x.TotalRainEvents, x => x.TotalRainEvents + _pending[2])
            .SetProperty(x => x.TotalFireAlerts, x => x.TotalFireAlerts + _pending[3]));
        if (updated != 1)
            throw new InvalidOperationException("Repository state is missing; refusing a partial write.");
        if (telemetryJson is not null)
            db.State.Where(x => x.Id == 1).ExecuteUpdate(s => s.SetProperty(x => x.LatestTelemetryJson, telemetryJson));
        action(db);
        db.SaveChanges();
        transaction.Commit();
        Array.Clear(_pending);
    }

    public void AddReading(TelemetryDto dto)
    {
        lock (_gate)
        {
            var snapshot = JsonSerializer.Deserialize<TelemetryDto>(JsonSerializer.Serialize(dto))!;
            snapshot.LastUpdated = Utc(snapshot.LastUpdated);
            var reading = new SensorReading
            {
                Timestamp = DateTime.UtcNow, Temp = dto.Temp, Hum = dto.Hum, Soil = dto.Soil,
                Flame = dto.Flame, FireAlert = dto.FireAlert, Rain = dto.Rain, LightOn = dto.LightOn, PumpOn = dto.PumpOn
            };
            Write(db => db.Readings.Add(reading), JsonSerializer.Serialize(snapshot));
            LatestTelemetry = snapshot;
        }
    }

    public EventLog AddLog(string category, string source, string message)
    {
        lock (_gate)
        {
            var log = new EventLog { Timestamp = DateTime.UtcNow, Category = category, Source = source, Message = message };
            Write(db => db.Logs.Add(log));
            return log;
        }
    }
    public List<SensorReading> GetReadings(int limit = 40)
    {
        using var db = _factory.CreateDbContext();
        return db.Readings.AsNoTracking().OrderByDescending(x => x.Id).Take(Math.Max(0, limit))
            .AsEnumerable().Reverse().ToList();
    }
    public List<EventLog> GetLogs(string category = "ALL", int limit = 100)
    {
        using var db = _factory.CreateDbContext();
        var query = db.Logs.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(category) && category != "ALL")
            query = query.Where(x => x.Category.ToLower() == category.ToLower());
        return query.OrderByDescending(x => x.Id).Take(Math.Max(0, limit)).ToList();
    }
    public SummaryDto GetSummary()
    {
        lock (_gate)
        {
            using var db = _factory.CreateDbContext();
            var readings = db.Readings.AsNoTracking().OrderByDescending(x => x.Id).Take(500).ToList();
            var counters = Counters(db.State.AsNoTracking().Single());
            return new SummaryDto
            {
                MaxTemp = readings.Count == 0 ? LatestTelemetry.Temp : Math.Round(readings.Max(x => x.Temp), 1),
                MinTemp = readings.Count == 0 ? LatestTelemetry.Temp : Math.Round(readings.Min(x => x.Temp), 1),
                AvgTemp = readings.Count == 0 ? LatestTelemetry.Temp : Math.Round(readings.Average(x => x.Temp), 1),
                AvgHum = readings.Count == 0 ? LatestTelemetry.Hum : Math.Round(readings.Average(x => x.Hum), 1),
                AvgSoil = readings.Count == 0 ? LatestTelemetry.Soil : Math.Round(readings.Average(x => x.Soil), 1),
                TotalPumpRuns = counters[0] + _pending[0],
                EstimatedWaterMl = (counters[0] + _pending[0]) * 65,
                TotalPirDetections = counters[1] + _pending[1],
                TotalRainEvents = counters[2] + _pending[2],
                TotalFireAlerts = counters[3] + _pending[3]
            };
        }
    }
}
