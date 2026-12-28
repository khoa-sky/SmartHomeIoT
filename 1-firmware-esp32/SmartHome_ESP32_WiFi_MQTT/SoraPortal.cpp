#include "SoraNetwork.h"
#include <WiFi.h>
#include <WebServer.h>
#include <esp_random.h>
#include <atomic>
#if __has_include("sora_device.h")
#include "sora_device.h"
#endif
#include "SoraPortalPage.h"

namespace {
WebServer web(80);
uint32_t opened=0,activity=0,blockedAt=0;
bool running=false;
std::atomic<uint32_t> pin{0},password{0};
uint32_t closedAt=0,offlineAt=0;
String token;
int failures=0;
void newPin(){pin=100000+esp_random()%900000;}
bool local(){
  auto ip=WiFi.softAPIP();
  auto peer=web.client().remoteIP();
  return running && web.client().localIP()==ip && ip[0] && peer[0]==ip[0] &&
    peer[1]==ip[1] && peer[2]==ip[2] && web.hostHeader()==ip.toString();
}
void deny(){web.send(403,"application/json","{}");}
void headers(){
  web.sendHeader("Cache-Control","no-store");
  web.sendHeader("X-Frame-Options","DENY");
  web.sendHeader("Referrer-Policy","no-referrer");
  web.sendHeader("Content-Security-Policy","default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'");
}
bool originOK(){
  return local() && web.header("Origin")==String("http://")+WiFi.softAPIP().toString()
    && web.header("X-Sora")=="setup";
}
// Send from flash without building a second copy of the page in RAM.
// WebServer::send_P ignores short writes. Resume at the first unsent byte.
void sendPage(){
  constexpr size_t total=sizeof(soraPage)-1;
  web.setContentLength(total);
  web.send(200,"text/html; charset=utf-8","");
  auto client=web.client();
  size_t sent=0;
  const uint32_t start=millis();
  while(sent<total && millis()-start<8000U && client.connected()){
    const size_t remaining=total-sent;
    size_t written=client.write(reinterpret_cast<const uint8_t*>(soraPage+sent),
                                remaining>1024 ? 1024 : remaining);
    sent+=written;
    delay(written ? 1 : 10);
  }
  Serial.printf("[SORA] portal sent=%u/%u\n",unsigned(sent),unsigned(total));
  if(sent!=total) client.stop();
}
void login(){
  if(!originOK() || (failures>=5 && millis()-blockedAt<60000)) return deny();
  if(!pin || web.arg("plain")!=String(pin.load())){
    if(++failures>=5) blockedAt=millis();
    return deny();
  }
  failures=0;
  pin=0;
  char value[33];
  for(int i=0;i<4;i++) snprintf(value+8*i,9,"%08lx",(unsigned long)esp_random());
  token=value;activity=millis();
  headers();
  web.send(200,"text/plain",token);
}
void command(){
  if(!originOK() || !token.length() || web.header("X-Session")!=token || millis()-activity>180000) return deny();
  activity=millis();
  headers();
  web.send(200,"application/json",soraRequest(web.arg("plain"),UINT32_MAX));
}
}
uint32_t soraPortalCode(){return pin.load();}
void soraStartPortal(){
  if(running) return;
  char ap[11];
  uint32_t pass=1000000000U+esp_random()%3200000000U;
  snprintf(ap,sizeof(ap),"%010lu",(unsigned long)pass);
  if(!WiFi.softAP(soraDeviceName().c_str(),ap,1,0,1)){
    closedAt=millis();
    Serial.println("[SORA] SoftAP start failed");
    return;
  }
  Serial.println("[SORA] SoftAP ready");
  password=pass;
  opened=millis();running=true;newPin();
  static bool registered=false;
  if(!registered){
  static const char *fields[]={"Origin","X-Sora","X-Session"};
  web.collectHeaders(fields,3);
  web.on("/",HTTP_GET,[](){
    if(!local()) return deny();
    headers();
    // A reloaded tab has lost its in-memory token. Re-authenticate from the LCD.
    if(!pin && token.length()) newPin();
    sendPage();
  });
  web.on("/login",HTTP_POST,login);
  web.on("/network",HTTP_POST,command);
  registered=true;
  }
  web.begin();
}
uint32_t soraPortalPassword(){ return password.load(); }
void soraPortalTick(){
  if(WiFi.status()==WL_CONNECTED) offlineAt=0;
  else if(!offlineAt) offlineAt=millis();
  if(!running){
    if(offlineAt && millis()-offlineAt>=15000U && millis()-closedAt>=30000U) soraStartPortal();
    return;
  }
  if(millis()-opened>=300000){
    running=false;pin=0;password=0;token="";closedAt=millis();
    web.stop();WiFi.softAPdisconnect(true);
    return;
  }
  if(token.length() && millis()-activity>=180000){token="";newPin();}
  web.handleClient();
}
