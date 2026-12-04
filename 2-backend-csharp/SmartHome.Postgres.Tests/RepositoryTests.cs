using System.Diagnostics;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.FileProviders;
using SmartHome.Api.Data;
using SmartHome.Api.DTOs;
using Xunit;

namespace SmartHome.Postgres.Tests;

public sealed class RepositoryTests : IDisposable
{
    private readonly ServiceProvider _services;
    private readonly SmartHomeRepository _repository;
    public RepositoryTests()
    {
        _services = TestDatabase.Open();
        using var db = TestDatabase.Context(_services);
        db.Database.ExecuteSqlRaw("TRUNCATE TABLE \"Readings\", \"Logs\" RESTART IDENTITY");
        db.State.ExecuteUpdate(s => s
            .SetProperty(x => x.TotalPumpRuns, 0).SetProperty(x => x.TotalPirDetections, 0)
            .SetProperty(x => x.TotalRainEvents, 0).SetProperty(x => x.TotalFireAlerts, 0)
            .SetProperty(x => x.LatestTelemetryJson, "{}"));
        _repository = new SmartHomeRepository(_services.GetRequiredService<IDbContextFactory<SmartHomeDbContext>>());
    }
    public void Dispose() => _services.Dispose();

    [Fact]
    public void FreshMigrationHasNoSyntheticTelemetryAndCanRunAgain()
    {
        Assert.Empty(_repository.GetReadings());
        Assert.Empty(_repository.GetLogs());
        Assert.Equal(0, _repository.GetSummary().TotalPumpRuns);
        using var db = TestDatabase.Context(_services);
        Assert.Single(db.Database.GetAppliedMigrations());
        Assert.Empty(db.Database.GetPendingMigrations());
        db.Database.Migrate();
        Assert.Single(db.State);
    }

    [Fact]
    public void LogIdsRemainUniqueBeyondOld500ItemBoundaryAndAcrossRepositoryInstances()
    {
        var ids = Enumerable.Range(0, 505).Select(i => _repository.AddLog(i % 2 == 0 ? "PIR" : "DEN", "TEST", $"log-{i}").Id).ToArray();
        Assert.Equal(505, ids.Distinct().Count());
        Assert.True(ids.Zip(ids.Skip(1)).All(pair => pair.First < pair.Second));
        using var reopened = TestDatabase.Open();
        var next = reopened.GetRequiredService<SmartHomeRepository>().AddLog("PIR", "TEST", "after-reopen");
        Assert.True(next.Id > ids.Max());
        Assert.Equal(next.Id, _repository.GetLogs(limit: 1).Single().Id);
        var filtered = _repository.GetLogs("pir", 4);
        Assert.Equal(4, filtered.Count);
        Assert.All(filtered, log => Assert.Equal("PIR", log.Category));
        Assert.True(filtered.Zip(filtered.Skip(1)).All(pair => pair.First.Id > pair.Second.Id));
        using var db = TestDatabase.Context(_services);
        Assert.Equal(506, db.Logs.Count());
    }

    [Fact]
    public async Task IndependentFactoriesGenerateUniqueIdsUnderConcurrentWrites()
    {
        var results = await Task.WhenAll(Enumerable.Range(0, 4).Select(async worker => await Task.Run(() =>
        {
            using var services = TestDatabase.Open();
            var repository = services.GetRequiredService<SmartHomeRepository>();
            return Enumerable.Range(0, 20).Select(i => repository.AddLog("CONCURRENT", "TEST", $"{worker}:{i}").Id).ToArray();
        })));
        Assert.Equal(80, results.SelectMany(x => x).Distinct().Count());
        Assert.Equal(80, _repository.GetLogs(limit: 1000).Count);
    }

    [Fact]
    public void ReadingsAreUtcOrderedDetachedAndSummaryUsesLatest500()
    {
        for (var i = 0; i < 502; i++)
            _repository.AddReading(new TelemetryDto { Temp = i, Hum = 60, Soil = 40 });
        var readings = _repository.GetReadings(3);
        Assert.Equal(new double[] { 499, 500, 501 }, readings.Select(x => x.Temp));
        Assert.Equal(3, readings.Select(x => x.Id).Distinct().Count());
        Assert.All(readings, x => Assert.Equal(DateTimeKind.Utc, x.Timestamp.Kind));
        readings[0].Temp = -100;
        Assert.Equal(499, _repository.GetReadings(3)[0].Temp);
        var summary = _repository.GetSummary();
        Assert.Equal(2, summary.MinTemp);
        Assert.Equal(501, summary.MaxTemp);
        Assert.Equal(251.5, summary.AvgTemp);
        Assert.Empty(_repository.GetReadings(0));
        Assert.Empty(_repository.GetLogs(limit: -1));
    }

    [Fact]
    public void FailedLogRollsBackCountersAndRetryCommitsPendingIncrementOnce()
    {
        _repository.TotalPumpRuns++;
        _repository.TotalFireAlerts++;
        Assert.Throws<DbUpdateException>(() => _repository.AddLog(null!, "TEST", "force-not-null-failure"));
        using (var other = TestDatabase.Open())
        {
            var durable = other.GetRequiredService<SmartHomeRepository>();
            Assert.Empty(durable.GetLogs());
            Assert.Equal(0, durable.TotalPumpRuns);
            Assert.Equal(0, durable.TotalFireAlerts);
        }
        Assert.Equal(1, _repository.TotalPumpRuns);
        var log = _repository.AddLog("RETRY", "TEST", "committed");
        Assert.True(log.Id > 0);
        Assert.Equal(DateTimeKind.Utc, log.Timestamp.Kind);
        using var reopened = TestDatabase.Open();
        var summary = reopened.GetRequiredService<SmartHomeRepository>().GetSummary();
        Assert.Equal(1, summary.TotalPumpRuns);
        Assert.Equal(1, summary.TotalFireAlerts);
        Assert.Equal(65, summary.EstimatedWaterMl);
    }

    [Fact]
    public void CounterDeltasFromIndependentRepositoriesDoNotOverwriteEachOther()
    {
        using var other = TestDatabase.Open();
        var second = other.GetRequiredService<SmartHomeRepository>();
        _repository.TotalRainEvents++;
        second.TotalRainEvents++;
        _repository.AddLog("RAIN", "TEST", "first");
        second.AddLog("RAIN", "TEST", "second");
        Assert.Equal(2, _repository.GetSummary().TotalRainEvents);
        Assert.Equal(2, second.TotalRainEvents);
    }

    [Fact]
    public void FailedReadingRollsBackSnapshotAndCountersTogether()
    {
        _repository.AddReading(new TelemetryDto { Temp = 20 });
        _repository.TotalPirDetections++;
        using var db = TestDatabase.Context(_services);
        db.Database.ExecuteSqlRaw("ALTER TABLE \"Readings\" ADD CONSTRAINT \"TestRejectNegativeTemp\" CHECK (\"Temp\" >= 0)");
        try
        {
            Assert.Throws<DbUpdateException>(() => _repository.AddReading(new TelemetryDto { Temp = -1 }));
            using var reopened = TestDatabase.Open();
            var durable = reopened.GetRequiredService<SmartHomeRepository>();
            Assert.Equal(20, durable.LatestTelemetry.Temp);
            Assert.Equal(20, _repository.LatestTelemetry.Temp);
            Assert.Single(durable.GetReadings());
            Assert.Equal(0, durable.TotalPirDetections);
            _repository.AddReading(new TelemetryDto { Temp = 30 });
            Assert.Equal(1, durable.TotalPirDetections);
            Assert.Equal(2, durable.GetReadings().Count);
        }
        finally
        {
            db.Database.ExecuteSqlRaw("ALTER TABLE \"Readings\" DROP CONSTRAINT \"TestRejectNegativeTemp\"");
        }
    }

    [Fact]
    public void SeparateProcessesRestoreAllTelemetryCountersHistoryAndContinueIds()
    {
        var before = Probe("--probe-write");
        var after = Probe("--probe-read");
        Assert.Equal(before.Trim(), after.Trim());
        Assert.Equal(2, _repository.GetLogs("RESTART").Count);
    }
    private static string Probe(string mode)
    {
        using var process = Process.Start(new ProcessStartInfo("dotnet")
        {
            ArgumentList = { typeof(RepositoryTests).Assembly.Location, mode },
            RedirectStandardOutput = true, RedirectStandardError = true, UseShellExecute = false,
            CreateNoWindow = true
        })!;
        var output = process.StandardOutput.ReadToEnd();
        var error = process.StandardError.ReadToEnd();
        Assert.True(process.WaitForExit(30000), "Restart probe timed out");
        Assert.True(process.ExitCode == 0, $"Restart probe failed: {error} {output}");
        return output;
    }

    [Theory]
    [InlineData(null)]
    [InlineData("Sqlite")]
    public void ProviderMustBeExplicitAndRecognized(string? provider)
    {
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["Storage:Provider"] = provider }).Build();
        Assert.Throws<InvalidOperationException>(() => new ServiceCollection().AddSmartHomeStorage(configuration));
    }

    [Fact]
    public void MissingConnectionFailsAndUnavailableDatabaseDoesNotFallBackToJson()
    {
        var values = new Dictionary<string, string?> { ["Storage:Provider"] = "Postgres" };
        Assert.Throws<InvalidOperationException>(() => new ServiceCollection().AddSmartHomeStorage(new ConfigurationBuilder().AddInMemoryCollection(values).Build()));
        values["ConnectionStrings:SmartHome"] = "Host=127.0.0.1;Port=1;Database=smarthome_repository_tests;Username=test;Timeout=1";
        using var services = new ServiceCollection()
            .AddSingleton<IWebHostEnvironment>(new TestEnvironment(Path.Combine(Path.GetTempPath(), "smarthome-no-fallback-" + Guid.NewGuid().ToString("N"))))
            .AddSmartHomeStorage(new ConfigurationBuilder().AddInMemoryCollection(values).Build()).BuildServiceProvider();
        AssertDatabaseFailure(() => services.InitializeSmartHomeStorage());
        AssertDatabaseFailure(() => services.GetRequiredService<SmartHomeRepository>());
    }

    private static void AssertDatabaseFailure(Action action)
    {
        var error = Record.Exception(action);
        Assert.NotNull(error);
        // EF queries can wrap the connection error in InvalidOperationException.
        for (var cause = error; cause is not null; cause = cause.InnerException)
            if (cause is Npgsql.NpgsqlException) return;
        Assert.Fail($"Expected a PostgreSQL connection failure, received: {error}");
    }

    [Fact]
    public void JsonRollbackIsExplicitAndNewLogIdsRemainUniqueAfterReopen()
    {
        var root = Path.Combine(Path.GetTempPath(), "smarthome-json-test-" + Guid.NewGuid().ToString("N"));
        try
        {
            var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["Storage:Provider"] = "Json" }).Build();
            using (var services = new ServiceCollection().AddSingleton<IWebHostEnvironment>(new TestEnvironment(root))
                .AddSmartHomeStorage(configuration).BuildServiceProvider())
            {
                services.InitializeSmartHomeStorage();
                var repository = services.GetRequiredService<SmartHomeRepository>();
                var ids = Enumerable.Range(0, 510).Select(i => repository.AddLog("JSON", "TEST", i.ToString()).Id).ToArray();
                Assert.Equal(510, ids.Distinct().Count());
            }
            var reopened = new SmartHomeRepository(new TestEnvironment(root));
            var last = reopened.GetLogs(limit: 1).Single().Id;
            Assert.True(reopened.AddLog("JSON", "TEST", "reopened").Id > last);
        }
        finally
        {
            if (Directory.Exists(root)) Directory.Delete(root, true);
        }
    }
    private sealed class TestEnvironment(string root) : IWebHostEnvironment
    {
        public string ApplicationName { get; set; } = "PostgresTests";
        public string EnvironmentName { get; set; } = "Testing";
        public string ContentRootPath { get; set; } = root;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
        public string WebRootPath { get; set; } = root;
        public IFileProvider WebRootFileProvider { get; set; } = new NullFileProvider();
    }
}
