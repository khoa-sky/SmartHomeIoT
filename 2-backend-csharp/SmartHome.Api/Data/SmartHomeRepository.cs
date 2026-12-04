using Microsoft.EntityFrameworkCore;
using SmartHome.Api.Data.Entities;
using SmartHome.Api.DTOs;

namespace SmartHome.Api.Data;

internal interface ISmartHomeStore
{
    TelemetryDto LatestTelemetry { get; set; }
    int TotalPumpRuns { get; set; }
    int TotalPirDetections { get; set; }
    int TotalRainEvents { get; set; }
    int TotalFireAlerts { get; set; }
    void AddReading(TelemetryDto dto);
    EventLog AddLog(string category, string source, string message);
    List<SensorReading> GetReadings(int limit = 40);
    List<EventLog> GetLogs(string category = "ALL", int limit = 100);
    SummaryDto GetSummary();
}

/// <summary>Stable API used by controllers and the singleton MQTT worker.</summary>
public class SmartHomeRepository
{
    private readonly ISmartHomeStore _store;
    // Compatibility constructor; production DI always selects the configured provider.
    public SmartHomeRepository(IWebHostEnvironment env) => _store = new JsonSmartHomeStore(env);
    public SmartHomeRepository(IDbContextFactory<SmartHomeDbContext> factory) => _store = new PostgresSmartHomeStore(factory);
    public TelemetryDto LatestTelemetry { get => _store.LatestTelemetry; set => _store.LatestTelemetry = value; }
    public int TotalPumpRuns { get => _store.TotalPumpRuns; set => _store.TotalPumpRuns = value; }
    public int TotalPirDetections { get => _store.TotalPirDetections; set => _store.TotalPirDetections = value; }
    public int TotalRainEvents { get => _store.TotalRainEvents; set => _store.TotalRainEvents = value; }
    public int TotalFireAlerts { get => _store.TotalFireAlerts; set => _store.TotalFireAlerts = value; }
    public void AddReading(TelemetryDto dto) => _store.AddReading(dto);
    public EventLog AddLog(string category, string source, string message) => _store.AddLog(category, source, message);
    public List<SensorReading> GetReadings(int limit = 40) => _store.GetReadings(limit);
    public List<EventLog> GetLogs(string category = "ALL", int limit = 100) => _store.GetLogs(category, limit);
    public SummaryDto GetSummary() => _store.GetSummary();
}
