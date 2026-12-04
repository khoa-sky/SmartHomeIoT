using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using SmartHome.Api.Data;
using SmartHome.Api.DTOs;

namespace SmartHome.Postgres.Tests;

internal static class TestDatabase
{
    public static string Connection
    {
        get
        {
            var connection = Environment.GetEnvironmentVariable("SMARTHOME_POSTGRES_TEST_CONNECTION")
                ?? throw new InvalidOperationException("Set SMARTHOME_POSTGRES_TEST_CONNECTION to an isolated local test database.");
            var settings = new NpgsqlConnectionStringBuilder(connection);
            if (settings.Host is not ("localhost" or "127.0.0.1") || settings.Database != "smarthome_repository_tests")
                throw new InvalidOperationException("Tests only allow localhost database smarthome_repository_tests.");
            return connection;
        }
    }
    public static ServiceProvider Open()
    {
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Storage:Provider"] = "Postgres", ["ConnectionStrings:SmartHome"] = Connection
        }).Build();
        var services = new ServiceCollection().AddSmartHomeStorage(configuration).BuildServiceProvider();
        services.InitializeSmartHomeStorage();
        return services;
    }
    public static SmartHomeDbContext Context(IServiceProvider services) =>
        services.GetRequiredService<IDbContextFactory<SmartHomeDbContext>>().CreateDbContext();
}

internal static class Program
{
    public static int Main(string[] args)
    {
        using var services = TestDatabase.Open();
        var repository = services.GetRequiredService<SmartHomeRepository>();
        if (args is ["--probe-write"])
        {
            // Only TestDatabase.Connection's guarded, dedicated localhost database is allowed.
            using (var db = TestDatabase.Context(services))
            {
                db.Database.ExecuteSqlRaw("TRUNCATE TABLE \"Readings\", \"Logs\" RESTART IDENTITY");
                db.State.ExecuteUpdate(s => s
                    .SetProperty(x => x.TotalPumpRuns, 0).SetProperty(x => x.TotalPirDetections, 0)
                    .SetProperty(x => x.TotalRainEvents, 0).SetProperty(x => x.TotalFireAlerts, 0)
                    .SetProperty(x => x.LatestTelemetryJson, "{}"));
            }
            repository.TotalPumpRuns = 7;
            repository.TotalPirDetections = 8;
            repository.TotalRainEvents = 9;
            repository.TotalFireAlerts = 10;
            repository.AddLog("RESTART", "TEST", "process-before-restart");
            repository.AddReading(new TelemetryDto
            {
                Temp = 27.5, Hum = 71, Soil = 42, Flame = 12, FireAlert = true, Pir = true,
                PirLocked = true, Rain = true, ServoAngle = 165, ServoMode = "IN", LightOn = true,
                RedLedOn = true, PumpOn = true, PumpLocked = true, PumpCount = 4,
                Online = true, LastUpdated = new DateTime(2026, 12, 2, 10, 20, 30, DateTimeKind.Local)
            });
            Console.WriteLine(repository.GetLogs("RESTART").Single().Id);
            return 0;
        }
        if (args is ["--probe-read"])
        {
            if (repository.GetSummary() is not { TotalPumpRuns: 7, TotalPirDetections: 8, TotalRainEvents: 9, TotalFireAlerts: 10 }) return 1;
            var t = repository.LatestTelemetry;
            if (t.Temp != 27.5 || t.Hum != 71 || t.Soil != 42 || t.Flame != 12 || !t.FireAlert || !t.Pir || !t.PirLocked || !t.Rain ||
                t.ServoAngle != 165 || t.ServoMode != "IN" || !t.LightOn || !t.RedLedOn || !t.PumpOn || !t.PumpLocked || t.PumpCount != 4 ||
                t.Online || t.LastUpdated.Kind != DateTimeKind.Utc) return 2;
            var oldId = repository.GetLogs("RESTART").Single().Id;
            var oldReading = repository.GetReadings().Single();
            var log = repository.AddLog("RESTART", "TEST", "process-after-restart");
            if (log.Id <= oldId || oldReading.Temp != 27.5) return 3;
            repository.AddReading(t);
            var readings = repository.GetReadings();
            if (readings.Count != 2 || readings[^1].Id <= oldReading.Id) return 5;
            Console.WriteLine(oldId);
            return 0;
        }
        return 4;
    }
}
