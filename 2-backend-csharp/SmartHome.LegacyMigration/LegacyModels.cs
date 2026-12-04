namespace SmartHome.LegacyMigration;

/// <summary>
/// Counters persisted by the legacy JSON store (JsonSmartHomeStore.DiskModel).
/// </summary>
public sealed record LegacyCounters(
    int TotalPumpRuns,
    int TotalPirDetections,
    int TotalRainEvents,
    int TotalFireAlerts);

/// <summary>A validated legacy sensor reading. Timestamp is UTC and truncated to PostgreSQL microseconds.</summary>
public sealed record LegacyReading(
    long SourceId,
    int SourceOrdinal,
    DateTime TimestampUtc,
    double Temp,
    double Hum,
    int Soil,
    int Flame,
    bool FireAlert,
    bool Rain,
    bool PumpOn);

/// <summary>A validated legacy event log. Timestamp is UTC and truncated to PostgreSQL microseconds.</summary>
public sealed record LegacyLog(
    long SourceId,
    int SourceOrdinal,
    DateTime TimestampUtc,
    string Category,
    string Source,
    string Message);

public sealed record RejectedRecord(string Kind, int Ordinal, string Reason, string RawSnippet);

public sealed record DuplicateResolution(string Kind, long SourceId, int Removed, string Resolution);

/// <summary>Result of parsing/filtering/deduplicating a legacy JSON store document.</summary>
public sealed class LegacyParseResult
{
    public required int RawReadings { get; init; }
    public required int RawLogs { get; init; }
    public required IReadOnlyList<LegacyReading> Readings { get; init; }
    public required IReadOnlyList<LegacyLog> Logs { get; init; }
    public required IReadOnlyList<RejectedRecord> Rejected { get; init; }
    public required IReadOnlyList<DuplicateResolution> Duplicates { get; init; }
    public required LegacyCounters Counters { get; init; }
    public required bool CountersPresent { get; init; }
    public required IReadOnlyList<string> Warnings { get; init; }
    public System.Text.Json.JsonElement? LatestTelemetry { get; init; }
    public string? LatestTelemetryJson { get; init; }

    public int RejectedReadings => Rejected.Count(x => x.Kind == "reading");
    public int RejectedLogs => Rejected.Count(x => x.Kind == "log");
}

public sealed class LegacyFormatException(string message) : Exception(message);
