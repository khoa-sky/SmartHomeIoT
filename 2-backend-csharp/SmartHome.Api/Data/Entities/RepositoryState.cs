namespace SmartHome.Api.Data.Entities;

public class RepositoryState
{
    public int Id { get; set; } = 1;
    public int TotalPumpRuns { get; set; }
    public int TotalPirDetections { get; set; }
    public int TotalRainEvents { get; set; }
    public int TotalFireAlerts { get; set; }
    public string LatestTelemetryJson { get; set; } = "{}";
}
