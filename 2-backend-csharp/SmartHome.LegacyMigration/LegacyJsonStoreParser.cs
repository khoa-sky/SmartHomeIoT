using System.Globalization;
using System.Text;
using System.Text.Json;

namespace SmartHome.LegacyMigration;

/// <summary>
/// Reads the legacy <c>JsonSmartHomeStore</c> document (Readings/SensorReadings, Logs/EventLogs,
/// counters and optional latest telemetry), rejects malformed records and removes duplicate legacy IDs.
/// This type has no database dependency, so filtering and deduplication can be unit-tested in isolation.
/// </summary>
public static class LegacyJsonStoreParser
{
    public const double MinTemp = -40;
    public const double MaxTemp = 125;
    public const int MinSoil = 0;
    public const int MaxSoil = 100;
    public const int MinFlame = 0;
    public const int MaxFlame = 4095;
    public const int MaxCategoryLength = 200;
    public const int MaxSourceLength = 200;
    public const int MaxMessageLength = 4000;

    public static LegacyParseResult Parse(byte[] utf8Json, DateTime? utcNow = null)
    {
        var now = utcNow ?? DateTime.UtcNow;
        JsonDocument document;
        try
        {
            document = JsonDocument.Parse(utf8Json, new JsonDocumentOptions
            {
                AllowTrailingCommas = true,
                CommentHandling = JsonCommentHandling.Skip
            });
        }
        catch (JsonException ex)
        {
            throw new LegacyFormatException($"Legacy store is not valid JSON: {ex.Message}");
        }

        using (document)
        {
            var root = document.RootElement;
            if (root.ValueKind != JsonValueKind.Object)
                throw new LegacyFormatException("Legacy store root must be a JSON object.");

            var warnings = new List<string>();

            var readingsElement = ReadArray(root, warnings, "Readings", "SensorReadings");
            var logsElement = ReadArray(root, warnings, "Logs", "EventLogs");
            if (readingsElement is null && logsElement is null)
                throw new LegacyFormatException("Legacy store must contain a Readings/SensorReadings and/or Logs/EventLogs array.");

            var rejected = new List<RejectedRecord>();
            var readingCandidates = new List<LegacyReading>();
            var readingOrdinal = 0;
            var readingItems = readingsElement is { } readingsArray
                ? readingsArray.EnumerateArray().ToList()
                : new List<JsonElement>();
            foreach (var element in readingItems)
            {
                readingOrdinal++;
                var reasons = new List<string>();
                var reading = ParseReading(element, readingOrdinal, now, reasons);
                if (reading is null)
                    rejected.Add(new RejectedRecord("reading", readingOrdinal, string.Join("; ", reasons), Snippet(element)));
                else
                    readingCandidates.Add(reading);
            }

            var logCandidates = new List<LegacyLog>();
            var logOrdinal = 0;
            var logItems = logsElement is { } logsArray
                ? logsArray.EnumerateArray().ToList()
                : new List<JsonElement>();
            foreach (var element in logItems)
            {
                logOrdinal++;
                var reasons = new List<string>();
                var log = ParseLog(element, logOrdinal, now, reasons);
                if (log is null)
                    rejected.Add(new RejectedRecord("log", logOrdinal, string.Join("; ", reasons), Snippet(element)));
                else
                    logCandidates.Add(log);
            }

            var duplicateResolutions = new List<DuplicateResolution>();
            var readings = KeepLatestPerId(readingCandidates, duplicateResolutions, "reading");
            var logs = KeepLatestPerId(logCandidates, duplicateResolutions, "log");

            var (counters, countersPresent) = ReadCounters(root, warnings);
            var (latestTelemetry, latestTelemetryJson) = ReadLatestTelemetry(root, warnings);

            return new LegacyParseResult
            {
                RawReadings = readingOrdinal,
                RawLogs = logOrdinal,
                Readings = readings,
                Logs = logs,
                Rejected = rejected,
                Duplicates = duplicateResolutions,
                Counters = counters,
                CountersPresent = countersPresent,
                Warnings = warnings,
                LatestTelemetry = latestTelemetry,
                LatestTelemetryJson = latestTelemetryJson
            };
        }
    }

    private static JsonElement? ReadArray(JsonElement root, List<string> warnings, params string[] names)
    {
        var found = TryGetProperty(root, names, out var element);
        if (!found)
        {
            warnings.Add($"No {string.Join("/", names)} array found; treating it as empty.");
            return null;
        }

        if (element.ValueKind != JsonValueKind.Array)
            throw new LegacyFormatException($"{names[0]} must be a JSON array but was {element.ValueKind}.");
        return element;
    }

    private static LegacyReading? ParseReading(JsonElement element, int ordinal, DateTime now, List<string> reasons)
    {
        if (element.ValueKind != JsonValueKind.Object)
        {
            reasons.Add("not-an-object");
            return null;
        }

        long id = 0;
        if (!TryGetProperty(element, ["Id", "id"], out var idElement) || !TryReadLong(idElement, out id) || id <= 0)
            reasons.Add("invalid-id");

        DateTime timestamp = default;
        if (!TryGetProperty(element, ["Timestamp", "timestamp"], out var timestampElement) ||
            !TryReadTimestamp(timestampElement, now, out timestamp))
            reasons.Add("invalid-timestamp");

        double temp = 0;
        var tempOk = TryGetProperty(element, ["Temp", "temp"], out var tempElement) &&
                     TryReadDouble(tempElement, out temp) && temp is >= MinTemp and <= MaxTemp;
        if (!tempOk) reasons.Add("temp-missing-or-out-of-range");

        double hum = 0;
        var humOk = TryGetProperty(element, ["Hum", "hum"], out var humElement) &&
                    TryReadDouble(humElement, out hum) && hum is >= 0 and <= 100;
        if (!humOk) reasons.Add("hum-missing-or-out-of-range");

        int soil = 0;
        var soilOk = TryGetProperty(element, ["Soil", "soil"], out var soilElement) &&
                     TryReadInt(soilElement, out soil) && soil is >= MinSoil and <= MaxSoil;
        if (!soilOk) reasons.Add("soil-missing-or-out-of-range");

        int flame = 0;
        var flameOk = TryGetProperty(element, ["Flame", "flame"], out var flameElement) &&
                      TryReadInt(flameElement, out flame) && flame is >= MinFlame and <= MaxFlame;
        if (!flameOk) reasons.Add("flame-missing-or-out-of-range");

        var fireAlert = ReadOptionalBool(element, ["FireAlert", "fireAlert"], reasons, "fireAlert");
        var rain = ReadOptionalBool(element, ["Rain", "rain"], reasons, "rain");
        var pumpOn = ReadOptionalBool(element, ["PumpOn", "pumpOn"], reasons, "pumpOn");

        if (reasons.Count > 0)
            return null;

        return new LegacyReading(id, ordinal, timestamp, temp, hum, soil, flame, fireAlert, rain, pumpOn);
    }

    private static LegacyLog? ParseLog(JsonElement element, int ordinal, DateTime now, List<string> reasons)
    {
        if (element.ValueKind != JsonValueKind.Object)
        {
            reasons.Add("not-an-object");
            return null;
        }

        long id = 0;
        if (!TryGetProperty(element, ["Id", "id"], out var idElement) || !TryReadLong(idElement, out id) || id <= 0)
            reasons.Add("invalid-id");

        DateTime timestamp = default;
        if (!TryGetProperty(element, ["Timestamp", "timestamp"], out var timestampElement) ||
            !TryReadTimestamp(timestampElement, now, out timestamp))
            reasons.Add("invalid-timestamp");

        var category = ReadText(element, ["Category", "category"]);
        if (string.IsNullOrWhiteSpace(category))
            reasons.Add("category-empty");
        else if (category.Length > MaxCategoryLength || category.Contains('\0'))
            reasons.Add("category-invalid");

        var source = ReadText(element, ["Source", "source"]);
        if (string.IsNullOrWhiteSpace(source))
            reasons.Add("source-empty");
        else if (source.Length > MaxSourceLength || source.Contains('\0'))
            reasons.Add("source-invalid");

        var message = ReadText(element, ["Message", "message"]);
        if (string.IsNullOrWhiteSpace(message))
            reasons.Add("message-empty");
        else if (message.Length > MaxMessageLength || message.Contains('\0'))
            reasons.Add("message-invalid");

        if (reasons.Count > 0)
            return null;

        return new LegacyLog(id, ordinal, timestamp, category!, source!, message!);
    }

    /// <summary>
    /// Legacy log IDs must be unique. Duplicate IDs keep the newest timestamp (later source position wins ties).
    /// Readings get the same treatment so a corrupt file cannot silently collapse rows.
    /// </summary>
    private static List<T> KeepLatestPerId<T>(List<T> candidates, List<DuplicateResolution> resolutions, string kind)
        where T : notnull
    {
        var selected = new Dictionary<long, T>();
        var duplicateCounts = new Dictionary<long, int>();

        foreach (var item in candidates)
        {
            var id = item switch
            {
                LegacyReading reading => reading.SourceId,
                LegacyLog log => log.SourceId,
                _ => throw new InvalidOperationException("Unsupported legacy record type.")
            };
            var timestamp = item switch
            {
                LegacyReading reading => reading.TimestampUtc,
                LegacyLog log => log.TimestampUtc,
                _ => throw new InvalidOperationException("Unsupported legacy record type.")
            };
            var ordinal = item switch
            {
                LegacyReading reading => reading.SourceOrdinal,
                LegacyLog log => log.SourceOrdinal,
                _ => throw new InvalidOperationException("Unsupported legacy record type.")
            };

            if (!selected.TryGetValue(id, out var existing))
            {
                selected[id] = item;
                continue;
            }

            duplicateCounts[id] = duplicateCounts.GetValueOrDefault(id) + 1;
            var existingTimestamp = existing switch
            {
                LegacyReading reading => reading.TimestampUtc,
                LegacyLog log => log.TimestampUtc,
                _ => throw new InvalidOperationException("Unsupported legacy record type.")
            };
            var existingOrdinal = existing switch
            {
                LegacyReading reading => reading.SourceOrdinal,
                LegacyLog log => log.SourceOrdinal,
                _ => throw new InvalidOperationException("Unsupported legacy record type.")
            };

            if (timestamp > existingTimestamp || (timestamp == existingTimestamp && ordinal > existingOrdinal))
                selected[id] = item;
        }

        foreach (var (id, removed) in duplicateCounts.OrderBy(x => x.Key))
            resolutions.Add(new DuplicateResolution(kind, id, removed, "kept-newest-timestamp"));

        return selected.Values.OrderBy(x => x switch
        {
            LegacyReading reading => reading.SourceOrdinal,
            LegacyLog log => log.SourceOrdinal,
            _ => 0
        }).ToList();
    }

    private static (LegacyCounters Counters, bool Present) ReadCounters(JsonElement root, List<string> warnings)
    {
        JsonElement container = root;
        if (TryGetProperty(root, ["Counters", "State"], out var nested) && nested.ValueKind == JsonValueKind.Object)
            container = nested;

        var pump = ReadCounter(container, root, "TotalPumpRuns", warnings);
        var pir = ReadCounter(container, root, "TotalPirDetections", warnings);
        var rain = ReadCounter(container, root, "TotalRainEvents", warnings);
        var fire = ReadCounter(container, root, "TotalFireAlerts", warnings);

        bool present = HasProperty(container, "TotalPumpRuns") || HasProperty(root, "TotalPumpRuns");
        return (new LegacyCounters(pump, pir, rain, fire), present);
    }

    private static int ReadCounter(JsonElement container, JsonElement root, string name, List<string> warnings)
    {
        if (!TryGetProperty(container, [name], out var element) && !TryGetProperty(root, [name], out element))
        {
            warnings.Add($"Counter {name} is missing; using 0.");
            return 0;
        }

        if (!TryReadInt(element, out var value) || value < 0)
        {
            warnings.Add($"Counter {name} is invalid; using 0.");
            return 0;
        }

        return value;
    }

    private static (JsonElement? Element, string? Json) ReadLatestTelemetry(JsonElement root, List<string> warnings)
    {
        if (TryGetProperty(root, ["LatestTelemetry", "latestTelemetry"], out var element))
        {
            if (element.ValueKind == JsonValueKind.Object)
                return (element.Clone(), element.GetRawText());
            warnings.Add("LatestTelemetry is not an object; it will be derived from the newest valid reading.");
        }

        if (TryGetProperty(root, ["LatestTelemetryJson", "latestTelemetryJson"], out var jsonElement) &&
            jsonElement.ValueKind == JsonValueKind.String)
        {
            var json = jsonElement.GetString();
            if (string.IsNullOrWhiteSpace(json))
            {
                warnings.Add("LatestTelemetryJson is empty; it will be derived from the newest valid reading.");
                return (null, null);
            }

            try
            {
                using var parsed = JsonDocument.Parse(json);
                if (parsed.RootElement.ValueKind != JsonValueKind.Object)
                {
                    warnings.Add("LatestTelemetryJson is not an object; it will be derived from the newest valid reading.");
                    return (null, null);
                }
                return (parsed.RootElement.Clone(), json);
            }
            catch (JsonException)
            {
                warnings.Add("LatestTelemetryJson is not valid JSON; it will be derived from the newest valid reading.");
            }
        }

        return (null, null);
    }

    private static bool ReadOptionalBool(JsonElement element, string[] names, List<string> reasons, string field)
    {
        if (!TryGetProperty(element, names, out var property))
            return false;
        if (TryReadBool(property, out var value))
            return value;
        reasons.Add($"{field}-invalid");
        return false;
    }

    public static bool TryReadDouble(JsonElement element, out double value)
    {
        value = 0;
        if (element.ValueKind == JsonValueKind.Number && element.TryGetDouble(out value))
            return double.IsFinite(value);
        if (element.ValueKind == JsonValueKind.String &&
            double.TryParse(element.GetString(), NumberStyles.Float, CultureInfo.InvariantCulture, out value))
            return double.IsFinite(value);
        return false;
    }

    public static bool TryReadLong(JsonElement element, out long value)
    {
        value = 0;
        if (element.ValueKind == JsonValueKind.Number)
        {
            if (element.TryGetInt64(out value)) return true;
            if (element.TryGetDouble(out var asDouble) && asDouble == Math.Truncate(asDouble) && asDouble is >= long.MinValue and <= long.MaxValue)
            {
                value = (long)asDouble;
                return true;
            }
            return false;
        }
        return element.ValueKind == JsonValueKind.String &&
               long.TryParse(element.GetString(), NumberStyles.Integer, CultureInfo.InvariantCulture, out value);
    }

    public static bool TryReadInt(JsonElement element, out int value)
    {
        value = 0;
        if (!TryReadLong(element, out var asLong) || asLong is < int.MinValue or > int.MaxValue)
            return false;
        value = (int)asLong;
        return true;
    }

    public static bool TryReadBool(JsonElement element, out bool value)
    {
        value = false;
        if (element.ValueKind is JsonValueKind.True or JsonValueKind.False)
        {
            value = element.GetBoolean();
            return true;
        }

        if (element.ValueKind == JsonValueKind.Number && element.TryGetInt32(out var number) && number is 0 or 1)
        {
            value = number == 1;
            return true;
        }

        if (element.ValueKind == JsonValueKind.String)
        {
            var text = element.GetString();
            if (bool.TryParse(text, out value)) return true;
            if (text == "1") { value = true; return true; }
            if (text == "0") { value = false; return true; }
        }

        return false;
    }

    public static bool TryReadTimestamp(JsonElement element, DateTime utcNow, out DateTime value)
    {
        value = default;
        if (element.ValueKind != JsonValueKind.String)
            return false;

        var text = element.GetString();
        if (string.IsNullOrWhiteSpace(text))
            return false;

        if (!DateTime.TryParse(text, CultureInfo.InvariantCulture,
                DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal, out var parsed))
            return false;

        if (parsed.Year < 2000 || parsed > utcNow.AddDays(1))
            return false;

        // PostgreSQL timestamptz keeps microseconds; truncate so verification is exact after a round-trip.
        value = new DateTime(parsed.Ticks - parsed.Ticks % 10, DateTimeKind.Utc);
        return true;
    }

    private static string? ReadText(JsonElement element, string[] names) =>
        TryGetProperty(element, names, out var property) && property.ValueKind == JsonValueKind.String
            ? property.GetString()
            : null;

    private static bool HasProperty(JsonElement element, params string[] names) =>
        TryGetProperty(element, names, out _);

    public static bool TryGetProperty(JsonElement element, string[] names, out JsonElement value)
    {
        if (element.ValueKind == JsonValueKind.Object)
        {
            foreach (var property in element.EnumerateObject())
            {
                foreach (var name in names)
                {
                    if (string.Equals(property.Name, name, StringComparison.OrdinalIgnoreCase))
                    {
                        value = property.Value;
                        return true;
                    }
                }
            }
        }

        value = default;
        return false;
    }

    private static string Snippet(JsonElement element)
    {
        string raw;
        try
        {
            raw = element.GetRawText();
        }
        catch
        {
            raw = element.ValueKind.ToString();
        }

        raw = raw.Replace("\r", " ").Replace("\n", " ");
        return raw.Length <= 180 ? raw : raw[..180] + "...";
    }
}
