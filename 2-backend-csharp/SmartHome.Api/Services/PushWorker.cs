using System.Net;
using System.Security.Claims;
using System.Text.Json;
using System.Threading.Channels;
using Lib.Net.Http.WebPush;
using Lib.Net.Http.WebPush.Authentication;
using Npgsql;
using SmartHome.Api.Security;

namespace SmartHome.Api.Services;

public sealed class PushWorker : BackgroundService
{
    private readonly IConfiguration config;
    private readonly ILogger<PushWorker> logger;
    private readonly PushServiceClient? sender;
    private readonly HttpClient? http;
    private readonly string topic;
    private readonly bool accounts;
    private readonly Channel<(DateTime At,bool Fire)> samples =
        Channel.CreateBounded<(DateTime,bool)>(new BoundedChannelOptions(128) {
            SingleReader = true, FullMode = BoundedChannelFullMode.DropOldest
        });
    public string? PublicKey => Enabled ? config["Push:PublicKey"] : null;
    public bool Enabled => sender != null;

    public PushWorker(IConfiguration config, ILogger<PushWorker> logger, HttpMessageHandler? transport = null)
    {
        this.config = config;
        this.logger = logger;
        accounts = AccountStore.Enabled(config);
        topic = config["MqttSettings:TelemetryTopic"] ?? "smarthome/khoa2026/telemetry";
        if (!string.Equals(config["Storage:Provider"], "Postgres", StringComparison.OrdinalIgnoreCase) ||
            string.IsNullOrWhiteSpace(config["Push:PublicKey"]) ||
            string.IsNullOrWhiteSpace(config["Push:PrivateKey"]) ||
            string.IsNullOrWhiteSpace(config["Push:Subject"])) return;
        var vapid = new VapidAuthentication(config["Push:PublicKey"],config["Push:PrivateKey"])
            { Subject = config["Push:Subject"] };
        http = new HttpClient(transport ?? new SocketsHttpHandler { AllowAutoRedirect = false,
            PooledConnectionLifetime = TimeSpan.FromMinutes(5) }) { Timeout = TimeSpan.FromSeconds(8) };
        sender = new PushServiceClient(http) {
            DefaultAuthentication = vapid, DefaultAuthenticationScheme = VapidAuthenticationScheme.Vapid,
            DefaultTimeToLive = 60
        };
    }

    public override void Dispose()
    {
        base.Dispose();
        http?.Dispose();
    }

    private async Task<NpgsqlConnection> Open()
    {
        var db = new NpgsqlConnection(config.GetConnectionString("SmartHome"));
        await db.OpenAsync();
        return db;
    }

    private string Owner(ClaimsPrincipal user) => accounts
        ? "v2:" + (user.FindFirstValue("account_id") ?? user.FindFirstValue(ClaimTypes.Role))
        : "jwt:" + user.FindFirstValue(ClaimTypes.Role) + ":" + user.FindFirstValue("sub");

    public async Task<Guid?> Register(ClaimsPrincipal user, PushRegistration input)
    {
        if (!Guid.TryParse(user.FindFirstValue(accounts ? "sid" : "jti"),out var session)) return null;
        var owner = Owner(user);
        await using var db = await Open();
        await using var tx = await db.BeginTransactionAsync();
        DateTime expires;
        if (accounts)
        {
            var row = (await db.Rows("select expires from access_v2.sessions where id=$1 and not revoked and expires>now()",session)).SingleOrDefault();
            if (row == null) return null;
            expires = (DateTime)row["expires"];
        }
        else
        {
            if (!long.TryParse(user.FindFirstValue("exp"),out var exp)) return null;
            expires = DateTimeOffset.FromUnixTimeSeconds(exp).UtcDateTime;
        }
        await db.Exec("insert into sora_push.preferences(owner) values ($1) on conflict do nothing",owner);
        var result = await db.Rows("""
            insert into sora_push.subscriptions as s (id,owner,session_id,expires,topic,endpoint,p256dh,auth)
            values ($1,$2,$3,$4,$5,$6,$7,$8)
            on conflict (endpoint) do update set
               id=case when s.owner=excluded.owner then s.id else excluded.id end,
               owner=excluded.owner,session_id=excluded.session_id,expires=excluded.expires,topic=excluded.topic,
               p256dh=excluded.p256dh,auth=excluded.auth
            returning id
            """,Guid.NewGuid(),owner,session,expires,topic,input.Endpoint,input.Keys.P256dh,input.Keys.Auth);
        await tx.CommitAsync();
        return (Guid)result.Single()["id"];
    }

    public async Task Remove(ClaimsPrincipal user,Guid id)
    {
        await using var db = await Open();
        await db.Exec("delete from sora_push.subscriptions where owner=$1 and id=$2",Owner(user),id);
    }

    public async Task<PushPrefs> Preferences(ClaimsPrincipal user, PushPrefs? update = null)
    {
        await using var db = await Open();
        if (update != null)
        {
            await db.Exec("""
                insert into sora_push.preferences(owner,fire,offline,online) values ($1,$2,$3,$4)
                on conflict(owner) do update set fire=$2,offline=$3,online=$4
                """,Owner(user),update.Fire,update.Offline,update.Online);
            return update;
        }
        var row = (await db.Rows("select * from sora_push.preferences where owner=$1",Owner(user))).SingleOrDefault();
        return row == null ? new PushPrefs() : new PushPrefs((bool)row["fire"],(bool)row["offline"],(bool)row["online"]);
    }

    private async Task<List<Dictionary<string,object>>> Targets(string type, string owner = "", Guid id = default)
    {
        await using var db = await Open();
        var validity = accounts ? """
            and exists (select 1 from access_v2.sessions s join access_v2.devices d on d.id=s.device
                join access_v2.accounts a on d.role=a.role
                where s.id=b.session_id and not s.revoked and not d.revoked and s.expires>now()
                    and not a.locked and a.temporary_until is null and b.owner='v2:'||a.role)
            """ : "and b.owner in ($5,$6)";
        object[] args = [topic,type,owner,id];
        if (!accounts) args = [..args,"jwt:operator:"+config["Auth:OperatorUser"],"jwt:viewer:"+config["Auth:ViewerUser"]];
        return await db.Rows("""
            select b.* from sora_push.subscriptions b join sora_push.preferences p using(owner)
            where b.topic=$1 and b.expires>now() and case $2
              when 'fire' then p.fire when 'offline' then p.offline when 'online' then p.online
              when 'test' then b.owner=$3 and b.id=$4 else false end
            """ + " " + validity,args);
    }

    public async Task<int> SendTest(ClaimsPrincipal user,Guid id,CancellationToken ct)
    {
        var row = (await Targets("test",Owner(user),id)).SingleOrDefault();
        return row == null ? 404 : await Deliver(row,"test",ct);
    }

    private async Task<int> Deliver(Dictionary<string,object> row,string type,CancellationToken ct)
    {
        var sub = new PushSubscription { Endpoint = (string)row["endpoint"] };
        sub.SetKey(PushEncryptionKeyName.Auth,(string)row["auth"]);
        sub.SetKey(PushEncryptionKeyName.P256DH,(string)row["p256dh"]);
        string body = type switch {
            "fire" => "Thiết bị vừa báo cháy. Hãy kiểm tra ngay.",
            "offline" => "Đã mất kết nối với thiết bị.",
            "online" => "Thiết bị đã kết nối lại.",
            _ => "Thông báo thử từ Sora Home."
        };
        var simulation = config.GetValue<bool>("Push:Simulation");
        var title = simulation ? "Sora Home · Mô phỏng" : "Sora Home";
        if (simulation && type == "fire") body = "Thử nghiệm cảnh báo cháy trên thiết bị mô phỏng.";
        var payload = JsonSerializer.Serialize(new { title, body, tag = "sora-" + type, type, url = "/" });
        try
        {
            await sender!.RequestPushMessageDeliveryAsync(sub,new PushMessage(payload) {
                Urgency = type == "fire" ? PushMessageUrgency.High : PushMessageUrgency.Normal
            },ct);
            return 200;
        }
        catch (PushServiceClientException ex) when (ex.StatusCode is HttpStatusCode.Gone or HttpStatusCode.NotFound)
        {
            await using var db = await Open();
            await db.Exec("delete from sora_push.subscriptions where id=$1 and session_id=$2",row["id"],row["session_id"]);
            return 410;
        }
        catch (Exception ex) when (!ct.IsCancellationRequested)
        {
            logger.LogWarning("Push delivery failed ({Kind})",ex.GetType().Name);
            return 502;
        }
    }

    // MQTT never awaits HTTP push services. Only read actual, non-retained sensor publications.
    public void Observe(bool fire)
    {
        if (Enabled) samples.Writer.TryWrite((DateTime.UtcNow,fire));
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        if (!Enabled) return;
        var state = new PushState();
        var purgeAt = DateTime.MinValue;
        bool initialized = false;
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(1));
        while (await timer.WaitForNextTickAsync(ct))
        {
            try
            {
                if (DateTime.UtcNow >= purgeAt)
                {
                    await using var cleanup = await Open();
                    await cleanup.Exec(accounts ? """
                        delete from sora_push.subscriptions b where b.expires <= now() or
                            (b.owner like 'v2:%' and not exists (
                                select 1 from access_v2.sessions s join access_v2.devices d on s.device=d.id
                                where s.id=b.session_id and not s.revoked and not d.revoked))
                        """ : "delete from sora_push.subscriptions where expires<=now()");
                    purgeAt = DateTime.UtcNow.AddHours(1);
                }
                if (!initialized)
                {
                    await using var db = await Open();
                    var row = (await db.Rows("select * from sora_push.state where topic=$1",topic)).SingleOrDefault();
                    state = row == null ? new PushState() :
                        new PushState((DateTime)row["last_seen"],(bool)row["fire"],(bool)row["offline"]);
                    initialized = true;
                }
                var events = new HashSet<string>();
                var now = DateTime.UtcNow;
                bool changed = false;
                while (samples.Reader.TryRead(out var sample))
                {
                    if ((now - sample.At).TotalSeconds > 6) continue;
                    if (state.Observe(sample.At,sample.Fire)) events.Add("fire");
                    changed = true;
                }
                if (state.Check(now) is string transition) events.Add(transition);
                if (!changed && events.Count == 0) continue;
                // Persist transitions before sending. A restart must not replay old fire messages.
                await using (var db = await Open())
                    await db.Exec("""
                        insert into sora_push.state(topic,last_seen,fire,offline) values ($1,$2,$3,$4)
                        on conflict(topic) do update set last_seen=$2,fire=$3,offline=$4
                        """,topic,state.LastSeen,state.Fire,state.Offline);
                foreach (string type in events)
                    await Parallel.ForEachAsync(await Targets(type),new ParallelOptions {
                        MaxDegreeOfParallelism = 8, CancellationToken = ct
                    },async (row,token) => { await Deliver(row,type,token); });
            }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                initialized = false;
                logger.LogWarning("Push worker error ({Kind})",ex.GetType().Name);
            }
        }
    }
}

public sealed class PushState(DateTime lastSeen = default,bool fire = false,bool offline = false)
{
    public DateTime LastSeen { get; private set; } = lastSeen;
    public bool Fire { get; private set; } = fire;
    public bool Offline { get; private set; } = offline;
    private DateTime? recovery;

    public bool Observe(DateTime now,bool alert)
    {
        var rising = alert && !Fire;
        if (Offline && (recovery == null || (now - LastSeen).TotalSeconds > 6)) recovery = now;
        LastSeen = now;
        Fire = alert;
        return rising;
    }

    public string? Check(DateTime now)
    {
        if (LastSeen == default) return null;
        if (!Offline && (now - LastSeen).TotalSeconds >= 60)
        {
            Offline = true;
            recovery = null;
            return "offline";
        }
        if (Offline && recovery is DateTime since && (LastSeen - since).TotalSeconds >= 10 &&
            (now - LastSeen).TotalSeconds <= 6)
        {
            Offline = false;
            recovery = null;
            return "online";
        }
        return null;
    }
}
