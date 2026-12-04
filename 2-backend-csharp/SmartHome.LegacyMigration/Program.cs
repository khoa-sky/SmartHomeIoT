using SmartHome.LegacyMigration;

return Cli.Run(args);

internal static class Cli
{
    private const string Usage = """
        SmartHome.LegacyMigration - DB-003 legacy JsonSmartHomeStore -> PostgreSQL importer

        Usage:
          dotnet run --project 2-backend-csharp/SmartHome.LegacyMigration -- \
            --source <legacy-store.json> [--connection <postgres-connection-string>] [options]

        Options:
          -s, --source <path>          Legacy JSON store (required).
          -c, --connection <string>    PostgreSQL connection string. Falls back to
                                       ConnectionStrings__SmartHome or SMARTHOME_POSTGRES_CONNECTION.
              --backup-dir <dir>       Directory for the pre-migration .bak file.
                                       Defaults to the source file's directory.
              --report-json <path>     Write a machine-readable migration report.
              --expected-database <db> Fail if the connection points at another database.
              --dry-run                Parse, filter and back up only; never write to PostgreSQL.
              --allow-remote-host      Permit a non-loopback database host (off by default).
              --allow-non-empty-target Permit importing into a database that already contains
                                       readings, logs, counters, or telemetry (off by default;
                                       adds legacy counters instead of overwriting them).
          -h, --help                   Show this help.

        Safety:
          * The source file is copied to <name>.pre-migration-<utc>.bak and hash-verified before parsing.
          * Postgres/template0/template1 targets, non-loopback hosts, and non-empty targets are refused by default.
          * Any failed integrity check rolls back the transaction before returning exit code 1.
          * Re-running the same file is idempotent: a ledger table tracks imported legacy IDs and counters.

        Exit codes: 0 = pass, 1 = integrity failure, 2 = usage, 3 = invalid legacy JSON, 4 = runtime/DB error.
        """;

    public static int Run(string[] args)
    {
        if (args.Length == 0 || args.Contains("--help") || args.Contains("-h"))
        {
            Console.WriteLine(Usage);
            return args.Length == 0 ? 2 : 0;
        }

        try
        {
            var options = Parse(args);
            var report = LegacyMigrationRunner.Run(options);
            Console.WriteLine(LegacyMigrationRunner.ToText(report));
            return report.ExitCode;
        }
        catch (CliException ex)
        {
            Console.Error.WriteLine($"error: {ex.Message}");
            Console.Error.WriteLine();
            Console.Error.WriteLine(Usage);
            return 2;
        }
    }

    private static MigrationOptions Parse(string[] args)
    {
        string? source = null;
        string? connection = null;
        string? backupDir = null;
        string? reportJson = null;
        string? expectedDatabase = null;
        var dryRun = false;
        var allowRemote = false;
        var allowNonEmpty = false;

        for (var i = 0; i < args.Length; i++)
        {
            var arg = args[i];
            string Next(string name)
            {
                if (i + 1 >= args.Length || args[i + 1].StartsWith("--", StringComparison.Ordinal))
                    throw new CliException($"{name} requires a value.");
                return args[++i];
            }

            switch (arg)
            {
                case "-s":
                case "--source":
                    source = Next(arg);
                    break;
                case "-c":
                case "--connection":
                    connection = Next(arg);
                    break;
                case "--backup-dir":
                    backupDir = Next(arg);
                    break;
                case "--report-json":
                    reportJson = Next(arg);
                    break;
                case "--expected-database":
                    expectedDatabase = Next(arg);
                    break;
                case "--dry-run":
                    dryRun = true;
                    break;
                case "--allow-remote-host":
                    allowRemote = true;
                    break;
                case "--allow-non-empty-target":
                    allowNonEmpty = true;
                    break;
                default:
                    throw new CliException($"Unknown argument '{arg}'.");
            }
        }

        if (string.IsNullOrWhiteSpace(source))
            throw new CliException("--source is required.");

        connection ??= Environment.GetEnvironmentVariable("ConnectionStrings__SmartHome")
                      ?? Environment.GetEnvironmentVariable("SMARTHOME_POSTGRES_CONNECTION");
        if (string.IsNullOrWhiteSpace(connection))
            throw new CliException("Provide --connection or set ConnectionStrings__SmartHome / SMARTHOME_POSTGRES_CONNECTION.");

        return new MigrationOptions
        {
            SourcePath = source,
            ConnectionString = connection,
            BackupDirectory = backupDir,
            ReportJsonPath = reportJson,
            DryRun = dryRun,
            AllowRemoteHost = allowRemote,
            AllowNonEmptyTarget = allowNonEmpty,
            ExpectedDatabase = expectedDatabase
        };
    }

    private sealed class CliException(string message) : Exception(message);
}
