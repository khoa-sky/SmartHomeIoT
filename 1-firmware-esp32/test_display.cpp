#include "SmartHome_ESP32_WiFi_MQTT/SoraDisplay.h"
using P = SetupPage;
static_assert(setupPage(false,false,true,true,false)==P::AccessPoint,"waiting for phone");
static_assert(setupPage(false,true,true,true,false)==P::Login,"phone joined");
static_assert(setupPage(false,true,true,false,false)==P::Configure,"PIN consumed");
static_assert(setupPage(true,true,true,false,false)==P::Sensors,"Wi-Fi connected");
static_assert(setupPage(true,false,true,true,false)==P::Sensors,"auto connected");
static_assert(setupPage(true,true,true,true,false)==P::Login,"local setup while online");
static_assert(setupPage(false,false,true,false,false)==P::AccessPoint,"phone left");
static_assert(setupPage(false,false,false,true,false)==P::Sensors,"AP closed");
static_assert(setupPage(false,false,true,true,true)==P::Pair,"explicit BLE recovery");
