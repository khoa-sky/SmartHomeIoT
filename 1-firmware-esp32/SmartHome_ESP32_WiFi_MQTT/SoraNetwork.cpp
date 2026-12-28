#include "SoraNetwork.h"
#include "SoraProfiles.h"
#include <WiFi.h>
#include <Preferences.h>
#include <cJSON.h>
#include <esp_crc.h>
#include <memory>
#include <atomic>

namespace {
Preferences nvs;
struct Record { ProfileSet set; uint32_t crc; };
ProfileSet profiles;
SemaphoreHandle_t mutex;
struct Lock {
  bool held;
  Lock(): held(mutex && xSemaphoreTake(mutex,pdMS_TO_TICKS(100))==pdTRUE) {}
  ~Lock(){ if(held) xSemaphoreGive(mutex); }
};
const char *key(int slot){ return slot ? "wifiB" : "wifiA"; }
uint32_t checksum(const ProfileSet &set) {
  return esp_crc32_le(0, reinterpret_cast<const uint8_t*>(&set), sizeof(set));
}
bool readSlot(int slot, Record &r) {
  struct LegacyRecord { LegacySet set; uint32_t crc; };
  static_assert(sizeof(Record)!=sizeof(LegacyRecord),"NVS records require distinct lengths");
  size_t length=nvs.getBytesLength(key(slot));
  if(length==sizeof(LegacyRecord)){
    LegacyRecord old{};
    if(nvs.getBytes(key(slot),&old,sizeof(old))!=sizeof(old) ||
       old.crc!=esp_crc32_le(0,reinterpret_cast<const uint8_t*>(&old.set),sizeof(old.set))) return false;
    return r.set.migrate(old.set);
  }
  return length==sizeof(r) &&
    nvs.getBytes(key(slot),&r,sizeof(r))==sizeof(r) &&
    r.crc==checksum(r.set) && r.set.valid();
}
bool commit(ProfileSet next) {
  next.generation=profiles.generation+1;
  // Never infer a fresh installation after a user-initiated settings change.
  next.imported=1;
  if(!next.valid()) return false;
  int slot=next.generation&1;
  Record written{}, check{};
  written.set=next;
  written.crc=checksum(written.set);
  if(nvs.putBytes(key(slot),&written,sizeof(written))!=sizeof(written) ||
     !readSlot(slot,check) || memcmp(&check.set,&written.set,sizeof(written.set))) return false;
  profiles=check.set;
  return true;
}

Profile candidate{};
String pendingId, lastId, outcome, reason;
int target=-1, previous=-1, priority=-1, replaceAt=-1;
uint32_t started, retryAt, lastScan;
int failed=0, scanCount=0;
uint8_t visible=0, tried=0;
bool remoteTrial=false, autoSelect=false, associated=false;
std::atomic<bool> authFailed{false};
bool reconnect=false, service=false, scanning=false;
bool scanFailed=false;
uint8_t scanAttempts=0;
uint32_t scanDue=0;
String found[10];
int signalDb[10];
bool secured[10];
bool elapsed(uint32_t now,uint32_t deadline){return int32_t(now-deadline)>=0;}
void schedule(int index, uint32_t delayMs=0) {
  autoSelect=false;
  target=index;
  retryAt=millis()+delayMs;
  reconnect=true;
  service=false;
  associated=false;
}
void finish(const char *state,const char *error=""){
  remoteTrial=false;
  replaceAt=-1;
  lastId=pendingId;
  pendingId="";
  outcome=state;
  reason=error;
  memset(&candidate,0,sizeof(candidate));
}
void discover(uint32_t delayMs=0){
  autoSelect=true;
  target=-1;
  service=associated=reconnect=false;
  tried=0;
  retryAt=millis()+delayMs;
}
void rollback(const char *error){
  finish("ROLLED_BACK",error);
  if(previous>=0 && previous<profiles.count) schedule(previous);
  else {
    WiFi.disconnect(false,false);
    discover();
  }
}
void scan() {
  if(scanning) return;
  scanCount=0;
  visible=0;
  lastScan=millis();
  scanFailed=false;
  scanning=true;
  scanAttempts=3;
  scanDue=lastScan;
}
void collectScan(uint32_t now) {
  if(!scanning) return;
  // Only the network worker touches the STA driver. Hold reconnect until the
  // scan completes. An association in progress can reject esp_wifi_scan_start.
  if(scanAttempts){
    if(!elapsed(now,scanDue)) return;
    if(WiFi.scanNetworks(true,false,false,150)==WIFI_SCAN_RUNNING){
      scanAttempts=0;
      return;
    }
    if(--scanAttempts){
      if(WiFi.status()!=WL_CONNECTED && !reconnect && target>=0){
        WiFi.disconnect(false,false);
        schedule(target);
      }
      scanDue=now+250;
      return;
    }
    scanning=false;
    scanFailed=true;
    return;
  }
  int count=WiFi.scanComplete();
  if(count==WIFI_SCAN_RUNNING) return;
  scanning=false;
  scanFailed=count<0;
  for(int i=0;i<count;++i) {
    String name=WiFi.SSID(i);
    if(!name.length()) continue;
    int saved=profiles.index(name.c_str());
    if(saved>=0) visible|=1<<saved;
    int j=0;
    while(j<scanCount && found[j]!=name) ++j;
    int db=WiFi.RSSI(i);
    if(j<scanCount && signalDb[j]>=db) continue;
    if(j==10 && signalDb[9]>=db) continue;
    if(j==scanCount && scanCount<10) ++scanCount;
    if(j==10) j=9;
    while(j>0 && db>signalDb[j-1]){
      found[j]=found[j-1];
      signalDb[j]=signalDb[j-1];
      secured[j]=secured[j-1];
      --j;
    }
    found[j]=name;
    signalDb[j]=db;
    secured[j]=WiFi.encryptionType(i)!=WIFI_AUTH_OPEN;
  }
  Serial.printf("[SORA] scan AP=%d listed=%d savedVisible=%d\n",count,int(scanCount),__builtin_popcount(visible));
  WiFi.scanDelete();
}
const char *field(cJSON *obj,const char *k) {
  const char *v=cJSON_GetStringValue(cJSON_GetObjectItemCaseSensitive(obj,k));
  return v?v:"";
}
String render(cJSON *obj){
  char *raw=cJSON_PrintUnformatted(obj);
  String result=raw?raw:"";
  cJSON_free(raw);
  cJSON_Delete(obj);
  return result;
}
}

String soraDeviceName() {
  char name[16];
  snprintf(name,sizeof(name),"SoraHome-%04X",unsigned(ESP.getEfuseMac()>>32)&65535);
  return String(name);
}

void soraStart(const char *ssid,const char *password,bool importOnce){
  mutex=xSemaphoreCreateMutex();
  WiFi.persistent(false);
  WiFi.onEvent([](arduino_event_id_t, arduino_event_info_t info){
    if(info.wifi_sta_disconnected.reason==WIFI_REASON_AUTH_FAIL) authFailed=true;
    Serial.printf("[SORA] STA disconnect reason=%u\n",info.wifi_sta_disconnected.reason);
  }, ARDUINO_EVENT_WIFI_STA_DISCONNECTED);
  if(!WiFi.mode(WIFI_STA)) Serial.println("[SORA] STA init failed");
  WiFi.setAutoReconnect(false);
  if(!mutex){Serial.println("[SORA] Network mutex unavailable");return;}
  bool storage=nvs.begin("sora_net",false);
  if(!storage) Serial.println("[SORA] NVS unavailable");
  Record r{};
  for(int i=0;storage && i<2;++i) if(readSlot(i,r) && r.set.generation>profiles.generation) profiles=r.set;
  const bool stored=storage && (nvs.isKey("wifiA") || nvs.isKey("wifiB"));
  const bool damaged=stored && !profiles.generation;
  if(damaged) Serial.println("[SORA] NVS records invalid; use local recovery");
  // An empty, valid record means the user deliberately removed all networks.
  // Only an explicit, board-specific migration may import into an existing set.
  if(storage && !damaged && (!stored || (importOnce && !profiles.imported && profiles.count)) &&
     *ssid && strcmp(ssid,"TEN_WIFI_CUA_BAN") && strlen(ssid)<=32 && strlen(password)<=64){
    ProfileSet initial=profiles;
    int idx=initial.index(ssid);
    Profile first{};
    if(idx>=0) first=initial.items[idx];
    else {
      strlcpy(first.ssid,ssid,sizeof(first.ssid));
      strlcpy(first.password,password,sizeof(first.password));
      first.autoConnect=true;
    }
    initial.imported=1;
    if(!initial.insert(first,0)) Serial.println("[SORA] Wi-Fi full, confirm replacement locally");
    else if(!commit(initial)) Serial.println("[SORA] Initial Wi-Fi not saved");
  }
  Serial.printf("[SORA] Wi-Fi profiles=%u\n",profiles.count);
  discover();
  soraStartPortal();
  soraTick(false);
  soraStartBle();
}

bool soraTick(bool mqttOnline){
  soraBleTick();
  soraPortalTick();
  Lock lock;
  if(!lock.held) return false;
  uint32_t now=millis();
  // Give the phone a quiet interval to fetch the local page on one channel.
  // A local scan or an explicit Wi-Fi trial must still run during this interval.
  static bool hadPhone=false;
  static uint32_t joinedAt=0;
  const bool phone=soraPortalPassword() && WiFi.softAPgetStationNum()>0;
  if(phone && !hadPhone) joinedAt=now;
  hadPhone=phone;
  bool trial=pendingId.length();
  if(phone && !trial && !associated && now-joinedAt<60000U && WiFi.status()!=WL_CONNECTED){
    collectScan(now);
    return false;
  }
  if(autoSelect && !scanning && elapsed(now,retryAt)) scan();
  collectScan(now);
  if(autoSelect){
    if(scanning || !elapsed(now,retryAt)) return false;
    int index=profiles.choose(visible,0);
    if(index<0){
      retryAt=now+30000;
      return false;
    }
    autoSelect=false;
    schedule(index);
  }
  if(reconnect){
    if(!elapsed(now,retryAt) || scanning) return false;
    reconnect=false;
    WiFi.disconnect(false,false);
    if(!trial && (target<0 || target>=profiles.count)){discover();return true;}
    const auto &p=trial?candidate:profiles.items[target];
    authFailed=false;
    wl_status_t status=WiFi.begin(p.ssid,p.password);
    Serial.printf("[SORA] STA begin=%d, heap=%u\n",int(status),ESP.getFreeHeap());
    started=now;
    return true;
  }
  if(!trial && target<0) return false;
  bool connected=WiFi.status()==WL_CONNECTED && WiFi.localIP()!=IPAddress(0,0,0,0)
    && WiFi.SSID()==(trial?candidate.ssid:profiles.items[target].ssid);
  if(!connected){
    if(associated && !trial){
      // Drop the previous socket before scanning, even if the SSID reappears.
      WiFi.disconnect(false,false);
      discover();
      return true;
    }
    if(now-started<15000) return false;
    if(trial){rollback(authFailed ? "WIFI_AUTH_FAILED" : "WIFI_TIMEOUT");return true;}
    tried|=1<<target;
    int next=profiles.choose(visible,tried);
    if(next>=0) schedule(next);
    else {
      WiFi.disconnect(false,false);
      if(failed<6) ++failed;
      discover(min(60000,2000<<(failed-1)));
    }
    return true;
  }
  if(trial && remoteTrial && !mqttOnline){
    if(now-started>=30000){rollback("SERVICE_UNREACHABLE");return true;}
    return false;
  }
  if(trial){
    ProfileSet next=profiles;
    candidate.verified=true;
    if((replaceAt>=0 && !next.remove(replaceAt)) || !next.insert(candidate,priority) ||
       !commit(next)){rollback("STORAGE_ERROR");return true;}
    target=profiles.index(candidate.ssid);
    finish(remoteTrial?"ONLINE":"WIFI_CONNECTED");
  }
  if(!profiles.items[target].verified){
    ProfileSet next=profiles;
    next.items[target].verified=true;
    if(!commit(next)) profiles.items[target].verified=true;
  }
  // A broker/NTP outage is not evidence of Wi-Fi loss. Keep an associated
  // station, including a manually selected one, while the service retries.
  if(!associated) Serial.printf("[SORA] STA IP ready profile=%d RSSI=%d dBm\n",target,int(WiFi.RSSI()));
  associated=true;
  failed=0;
  tried=0;
  service=mqttOnline;
  return reconnect;
}

String soraRequest(const String &request,uint32_t owner,bool nearby,bool remote) {
  if(!request.length() || request.length()>1024 || request.indexOf("\\u0000")>=0) return "{}";
  std::unique_ptr<cJSON,decltype(&cJSON_Delete)> root(cJSON_Parse(request.c_str()),cJSON_Delete);
  auto *in=root.get();
  const char *id=field(in,"requestId");
  String op=field(in,"operation");
  auto *data=cJSON_GetObjectItemCaseSensitive(in,"data");
  auto *out=cJSON_CreateObject();
  cJSON_AddNumberToObject(out,"version",1);
  cJSON_AddStringToObject(out,"requestId",id);
  auto fail=[&](const char *error){
    cJSON_AddFalseToObject(out,"ok"); cJSON_AddStringToObject(out,"error",error); return render(out);
  };
  if(!*id || strlen(id)>48 || cJSON_GetNumberValue(cJSON_GetObjectItemCaseSensitive(in,"version"))!=1) return fail("INVALID_REQUEST");
  Lock lock;
  if(!lock.held) return fail("SESSION_BUSY");
  auto *body=cJSON_AddObjectToObject(out,"data");
  auto state=[&](const char *s){cJSON_AddStringToObject(body,"state",s);};
  const char *ssid=field(data,"ssid");
  int idx=profiles.index(ssid);
  bool busy=pendingId.length();
  if(nearby && !remote && op=="device.claim"){
    String secret;
    if(const char *error=soraClaim(owner,secret)) return fail(error);
    cJSON_AddStringToObject(body,"secret",secret.c_str());
  } else if(nearby && !remote && op=="device.confirm"){
    if(const char *error=soraConfirm(owner,field(data,"secret"))) return fail(error);
    cJSON_AddTrueToObject(body,"confirmed");
  } else if(nearby && soraOtpMode() && op!="device.info"){
    return fail("PAIR_INVALID");
  } else if(owner==UINT32_MAX && !nearby && !remote && op=="device.webLink"){
    if(busy) return fail("SESSION_BUSY");
    String publicKey=soraPairWeb(field(data,"publicKey"));
    if(!publicKey.length()) return fail("UNLINKED");
    cJSON_AddStringToObject(body,"publicKey",publicKey.c_str());
  } else if(owner==UINT32_MAX && !nearby && !remote && op=="device.webRevoke"){
    if(!soraRevokeWeb()) return fail("STORAGE_ERROR");
    cJSON_AddTrueToObject(body,"revoked");
  } else if(op=="device.link" && nearby){
    if(busy)return fail("SESSION_BUSY");
    String pin=soraPair(field(data,"publicKey"),field(data,"pin"));
    if(!pin.length())return fail("UNLINKED");
    cJSON_AddStringToObject(body,"publicKey",pin.c_str());
  } else if(op=="device.info" || op=="wifi.status"){
    cJSON_AddStringToObject(body,"name",soraDeviceName().c_str());
    if(op=="device.info") cJSON_AddStringToObject(body,"firmware",SORA_FIRMWARE_VERSION);
    cJSON_AddTrueToObject(body,"profileOptions");
    if(nearby) cJSON_AddStringToObject(body,"pairing",soraOtpMode()?"lcd":"linked");
    bool up=!reconnect && WiFi.status()==WL_CONNECTED && WiFi.localIP()!=IPAddress(0,0,0,0);
    cJSON_AddStringToObject(body,"ssid",up?WiFi.SSID().c_str():"");
    cJSON_AddBoolToObject(body,"serviceConnected",up && service);
    cJSON_AddNumberToObject(body,"rssi",up?WiFi.RSSI():-127);
    String query=field(data,"requestId");
    if(query.length() && query==lastId){
      state(outcome.c_str());
      if(reason.length()) cJSON_AddStringToObject(body,"reason",reason.c_str());
    } else if(query.length() && query!=pendingId) return fail("UNKNOWN_REQUEST");
    else state(pendingId.length()?"CONNECTING":up?(service?"ONLINE":"WIFI_CONNECTED"):"OFFLINE");
  } else if(op=="wifi.list" || op=="wifi.scan.result"){
    bool list=op=="wifi.list";
    if(!list && scanFailed) return fail("WIFI_SCAN_FAILED");
    auto *cursor=cJSON_GetObjectItemCaseSensitive(data,"offset");
    int total=list?profiles.count:scanCount;
    if(cursor && (!cJSON_IsNumber(cursor) || cursor->valuedouble!=cursor->valueint ||
                  cursor->valueint<0 || cursor->valueint>total)) return fail("INVALID_REQUEST");
    int offset=cursor?cursor->valueint:0;
    auto *rows=cJSON_AddArrayToObject(body,"networks");
    if(!list) state(scanning?"SCANNING":"READY");
    for(int i=offset;i<total;i++){
      auto *row=cJSON_CreateObject();
      cJSON_AddItemToArray(rows,row);
      cJSON_AddStringToObject(row,"ssid",list?profiles.items[i].ssid:found[i].c_str());
      if(list){
        cJSON_AddBoolToObject(row,"verified",profiles.items[i].verified);
        cJSON_AddBoolToObject(row,"autoConnect",profiles.items[i].autoConnect);
      } else {
        cJSON_AddNumberToObject(row,"rssi",signalDb[i]);
        cJSON_AddBoolToObject(row,"secured",secured[i]);
      }
      if(nearby || remote){
        // Respect the BLE size limit and the encrypted MQTT response budget.
        char page[960];
        if(!cJSON_PrintPreallocated(out,page,nearby?435:sizeof(page),false)){
          cJSON_DeleteItemFromArray(rows,i-offset);
          if(i==offset) return fail("INVALID_REQUEST");
          cJSON_AddNumberToObject(body,"nextOffset",i);
          break;
        }
      }
    }
  } else if(op=="wifi.scan"){
    if(busy) return fail("SESSION_BUSY");
    if(autoSelect) retryAt=millis();
    scan(); state("SCANNING");
  } else if(op=="wifi.save" || op=="wifi.reorder"){
    if(pendingId==id || lastId==id) state(pendingId==id?"CONNECTING":outcome.c_str());
    else {
      if(busy || scanning) return fail("SESSION_BUSY");
      if(!*ssid || strlen(ssid)>32) return fail("INVALID_REQUEST");
      const bool reorder=op=="wifi.reorder";
      if(reorder && idx<0) return fail("NOT_FOUND");
      const auto *autoFlag=cJSON_GetObjectItemCaseSensitive(data,"autoConnect");
      const auto *rank=cJSON_GetObjectItemCaseSensitive(data,"priority");
      const bool deferred=cJSON_IsFalse(cJSON_GetObjectItemCaseSensitive(data,"verifyNow"));
      if(autoFlag && !cJSON_IsBool(autoFlag)) return fail("INVALID_REQUEST");
      if(rank && (!reorder || !deferred || !cJSON_IsNumber(rank) ||
          rank->valuedouble!=rank->valueint || rank->valueint<0 || rank->valueint>=profiles.count))
        return fail("INVALID_REQUEST");
      int victim=-1;
      if(cJSON_HasObjectItem(data,"replaceSsid")){
        victim=profiles.index(field(data,"replaceSsid"));
        if(deferred || idx>=0 || victim<0 || profiles.count!=5) return fail("INVALID_REQUEST");
        if(!cJSON_IsTrue(cJSON_GetObjectItemCaseSensitive(data,"confirm"))) return fail("CONFIRM_REQUIRED");
      }
      if(idx<0 && profiles.count>=5 && victim<0) return fail("NETWORK_LIMIT");
      Profile p{};
      if(idx>=0) p=profiles.items[idx];
      p.autoConnect=autoFlag?cJSON_IsTrue(autoFlag):(idx<0 || p.autoConnect);
      if(!reorder){
        const char *pass=field(data,"password");
        const bool open=cJSON_IsTrue(cJSON_GetObjectItemCaseSensitive(data,"open"));
        if(open?*pass!=0:(strlen(pass)<8 || strlen(pass)>63)) return fail("INVALID_PASSWORD");
        strlcpy(p.ssid,ssid,sizeof(p.ssid));
        memset(p.password,0,sizeof(p.password));
        strlcpy(p.password,pass,sizeof(p.password));
        p.verified=false;
      }
      if(deferred){
        if(!reorder && idx>=0) return fail("ALREADY_SAVED");
        if(reorder && !rank && !autoFlag) return fail("INVALID_REQUEST");
        ProfileSet next=profiles;
        int newIndex=rank?rank->valueint:idx;
        if(!next.insert(p,newIndex)) return fail("NETWORK_LIMIT");
        int active=target<0?-1:next.index(profiles.items[target].ssid);
        if(!commit(next)) return fail("STORAGE_ERROR");
        target=active;
        if(!associated) schedule(-1);
        state(reorder?"UPDATED":"UNVERIFIED");
      } else {
        remoteTrial=remote; candidate=p; previous=associated?target:-1;
        priority=idx>=0?idx:victim;
        replaceAt=victim;
        pendingId=id;
        autoSelect=false;
        schedule(-1);
        state("CONNECTING");
      }
    }
  } else if(op=="wifi.delete" || op=="wifi.reset"){
    if(busy || scanning) return fail("SESSION_BUSY");
    if(!cJSON_IsTrue(cJSON_GetObjectItemCaseSensitive(data,"confirm"))) return fail("CONFIRM_REQUIRED");
    if(remote && (op=="wifi.reset" || (idx>=0 && WiFi.SSID()==ssid))) return fail("ACTIVE_NETWORK");
    ProfileSet next=profiles;
    if(op=="wifi.reset") next={};
    else if(!next.remove(idx)) return fail("NOT_FOUND");
    next.imported=1;
    if(!commit(next)) return fail("STORAGE_ERROR");
    if(op=="wifi.reset" || idx==target || !associated){
      // BLE callbacks may invoke this function. Let only the worker touch STA.
      schedule(-1);
    } else if(idx<target) --target;
    state("REMOVED");
  } else return fail("INVALID_REQUEST");
  cJSON_AddTrueToObject(out,"ok");
  return render(out);
}
