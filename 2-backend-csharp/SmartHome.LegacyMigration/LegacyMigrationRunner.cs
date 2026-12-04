using System.Globalization;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using NpgsqlTypes;
using SmartHome.Api.Data;
using SmartHome.Api.DTOs;

namespace SmartHome.LegacyMigration;

public sealed class MigrationOptions
{
    public required string SourcePath { get; init; }
    public required string ConnectionString { get; init; }
    public string? BackupDirectory { get; init; }
    public string? ReportJsonPath { get; init; }
    public bool DryRun { get; init; }
    public bool AllowRemoteHost { get; init; }
    public bool AllowNonEmptyTarget { get; init; }
    public string? ExpectedDatabase { get; init; }
    public DateTime? UtcNow { get; init; }

    /// <summary>
    /// Optional test hook invoked inside the open migration transaction immediately before
    /// integrity verification runs. Production callers should leave this null.
    /// </summary>
    public Action<NpgsqlConnection, NpgsqlTransaction>? BeforeVerificationHook { get; init; }
}

public sealed class MigrationReport
{
    public string Tool { get; set; } = "SmartHome.LegacyMigration";
    public string ToolVersion { get; set; } = "1.0.0";
    public DateTime StartedAtUtc { get; set; }
    public DateTime CompletedAtUtc { get; set; }
    public string SourcePath { get; set; } = "";
    public string SourceSha256 { get; set; } = "";
    public long SourceBytes { get; set; }
    public string? BackupPath { get; set; }
    public string? BackupSha256 { get; set; }
    public bool BackupVerified { get; set; }
    public string Connection { get; set; } = "";
    public bool DryRun { get; set; }
    public string? PostgreSqlVersion { get; set; }
    public ParsingReport Parsing { get; set; } = new();
    public CountersReport Counters { get; set; } = new();
    public ImportReport Import { get; set; } = new();
    public TargetReport Target { get; set; } = new();
    public Dictionary<string, bool> Checks { get; set; } = new();
    public List<string> Warnings { get; set; } = new();
    public List<string> Errors { get; set; } = new();
    public bool Passed { get; set; }
    public int ExitCode { get; set; }
}

public sealed class ParsingReport
{
    public int RawReadings { get; set; }
    public int ValidReadings { get; set; }
    public int RejectedReadings { get; set; }
    public int DuplicateReadingsRemoved { get; set; }
    public int RawLogs { get; set; }
    public int ValidLogs { get; set; }
    public int RejectedLogs { get; set; }
    public int DuplicateLogsRemoved { get; set; }
    public List<RejectedRecord> Rejected { get; set; } = [];
    public List<DuplicateResolution> Duplicates { get; set; } = [];
}

public sealed class CountersReport
{
    public LegacyCounters? Source { get; set; }
    public LegacyCounters? Target { get; set; }
    public bool Match { get; set; }
}

public sealed class ImportReport
{
    public int NewReadings { get; set; }
    public int AlreadyImportedReadings { get; set; }
    public int NewLogs { get; set; }
    public int AlreadyImportedLogs { get; set; }
    public bool StateApplied { get; set; }
    public bool StateAlreadyApplied { get; set; }
    public string? LatestTelemetrySource { get; set; }
}

public sealed class TargetReport
{
    public long ReadingCount { get; set; }
    public long LogCount { get; set; }
    public long DuplicateLogIds { get; set; }
    public long DuplicateReadingIds { get; set; }
    public long MissingReadings { get; set; }
    public long MismatchedReadings { get; set; }
    public long MissingLogs { get; set; }
    public long MismatchedLogs { get; set; }
    public bool RowCountsMatchLedger { get; set; }
}

/// <summary>
/// Imports a legacy JSON store into PostgreSQL. The tool is deliberately conservative:
/// it backs up the source, refuses unsafe database targets, filters malformed records,
/// removes duplicate legacy IDs, and records every imported source ID in a ledger table so
/// re-running the same file never duplicates rows or counters.
/// </summary>
public static class LegacyMigrationRunner
{
    private const string LedgerTable = "\"LegacyMigrationLedger\"";
    private const string LedgerDdl = """
        CREATE TABLE IF NOT EXISTS "LegacyMigrationLedger" (
            "RecordKind" text NOT NULL,
            "SourceKey" text NOT NULL,
            "SourceFingerprint" text NOT NULL,
            "TargetId" bigint NULL,
            "ImportedAt" timestamptz NOT NULL DEFAULT now(),
            CONSTRAINT "PK_LegacyMigrationLedger" PRIMARY KEY ("RecordKind", "SourceKey")
        );
        """;

    public static MigrationReport Run(MigrationOptions options)
    {
        var report = new MigrationReport
        {
            StartedAtUtc = DateTime.UtcNow,
            SourcePath = Path.GetFullPath(options.SourcePath),
            DryRun = options.DryRun
        };

        try
        {
            RunCore(options, report);
            report.Passed = report.Errors.Count == 0 && report.Checks.Values.All(x => x);
            report.ExitCode = report.Passed ? 0 : 1;
        }
        catch (LegacyFormatException ex)
        {
            report.Errors.Add(ex.Message);
            report.Passed = false;
            report.ExitCode = 3;
        }
        catch (Exception ex)
        {
            report.Errors.Add($"{ex.GetType().Name}: {ex.Message}");
            report.Passed = false;
            report.ExitCode = 4;
        }
        finally
        {
            report.CompletedAtUtc = DateTime.UtcNow;
            if (!string.IsNullOrWhiteSpace(options.ReportJsonPath))
                WriteJsonReport(options.ReportJsonPath!, report);
        }

        return report;
    }

    private static void RunCore(MigrationOptions options, MigrationReport report)
    {
        if (!File.Exists(options.SourcePath))
            throw new FileNotFoundException("Legacy JSON source file was not found.", options.SourcePath);

        var sourceBytes = File.ReadAllBytes(options.SourcePath);
        report.SourceBytes = sourceBytes.LongLength;
        report.SourceSha256 = Sha256(sourceBytes);

        // 1. Always back up the source before interpreting it.
        var backup = CreateBackup(options, report.SourceSha256);
        report.BackupPath = backup.Path;
        report.BackupSha256 = backup.Sha256;
        report.BackupVerified = string.Equals(backup.Sha256, report.SourceSha256, StringComparison.OrdinalIgnoreCase);
        report.Checks["source-backup-created-and-verified"] = report.BackupVerified;

        // 2. Parse/filter/deduplicate.
        var parsed = LegacyJsonStoreParser.Parse(sourceBytes, options.UtcNow);
        report.Parsing = new ParsingReport
        {
            RawReadings = parsed.RawReadings,
            ValidReadings = parsed.Readings.Count,
            RejectedReadings = parsed.RejectedReadings,
            DuplicateReadingsRemoved = parsed.Duplicates.Where(x => x.Kind == "reading").Sum(x => x.Removed),
            RawLogs = parsed.RawLogs,
            ValidLogs = parsed.Logs.Count,
            RejectedLogs = parsed.RejectedLogs,
            DuplicateLogsRemoved = parsed.Duplicates.Where(x => x.Kind == "log").Sum(x => x.Removed),
            Rejected = parsed.Rejected.ToList(),
            Duplicates = parsed.Duplicates.ToList()
        };
        report.Warnings.AddRange(parsed.Warnings);
        report.Counters.Source = parsed.Counters;
        report.Checks["all-source-elements-accounted-for"] =
            parsed.RawReadings == parsed.Readings.Count + parsed.RejectedReadings + report.Parsing.DuplicateReadingsRemoved &&
            parsed.RawLogs == parsed.Logs.Count + parsed.RejectedLogs + report.Parsing.DuplicateLogsRemoved;

        var connectionInfo = new NpgsqlConnectionStringBuilder(options.ConnectionString);
        report.Connection = Sanitize(connectionInfo);
        ValidateTarget(connectionInfo, options);

        if (options.DryRun)
        {
            report.Checks["dry-run"] = true;
            return;
        }

        var dbOptions = new DbContextOptionsBuilder<SmartHomeDbContext>()
            .UseNpgsql(options.ConnectionString)
            .Options;

        using var db = new SmartHomeDbContext(dbOptions);
        db.Database.Migrate();
        db.Database.ExecuteSqlRaw(LedgerDdl);

        var connection = (NpgsqlConnection)db.Database.GetDbConnection();
        if (connection.State != System.Data.ConnectionState.Open)
            connection.Open();

        report.PostgreSqlVersion = ExecuteScalar<string>(connection, "SHOW server_version") ?? "";

        using var transaction = connection.BeginTransaction();

        var ledger = ReadLedger(connection, transaction);
        var preExistingCounts = ReadCounts(connection, transaction);
        var preExistingCounters = ReadCounters(connection, transaction);
        var preExistingTelemetryJson = ReadLatestTelemetryJson(connection, transaction);
        var stateAlreadyInLedger = ledger.ContainsKey(LedgerKey("state", "counters"));
        var targetHasPreExistingData =
            preExistingCounts.Readings > 0 ||
            preExistingCounts.Logs > 0 ||
            preExistingCounters != new LegacyCounters(0, 0, 0, 0) ||
            HasMeaningfulTelemetry(preExistingTelemetryJson);

        if (!stateAlreadyInLedger && targetHasPreExistingData && !options.AllowNonEmptyTarget)
        {
            report.Target.ReadingCount = preExistingCounts.Readings;
            report.Target.LogCount = preExistingCounts.Logs;
            report.Target.DuplicateReadingIds = preExistingCounts.DuplicateReadingIds;
            report.Target.DuplicateLogIds = preExistingCounts.DuplicateLogIds;
            report.Counters.Target = preExistingCounters;
            report.Checks["target-empty-or-opted-in"] = false;
            report.Checks["transaction-committed"] = false;
            report.Errors.Add(
                $"Refusing to import into non-empty target database without --allow-non-empty-target " +
                $"(existing readings={preExistingCounts.Readings}, logs={preExistingCounts.Logs}, " +
                $"counters={Format(preExistingCounters)}, hasTelemetry={HasMeaningfulTelemetry(preExistingTelemetryJson)}).");
            transaction.Rollback();
            return;
        }

        report.Checks["target-empty-or-opted-in"] = true;
        if (!stateAlreadyInLedger && targetHasPreExistingData && options.AllowNonEmptyTarget)
        {
            report.Warnings.Add(
                $"Explicit --allow-non-empty-target enabled on non-empty target " +
                $"(pre-existing readings={preExistingCounts.Readings}, logs={preExistingCounts.Logs}, counters={Format(preExistingCounters)}). " +
                "Legacy counters will be added to existing counters and existing telemetry will be preserved when present.");
        }

        var telemetry = BuildTelemetrySnapshot(parsed, report);
        report.Import.LatestTelemetrySource = telemetry.Source;

        var importedReadings = new Dictionary<long, long>();
        var importedLogs = new Dictionary<long, long>();
        var pendingReadings = new List<LegacyReading>();
        var pendingLogs = new List<LegacyLog>();

        foreach (var reading in parsed.Readings)
        {
            var key = Key(reading.SourceId);
            if (ledger.TryGetValue(LedgerKey("reading", key), out var existingId) && existingId is not null)
            {
                report.Import.AlreadyImportedReadings++;
                importedReadings[reading.SourceId] = existingId.Value;
            }
            else
            {
                pendingReadings.Add(reading);
            }
        }

        foreach (var log in parsed.Logs)
        {
            var key = Key(log.SourceId);
            if (ledger.TryGetValue(LedgerKey("log", key), out var existingId) && existingId is not null)
            {
                report.Import.AlreadyImportedLogs++;
                importedLogs[log.SourceId] = existingId.Value;
            }
            else
            {
                pendingLogs.Add(log);
            }
        }

        foreach (var reading in pendingReadings)
        {
            var targetId = InsertReading(connection, transaction, reading);
            InsertLedger(connection, transaction, "reading", Key(reading.SourceId), report.SourceSha256, targetId);
            importedReadings[reading.SourceId] = targetId;
            report.Import.NewReadings++;
        }

        foreach (var log in pendingLogs)
        {
            var targetId = InsertLog(connection, transaction, log);
            InsertLedger(connection, transaction, "log", Key(log.SourceId), report.SourceSha256, targetId);
            importedLogs[log.SourceId] = targetId;
            report.Import.NewLogs++;
        }

        LegacyCounters expectedCountersAfterApply = parsed.Counters;
        if (stateAlreadyInLedger)
        {
            report.Import.StateAlreadyApplied = true;
        }
        else
        {
            expectedCountersAfterApply = targetHasPreExistingData
                ? new LegacyCounters(
                    preExistingCounters.TotalPumpRuns + parsed.Counters.TotalPumpRuns,
                    preExistingCounters.TotalPirDetections + parsed.Counters.TotalPirDetections,
                    preExistingCounters.TotalRainEvents + parsed.Counters.TotalRainEvents,
                    preExistingCounters.TotalFireAlerts + parsed.Counters.TotalFireAlerts)
                : parsed.Counters;

            var telemetryToPersist = targetHasPreExistingData && HasMeaningfulTelemetry(preExistingTelemetryJson)
                ? preExistingTelemetryJson
                : telemetry.Json;
            if (targetHasPreExistingData && HasMeaningfulTelemetry(preExistingTelemetryJson))
                report.Import.LatestTelemetrySource = "preserved-existing-target-telemetry";

            ApplyState(connection, transaction, expectedCountersAfterApply, telemetryToPersist);
            InsertLedger(connection, transaction, "state", "counters", report.SourceSha256, null);
            report.Import.StateApplied = true;
        }

        options.BeforeVerificationHook?.Invoke(connection, transaction);

        // 3. Verify every source record against its target row before committing.
        var readingResult = VerifyReadings(connection, transaction, parsed.Readings, importedReadings);
        var logResult = VerifyLogs(connection, transaction, parsed.Logs, importedLogs);
        report.Target.MissingReadings = readingResult.Missing;
        report.Target.MismatchedReadings = readingResult.Mismatched;
        report.Target.MissingLogs = logResult.Missing;
        report.Target.MismatchedLogs = logResult.Mismatched;

        var targetCounts = ReadCounts(connection, transaction);
        report.Target.ReadingCount = targetCounts.Readings;
        report.Target.LogCount = targetCounts.Logs;
        report.Target.DuplicateReadingIds = targetCounts.DuplicateReadingIds;
        report.Target.DuplicateLogIds = targetCounts.DuplicateLogIds;
        report.Counters.Target = ReadCounters(connection, transaction);
        report.Counters.Match = report.Import.StateApplied
            ? expectedCountersAfterApply == report.Counters.Target
            : report.Counters.Source == report.Counters.Target;
        report.Target.RowCountsMatchLedger =
            targetCounts.Readings == parsed.Readings.Count && targetCounts.Logs == parsed.Logs.Count;

        report.Checks["no-missing-or-mismatched-readings"] =
            readingResult is { Missing: 0, Mismatched: 0 };
        report.Checks["no-missing-or-mismatched-logs"] =
            logResult is { Missing: 0, Mismatched: 0 };
        report.Checks["no-duplicate-target-log-ids"] = targetCounts.DuplicateLogIds == 0;
        report.Checks["no-duplicate-target-reading-ids"] = targetCounts.DuplicateReadingIds == 0;
        report.Checks["valid-records-preserved"] =
            report.Import.NewReadings + report.Import.AlreadyImportedReadings == parsed.Readings.Count &&
            report.Import.NewLogs + report.Import.AlreadyImportedLogs == parsed.Logs.Count;

        if (report.Import.StateApplied)
            report.Checks["counters-preserved-exactly"] = report.Counters.Match;
        else if (!report.Counters.Match)
            report.Warnings.Add("Counters changed after the first import. The state ledger prevents re-applying legacy counters, so this is informational.");

        if (!report.Target.RowCountsMatchLedger)
            report.Warnings.Add(
                $"Target tables contain rows outside this migration (target readings={targetCounts.Readings}, valid={parsed.Readings.Count}; " +
                $"target logs={targetCounts.Logs}, valid={parsed.Logs.Count}). Imported rows themselves were verified field by field.");

        var failedChecks = report.Checks.Where(kv => !kv.Value).Select(kv => kv.Key).ToList();
        if (failedChecks.Count > 0 || report.Errors.Count > 0)
        {
            transaction.Rollback();
            report.Checks["transaction-committed"] = false;
            report.Errors.Add($"Integrity verification failed ({string.Join(", ", failedChecks)}); transaction rolled back.");
            return;
        }

        transaction.Commit();
        report.Checks["transaction-committed"] = true;
    }

    private static (string Path, string Sha256) CreateBackup(MigrationOptions options, string sourceHash)
    {
        var sourceFullPath = Path.GetFullPath(options.SourcePath);
        var backupDirectory = options.BackupDirectory is { Length: > 0 }
            ? Path.GetFullPath(options.BackupDirectory)
            : Path.GetDirectoryName(sourceFullPath)!;
        Directory.CreateDirectory(backupDirectory);

        var stamp = (options.UtcNow ?? DateTime.UtcNow).ToString("yyyyMMddTHHmmssZ", CultureInfo.InvariantCulture);
        var backupPath = Path.Combine(backupDirectory, $"{Path.GetFileName(sourceFullPath)}.pre-migration-{stamp}.bak");
        var suffix = 1;
        while (File.Exists(backupPath))
            backupPath = Path.Combine(backupDirectory, $"{Path.GetFileName(sourceFullPath)}.pre-migration-{stamp}-{suffix++}.bak");

        File.Copy(sourceFullPath, backupPath, overwrite: false);
        var backupHash = Sha256(File.ReadAllBytes(backupPath));
        if (!string.Equals(backupHash, sourceHash, StringComparison.OrdinalIgnoreCase))
            throw new IOException("Backup checksum does not match the source file; refusing to continue.");
        return (backupPath, backupHash);
    }

    private static void ValidateTarget(NpgsqlConnectionStringBuilder connection, MigrationOptions options)
    {
        var database = connection.Database ?? "";
        if (database is "" or "postgres" or "template0" or "template1")
            throw new InvalidOperationException($"Refusing to migrate into unsafe database '{database}'.");

        if (!string.IsNullOrWhiteSpace(options.ExpectedDatabase) &&
            !string.Equals(database, options.ExpectedDatabase, StringComparison.Ordinal))
            throw new InvalidOperationException(
                $"Connected database '{database}' does not match --expected-database '{options.ExpectedDatabase}'.");

        var host = (connection.Host ?? "").Trim();
        var local = string.Equals(host, "localhost", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(host, "127.0.0.1", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(host, "::1", StringComparison.OrdinalIgnoreCase);
        if (!local && !options.AllowRemoteHost)
            throw new InvalidOperationException(
                $"Refusing non-loopback host '{host}' without --allow-remote-host. Use an isolated test database.");
    }

    private static (string Json, string Source) BuildTelemetrySnapshot(LegacyParseResult parsed, MigrationReport report)
    {
        var serializerOptions = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
        TelemetryDto dto;
        string source;
        if (parsed.LatestTelemetry is { ValueKind: JsonValueKind.Object } latest)
        {
            dto = latest.Deserialize<TelemetryDto>(serializerOptions) ?? new TelemetryDto();
            source = "legacy-latest-telemetry";
        }
        else
        {
            var newest = parsed.Readings
                .OrderBy(x => x.TimestampUtc)
                .ThenBy(x => x.SourceId)
                .LastOrDefault();
            dto = newest is null
                ? new TelemetryDto()
                : new TelemetryDto
                {
                    Temp = newest.Temp,
                    Hum = newest.Hum,
                    Soil = newest.Soil,
                    Flame = newest.Flame,
                    FireAlert = newest.FireAlert,
                    Rain = newest.Rain,
                    PumpOn = newest.PumpOn,
                    LastUpdated = newest.TimestampUtc
                };
            source = newest is null ? "defaults-no-valid-readings" : "derived-from-newest-valid-reading";
        }

        dto.Online = false;
        dto.LastUpdated = TruncateUtc(dto.LastUpdated);
        var json = JsonSerializer.Serialize(dto);
        report.Warnings.Add($"Latest telemetry snapshot source: {source}.");
        return (json, source);
    }

    private static Dictionary<string, long?> ReadLedger(NpgsqlConnection connection, NpgsqlTransaction transaction)
    {
        using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = $"SELECT \"RecordKind\", \"SourceKey\", \"TargetId\" FROM {LedgerTable}";
        using var reader = command.ExecuteReader();
        var ledger = new Dictionary<string, long?>(StringComparer.Ordinal);
        while (reader.Read())
            ledger[LedgerKey(reader.GetString(0), reader.GetString(1))] =
                reader.IsDBNull(2) ? null : reader.GetInt64(2);
        return ledger;
    }

    private static long InsertReading(NpgsqlConnection connection, NpgsqlTransaction transaction, LegacyReading reading)
    {
        using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = """
            INSERT INTO "Readings" ("Timestamp", "Temp", "Hum", "Soil", "Flame", "FireAlert", "Rain", "PumpOn")
            VALUES (@timestamp, @temp, @hum, @soil, @flame, @fireAlert, @rain, @pumpOn)
            RETURNING "Id";
            """;
        command.Parameters.AddWithValue("timestamp", NpgsqlDbType.TimestampTz, reading.TimestampUtc);
        command.Parameters.AddWithValue("temp", NpgsqlDbType.Double, reading.Temp);
        command.Parameters.AddWithValue("hum", NpgsqlDbType.Double, reading.Hum);
        command.Parameters.AddWithValue("soil", NpgsqlDbType.Integer, reading.Soil);
        command.Parameters.AddWithValue("flame", NpgsqlDbType.Integer, reading.Flame);
        command.Parameters.AddWithValue("fireAlert", NpgsqlDbType.Boolean, reading.FireAlert);
        command.Parameters.AddWithValue("rain", NpgsqlDbType.Boolean, reading.Rain);
        command.Parameters.AddWithValue("pumpOn", NpgsqlDbType.Boolean, reading.PumpOn);
        return (long)command.ExecuteScalar()!;
    }

    private static long InsertLog(NpgsqlConnection connection, NpgsqlTransaction transaction, LegacyLog log)
    {
        using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = """
            INSERT INTO "Logs" ("Timestamp", "Category", "Source", "Message")
            VALUES (@timestamp, @category, @source, @message)
            RETURNING "Id";
            """;
        command.Parameters.AddWithValue("timestamp", NpgsqlDbType.TimestampTz, log.TimestampUtc);
        command.Parameters.AddWithValue("category", NpgsqlDbType.Text, log.Category);
        command.Parameters.AddWithValue("source", NpgsqlDbType.Text, log.Source);
        command.Parameters.AddWithValue("message", NpgsqlDbType.Text, log.Message);
        return (long)command.ExecuteScalar()!;
    }

    private static void InsertLedger(
        NpgsqlConnection connection,
        NpgsqlTransaction transaction,
        string kind,
        string sourceKey,
        string fingerprint,
        long? targetId)
    {
        using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = $"""
            INSERT INTO {LedgerTable} ("RecordKind", "SourceKey", "SourceFingerprint", "TargetId")
            VALUES (@kind, @key, @fingerprint, @targetId)
            ON CONFLICT ("RecordKind", "SourceKey") DO NOTHING;
            """;
        command.Parameters.AddWithValue("kind", NpgsqlDbType.Text, kind);
        command.Parameters.AddWithValue("key", NpgsqlDbType.Text, sourceKey);
        command.Parameters.AddWithValue("fingerprint", NpgsqlDbType.Text, fingerprint);
        command.Parameters.AddWithValue("targetId", NpgsqlDbType.Bigint, (object?)targetId ?? DBNull.Value);
        command.ExecuteNonQuery();
    }

    private static void ApplyState(
        NpgsqlConnection connection,
        NpgsqlTransaction transaction,
        LegacyCounters counters,
        string telemetryJson)
    {
        using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = """
            UPDATE "State"
            SET "TotalPumpRuns" = @pump,
                "TotalPirDetections" = @pir,
                "TotalRainEvents" = @rain,
                "TotalFireAlerts" = @fire,
                "LatestTelemetryJson" = @telemetry
            WHERE "Id" = 1;
            """;
        command.Parameters.AddWithValue("pump", NpgsqlDbType.Integer, counters.TotalPumpRuns);
        command.Parameters.AddWithValue("pir", NpgsqlDbType.Integer, counters.TotalPirDetections);
        command.Parameters.AddWithValue("rain", NpgsqlDbType.Integer, counters.TotalRainEvents);
        command.Parameters.AddWithValue("fire", NpgsqlDbType.Integer, counters.TotalFireAlerts);
        command.Parameters.AddWithValue("telemetry", NpgsqlDbType.Jsonb, telemetryJson);
        if (command.ExecuteNonQuery() != 1)
            throw new InvalidOperationException("Repository State row is missing; refusing a partial migration.");
    }

    private static (long Missing, long Mismatched) VerifyReadings(
        NpgsqlConnection connection,
        NpgsqlTransaction transaction,
        IReadOnlyList<LegacyReading> readings,
        Dictionary<long, long> targetIds)
    {
        if (readings.Count == 0) return (0, 0);

        using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = """
            SELECT "Id", "Timestamp", "Temp", "Hum", "Soil", "Flame", "FireAlert", "Rain", "PumpOn"
            FROM "Readings" WHERE "Id" = ANY(@ids);
            """;
        command.Parameters.AddWithValue("ids", NpgsqlDbType.Array | NpgsqlDbType.Bigint, targetIds.Values.ToArray());

        var rows = new Dictionary<long, (DateTime Timestamp, double Temp, double Hum, int Soil, int Flame, bool FireAlert, bool Rain, bool PumpOn)>();
        using (var reader = command.ExecuteReader())
        {
            while (reader.Read())
            {
                var id = reader.GetInt64(0);
                rows[id] = (
                    reader.GetDateTime(1).ToUniversalTime(),
                    reader.GetDouble(2),
                    reader.GetDouble(3),
                    reader.GetInt32(4),
                    reader.GetInt32(5),
                    reader.GetBoolean(6),
                    reader.GetBoolean(7),
                    reader.GetBoolean(8));
            }
        }

        long missing = 0, mismatched = 0;
        foreach (var source in readings)
        {
            if (!targetIds.TryGetValue(source.SourceId, out var targetId) || !rows.TryGetValue(targetId, out var row))
            {
                missing++;
                continue;
            }

            var matches = row.Timestamp == source.TimestampUtc &&
                          row.Temp == source.Temp &&
                          row.Hum == source.Hum &&
                          row.Soil == source.Soil &&
                          row.Flame == source.Flame &&
                          row.FireAlert == source.FireAlert &&
                          row.Rain == source.Rain &&
                          row.PumpOn == source.PumpOn;
            if (!matches) mismatched++;
        }

        return (missing, mismatched);
    }

    private static (long Missing, long Mismatched) VerifyLogs(
        NpgsqlConnection connection,
        NpgsqlTransaction transaction,
        IReadOnlyList<LegacyLog> logs,
        Dictionary<long, long> targetIds)
    {
        if (logs.Count == 0) return (0, 0);

        using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = """
            SELECT "Id", "Timestamp", "Category", "Source", "Message"
            FROM "Logs" WHERE "Id" = ANY(@ids);
            """;
        command.Parameters.AddWithValue("ids", NpgsqlDbType.Array | NpgsqlDbType.Bigint, targetIds.Values.ToArray());

        var rows = new Dictionary<long, (DateTime Timestamp, string Category, string Source, string Message)>();
        using (var reader = command.ExecuteReader())
        {
            while (reader.Read())
                rows[reader.GetInt64(0)] = (
                    reader.GetDateTime(1).ToUniversalTime(),
                    reader.GetString(2),
                    reader.GetString(3),
                    reader.GetString(4));
        }

        long missing = 0, mismatched = 0;
        foreach (var source in logs)
        {
            if (!targetIds.TryGetValue(source.SourceId, out var targetId) || !rows.TryGetValue(targetId, out var row))
            {
                missing++;
                continue;
            }

            if (row.Timestamp != source.TimestampUtc ||
                row.Category != source.Category ||
                row.Source != source.Source ||
                row.Message != source.Message)
                mismatched++;
        }

        return (missing, mismatched);
    }

    private static (long Readings, long Logs, long DuplicateReadingIds, long DuplicateLogIds) ReadCounts(
        NpgsqlConnection connection,
        NpgsqlTransaction transaction)
    {
        using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = """
            SELECT
              (SELECT count(*) FROM "Readings"),
              (SELECT count(*) FROM "Logs"),
              (SELECT count(*) FROM (SELECT "Id" FROM "Readings" GROUP BY "Id" HAVING count(*) > 1) r),
              (SELECT count(*) FROM (SELECT "Id" FROM "Logs" GROUP BY "Id" HAVING count(*) > 1) l);
            """;
        using var reader = command.ExecuteReader();
        reader.Read();
        return (reader.GetInt64(0), reader.GetInt64(1), reader.GetInt64(2), reader.GetInt64(3));
    }

    private static LegacyCounters ReadCounters(NpgsqlConnection connection, NpgsqlTransaction transaction)
    {
        using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = """
            SELECT "TotalPumpRuns", "TotalPirDetections", "TotalRainEvents", "TotalFireAlerts"
            FROM "State" WHERE "Id" = 1;
            """;
        using var reader = command.ExecuteReader();
        if (!reader.Read())
            throw new InvalidOperationException("Repository State row is missing.");
        return new LegacyCounters(reader.GetInt32(0), reader.GetInt32(1), reader.GetInt32(2), reader.GetInt32(3));
    }

    private static string ReadLatestTelemetryJson(NpgsqlConnection connection, NpgsqlTransaction transaction)
    {
        using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = "SELECT \"LatestTelemetryJson\"::text FROM \"State\" WHERE \"Id\" = 1;";
        var value = command.ExecuteScalar();
        return value is null or DBNull ? "{}" : Convert.ToString(value, CultureInfo.InvariantCulture) ?? "{}";
    }

    private static bool HasMeaningfulTelemetry(string json)
    {
        if (string.IsNullOrWhiteSpace(json)) return false;
        try
        {
            using var doc = JsonDocument.Parse(json);
            return doc.RootElement.ValueKind == JsonValueKind.Object && doc.RootElement.EnumerateObject().Any();
        }
        catch (JsonException)
        {
            return true;
        }
    }

    private static T? ExecuteScalar<T>(NpgsqlConnection connection, string sql)
    {
        using var command = connection.CreateCommand();
        command.CommandText = sql;
        var value = command.ExecuteScalar();
        return value is null or DBNull ? default : (T)Convert.ChangeType(value, typeof(T), CultureInfo.InvariantCulture);
    }

    private static void WriteJsonReport(string path, MigrationReport report)
    {
        var directory = Path.GetDirectoryName(Path.GetFullPath(path));
        if (!string.IsNullOrWhiteSpace(directory)) Directory.CreateDirectory(directory);
        var options = new JsonSerializerOptions
        {
            WriteIndented = true,
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        };
        File.WriteAllText(path, JsonSerializer.Serialize(report, options));
    }

    private static string LedgerKey(string kind, string sourceKey) => kind + "\u001f" + sourceKey;

    private static string Key(long sourceId) => sourceId.ToString(CultureInfo.InvariantCulture);

    private static DateTime TruncateUtc(DateTime value)
    {
        var utc = value.Kind == DateTimeKind.Utc ? value : value.ToUniversalTime();
        return new DateTime(utc.Ticks - utc.Ticks % 10, DateTimeKind.Utc);
    }

    public static string Sha256(byte[] bytes) => Convert.ToHexString(SHA256.HashData(bytes)).ToLowerInvariant();

    private static string Sanitize(NpgsqlConnectionStringBuilder builder) =>
        $"Host={builder.Host};Port={builder.Port};Database={builder.Database};Username={builder.Username}";

    public static string ToText(MigrationReport report)
    {
        var lines = new List<string>
        {
            "=== DB-003 legacy JSON -> PostgreSQL migration ===",
            $"Tool: {report.Tool} {report.ToolVersion}",
            $"Source: {report.SourcePath} ({report.SourceBytes} bytes)",
            $"Source SHA256: {report.SourceSha256}",
            $"Backup: {report.BackupPath ?? "(none)"}",
            $"Backup SHA256: {report.BackupSha256 ?? "(none)"}",
            $"Backup verified: {report.BackupVerified}",
            $"Target: {report.Connection}  PostgreSQL {report.PostgreSqlVersion ?? "(dry run)"}",
            "",
            "-- Parsing/filtering/deduplication --",
            $"Readings: raw={report.Parsing.RawReadings}, valid={report.Parsing.ValidReadings}, rejected={report.Parsing.RejectedReadings}, duplicate-ids-removed={report.Parsing.DuplicateReadingsRemoved}",
            $"Logs:     raw={report.Parsing.RawLogs}, valid={report.Parsing.ValidLogs}, rejected={report.Parsing.RejectedLogs}, duplicate-ids-removed={report.Parsing.DuplicateLogsRemoved}"
        };

        foreach (var rejected in report.Parsing.Rejected)
            lines.Add($"  REJECTED {rejected.Kind} #{rejected.Ordinal}: {rejected.Reason} | {rejected.RawSnippet}");
        foreach (var duplicate in report.Parsing.Duplicates)
            lines.Add($"  DEDUPED {duplicate.Kind} id={duplicate.SourceId}: removed={duplicate.Removed} ({duplicate.Resolution})");

        lines.Add("");
        lines.Add("-- Import --");
        if (report.DryRun)
        {
            lines.Add("Dry run: no database writes were performed.");
        }
        else
        {
            lines.Add($"Readings: new={report.Import.NewReadings}, already-imported={report.Import.AlreadyImportedReadings}");
            lines.Add($"Logs:     new={report.Import.NewLogs}, already-imported={report.Import.AlreadyImportedLogs}");
            lines.Add($"State counters applied: {report.Import.StateApplied}; already applied: {report.Import.StateAlreadyApplied}");
            lines.Add($"Latest telemetry snapshot: {report.Import.LatestTelemetrySource}");
        }

        lines.Add("");
        lines.Add("-- Verification --");
        lines.Add($"Target readings={report.Target.ReadingCount}, logs={report.Target.LogCount}, duplicate-read-id-groups={report.Target.DuplicateReadingIds}, duplicate-log-id-groups={report.Target.DuplicateLogIds}");
        lines.Add($"Missing readings={report.Target.MissingReadings}, mismatched readings={report.Target.MismatchedReadings}");
        lines.Add($"Missing logs={report.Target.MissingLogs}, mismatched logs={report.Target.MismatchedLogs}");
        lines.Add($"Source counters: {Format(report.Counters.Source)}");
        lines.Add($"Target counters: {Format(report.Counters.Target)}  match={report.Counters.Match}");

        lines.Add("");
        lines.Add("-- Checks --");
        foreach (var (name, value) in report.Checks)
            lines.Add($"  [{(value ? "PASS" : "FAIL")}] {name}");
        foreach (var warning in report.Warnings)
            lines.Add($"  [WARN] {warning}");
        foreach (var error in report.Errors)
            lines.Add($"  [ERROR] {error}");
        lines.Add("");
        lines.Add($"RESULT: {(report.Passed ? "PASS" : "FAIL")} (exit {report.ExitCode})");
        return string.Join(Environment.NewLine, lines);
    }

    private static string Format(LegacyCounters? counters) => counters is null
        ? "(none)"
        : $"pump={counters.TotalPumpRuns}, pir={counters.TotalPirDetections}, rain={counters.TotalRainEvents}, fire={counters.TotalFireAlerts}";
}
