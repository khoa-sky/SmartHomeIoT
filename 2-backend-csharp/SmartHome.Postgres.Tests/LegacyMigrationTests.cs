using System.Text;
using System.Text.Json;
using Npgsql;
using SmartHome.Api.DTOs;
using SmartHome.LegacyMigration;
using Xunit;

namespace SmartHome.Postgres.Tests;

public sealed class LegacyMigrationTests
{
    private static string Fixture(string name) =>
        Path.Combine(AppContext.BaseDirectory, "Fixtures", name);

    [Fact]
    public void SyntheticFixtureFiltersGarbageAndDeduplicatesLegacyIds()
    {
        var parsed = LegacyJsonStoreParser.Parse(File.ReadAllBytes(Fixture("legacy-smarthome-store.synthetic.json")));

        Assert.Equal(16, parsed.RawReadings);
        Assert.Equal(7, parsed.Readings.Count);
        Assert.Equal(8, parsed.RejectedReadings);
        Assert.Equal(1, parsed.Duplicates.Where(x => x.Kind == "reading").Sum(x => x.Removed));

        Assert.Equal(14, parsed.RawLogs);
        Assert.Equal(6, parsed.Logs.Count);
        Assert.Equal(5, parsed.RejectedLogs);
        Assert.Equal(3, parsed.Duplicates.Where(x => x.Kind == "log").Sum(x => x.Removed));

        Assert.Equal(new LegacyCounters(7, 12, 3, 2), parsed.Counters);
        Assert.True(parsed.CountersPresent);

        var dedupedReading = Assert.Single(parsed.Readings, x => x.SourceId == 3);
        Assert.Equal(33.0, dedupedReading.Temp);
        Assert.Equal(new DateTime(2026, 12, 3, 8, 3, 0, DateTimeKind.Utc), dedupedReading.TimestampUtc);

        Assert.Equal("duplicate-new", Assert.Single(parsed.Logs, x => x.SourceId == 5).Message);
        Assert.Equal("duplicate-9-newest", Assert.Single(parsed.Logs, x => x.SourceId == 9).Message);

        // Numeric strings and boolean strings are accepted from older legacy writers.
        var coerced = Assert.Single(parsed.Readings, x => x.SourceId == 11);
        Assert.Equal(37, coerced.Soil);
        Assert.Equal(61, coerced.Hum);
        Assert.True(coerced.Rain);
        Assert.False(coerced.FireAlert);
        Assert.False(coerced.PumpOn);
        Assert.Equal(new DateTime(2026, 12, 3, 8, 6, 0, DateTimeKind.Utc), coerced.TimestampUtc);

        var reasons = parsed.Rejected.Select(x => x.Reason).ToList();
        Assert.Contains("invalid-id", reasons);
        Assert.Contains("invalid-timestamp", reasons);
        Assert.Contains("temp-missing-or-out-of-range", reasons);
        Assert.Contains("hum-missing-or-out-of-range", reasons);
        Assert.Contains("soil-missing-or-out-of-range", reasons);
        Assert.Contains("not-an-object", reasons);
        Assert.Contains("category-empty", reasons);
        Assert.Contains("message-empty", reasons);
        Assert.Equal(0, parsed.Rejected.Count(x => x.Kind == "reading" && x.Reason.Contains("flame", StringComparison.Ordinal)));
    }

    [Fact]
    public void AliasFixtureReadsSensorReadingsEventLogsNestedCountersAndLatestTelemetry()
    {
        var parsed = LegacyJsonStoreParser.Parse(File.ReadAllBytes(Fixture("legacy-smarthome-store.aliases.synthetic.json")));

        Assert.Equal(3, parsed.RawReadings);
        Assert.Equal(2, parsed.Readings.Count);
        Assert.Equal(1, parsed.RejectedReadings);
        Assert.Equal(2, parsed.RawLogs);
        Assert.Equal(2, parsed.Logs.Count);
        Assert.Equal(new LegacyCounters(1, 2, 3, 4), parsed.Counters);

        var first = Assert.Single(parsed.Readings, x => x.SourceId == 21);
        Assert.Equal(new DateTime(2026, 12, 3, 2, 0, 0, DateTimeKind.Utc), first.TimestampUtc);

        Assert.NotNull(parsed.LatestTelemetryJson);
        var telemetry = JsonSerializer.Deserialize<TelemetryDto>(parsed.LatestTelemetryJson!)!;
        Assert.Equal(28.8, telemetry.Temp);
        Assert.True(telemetry.Rain);
        Assert.Equal(165, telemetry.ServoAngle);
    }

    [Fact]
    public void InvalidJsonAndNonObjectRootAreRejected()
    {
        Assert.Throws<LegacyFormatException>(() => LegacyJsonStoreParser.Parse(Encoding.UTF8.GetBytes("{not-json")));
        Assert.Throws<LegacyFormatException>(() => LegacyJsonStoreParser.Parse(Encoding.UTF8.GetBytes("[1,2,3]")));
        Assert.Throws<LegacyFormatException>(() => LegacyJsonStoreParser.Parse(Encoding.UTF8.GetBytes("{}")));
    }

    [Fact]
    public void SyntheticFixtureImportsIdempotentlyAndPreservesCounters()
    {
        using var connection = new NpgsqlConnection(TestDatabase.Connection);
        connection.Open();

        var backupDirectory = Path.Combine(Path.GetTempPath(), "smarthome-db003-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(backupDirectory);

        try
        {
            ResetLegacyState(connection);

            var options = new MigrationOptions
            {
                SourcePath = Fixture("legacy-smarthome-store.synthetic.json"),
                ConnectionString = TestDatabase.Connection,
                BackupDirectory = backupDirectory
            };

            var first = LegacyMigrationRunner.Run(options);
            Assert.True(first.Passed, LegacyMigrationRunner.ToText(first));
            Assert.True(first.BackupVerified);
            Assert.Equal(7, first.Import.NewReadings);
            Assert.Equal(6, first.Import.NewLogs);
            Assert.True(first.Import.StateApplied);
            Assert.True(first.Counters.Match);
            Assert.Equal(0, first.Target.MissingReadings + first.Target.MismatchedReadings);
            Assert.Equal(0, first.Target.MissingLogs + first.Target.MismatchedLogs);

            Assert.Equal(7L, Scalar(connection, "SELECT count(*) FROM \"Readings\""));
            Assert.Equal(6L, Scalar(connection, "SELECT count(*) FROM \"Logs\""));
            Assert.Equal(14L, Scalar(connection, "SELECT count(*) FROM \"LegacyMigrationLedger\""));
            Assert.Equal("7,12,3,2", ScalarText(connection,
                "SELECT \"TotalPumpRuns\" || ',' || \"TotalPirDetections\" || ',' || \"TotalRainEvents\" || ',' || \"TotalFireAlerts\" FROM \"State\" WHERE \"Id\" = 1"));

            // The persisted snapshot must keep all 15 telemetry contract field names.
            var telemetryJson = ScalarText(connection, "SELECT \"LatestTelemetryJson\"::text FROM \"State\" WHERE \"Id\" = 1");
            using (var telemetry = JsonDocument.Parse(telemetryJson))
            {
                var contractFields = new[]
                {
                    "temp", "hum", "soil", "flame", "fireAlert", "pir", "pirLocked", "rain",
                    "servoAngle", "servoMode", "lightOn", "redLedOn", "pumpOn", "pumpLocked", "pumpCount"
                };
                foreach (var field in contractFields)
                    Assert.True(telemetry.RootElement.TryGetProperty(field, out _), $"Missing telemetry field '{field}'.");
                Assert.Equal(29.9, telemetry.RootElement.GetProperty("temp").GetDouble());
                Assert.False(telemetry.RootElement.GetProperty("online").GetBoolean());
            }
            Assert.Equal(0L, Scalar(connection, "SELECT count(*) FROM (SELECT \"Id\" FROM \"Logs\" GROUP BY \"Id\" HAVING count(*) > 1) x"));
            Assert.Equal(0L, Scalar(connection, "SELECT count(*) FROM \"Logs\" WHERE \"Message\" IN ('duplicate-old','duplicate-9-oldest','duplicate-9-middle')"));
            Assert.Equal(1L, Scalar(connection, "SELECT count(*) FROM \"Logs\" WHERE \"Message\" = 'duplicate-new'"));
            Assert.Equal(1L, Scalar(connection, "SELECT count(*) FROM \"Logs\" WHERE \"Message\" = 'duplicate-9-newest'"));

            var second = LegacyMigrationRunner.Run(options);
            Assert.True(second.Passed, LegacyMigrationRunner.ToText(second));
            Assert.Equal(0, second.Import.NewReadings);
            Assert.Equal(0, second.Import.NewLogs);
            Assert.Equal(7, second.Import.AlreadyImportedReadings);
            Assert.Equal(6, second.Import.AlreadyImportedLogs);
            Assert.True(second.Import.StateAlreadyApplied);
            Assert.False(second.Import.StateApplied);
            Assert.True(second.Counters.Match);

            Assert.Equal(7L, Scalar(connection, "SELECT count(*) FROM \"Readings\""));
            Assert.Equal(6L, Scalar(connection, "SELECT count(*) FROM \"Logs\""));
            Assert.Equal("7,12,3,2", ScalarText(connection,
                "SELECT \"TotalPumpRuns\" || ',' || \"TotalPirDetections\" || ',' || \"TotalRainEvents\" || ',' || \"TotalFireAlerts\" FROM \"State\" WHERE \"Id\" = 1"));
        }
        finally
        {
            try
            {
                Execute(connection, "DROP TABLE IF EXISTS \"LegacyMigrationLedger\";");
                ResetLegacyState(connection);
            }
            finally
            {
                connection.Close();
                if (Directory.Exists(backupDirectory)) Directory.Delete(backupDirectory, recursive: true);
            }
        }
    }

    [Fact]
    public void IntegrityCheckFailureRollsBackTransactionAndCommitsNothing()
    {
        using var connection = new NpgsqlConnection(TestDatabase.Connection);
        connection.Open();

        var backupDirectory = Path.Combine(Path.GetTempPath(), "smarthome-db003-rb-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(backupDirectory);

        try
        {
            ResetLegacyState(connection);

            var options = new MigrationOptions
            {
                SourcePath = Fixture("legacy-smarthome-store.synthetic.json"),
                ConnectionString = TestDatabase.Connection,
                BackupDirectory = backupDirectory,
                BeforeVerificationHook = (conn, tx) =>
                {
                    using var cmd = conn.CreateCommand();
                    cmd.Transaction = tx;
                    cmd.CommandText = "UPDATE \"Readings\" SET \"Temp\" = 99.9 WHERE \"Id\" = (SELECT min(\"Id\") FROM \"Readings\");";
                    cmd.ExecuteNonQuery();
                }
            };

            var result = LegacyMigrationRunner.Run(options);

            Assert.False(result.Passed);
            Assert.Equal(1, result.ExitCode);
            Assert.False(result.Checks["no-missing-or-mismatched-readings"]);
            Assert.False(result.Checks["transaction-committed"]);
            Assert.Contains(result.Errors, e => e.Contains("transaction rolled back", StringComparison.OrdinalIgnoreCase));

            // Transaction must have rolled back completely: zero rows and zero counters committed.
            Assert.Equal(0L, Scalar(connection, "SELECT count(*) FROM \"Readings\""));
            Assert.Equal(0L, Scalar(connection, "SELECT count(*) FROM \"Logs\""));
            Assert.Equal(0L, Scalar(connection, "SELECT count(*) FROM \"LegacyMigrationLedger\""));
            Assert.Equal("0,0,0,0", ScalarText(connection,
                "SELECT \"TotalPumpRuns\" || ',' || \"TotalPirDetections\" || ',' || \"TotalRainEvents\" || ',' || \"TotalFireAlerts\" FROM \"State\" WHERE \"Id\" = 1"));
            Assert.Equal("{}", ScalarText(connection, "SELECT \"LatestTelemetryJson\"::text FROM \"State\" WHERE \"Id\" = 1"));
        }
        finally
        {
            try
            {
                Execute(connection, "DROP TABLE IF EXISTS \"LegacyMigrationLedger\";");
                ResetLegacyState(connection);
            }
            finally
            {
                connection.Close();
                if (Directory.Exists(backupDirectory)) Directory.Delete(backupDirectory, recursive: true);
            }
        }
    }

    [Fact]
    public void NonEmptyTargetDatabaseIsRefusedByDefaultWithoutOverwritingExistingState()
    {
        using var connection = new NpgsqlConnection(TestDatabase.Connection);
        connection.Open();

        var backupDirectory = Path.Combine(Path.GetTempPath(), "smarthome-db003-ne-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(backupDirectory);

        try
        {
            ResetLegacyState(connection);
            SeedPreExistingTargetData(connection);

            var options = new MigrationOptions
            {
                SourcePath = Fixture("legacy-smarthome-store.synthetic.json"),
                ConnectionString = TestDatabase.Connection,
                BackupDirectory = backupDirectory
            };

            var result = LegacyMigrationRunner.Run(options);

            Assert.False(result.Passed);
            Assert.Equal(1, result.ExitCode);
            Assert.False(result.Checks["target-empty-or-opted-in"]);
            Assert.False(result.Checks["transaction-committed"]);
            Assert.Contains(result.Errors, e => e.Contains("--allow-non-empty-target", StringComparison.Ordinal));

            // Existing rows, counters, and telemetry must remain untouched.
            Assert.Equal(1L, Scalar(connection, "SELECT count(*) FROM \"Readings\""));
            Assert.Equal(1L, Scalar(connection, "SELECT count(*) FROM \"Logs\""));
            Assert.Equal(0L, Scalar(connection, "SELECT count(*) FROM \"LegacyMigrationLedger\""));
            Assert.Equal("10,20,30,40", ScalarText(connection,
                "SELECT \"TotalPumpRuns\" || ',' || \"TotalPirDetections\" || ',' || \"TotalRainEvents\" || ',' || \"TotalFireAlerts\" FROM \"State\" WHERE \"Id\" = 1"));
            var telemetryJson = ScalarText(connection, "SELECT \"LatestTelemetryJson\"::text FROM \"State\" WHERE \"Id\" = 1");
            using var doc = JsonDocument.Parse(telemetryJson);
            Assert.Equal(25.5, doc.RootElement.GetProperty("temp").GetDouble());
        }
        finally
        {
            try
            {
                Execute(connection, "DROP TABLE IF EXISTS \"LegacyMigrationLedger\";");
                ResetLegacyState(connection);
            }
            finally
            {
                connection.Close();
                if (Directory.Exists(backupDirectory)) Directory.Delete(backupDirectory, recursive: true);
            }
        }
    }

    [Fact]
    public void NonEmptyTargetWithExplicitOptInPreservesExistingDataAndReRunsIdempotently()
    {
        using var connection = new NpgsqlConnection(TestDatabase.Connection);
        connection.Open();

        var backupDirectory = Path.Combine(Path.GetTempPath(), "smarthome-db003-optin-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(backupDirectory);

        try
        {
            ResetLegacyState(connection);
            SeedPreExistingTargetData(connection);

            var options = new MigrationOptions
            {
                SourcePath = Fixture("legacy-smarthome-store.synthetic.json"),
                ConnectionString = TestDatabase.Connection,
                BackupDirectory = backupDirectory,
                AllowNonEmptyTarget = true
            };

            var first = LegacyMigrationRunner.Run(options);
            Assert.True(first.Passed, LegacyMigrationRunner.ToText(first));
            Assert.Equal(0, first.ExitCode);
            Assert.True(first.Checks["target-empty-or-opted-in"]);
            Assert.True(first.Checks["counters-preserved-exactly"]);
            Assert.True(first.Checks["transaction-committed"]);
            Assert.Equal("preserved-existing-target-telemetry", first.Import.LatestTelemetrySource);

            // Existing rows + legacy rows, existing counters + legacy counters, existing telemetry preserved.
            Assert.Equal(8L, Scalar(connection, "SELECT count(*) FROM \"Readings\""));
            Assert.Equal(7L, Scalar(connection, "SELECT count(*) FROM \"Logs\""));
            Assert.Equal("17,32,33,42", ScalarText(connection,
                "SELECT \"TotalPumpRuns\" || ',' || \"TotalPirDetections\" || ',' || \"TotalRainEvents\" || ',' || \"TotalFireAlerts\" FROM \"State\" WHERE \"Id\" = 1"));
            var telemetryJson = ScalarText(connection, "SELECT \"LatestTelemetryJson\"::text FROM \"State\" WHERE \"Id\" = 1");
            using (var doc = JsonDocument.Parse(telemetryJson))
                Assert.Equal(25.5, doc.RootElement.GetProperty("temp").GetDouble());

            // Re-running the same source must remain idempotent with zero duplicates and zero double-counting.
            var second = LegacyMigrationRunner.Run(options);
            Assert.True(second.Passed, LegacyMigrationRunner.ToText(second));
            Assert.Equal(0, second.Import.NewReadings);
            Assert.Equal(0, second.Import.NewLogs);
            Assert.True(second.Import.StateAlreadyApplied);
            Assert.False(second.Import.StateApplied);
            Assert.Equal(8L, Scalar(connection, "SELECT count(*) FROM \"Readings\""));
            Assert.Equal(7L, Scalar(connection, "SELECT count(*) FROM \"Logs\""));
            Assert.Equal("17,32,33,42", ScalarText(connection,
                "SELECT \"TotalPumpRuns\" || ',' || \"TotalPirDetections\" || ',' || \"TotalRainEvents\" || ',' || \"TotalFireAlerts\" FROM \"State\" WHERE \"Id\" = 1"));
        }
        finally
        {
            try
            {
                Execute(connection, "DROP TABLE IF EXISTS \"LegacyMigrationLedger\";");
                ResetLegacyState(connection);
            }
            finally
            {
                connection.Close();
                if (Directory.Exists(backupDirectory)) Directory.Delete(backupDirectory, recursive: true);
            }
        }
    }

    private static void SeedPreExistingTargetData(NpgsqlConnection connection) => Execute(connection, """
        INSERT INTO "Readings" ("Timestamp", "Temp", "Hum", "Soil", "Flame", "FireAlert", "Rain", "PumpOn")
        VALUES ('2026-12-04T00:00:00Z', 25.5, 60.0, 50, 4095, false, false, false);
        INSERT INTO "Logs" ("Timestamp", "Category", "Source", "Message")
        VALUES ('2026-12-04T00:00:00Z', 'HE_THONG', 'EXISTING', 'Pre-existing live log');
        UPDATE "State"
        SET "TotalPumpRuns" = 10, "TotalPirDetections" = 20, "TotalRainEvents" = 30,
            "TotalFireAlerts" = 40, "LatestTelemetryJson" = '{"temp":25.5,"online":false}'::jsonb
        WHERE "Id" = 1;
        """);

    private static void ResetLegacyState(NpgsqlConnection connection) => Execute(connection, """
        TRUNCATE TABLE "Readings", "Logs" RESTART IDENTITY;
        UPDATE "State"
        SET "TotalPumpRuns" = 0, "TotalPirDetections" = 0, "TotalRainEvents" = 0,
            "TotalFireAlerts" = 0, "LatestTelemetryJson" = '{}'::jsonb
        WHERE "Id" = 1;
        DROP TABLE IF EXISTS "LegacyMigrationLedger";
        """);

    private static void Execute(NpgsqlConnection connection, string sql)
    {
        using var command = connection.CreateCommand();
        command.CommandText = sql;
        command.ExecuteNonQuery();
    }

    private static long Scalar(NpgsqlConnection connection, string sql)
    {
        using var command = connection.CreateCommand();
        command.CommandText = sql;
        return Convert.ToInt64(command.ExecuteScalar(), System.Globalization.CultureInfo.InvariantCulture);
    }

    private static string ScalarText(NpgsqlConnection connection, string sql)
    {
        using var command = connection.CreateCommand();
        command.CommandText = sql;
        return Convert.ToString(command.ExecuteScalar(), System.Globalization.CultureInfo.InvariantCulture) ?? "";
    }
}
