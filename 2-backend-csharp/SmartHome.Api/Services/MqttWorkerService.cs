using System.Net.Sockets;
using System.Net.Security;
using System.Security.Authentication;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.SignalR;
using SmartHome.Api.Data;
using SmartHome.Api.DTOs;
using SmartHome.Api.Hubs;

namespace SmartHome.Api.Services;

/// <summary>
/// Lớp 2 (Business / Service Layer): Dịch vụ chạy ngầm kết nối MQTT Broker (chuẩn MQTT 3.1.1),
/// nhận gói tin JSON từ Vietduino ESP32 / MQTTX, đẩy SignalR thời gian thực lên React và lưu lịch sử.
/// </summary>
public partial class MqttWorkerService : BackgroundService
{
    private readonly ILogger<MqttWorkerService> _logger;
    private readonly IConfiguration _config;
    private readonly SmartHomeRepository _repo;
    private readonly IHubContext<SmartHomeHub> _hub;

    private readonly PushWorker? _push;
    private TcpClient? _tcpClient;
    private Stream? _stream;
    private volatile Stream? _readyStream;
    private readonly SemaphoreSlim _writeLock = new(1, 1);

    private TelemetryDto? _prevState;
    private DateTime _lastDbSample = DateTime.MinValue;
    private DateTime _lastPacketReceived = DateTime.MinValue;

    public bool IsBrokerConnected => _readyStream != null;
    public DateTime LastPacketReceived => _lastPacketReceived;
    public string BrokerHost => _config["MqttSettings:Host"] ?? "broker.emqx.io";
    public int BrokerPort => int.TryParse(_config["MqttSettings:Port"], out var p) ? p : 1883;
    public string TelemetryTopic => _config["MqttSettings:TelemetryTopic"] ?? "smarthome/khoa2026/telemetry";
    public string CommandTopic => _config["MqttSettings:CommandTopic"] ?? "smarthome/khoa2026/command";

    public MqttWorkerService(
        ILogger<MqttWorkerService> logger,
        IConfiguration config,
        SmartHomeRepository repo,
        IHubContext<SmartHomeHub> hub, PushWorker? push = null)
    {
        _logger = logger;
        _config = config;
        _repo = repo;
        _hub = hub;
        _push = push;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var host = _config["MqttSettings:Host"] ?? "broker.emqx.io";
        var port = int.TryParse(_config["MqttSettings:Port"], out var p) ? p : 1883;
        var telemetryTopic = _config["MqttSettings:TelemetryTopic"] ?? "smarthome/khoa2026/telemetry";

        _logger.LogInformation("[MQTT Service] Khoi dong ket noi toi {Host}:{Port} | Topic: {Topic}", host, port, telemetryTopic);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await ConnectMqttAsync(host, port, telemetryTopic, stoppingToken);
                await ReadMqttLoopAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogWarning("[MQTT Service] Mat ket noi MQTT ({Message}). Thu ket noi lai sau 4 giay...", ex.Message);
            }
            finally
            {
                CleanupConnection();
            }
            if (!stoppingToken.IsCancellationRequested && _repo.LatestTelemetry.Online)
            {
                _repo.LatestTelemetry.Online = false;
                try
                {
                    await _hub.Clients.All.SendAsync("ReceiveTelemetry", _repo.LatestTelemetry, stoppingToken);
                }
                catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
                {
                    _logger.LogWarning(ex, "Unable to broadcast MQTT disconnect.");
                }
            }

            await Task.Delay(4000, stoppingToken);
        }
    }

    private async Task ConnectMqttAsync(string host, int port, string subscribeTopic, CancellationToken ct)
    {
        _tcpClient = new TcpClient();
        await _tcpClient.ConnectAsync(host, port, ct);
        _stream = _tcpClient.GetStream();
        if (_config.GetValue<bool>("MqttSettings:UseTls"))
        {
            var tls = new SslStream(_stream, leaveInnerStreamOpen: false);
            await tls.AuthenticateAsClientAsync(new SslClientAuthenticationOptions
            {
                TargetHost = host,
                EnabledSslProtocols = SslProtocols.Tls12 | SslProtocols.Tls13
            }, ct);
            _stream = tls;
        }

        string clientId = $"SmartHomeCSharp-{Guid.NewGuid().ToString("N")[..8]}";
        byte[] idBytes = Encoding.UTF8.GetBytes(clientId);
        string? username = _config["MqttSettings:Username"];
        string? password = _config["MqttSettings:Password"];
        if (string.IsNullOrWhiteSpace(username) != string.IsNullOrWhiteSpace(password))
            throw new InvalidOperationException("MQTT username and password must be configured together.");
        byte[] userBytes = Encoding.UTF8.GetBytes(username ?? "");
        byte[] passwordBytes = Encoding.UTF8.GetBytes(password ?? "");
        bool credentials = !string.IsNullOrWhiteSpace(username);
        int remLen = 10 + 2 + idBytes.Length + (credentials ? 4 + userBytes.Length + passwordBytes.Length : 0);

        using var ms = new MemoryStream();
        ms.WriteByte(0x10); // CONNECT
        WriteVariableLength(ms, remLen);
        ms.Write(new byte[] { 0x00, 0x04, (byte)'M', (byte)'Q', (byte)'T', (byte)'T', 0x04, credentials ? (byte)0xC2 : (byte)0x02, 0x00, 30 });
        ms.WriteByte((byte)((idBytes.Length >> 8) & 0xFF));
        ms.WriteByte((byte)(idBytes.Length & 0xFF));
        ms.Write(idBytes);
        if (credentials)
        {
            WriteMqttString(ms, userBytes);
            WriteMqttString(ms, passwordBytes);
        }

        await _stream.WriteAsync(ms.ToArray(), ct);
        await _stream.FlushAsync(ct);

        byte[] connAck = new byte[4];
        await _stream.ReadExactlyAsync(connAck, ct);
        if (connAck[0] != 0x20 || connAck[1] != 0x02 || connAck[3] != 0x00)
            throw new Exception("MQTT CONNACK failed");

        // SUBSCRIBE vao kenh telemetry
        byte[] topicBytes = Encoding.UTF8.GetBytes(subscribeTopic);
        using var subMs = new MemoryStream();
        subMs.WriteByte(0x82); // SUBSCRIBE
        var extra = NetworkDevice == null ? null : Encoding.ASCII.GetBytes(NetworkTopic("response"));
        WriteVariableLength(subMs, 5 + topicBytes.Length + (extra == null ? 0 : extra.Length+3));
        subMs.Write(new byte[] { 0x00, 0x01 });
        subMs.WriteByte((byte)((topicBytes.Length >> 8) & 0xFF));
        subMs.WriteByte((byte)(topicBytes.Length & 0xFF));
        subMs.Write(topicBytes);
        subMs.WriteByte(0x00); // QoS 0
        if(extra != null){
            subMs.WriteByte(0);
            subMs.WriteByte((byte)extra.Length);
            subMs.Write(extra);
            subMs.WriteByte(0);
        }

        await _stream.WriteAsync(subMs.ToArray(), ct);
        await _stream.FlushAsync(ct);
    }

    private async Task ReadMqttLoopAsync(CancellationToken ct)
    {
        var lastPing = DateTime.UtcNow;
        byte[] first = new byte[1];
        Task<int>? pendingRead = null;

        while (!ct.IsCancellationRequested && _tcpClient?.Connected == true && _stream != null)
        {
            // Keep a single ReadAsync bound only to the shutdown token.
            // Cancelling SslStream.ReadAsync with a short poll token aborts the TLS stream in .NET.
            pendingRead ??= _stream.ReadAsync(first, 0, 1, ct);

            var delayTask = Task.Delay(250, ct);
            var completed = await Task.WhenAny(pendingRead, delayTask);

            if (completed == pendingRead)
            {
                int count = await pendingRead;
                pendingRead = null;
                if (count == 0) throw new EndOfStreamException("MQTT broker closed the connection.");
                int type = first[0];

                int mult = 1, remLen = 0;
                byte enc;
                do
                {
                    byte[] lengthByte = new byte[1];
                    await _stream.ReadExactlyAsync(lengthByte, ct);
                    enc = lengthByte[0];
                    remLen += (enc & 127) * mult;
                    mult *= 128;
                } while ((enc & 128) != 0);

                if (remLen > 65536) throw new InvalidDataException("MQTT packet exceeds 64 KiB.");

                byte[] payloadBuf = new byte[remLen];
                if (remLen > 0)
                {
                    await _stream.ReadExactlyAsync(payloadBuf, ct);
                }
                if (type == 0x90) // SUBACK for the single QoS 0 subscription
                {
                    if (remLen != (NetworkDevice == null ? 3 : 4) || payloadBuf[0] != 0 || payloadBuf[1] != 1 || payloadBuf[2] != 0)
                        throw new IOException("MQTT telemetry subscription was not acknowledged.");
                    if (remLen == 4 && payloadBuf[3] != 0)
                        _logger.LogWarning("Network response subscription denied");
                    _readyStream = _stream;
                    _logger.LogInformation("[MQTT OK] Subscribed to {Topic}", TelemetryTopic);
                }
                int totalRead = remLen;

                // Kiem tra goi PUBLISH (0x30..0x3F)
                if ((type & 0xF0) == 0x30 && totalRead >= 2)
                {
                    int topicLen = (payloadBuf[0] << 8) | payloadBuf[1];
                    int offset = 2 + topicLen;
                    int qos = (type >> 1) & 0x03;
                    if (qos > 0) offset += 2;

                    if (offset < totalRead)
                    {
                        string json = Encoding.UTF8.GetString(payloadBuf, offset, totalRead - offset);
                        var topic = Encoding.UTF8.GetString(payloadBuf,2,topicLen);
                        if (topic == TelemetryTopic && (type & 1) == 0) await ProcessIncomingTelemetryAsync(json);
                        else if (NetworkDevice != null && type == 0x30 && topic == NetworkTopic("response"))
                            ReceiveNetwork(json);
                    }
                }
            }
            else
            {
                // Kiem tra trang thai Online cua ESP32 (neu qua 6s khong co goi tin -> Offline)
                if (_repo.LatestTelemetry.Online && (DateTime.Now - _lastPacketReceived).TotalSeconds > 6)
                {
                    _repo.LatestTelemetry.Online = false;
                    await _hub.Clients.All.SendAsync("ReceiveTelemetry", _repo.LatestTelemetry, ct);
                }

                // Gui MQTT PINGREQ moi 20s giu ket noi
                if ((DateTime.UtcNow - lastPing).TotalSeconds >= 20)
                {
                    lastPing = DateTime.UtcNow;
                    await _writeLock.WaitAsync(ct);
                    try
                    {
                        await _stream.WriteAsync(new byte[] { 0xC0, 0x00 }, ct);
                        await _stream.FlushAsync(ct);
                    }
                    finally
                    {
                        _writeLock.Release();
                    }
                }
            }
        }
    }

    // Older clients can be read by the dashboard, but partial status frames must not
    // start or reset notification timers for a physical controller.
    private static readonly string[] SensorFields = ["temp","hum","soil","flame","fireAlert","pir",
        "pirLocked","rain","servoAngle","servoMode","lightOn","redLedOn","pumpOn","pumpLocked","pumpCount"];

    public static bool IsLiveSensorFrame(JsonElement packet)
    {
        if (packet.ValueKind != JsonValueKind.Object) return false;
        foreach (var field in SensorFields)
            if (!packet.TryGetProperty(field,out var value) || value.ValueKind == JsonValueKind.Null)
                return false;
        return packet.GetProperty("fireAlert").ValueKind is JsonValueKind.True or JsonValueKind.False;
    }

    public async Task ProcessIncomingTelemetryAsync(string json)
    {
        try
        {
            var data = JsonSerializer.Deserialize<TelemetryDto>(json, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });
            if (data == null) return;

            if (_push?.Enabled == true)
            {
                using var packet = JsonDocument.Parse(json);
                if (IsLiveSensorFrame(packet.RootElement)) _push.Observe(data.FireAlert);
            }
            _lastPacketReceived = DateTime.Now;
            data.Online = true;
            data.LastUpdated = DateTime.Now;

            bool valueChanged = _prevState == null
                || Math.Abs(_prevState.Temp - data.Temp) >= 0.1
                || Math.Abs(_prevState.Hum - data.Hum) >= 1.0
                || _prevState.Soil != data.Soil
                || _prevState.Flame != data.Flame
                || _prevState.FireAlert != data.FireAlert
                || _prevState.Rain != data.Rain
                || _prevState.PumpOn != data.PumpOn;

            await DetectAndLogEventsAsync(_prevState, data);
            _prevState = data;
            _repo.LatestTelemetry = data;

            // Luu mau bieu do ngay khi thong so thay doi hoac dinh ky moi 5 giay
            if (valueChanged || (DateTime.Now - _lastDbSample).TotalSeconds >= 5)
            {
                _lastDbSample = DateTime.Now;
                _repo.AddReading(data);
            }

            // Day ngay lap tuc len React Web & Mobile qua SignalR
            await _hub.Clients.All.SendAsync("ReceiveTelemetry", data);
            await _hub.Clients.All.SendAsync("ReceiveSummary", _repo.GetSummary());
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "[MQTT Service] Loi xu ly goi tin telemetry: {Message}", ex.Message);
        }
    }

    private async Task DetectAndLogEventsAsync(TelemetryDto? prev, TelemetryDto curr)
    {
        if (prev == null) return;

        // 1. Phat hien Bao chay
        if (!prev.FireAlert && curr.FireAlert)
        {
            _repo.TotalFireAlerts++;
            var log = _repo.AddLog("BAO_CHAY", "CAM_BIEN_LUA", $"KHẨN CẤP: Phát hiện LỬA (Chỉ số ADC: {curr.Flame} < 15) -> Kích hoạt Còi & 2 Đèn Đỏ!");
            await _hub.Clients.All.SendAsync("NewEventLog", log);
        }
        else if (prev.FireAlert && !curr.FireAlert)
        {
            var log = _repo.AddLog("BAO_CHAY", "CAM_BIEN_LUA", "Đám cháy đã được dập tắt -> Hệ thống trở lại trạng thái an toàn.");
            await _hub.Clients.All.SendAsync("NewEventLog", log);
        }

        // 2. Phat hien chuyen dong PIR
        if (!prev.Pir && curr.Pir)
        {
            _repo.TotalPirDetections++;
            string action = curr.PirLocked ? "(Đang khóa PIR - Đèn không tự bật)" : "-> Tự động bật sáng Đèn Trắng";
            var log = _repo.AddLog("PIR", "CAM_BIEN_PIR", $"Phát hiện chuyển động của người (PIR: CO) {action}");
            await _hub.Clients.All.SendAsync("NewEventLog", log);
        }

        // 3. Khoa / Mo PIR
        if (prev.PirLocked != curr.PirLocked)
        {
            var msg = curr.PirLocked
                ? "Đã KHÓA cảm biến chuyển động PIR (Chế độ Đi ngủ - Còi kêu Bíp dài)."
                : "Đã MỞ LẠI cảm biến chuyển động PIR tự động (Còi kêu 2 tiếng Bíp-Bíp).";
            var log = _repo.AddLog("PIR", "HE_THONG", msg);
            await _hub.Clients.All.SendAsync("NewEventLog", log);
        }

        // 4. Bat / Tat Den Trang
        if (prev.LightOn != curr.LightOn)
        {
            var msg = curr.LightOn ? "Đèn Trắng phòng khách (IO32) đã BẬT SÁNG." : "Đèn Trắng phòng khách (IO32) đã TẮT.";
            var log = _repo.AddLog("DEN", "HE_THONG", msg);
            await _hub.Clients.All.SendAsync("NewEventLog", log);
        }

        // 5. Cam bien Mua & Gian phoi Servo
        if (!prev.Rain && curr.Rain)
        {
            _repo.TotalRainEvents++;
            var log = _repo.AddLog("GIAN_PHOI", "CAM_BIEN_MUA", $"Phát hiện TRỜI MƯA -> Động cơ Servo thu giàn phơi vào mái hiên ({curr.ServoAngle}°).");
            await _hub.Clients.All.SendAsync("NewEventLog", log);
        }
        else if (prev.Rain && !curr.Rain)
        {
            var log = _repo.AddLog("GIAN_PHOI", "CAM_BIEN_MUA", $"Trời đã TẠNH MƯA (khô ráo sau 2s) -> Động cơ Servo đưa giàn phơi ra ({curr.ServoAngle}°).");
            await _hub.Clients.All.SendAsync("NewEventLog", log);
        }
        else if (prev.ServoAngle != curr.ServoAngle || !string.Equals(prev.ServoMode, curr.ServoMode, StringComparison.OrdinalIgnoreCase))
        {
            string trangThaiPhoi = curr.ServoAngle > 90 ? "THU ĐỒ VÀO MÁI HIÊN" : "ĐƯA ĐỒ RA PHƠI";
            var log = _repo.AddLog("GIAN_PHOI", "SERVO_SG90", $"Giàn phơi chuyển sang chế độ [{curr.ServoMode}] -> {trangThaiPhoi} (Góc Servo: {curr.ServoAngle}°).");
            await _hub.Clients.All.SendAsync("NewEventLog", log);
        }

        // 6. May bom tuoi cay
        if (!prev.PumpOn && curr.PumpOn)
        {
            _repo.TotalPumpRuns++;
            var log = _repo.AddLog("TUOI_CAY", "MAY_BOM", $"Đất khô ({curr.Soil}%) -> Bật Máy bơm tưới cây (Đợt {curr.PumpCount}/5 - 2.5 giây) + Chớp 2 Đèn Đỏ.");
            await _hub.Clients.All.SendAsync("NewEventLog", log);
        }
        if (!prev.PumpLocked && curr.PumpLocked)
        {
            var log = _repo.AddLog("TUOI_CAY", "BAO_VE_BOM", "CẢNH BÁO: Đã tưới 5 lần liên tiếp nhưng đất chưa ẩm -> TỰ ĐỘNG KHÓA BƠM chống cháy bơm!");
            await _hub.Clients.All.SendAsync("NewEventLog", log);
        }
    }

    public async Task<bool> PublishCommandAsync(CommandDto command)
    {
        var commandTopic = _config["MqttSettings:CommandTopic"] ?? "smarthome/khoa2026/command";
        string jsonPayload = JsonSerializer.Serialize(command);

        var stream = _readyStream;
        if (stream == null)
            return false;

        await _writeLock.WaitAsync();
        try
        {
            if (stream != _readyStream) return false;
            byte[] topicBytes = Encoding.UTF8.GetBytes(commandTopic);
            byte[] payloadBytes = Encoding.UTF8.GetBytes(jsonPayload);
            int remLen = 2 + topicBytes.Length + payloadBytes.Length;

            using var ms = new MemoryStream();
            ms.WriteByte(0x30); // PUBLISH QoS 0
            WriteVariableLength(ms, remLen);
            ms.WriteByte((byte)((topicBytes.Length >> 8) & 0xFF));
            ms.WriteByte((byte)(topicBytes.Length & 0xFF));
            ms.Write(topicBytes);
            ms.Write(payloadBytes);

            await stream.WriteAsync(ms.ToArray());
            await stream.FlushAsync();

            // QoS 0 only proves the frame was written to the broker socket. The
            // device state is updated exclusively by the next ESP32 telemetry.
            try
            {
                var log = _repo.AddLog("DIEU_KHIEN", "WEB_MOBILE", $"Đã gửi lệnh tới broker: [{command.Cmd} = {command.Value}]; chờ ESP32 xác nhận qua telemetry.");
                await _hub.Clients.All.SendAsync("NewEventLog", log);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Command was published but its event log could not be saved or delivered");
            }
            return true;
        }
        catch
        {
            return false;
        }
        finally
        {
            _writeLock.Release();
        }
    }

    private static void WriteVariableLength(Stream s, int len)
    {
        do
        {
            byte d = (byte)(len % 128);
            len /= 128;
            if (len > 0) d |= 0x80;
            s.WriteByte(d);
        } while (len > 0);
    }

    private static void WriteMqttString(Stream stream, byte[] bytes)
    {
        stream.WriteByte((byte)(bytes.Length >> 8));
        stream.WriteByte((byte)bytes.Length);
        stream.Write(bytes);
    }

    private void CleanupConnection()
    {
        _readyStream = null;
        try { _stream?.Dispose(); } catch { }
        try { _tcpClient?.Dispose(); } catch { }
        _stream = null;
        _tcpClient = null;
    }
}
