# Graph Report - graphify-integration  (2026-12-05)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1337 nodes · 2599 edges · 91 communities (71 shown, 20 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 229 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `64c88c49`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 12
- Community 13
- Community 14
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33
- Community 34
- Community 35
- Community 36
- Community 37
- Community 38
- Community 39
- Community 40
- Community 41
- Community 42
- Community 43
- Community 44
- Community 45
- Community 46
- Community 47
- Community 48
- Community 49
- Community 50
- Community 51
- Community 52
- Community 53
- Community 54
- Community 55
- Community 56
- Community 57
- Community 58
- Community 59
- Community 60
- Community 61
- Community 62
- Community 63
- Community 64
- Community 66
- Community 67
- Community 68
- Community 69
- Community 71
- Community 72
- Community 73
- Community 74
- Community 75
- Community 77
- Community 78
- Community 79
- Community 80
- Community 81
- Community 82
- Community 83
- Community 84

## God Nodes (most connected - your core abstractions)
1. `App()` - 42 edges
2. `TelemetryDto` - 38 edges
3. `MigrationReport` - 35 edges
4. `MqttWorkerService` - 31 edges
5. `SmartHomeRepository` - 30 edges
6. `RepositoryFixture` - 28 edges
7. `SensorReading` - 27 edges
8. `LegacyMigrationRunner` - 26 edges
9. `EventLog` - 26 edges
10. `App()` - 26 edges

## Surprising Connections (you probably didn't know these)
- `Readings` --references--> `SensorReading`  [EXTRACTED]
  2-backend-csharp/SmartHome.Api/Data/SmartHomeDbContext.cs → 2-backend-csharp/SmartHome.Api/Data/Entities/SensorReading.cs
- `Logs` --references--> `EventLog`  [EXTRACTED]
  2-backend-csharp/SmartHome.Api/Data/SmartHomeDbContext.cs → 2-backend-csharp/SmartHome.Api/Data/Entities/EventLog.cs
- `@microsoft/signalr@^8.0.7` --declares--> `@microsoft/signalr`  [EXTRACTED]
  4-mobile-react-native/package.json → 3-frontend-react/package.json
- `DeviceController` --references--> `MqttWorkerService`  [EXTRACTED]
  2-backend-csharp/SmartHome.Api/Controllers/DeviceController.cs → 2-backend-csharp/SmartHome.Api/Services/MqttWorkerService.cs
- `RepositoryFixture` --references--> `MqttWorkerService`  [EXTRACTED]
  2-backend-csharp/SmartHome.Api.Tests/TestSupport.cs → 2-backend-csharp/SmartHome.Api/Services/MqttWorkerService.cs

## Import Cycles
- None detected.

## Communities (91 total, 20 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (87): App(), connectToBackend(), formatShortTime(), INITIAL_CONN_META, INITIAL_SUMMARY, INITIAL_TELEMETRY, NAV_TABS, styles (+79 more)

### Community 1 - "Community 1"
Cohesion: 0.08
Nodes (31): LegacyJsonStoreParser, ParsingReport, DuplicateLogsRemoved, DuplicateReadingsRemoved, Duplicates, RawLogs, RawReadings, Rejected (+23 more)

### Community 2 - "Community 2"
Cohesion: 0.09
Nodes (38): batDauBom(), BomState, BOM_CHAY, BOM_CHO, BOM_NGHI, capNhatBom(), capNhatDat(), capNhatDHT() (+30 more)

### Community 3 - "Community 3"
Cohesion: 0.12
Nodes (27): batDauBom(), BomState, BOM_CHAY, BOM_CHO, BOM_NGHI, capNhatBom(), capNhatDat(), capNhatDHT() (+19 more)

### Community 4 - "Community 4"
Cohesion: 0.10
Nodes (19): EventLog, Category, Id, Message, Source, Timestamp, JsonSmartHomeStore, DiskModel (+11 more)

### Community 5 - "Community 5"
Cohesion: 0.11
Nodes (4): SmartHome.Api.Controllers, SmartHome.Api.Security, SmartHome.Api.Services, SmartHome.Api.Tests

### Community 6 - "Community 6"
Cohesion: 0.28
Nodes (6): AnalyticsController, AnalyticsControllerTests, RepositoryFixture, Mqtt, Repository, RootPath

### Community 7 - "Community 7"
Cohesion: 0.16
Nodes (24): App(), handleCommand(), handleConfirmClearLogs(), handleLogin(), handleSelectNav(), loadInitialData(), showToast(), startHub() (+16 more)

### Community 8 - "Community 8"
Cohesion: 0.20
Nodes (3): DeviceController, DeviceControllerTests, TestJson

### Community 9 - "Community 9"
Cohesion: 0.14
Nodes (9): SmartHomeRepository, LatestTelemetry, TotalFireAlerts, TotalPirDetections, TotalPumpRuns, TotalRainEvents, TestDatabase, Connection (+1 more)

### Community 11 - "Community 11"
Cohesion: 0.09
Nodes (14): Microsoft.NET.Test.Sdk (17.14.2), xunit (2.9.3), xunit.runner.visualstudio (2.8.2), Microsoft.NET.Sdk, Microsoft.NET.Test.Sdk (17.14.1), xunit (2.9.3), xunit.runner.visualstudio (3.1.4), net10.0 (+6 more)

### Community 12 - "Community 12"
Cohesion: 0.12
Nodes (7): MqttWorkerService, BrokerHost, BrokerPort, CommandTopic, IsBrokerConnected, LastPacketReceived, TelemetryTopic

### Community 13 - "Community 13"
Cohesion: 0.09
Nodes (13): RepositoryState, Id, LatestTelemetryJson, TotalFireAlerts, TotalPirDetections, TotalPumpRuns, TotalRainEvents, SmartHomeDbContext (+5 more)

### Community 14 - "Community 14"
Cohesion: 0.13
Nodes (18): SettingsView, INITIAL_TELEMETRY, useSmartHomeHub(), API_BASE_URL, createHubConnection(), downloadCsvReport(), fetchDeviceStatus(), getExportCsvUrl() (+10 more)

### Community 15 - "Community 15"
Cohesion: 0.08
Nodes (23): MigrationReport, BackupPath, BackupSha256, BackupVerified, Checks, CompletedAtUtc, Connection, Counters (+15 more)

### Community 16 - "Community 16"
Cohesion: 0.20
Nodes (6): Program, SmartHome.Api.DTOs, SmartHome.Postgres.Tests, SmartHome.Api.Data, SmartHome.Api.Data.Entities, SmartHome.LegacyMigration

### Community 17 - "Community 17"
Cohesion: 0.13
Nodes (8): StorageRegistration, TestEnvironment, ApplicationName, ContentRootFileProvider, ContentRootPath, EnvironmentName, WebRootFileProvider, WebRootPath

### Community 18 - "Community 18"
Cohesion: 0.11
Nodes (18): TelemetryDto, FireAlert, Flame, Hum, LastUpdated, LightOn, Online, Pir (+10 more)

### Community 19 - "Community 19"
Cohesion: 0.10
Nodes (19): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, start_period, test, timeout (+11 more)

### Community 20 - "Community 20"
Cohesion: 0.10
Nodes (19): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, start_period, test, timeout (+11 more)

### Community 21 - "Community 21"
Cohesion: 0.19
Nodes (12): timeShortFormatter, ClotheslineAnimation, ClotheslineControlCard, GardenControlCard, IrrigationAnimation, LightingControlCard, SecurityControlCard, SmartToggle (+4 more)

### Community 22 - "Community 22"
Cohesion: 0.11
Nodes (19): environment, ASPNETCORE_ENVIRONMENT, ASPNETCORE_URLS, Auth__Audience, Auth__Issuer, Auth__OperatorPassword, Auth__OperatorUser, Auth__SigningKey (+11 more)

### Community 23 - "Community 23"
Cohesion: 0.12
Nodes (14): CommandDto, Cmd, Value, SummaryDto, AvgHum, AvgSoil, AvgTemp, EstimatedWaterMl (+6 more)

### Community 25 - "Community 25"
Cohesion: 0.16
Nodes (15): badgeState(), clickByText(), countLogRows(), evaluate(), LOGS, LOGS_PLUS_ONE, OUT, poll() (+7 more)

### Community 26 - "Community 26"
Cohesion: 0.15
Nodes (13): AnalyticsCard, formatShortTime(), METRIC_TABS, timeShortFormatter, ConnectionBadge(), formatTime(), getBadge(), timeFormatter (+5 more)

### Community 27 - "Community 27"
Cohesion: 0.26
Nodes (14): dateFormatter, getMqttBadge(), Header, SEARCHABLE_TARGETS, timeFormatter, compareEventLogsNewestFirst(), dedupeEventLogs(), DEFAULT_MAX_EVENT_LOGS (+6 more)

### Community 28 - "Community 28"
Cohesion: 0.26
Nodes (6): PostgresSmartHomeStore, LatestTelemetry, TotalFireAlerts, TotalPirDetections, TotalPumpRuns, TotalRainEvents

### Community 29 - "Community 29"
Cohesion: 0.17
Nodes (15): devDependencies, autoprefixer@^10.4.20, postcss@^8.4.49, tailwindcss@^3.4.15, @types/react@^18.3.12, @types/react-dom@^18.3.1, name, private (+7 more)

### Community 30 - "Community 30"
Cohesion: 0.31
Nodes (14): clampPercent(), FlameRainCard, getHumStatus(), getSoilInfo(), getTempStatus(), HumCard, integer, isNumber() (+6 more)

### Community 31 - "Community 31"
Cohesion: 0.13
Nodes (14): body, content, type, headers, Content-Type, $kind, method, name (+6 more)

### Community 32 - "Community 32"
Cohesion: 0.13
Nodes (14): body, content, type, headers, Content-Type, $kind, method, name (+6 more)

### Community 33 - "Community 33"
Cohesion: 0.13
Nodes (14): body, content, type, headers, Content-Type, $kind, method, name (+6 more)

### Community 34 - "Community 34"
Cohesion: 0.13
Nodes (8): cp, evidence, fs, lifecycle, net, { once }, path, root

### Community 35 - "Community 35"
Cohesion: 0.16
Nodes (10): SensorReading, FireAlert, Flame, Hum, Id, PumpOn, Rain, Soil (+2 more)

### Community 37 - "Community 37"
Cohesion: 0.15
Nodes (12): package, expo, android, assetBundlePatterns, ios, name, orientation, plugins (+4 more)

### Community 38 - "Community 38"
Cohesion: 0.19
Nodes (12): dependencies, expo@^58.0.26, expo-status-bar@~58.0.5, react@19.3.0, react-native@0.88.1, react, main, name (+4 more)

### Community 39 - "Community 39"
Cohesion: 0.15
Nodes (12): $kind, method, name, order, queryParams, key, value, scripts (+4 more)

### Community 40 - "Community 40"
Cohesion: 0.15
Nodes (12): $kind, method, name, order, queryParams, key, value, scripts (+4 more)

### Community 41 - "Community 41"
Cohesion: 0.15
Nodes (12): $kind, method, name, order, queryParams, key, value, scripts (+4 more)

### Community 42 - "Community 42"
Cohesion: 0.15
Nodes (12): $kind, method, name, order, queryParams, key, value, scripts (+4 more)

### Community 44 - "Community 44"
Cohesion: 0.30
Nodes (6): AnimatedNumber(), useAnimatedNumber(), CircularGauge, getRealDelta(), SensorOverviewGrid, SensorSummaryCard

### Community 45 - "Community 45"
Cohesion: 0.24
Nodes (3): SmartHomeAuth, AuthRuntime, LoginRequest

### Community 46 - "Community 46"
Cohesion: 0.18
Nodes (11): MigrationOptions, AllowNonEmptyTarget, AllowRemoteHost, BackupDirectory, BeforeVerificationHook, ConnectionString, DryRun, ExpectedDatabase (+3 more)

### Community 47 - "Community 47"
Cohesion: 0.33
Nodes (9): renderDay(), renderProject(), renderTask(), selectedDay(), setTab(), stepBadge(), syncCheckboxes(), updateCounters() (+1 more)

### Community 48 - "Community 48"
Cohesion: 0.20
Nodes (9): ASPNETCORE_ENVIRONMENT, applicationUrl, commandName, dotnetRunMessages, environmentVariables, launchBrowser, profiles, http (+1 more)

### Community 49 - "Community 49"
Cohesion: 0.20
Nodes (10): TargetReport, DuplicateLogIds, DuplicateReadingIds, LogCount, MismatchedLogs, MismatchedReadings, MissingLogs, MissingReadings (+2 more)

### Community 50 - "Community 50"
Cohesion: 0.40
Nodes (4): importSource(), loadEventDedup(), loadMobileApi(), loadServerUrl()

### Community 51 - "Community 51"
Cohesion: 0.20
Nodes (6): assert, fs, path, stateSandbox, test, vm

### Community 52 - "Community 52"
Cohesion: 0.20
Nodes (9): $kind, method, name, order, scripts, code, language, type (+1 more)

### Community 53 - "Community 53"
Cohesion: 0.20
Nodes (9): $kind, method, name, order, scripts, code, language, type (+1 more)

### Community 54 - "Community 54"
Cohesion: 0.20
Nodes (9): $kind, method, name, order, scripts, code, language, type (+1 more)

### Community 55 - "Community 55"
Cohesion: 0.20
Nodes (9): $kind, method, name, order, scripts, code, language, type (+1 more)

### Community 56 - "Community 56"
Cohesion: 0.20
Nodes (9): $kind, method, name, order, scripts, code, language, type (+1 more)

### Community 57 - "Community 57"
Cohesion: 0.20
Nodes (9): $kind, method, name, order, scripts, code, language, type (+1 more)

### Community 59 - "Community 59"
Cohesion: 0.22
Nodes (9): dependencies, lucide-react@^0.460.0, @microsoft/signalr@^8.0.7, react@^18.3.1, react-dom@^18.3.1, @microsoft/signalr, react, @microsoft/signalr@^8.0.7 (+1 more)

### Community 60 - "Community 60"
Cohesion: 0.22
Nodes (8): POSTGRES_DB, test, container_name, environment, healthcheck, ports, services, postgres

### Community 61 - "Community 61"
Cohesion: 0.32
Nodes (5): CountersReport, Match, Source, Target, LegacyCounters

### Community 62 - "Community 62"
Cohesion: 0.25
Nodes (8): ImportReport, AlreadyImportedLogs, AlreadyImportedReadings, LatestTelemetrySource, NewLogs, NewReadings, StateAlreadyApplied, StateApplied

### Community 63 - "Community 63"
Cohesion: 0.39
Nodes (7): AnalyticsView, dateTimeFormatter, formatDateTime(), formatTimeShort(), LOG_FILTER_TABS, MinimalAreaChart, timeShortFormatter

### Community 64 - "Community 64"
Cohesion: 0.25
Nodes (8): environment, image, restart, volumes, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, db

### Community 67 - "Community 67"
Cohesion: 0.29
Nodes (7): DOMAIN, web, depends_on, environment, ports, restart, volumes

### Community 68 - "Community 68"
Cohesion: 0.48
Nodes (5): checked(), count(), reconcile(), tasksForDay(), uniqueTasks()

### Community 69 - "Community 69"
Cohesion: 0.33
Nodes (6): ISmartHomeStore, LatestTelemetry, TotalFireAlerts, TotalPirDetections, TotalPumpRuns, TotalRainEvents

### Community 72 - "Community 72"
Cohesion: 0.33
Nodes (5): vite@^5.4.11, @vitejs/plugin-react@^4.3.3, backendProxy, vite, @vitejs/plugin-react

### Community 73 - "Community 73"
Cohesion: 0.33
Nodes (6): scripts, android, ios, start, test, web

### Community 74 - "Community 74"
Cohesion: 0.33
Nodes (5): services, volumes, caddy_config, caddy_data, postgres_data

### Community 75 - "Community 75"
Cohesion: 0.33
Nodes (5): $kind, name, variables, key, value

### Community 77 - "Community 77"
Cohesion: 0.40
Nodes (5): scripts, build, dev, preview, test

### Community 78 - "Community 78"
Cohesion: 0.40
Nodes (5): depends_on, restart, condition, db, api

### Community 79 - "Community 79"
Cohesion: 0.40
Nodes (5): healthcheck, interval, retries, test, timeout

### Community 80 - "Community 80"
Cohesion: 0.67
Nodes (4): build, context, dockerfile, build

## Knowledge Gaps
- **183 isolated node(s):** `DuplicateLogsRemoved`, `DuplicateReadingsRemoved`, `Duplicates`, `RawLogs`, `RawReadings` (+178 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 582 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **20 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `MigrationReport` connect `Community 15` to `Community 1`, `Community 6`, `Community 10`, `Community 43`, `Community 16`, `Community 49`, `Community 58`, `Community 61`, `Community 62`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `TelemetryDto` (e.g. with `AnalyticsControllerTests.GetHistory_DefaultLimitReturnsAtMostFortyReadings()` and `AnalyticsControllerTests.GetHistory_LimitLargerThanStoredReadingsReturnsAllStoredReadings()`) actually correct?**
  _`TelemetryDto` has 9 INFERRED edges - model-reasoned connections that need verification._
- **What connects `DuplicateLogsRemoved`, `DuplicateReadingsRemoved`, `Duplicates` to the rest of the system?**
  _183 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05070958809276566 - nodes in this community are weakly interconnected._
- **Why does `MqttWorkerService` connect `Community 12` to `Community 1`, `Community 5`, `Community 6`, `Community 8`, `Community 17`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.07562008469449485 - nodes in this community are weakly interconnected._
- **Why does `TelemetryDto` connect `Community 18` to `Community 1`, `Community 4`, `Community 69`, `Community 6`, `Community 9`, `Community 10`, `Community 23`, `Community 28`, `Community 61`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._