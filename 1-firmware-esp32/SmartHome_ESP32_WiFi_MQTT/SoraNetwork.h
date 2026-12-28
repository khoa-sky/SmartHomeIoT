#pragma once
#include <Arduino.h>

constexpr char SORA_FIRMWARE_VERSION[] = "1.3.0";

// Network task only. A true return means the old MQTT socket must be discarded.
void soraStart(const char *initialSSID, const char *initialPassword,bool importOnce=false);
bool soraTick(bool mqttOnline);
void soraStartBle();
bool soraMakeRoomForTls();
String soraRequest(const String &request, uint32_t owner, bool nearby=false, bool remote=false);
String soraRemote(const String &frame);
String soraPair(const String &peer,const String &pinned);
String soraDeviceName();
void soraStartPortal();
void soraPortalTick();
uint32_t soraPortalCode();
void soraRecoverOnBoot();
uint32_t soraPairCode();
void soraBleTick();
bool soraOtpMode();
bool soraProvisioning();
const char *soraClaim(uint32_t session, String &secret);
const char *soraConfirm(uint32_t session, const char *secret);
String soraPairWeb(const String &peer64);
bool soraRevokeWeb();
uint32_t soraPortalPassword();
