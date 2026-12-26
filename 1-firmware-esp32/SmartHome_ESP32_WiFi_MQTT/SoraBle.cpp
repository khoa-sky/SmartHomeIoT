#include "SoraNetwork.h"
#include <protocomm.h>
#include <protocomm_ble.h>
#include <protocomm_security2.h>
#include <esp_srp.h>
#include <esp_random.h>
#include <WiFi.h>
#include <Preferences.h>
#include <atomic>
#include "esp32-hal-alloc-ble-mem.h"

namespace {
std::atomic<protocomm_t*> activeBle{nullptr};
std::atomic<bool> starting{false}, otpMode{false}, closing{false}, handling{false};
std::atomic<uint32_t> lastUse{0}, otpCode{0}, opened{0}, restartAfter{0};
std::atomic<unsigned> failures{0};
std::atomic<uint32_t> blockedAt{0};
bool recovery=false;
uint32_t releasedAt=0;
char pendingSecret[33]={};
uint32_t pendingSession=0;
protocomm_security2_params_t params{};
void touchBle(){ lastUse=millis(); }
bool blocked(){return failures>=5 && millis()-blockedAt<60000U;}
bool expired(){return otpMode && (millis()-opened>=120000U || failures>=5);}
void securityEvent(void*,esp_event_base_t,int32_t event,void*){
  if(!activeBle || closing || expired() || blocked()) return;
  touchBle();
  if(event==PROTOCOMM_SECURITY_SESSION_SETUP_OK){
    if(!otpMode) failures=0;
  }else if(++failures>=5) blockedAt=millis();
}
esp_err_t handle(uint32_t session,const uint8_t *bytes,ssize_t len,
                 uint8_t **out,ssize_t *outLen,void*){
  if(handling.exchange(true)) return ESP_FAIL;
  struct Reset { ~Reset(){handling=false;} } reset;
  if(closing || !activeBle || expired() || blocked() || len<=0 || len>470) return ESP_FAIL;
  touchBle();
  String reply=soraRequest(String((const char*)bytes,len),session,true);
  if(!reply.length() || reply.length()>470) return ESP_FAIL;
  *out=(uint8_t*)strdup(reply.c_str());
  *outLen=reply.length();
  return *out?ESP_OK:ESP_ERR_NO_MEM;
}
void wipeVerifier(){
  free((void*)params.salt);
  free((void*)params.verifier);
  params={};
}
bool prepareVerifier(char *credential){
  char *salt=nullptr,*verifier=nullptr;
  int n=0;
  esp_err_t result=esp_srp_gen_salt_verifier("sora",4,credential,strlen(credential),&salt,16,&verifier,&n);
  if(result!=ESP_OK) return false;
  params.salt=salt;params.salt_len=16;params.verifier=verifier;params.verifier_len=n;
  return true;
}
bool readCredential(char *credential,uint32_t &pin){
  Preferences store;
  if(!store.begin("sora_link",false)) return false;
  if(!recovery && store.isKey("owner")){
    if(store.getBytes("owner",credential,32)!=32) return false;
    for(int i=0;i<32;i++) if(!isxdigit(credential[i])) return false;
    return true;
  }
  // Existing remote owners must opt into migration by holding the button.
  if(!recovery && store.isKey("channel")) return false;
  pin=100000U+esp_random()%900000U;
  snprintf(credential,33,"%06lu",(unsigned long)pin);
  return true;
}
void initBle(){
  static protocomm_ble_name_uuid_t ep[]={{"prov-session",0xff51},{"proto-ver",0xff52},{"sora-net",0xff54}};
  static protocomm_ble_config_t cfg{};
  const uint8_t uuid[]={0x9c,0xa6,0xe1,0xcb,0x61,0x24,0x62,0xa5,0x94,0x4c,0x31,0xa6,0x00,0x00,0x9a,0x7a};
  memcpy(cfg.service_uuid,uuid,sizeof(uuid));
  strlcpy(cfg.device_name,soraDeviceName().c_str(),sizeof(cfg.device_name));
  cfg.nu_lookup=ep;cfg.nu_lookup_count=3;
  static bool registered=false;
  if(!registered){
    if(esp_event_handler_register(PROTOCOMM_SECURITY_SESSION_EVENT,ESP_EVENT_ANY_ID,securityEvent,nullptr)!=ESP_OK) return;
    registered=true;
  }
  uint32_t pin=0;
  char credential[33]={};
  wipeVerifier();
  bool ready=readCredential(credential,pin) && prepareVerifier(credential);
  explicit_bzero(credential,sizeof(credential));
  if(!ready){ Serial.println("[SORA] BLE identity unavailable"); return; }
  auto *pc=protocomm_new();
  if(!pc) return;
  esp_err_t err=protocomm_ble_start(pc,&cfg);
  if(err!=ESP_OK){
    Serial.printf("[SORA] BLE start: %s, heap=%u\n",esp_err_to_name(err),ESP.getFreeHeap());
    protocomm_delete(pc);
    return;
  }
  if(protocomm_set_security(pc,"prov-session",&protocomm_security2,&params)!=ESP_OK ||
     protocomm_set_version(pc,"proto-ver",R"({"prov":{"ver":"v1.1","sec_ver":2,"sec_patch_ver":1,"cap":[]}})")!=ESP_OK ||
     protocomm_add_endpoint(pc,"sora-net",handle,nullptr)!=ESP_OK){
    protocomm_ble_stop(pc);
    protocomm_delete(pc);
    return;
  }
  touchBle();
  otpMode=pin!=0;
  opened=millis();
  failures=0;
  closing=false;
  activeBle=pc;
  otpCode=pin;
  Serial.println("[SORA] BLE Security 2 ready");
}
bool stopBle(){
  if(starting || handling) return false;
  auto *pc=activeBle.load();
  if(!pc) return true;
  closing=true;
  if(handling || protocomm_ble_stop(pc)!=ESP_OK) return false;
  releasedAt=millis();
  activeBle=nullptr;
  protocomm_delete(pc);
  wipeVerifier();
  explicit_bzero(pendingSecret,sizeof(pendingSecret));
  otpCode=0;
  otpMode=false;
  return true;
}
}

void soraRecoverOnBoot(){recovery=true;}
uint32_t soraPairCode(){return (closing || expired())?0:otpCode.load();}
bool soraOtpMode(){return otpMode.load();}

const char *soraClaim(uint32_t session, String &secret){
  if(!soraPairCode()) return "PAIR_EXPIRED";
  if(pendingSecret[0] && pendingSession!=session) return "PAIR_INVALID";
  if(!pendingSecret[0]){
    for(int i=0;i<4;i++) snprintf(pendingSecret+8*i,9,"%08lx",(unsigned long)esp_random());
    pendingSession=session;
  }
  secret=pendingSecret;
  return nullptr;
}

const char *soraConfirm(uint32_t session,const char *secret){
  if(!soraPairCode()) return "PAIR_EXPIRED";
  if(!pendingSecret[0] || session!=pendingSession || strcmp(secret,pendingSecret)) return "PAIR_INVALID";
  Preferences store;
  if(!store.begin("sora_link",false)) return "STORAGE_ERROR";
  if(recovery){
    if(store.isKey("channel") && !store.remove("channel")) return "STORAGE_ERROR";
    if(!soraRevokeWeb()) return "STORAGE_ERROR";
  }
  if(store.putBytes("owner",pendingSecret,32)!=32) return "STORAGE_ERROR";
  explicit_bzero(pendingSecret,sizeof(pendingSecret));
  recovery=false;
  otpCode=0;
  restartAfter=millis()+1500U;
  closing=true;
  return nullptr;
}

bool soraProvisioning(){
  return starting || (activeBle && (otpMode || (millis()-opened<120000U && millis()-lastUse<45000U)));
}

void soraStartBle(){
  // Always allow several DNS/TLS retries before another offline setup window.
  if(releasedAt && millis()-releasedAt<30000U && WiFi.status()==WL_CONNECTED) return;
  if(activeBle.load() || blocked() || starting.exchange(true)) return;
  if(xTaskCreate([](void*){
    Serial.printf("[SORA] BLE init, heap=%u\n", ESP.getFreeHeap());
    initBle();
    starting=false;
    vTaskDelete(nullptr);
  }, "sora-ble", 10240, nullptr, 1, nullptr)!=pdPASS){
    starting=false;
    Serial.println("[SORA] BLE task unavailable");
  }
}

// Called only by the network worker. Do not tear down a handler returning
// the final encrypted confirmation. A timed-out recovery keeps the old owner.
void soraBleTick(){
  if(starting || !activeBle || handling) return;
  if(!closing && expired()){
    restartAfter=millis()+1500U;
    closing=true;
  }
  if(!closing || int32_t(millis()-restartAfter)<0) return;
  bool reopen=otpMode && (!otpCode || recovery);
  if(!stopBle()) return;
  recovery=false;
  if(reopen){
    releasedAt=0; // Mandatory verification of a just-confirmed credential.
    soraStartBle();
  }
}

bool soraMakeRoomForTls(){
  if(starting || (closing && activeBle)) return false;
  if(!activeBle) return true;
  if(soraProvisioning()) return false;
  if(!stopBle()) return false;
  Serial.printf("[SORA] BLE paused for TLS, heap=%u largest=%u\n", ESP.getFreeHeap(),ESP.getMaxAllocHeap());
  return true;
}
