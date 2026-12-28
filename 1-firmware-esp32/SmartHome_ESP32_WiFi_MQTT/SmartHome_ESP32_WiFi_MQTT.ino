#include <WiFi.h>
#include "SoraNetwork.h"
#include "SoraDisplay.h"
#include <atomic>
#include <WiFiClientSecure.h>
#include <time.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT20.h>
#if __has_include("secrets.h")
#include "secrets.h"
#endif

#ifndef SMARTHOME_WIFI_SSID
#define SMARTHOME_WIFI_SSID "TEN_WIFI_CUA_BAN"
#define SMARTHOME_WIFI_PASSWORD "MAT_KHAU_WIFI_CUA_BAN"
#define SMARTHOME_MQTT_HOST "broker.emqx.io"
#define SMARTHOME_MQTT_PORT 1883
#define SMARTHOME_MQTT_USER ""
#define SMARTHOME_MQTT_PASSWORD ""
#define SMARTHOME_MQTT_USE_TLS false
#define SMARTHOME_MQTT_CA_CERT ""
#endif

// ============================================================
//  SMART HOME & GARDEN ESP32 (Vietduino) - BẢN FULL WI-FI & MQTT
//  - Không cần cài thêm thư viện ngoài (Tích hợp sẵn MQTT 3.1.1 trên WiFiClient)
//  - Tương thích 100% với MQTTX, Backend C# (.NET) và Giao diện React
//  - Hoạt động Offline-First: Mất Wi-Fi mạch vẫn chạy độc lập 100% không bị đơ!
// ============================================================

// ---------- CẤU HÌNH WI-FI & MQTT BROKER ----------
const char* WIFI_SSID     = SMARTHOME_WIFI_SSID;
const char* WIFI_PASSWORD = SMARTHOME_WIFI_PASSWORD;

const char* MQTT_HOST     = SMARTHOME_MQTT_HOST;
const uint16_t MQTT_PORT  = SMARTHOME_MQTT_PORT;
const char* MQTT_USER = SMARTHOME_MQTT_USER;
const char* MQTT_PASSWORD = SMARTHOME_MQTT_PASSWORD;
const bool MQTT_USE_TLS = SMARTHOME_MQTT_USE_TLS;
const char* MQTT_CA_CERT = SMARTHOME_MQTT_CA_CERT;
const char* TOPIC_TELEMETRY = "smarthome/khoa2026/telemetry";
const char* TOPIC_COMMAND   = "smarthome/khoa2026/command";

// ---------- CHÂN KẾT NỐI ----------
#define FLAME_PIN      34   // Cảm biến lửa MKE-S04 (IO34)
#define SOIL_PIN       35   // Cảm biến độ ẩm đất LM393 (IO35)
#define PIR_PIN        27   // Cảm biến chuyển động PIR HC-SR501 (IO27)
#define RELAY_PIN      26   // Relay máy bơm (IO26)
#define BUZZER_PIN     19   // Còi báo MKE-M03 (IO19)
#define LED_PIN        18   // LED trên mạch (IO18)

#define RAIN_PIN       23   // Cảm biến nước mưa HS0217V chân DO (IO23)
#define SERVO_PIN      33   // Động cơ Servo SG90 0-180 độ (IO33)
#define LIGHT_PIN      32   // Mạch đèn LED trắng MKE-M01 - Chiếu sáng (IO32)
#define BUTTON_PIN     25   // Nút bấm thông minh (IO25)
#define ALARM_LED_PIN  14   // Cụm 2 Đèn LED đỏ 2 chân - Cảnh báo Cháy & Bơm (IO14)

#define RELAY_ON   HIGH
#define RELAY_OFF  LOW

// ---------- THÔNG SỐ CÓ THỂ CHỈNH ----------
const int NGUONG_LUA = 15;
const unsigned long TG_XAC_NHAN_LUA = 1000;
const unsigned long TG_GIU_BAO      = 3000;

const int NGUONG_DAT_KHO = 30;
const int NGUONG_DAT_UOT = 40;
const int SO_LAN_DAT_KHO_XAC_NHAN = 3;
const unsigned long TG_BOM_CHAY = 2500;
const unsigned long TG_BOM_NGHI = 12000;
const int SO_LAN_TUOI_TOI_DA = 5;

const int GOC_PHOI_DO = 15;                  // Trời nắng: đưa đồ ra ngoài (lùi khỏi chốt 0 độ)
const int GOC_THU_DO  = 165;                 // Trời mưa: thu đồ vào mái hiên (lùi khỏi chốt 180 độ)
const unsigned long TG_CHO_HET_MUA = 2000;   // Lau khô mưa sau 2 giây (2000ms) thì đưa đồ ra lại
const unsigned long TG_DE_GIU_NUT  = 1200;   // Đè giữ nút 1.2 giây (1200ms) để Khóa/Mở cảm biến PIR

// ---------- ĐỐI TƯỢNG ----------
LiquidCrystal_I2C lcd(0x27, 16, 2);
DHT20 dht20;
WiFiClient plainClient;
WiFiClientSecure secureClient;
Client& wifiClient = MQTT_USE_TLS ? static_cast<Client&>(secureClient) : static_cast<Client&>(plainClient);

// ---------- TRẠNG THÁI ----------
enum BomState { BOM_NGHI, BOM_CHAY, BOM_CHO };
BomState bomState = BOM_NGHI;

enum ServoMode { SERVO_AUTO, SERVO_FORCE_OUT, SERVO_FORCE_IN };
ServoMode servoMode = SERVO_AUTO;

int giaTriLua = 4095, rawDat = 4095, phanTramDat = 100;
float nhietDo = 0.0, doAmKhi = 0.0;
bool coNguoi = false, pirTruoc = false, khoaPIR = false;
bool coMua = false;
int demCoMua = 0;
bool denBat = false, denDoBat = false;
int gocServoHienTai = -1;
unsigned long tServoBatDau = 0;
bool servoDangQuay = false;

bool coLua = false;
unsigned long tBatDauLua = 0, tLuaCuoi = 0;

bool testBaoDong = false;
unsigned long tBatDauTestBaoDong = 0;

int demDatKho = 0, soLanTuoi = 0;
bool khoaBom = false;

bool canKhoiPhucLCD = false;
int lcdCheDo = -1;
bool coiBat = false;

bool dangGiuNut = false, daXuLyGiuNut = false;
unsigned long tBatDauNhanNut = 0, tNutCuoi = 0, tTatDenBangNut = 0, tMuaCuoi = 0;
unsigned long tLua = 0, tDat = 0, tMua = 0, tLCD = 0, tSerial = 0, tDHT = 0;
unsigned long tBom = 0, tTatBom = 0, tCoi = 0, tLED = 0;

std::atomic<bool> mqttConnected{false}, motorBusy{false};
QueueHandle_t commands, readings;
struct Message {char text[512];};
bool mqttConnecting = false;
unsigned long tMqttReconnect = 0, tMqttConnectSent = 0, tMqttPub = 0, tMqttPing = 0;
bool canGuiCapNhatNgay = false;

// ============================================================
//  HÀM ĐIỀU KHIỂN THIẾT BỊ DÙNG CHUNG (NÚT VẬT LÝ & WI-FI MQTT)
// ============================================================
void datTrangThaiDen(bool bat) {
  denBat = bat;
  if (!bat) tTatDenBangNut = millis();
  canGuiCapNhatNgay = true;
}

void datCheDoKhoaPIR(bool khoa) {
  khoaPIR = khoa;
  if (khoaPIR) {
    denBat = false;
    digitalWrite(BUZZER_PIN, HIGH);
    delay(300);
    digitalWrite(BUZZER_PIN, LOW);
  } else {
    tTatDenBangNut = millis();
    for (int i = 0; i < 2; i++) {
      digitalWrite(BUZZER_PIN, HIGH);
      delay(80);
      digitalWrite(BUZZER_PIN, LOW);
      if (i == 0) delay(90);
    }
  }
  canGuiCapNhatNgay = true;
}

int docTrungBinh(int pin, int n) {
  long tong = 0;
  for (int i = 0; i < n; i++) tong += analogRead(pin);
  return tong / n;
}

void quayServo(int goc) {
  goc = constrain(goc, 0, 180);
  if (goc == gocServoHienTai) return;
  const bool sent = ledcWrite(SERVO_PIN, map(goc, 0, 180, 102, 491));
  Serial.printf("[SERVO] mode=%s target=%d PWM=%s\n",
                servoMode == SERVO_AUTO ? "AUTO" : (servoMode == SERVO_FORCE_IN ? "IN" : "OUT"),
                goc, sent ? "OK" : "FAILED");
  if (!sent) return;
  gocServoHienTai = goc;

  tServoBatDau = millis();
  servoDangQuay = true;
  canGuiCapNhatNgay = true;
}

void inLCD(uint8_t hang, const char* s) {
  lcd.setCursor(0, hang);
  uint8_t i = 0;
  while (s[i] && i < 16) { lcd.print(s[i]); i++; }
  while (i < 16) { lcd.print(' '); i++; }
}

// Literal strings are shared with the LCD task. No SSIDs or credentials here.
std::atomic<const char*> networkHint{"Dang khoi dong"};
void veManHinhBinhThuong(bool bomOn) {
  char d1[20], d2[20];
  snprintf(d1, sizeof(d1), "T:%.1fC Am:%.0f%%", nhietDo, doAmKhi);
  const char* tt = bomOn ? "BOM:ON" :
                   (coMua ? "MUA:THU" :
                   (khoaBom ? "LOI:DAT" :
                   (khoaPIR ? "PIR:OFF" :
                   (coNguoi ? "PIR:CO" : "PIR:KO"))));
  snprintf(d2, sizeof(d2), "Dat:%d%% %s", phanTramDat, tt);
  inLCD(0, d1);
  inLCD(1, d2);
}

void quetI2C() {
  Serial.println("\n================ KIEM TRA KET NOI PHAN CUNG ================");
  int count = 0;
  for (byte addr = 1; addr < 127; addr++) {
    Wire.beginTransmission(addr);
    if (Wire.endTransmission() == 0) {
      Serial.print("[OK] Phat hien thiet bi I2C tai 0x");
      if (addr < 16) Serial.print("0");
      Serial.print(addr, HEX);
      if (addr == 0x27 || addr == 0x3F) Serial.print(" -> Man hinh LCD1602");
      if (addr == 0x38) Serial.print(" -> Cam bien Nhiet/Am DHT20");
      Serial.println();
      count++;
    }
  }
  if (count == 0) Serial.println("[LOI] Chua tim thay thiet bi I2C!");
  Serial.println("============================================================");
}

// ============================================================
//  CẢM BIẾN LỬA, NÚT BẤM, MƯA & SERVO, ĐÈN, ĐẤT & BƠM
// ============================================================
void capNhatLua() {
  giaTriLua = docTrungBinh(FLAME_PIN, 8);
  unsigned long now = millis();
  if (giaTriLua < NGUONG_LUA) {
    tLuaCuoi = now;
    if (tBatDauLua == 0) tBatDauLua = now;
    if (!coLua && (now - tBatDauLua >= TG_XAC_NHAN_LUA)) {
      coLua = true;
      canGuiCapNhatNgay = true;
    }
  } else {
    tBatDauLua = 0;
    if (coLua && (now - tLuaCuoi >= TG_GIU_BAO)) {
      coLua = false;
      canGuiCapNhatNgay = true;
    }
  }
}

// A single hold starting at power-on is reserved for local recovery.
// Ordinary presses keep the original LIGHT / PIR_LOCK behavior.
std::atomic<bool> recoveryButton{false};
bool showPairing = false;
void capNhatNutBam() {
  if(recoveryButton){
    uint32_t now=millis();
    if(digitalRead(BUTTON_PIN)==HIGH){
      if(now>=6000U && now<=15000U) {
        showPairing = true;
        soraRecoverOnBoot();
      }
      recoveryButton=false;
      tNutCuoi=now;
    }
    return;
  }
  if (bomState == BOM_CHAY || canKhoiPhucLCD || (millis() - tTatBom < 1500)) {
    dangGiuNut = false;
    return;
  }
  bool nutHienTai = digitalRead(BUTTON_PIN);
  unsigned long now = millis();

  if (!dangGiuNut) {
    if (nutHienTai == LOW && (now - tNutCuoi > 250)) {
      delay(60);
      if (digitalRead(BUTTON_PIN) == LOW) {
        dangGiuNut = true;
        daXuLyGiuNut = false;
        tBatDauNhanNut = millis();
      }
    }
  } else {
    if (nutHienTai == LOW) {
      if (!daXuLyGiuNut && (now - tBatDauNhanNut >= TG_DE_GIU_NUT)) {
        daXuLyGiuNut = true;
        datCheDoKhoaPIR(!khoaPIR);
      }
    } else {
      tNutCuoi = now;
      if (!daXuLyGiuNut) datTrangThaiDen(!denBat);
      dangGiuNut = false;
    }
  }
}

void capNhatMuaVaServo() {
  if (servoDangQuay && (millis() - tServoBatDau >= 600)) {
    ledcWrite(SERVO_PIN, 0);
    servoDangQuay = false;
  }
  if (bomState == BOM_CHAY || canKhoiPhucLCD || servoDangQuay) return;

  if (digitalRead(RAIN_PIN) == LOW) {
    tMuaCuoi = millis();
    if (demCoMua < 10) demCoMua++;
    if (demCoMua >= 3 && !coMua) {
      coMua = true;
      canGuiCapNhatNgay = true;
    }
  } else {
    demCoMua = 0;
    if (coMua && (millis() - tMuaCuoi >= TG_CHO_HET_MUA)) {
      coMua = false;
      canGuiCapNhatNgay = true;
    }
  }

  if (servoMode == SERVO_FORCE_OUT) {
    quayServo(GOC_PHOI_DO);
  } else if (servoMode == SERVO_FORCE_IN) {
    quayServo(GOC_THU_DO);
  } else {
    quayServo(coMua ? GOC_THU_DO : GOC_PHOI_DO);
  }
}

void dieuKhienDen() {
  if (!khoaPIR && !denBat && coNguoi && !pirTruoc &&
      (tTatDenBangNut == 0 || (millis() - tTatDenBangNut > 5000))) {
    denBat = true;
    canGuiCapNhatNgay = true;
  }
  pirTruoc = coNguoi;

  if (denBat) {
    pinMode(LIGHT_PIN, OUTPUT);
    digitalWrite(LIGHT_PIN, HIGH);
  } else {
    pinMode(LIGHT_PIN, INPUT);
  }
}

void dieuKhienDenCanhBao() {
  if (testBaoDong && (millis() - tBatDauTestBaoDong >= 2000)) {
    testBaoDong = false;
    canGuiCapNhatNgay = true;
  }

  if (coLua || testBaoDong) {
    denDoBat = coiBat;
  } else if (bomState == BOM_CHAY) {
    denDoBat = ((millis() / 250) % 2 == 0);
  } else {
    denDoBat = false;
  }
  digitalWrite(ALARM_LED_PIN, denDoBat ? HIGH : LOW);
}

void capNhatDat() {
  if (bomState == BOM_CHAY) return;
  rawDat = docTrungBinh(SOIL_PIN, 8);
  phanTramDat = constrain(map(rawDat, 4095, 1300, 0, 100), 0, 100);
  if (phanTramDat < NGUONG_DAT_KHO) {
    if (demDatKho < 100) demDatKho++;
  } else {
    demDatKho = 0;
  }
  if (phanTramDat >= NGUONG_DAT_UOT) {
    soLanTuoi = 0;
    khoaBom = false;
  }
}

void batDauBom() {
  if (soLanTuoi >= SO_LAN_TUOI_TOI_DA) {
    khoaBom = true;
    canGuiCapNhatNgay = true;
    return;
  }
  soLanTuoi++;
  veManHinhBinhThuong(true);
  delay(50);
  digitalWrite(RELAY_PIN, RELAY_ON);
  bomState = BOM_CHAY;
  tBom = millis();
  canGuiCapNhatNgay = true;
}

void tatBom() {
  digitalWrite(RELAY_PIN, RELAY_OFF);
  bomState = BOM_CHO;
  tTatBom = millis();
  canKhoiPhucLCD = true;
  canGuiCapNhatNgay = true;
}

void capNhatBom() {
  unsigned long now = millis();
  switch (bomState) {
    case BOM_NGHI:
      if (!coLua && !khoaBom && demDatKho >= SO_LAN_DAT_KHO_XAC_NHAN) batDauBom();
      break;
    case BOM_CHAY:
      if (coLua || (now - tBom >= TG_BOM_CHAY)) tatBom();
      break;
    case BOM_CHO:
      if (now - tTatBom >= TG_BOM_NGHI) {
        bomState = BOM_NGHI;
        demDatKho = 0;
      }
      break;
  }
}

void capNhatDHT() {
  if (bomState == BOM_CHAY || canKhoiPhucLCD) return;
  unsigned long now = millis();
  if (now - tDHT < 1500) return;
  tDHT = now;
  if (dht20.read() == DHT20_OK) {
    nhietDo = dht20.getTemperature();
    doAmKhi = dht20.getHumidity();
  }
}

void dieuKhienCoi() {
  if (!coLua && !testBaoDong) {
    digitalWrite(BUZZER_PIN, LOW);
    coiBat = false;
    return;
  }
  unsigned long now = millis();
  if (coiBat && (now - tCoi >= 150)) {
    coiBat = false;
    digitalWrite(BUZZER_PIN, LOW);
    tCoi = now;
  } else if (!coiBat && (now - tCoi >= 100)) {
    coiBat = true;
    digitalWrite(BUZZER_PIN, HIGH);
    tCoi = now;
  }
}

void capNhatLCD() {
  if (bomState == BOM_CHAY) return;
  unsigned long now = millis();
  if (canKhoiPhucLCD) {
    if (now - tTatBom < 150) return;
    lcd.init();
    lcd.backlight();
    lcd.clear();
    canKhoiPhucLCD = false;
    lcdCheDo = -1;
  }
  if (now - tLCD < 300) return;
  tLCD = now;
  int cheDo = coLua ? 1 : 0;
  if (cheDo != lcdCheDo) {
    lcd.clear();
    lcdCheDo = cheDo;
  }
  if (coLua) {
    lcd.backlight();
    inLCD(0, "!! CANH BAO !!");
    inLCD(1, "PHAT HIEN LUA!");
  } else if (recoveryButton) {
    inLCD(0, "Ghep may moi");
    inLCD(1, now<6000U ? "Giu nut 6 giay" : now<=15000U ? "Tha nut de ghep" : "Qua gio. Tha nut");
  } else {
    const uint32_t pair = showPairing ? soraPairCode() : 0;
    const uint32_t pass = soraPortalPassword();
    const uint32_t pin = soraPortalCode();
    const bool joined = pass && WiFi.softAPgetStationNum() > 0;
    const bool online = WiFi.status() == WL_CONNECTED && WiFi.localIP() != IPAddress(0,0,0,0);
    char line[17];
    switch (setupPage(online, joined, pass, pin, pair)) {
      case SetupPage::Pair:
        snprintf(line,sizeof(line),"Ma ghep: %06lu",(unsigned long)pair);
        inLCD(0,soraDeviceName().c_str());
        inLCD(1,line);
        break;
      case SetupPage::AccessPoint:
        snprintf(line,sizeof(line),"MK AP:%010lu",(unsigned long)pass);
        inLCD(0,soraDeviceName().c_str());
        inLCD(1,line);
        break;
      case SetupPage::Login:
        snprintf(line,sizeof(line),"Ma web: %06lu",(unsigned long)pin);
        inLCD(0,WiFi.softAPIP().toString().c_str());
        inLCD(1,line);
        break;
      case SetupPage::Configure:
        inLCD(0,WiFi.softAPIP().toString().c_str());
        inLCD(1,"Chon Wi-Fi");
        break;
      case SetupPage::Sensors:
        veManHinhBinhThuong(false);
        break;
    }
  }
}

void nhapNhayLED() {
  static bool trangThai = false;
  if (millis() - tLED >= 500) {
    tLED = millis();
    trangThai = !trangThai;
    digitalWrite(LED_PIN, trangThai);
  }
}

// ============================================================
//  BỘ GIAO TIẾP MQTT 3.1.1 TÍCH HỢP SẴN (KHÔNG CẦN THƯ VIỆN NGOÀI)
// ============================================================
void mqttWriteLength(uint8_t* buf, int& idx, int len) {
  do {
    uint8_t d = len % 128;
    len /= 128;
    if (len > 0) d |= 0x80;
    buf[idx++] = d;
  } while (len > 0);
}

bool mqttPublish(const char* topic, const char* payload) {
  if (!wifiClient.connected()) return false;
  int tLen = strlen(topic);
  int pLen = strlen(payload);
  int remLen = 2 + tLen + pLen;
  uint8_t header[8];
  int hIdx = 0;
  header[hIdx++] = 0x30; // PUBLISH QoS 0
  mqttWriteLength(header, hIdx, remLen);
  header[hIdx++] = (tLen >> 8) & 0xFF;
  header[hIdx++] = tLen & 0xFF;

  wifiClient.write(header, hIdx);
  wifiClient.write((const uint8_t*)topic, tLen);
  wifiClient.write((const uint8_t*)payload, pLen);
  return true;
}

String netTopic(const char *suffix){
  return "smarthome/khoa2026/network/"+soraDeviceName()+"/"+suffix;
}
bool mqttSubscribe(const char* topic, uint8_t packetId) {
  if (!wifiClient.connected()) return false;
  int tLen = strlen(topic);
  int remLen = 2 + 2 + tLen + 1;
  uint8_t pkt[128];
  int idx = 0;
  pkt[idx++] = 0x82; // SUBSCRIBE
  mqttWriteLength(pkt, idx, remLen);
  pkt[idx++] = 0x00; pkt[idx++] = packetId;
  pkt[idx++] = (tLen >> 8) & 0xFF;
  pkt[idx++] = tLen & 0xFF;
  memcpy(&pkt[idx], topic, tLen);
  idx += tLen;
  pkt[idx++] = 0x00; // QoS 0
  wifiClient.write(pkt, idx);
  return true;
}

void xuLyLenhMqtt(const String& json) {
  Serial.println("[MQTT NHAN LENH] " + json);

  String upper = json;
  upper.toUpperCase();

  if (upper.indexOf("\"LIGHT\"") >= 0) {
    if (upper.indexOf("\"ON\"") >= 0 || upper.indexOf("TRUE") >= 0) datTrangThaiDen(true);
    else if (upper.indexOf("\"OFF\"") >= 0 || upper.indexOf("FALSE") >= 0) datTrangThaiDen(false);
    else if (upper.indexOf("\"TOGGLE\"") >= 0) datTrangThaiDen(!denBat);
  }
  else if (upper.indexOf("\"PIR_LOCK\"") >= 0) {
    if (upper.indexOf("\"UNLOCK\"") >= 0 || upper.indexOf("FALSE") >= 0) datCheDoKhoaPIR(false);
    else if (upper.indexOf("\"LOCK\"") >= 0 || upper.indexOf("TRUE") >= 0) datCheDoKhoaPIR(true);
    else if (upper.indexOf("\"TOGGLE\"") >= 0) datCheDoKhoaPIR(!khoaPIR);
  }
  else if (upper.indexOf("\"SERVO\"") >= 0) {
    if (upper.indexOf("\"OUT\"") >= 0) {
      servoMode = SERVO_FORCE_OUT;
      quayServo(GOC_PHOI_DO);
      canGuiCapNhatNgay = true;
    }
    else if (upper.indexOf("\"IN\"") >= 0) {
      servoMode = SERVO_FORCE_IN;
      quayServo(GOC_THU_DO);
      canGuiCapNhatNgay = true;
    }
    else if (upper.indexOf("\"AUTO\"") >= 0) {
      servoMode = SERVO_AUTO;
      quayServo(coMua ? GOC_THU_DO : GOC_PHOI_DO);
      canGuiCapNhatNgay = true;
    }
  }
  else if (upper.indexOf("\"PUMP\"") >= 0) {
    if (upper.indexOf("\"UNLOCK\"") >= 0) {
      khoaBom = false;
      soLanTuoi = 0;
      canGuiCapNhatNgay = true;
    } else if (upper.indexOf("\"START\"") >= 0) {
      if (!coLua) {
        khoaBom = false;
        if (soLanTuoi >= SO_LAN_TUOI_TOI_DA) soLanTuoi = 0;
        if (bomState != BOM_CHAY) batDauBom();
      }
    } else if (upper.indexOf("\"STOP\"") >= 0) {
      if (bomState == BOM_CHAY) tatBom();
    }
  }
  else if (upper.indexOf("\"ALARM_TEST\"") >= 0) {
    if (upper.indexOf("\"OFF\"") >= 0 || upper.indexOf("FALSE") >= 0) {
      testBaoDong = false;
      denDoBat = false;
      digitalWrite(ALARM_LED_PIN, LOW);
      digitalWrite(BUZZER_PIN, LOW);
      coiBat = false;
    } else {
      testBaoDong = true;
      tBatDauTestBaoDong = millis();
      coiBat = true;
      denDoBat = true;
      tCoi = millis();
      digitalWrite(BUZZER_PIN, HIGH);
      digitalWrite(ALARM_LED_PIN, HIGH);
    }
    canGuiCapNhatNgay = true;
  }
}

void docGoiTinMqtt() {
  while (wifiClient.connected() && wifiClient.available() >= 2) {
    uint8_t type = wifiClient.read();
    int mult = 1, remLen = 0;
    uint8_t enc;
    do {
      unsigned long tEnc = millis();
      while (!wifiClient.available() && (millis() - tEnc < 20)) {}
      if (!wifiClient.available()) return;
      enc = wifiClient.read();
      remLen += (enc & 127) * mult;
      mult *= 128;
    } while ((enc & 128) != 0);

    uint8_t buf[1200];
    int nRead = 0;
    unsigned long tWait = millis();
    while (nRead < remLen && (millis() - tWait < 80)) {
      if (wifiClient.available()) {
        int c = wifiClient.read();
        if (nRead < 1199) buf[nRead] = (uint8_t)c;
        nRead++;
      }
    }

    if(nRead!=remLen){ wifiClient.stop();mqttConnected=false;return; }
    // Gói CONNACK (0x20): xác nhận kết nối MQTT 3.1.1 thành công (Non-blocking)
    if (type == 0x20 && nRead >= 2) {
      if (buf[1] == 0x00) {
        mqttConnected = true;
        mqttConnecting = false;
        mqttSubscribe(TOPIC_COMMAND,1);
        if(MQTT_USE_TLS) mqttSubscribe(netTopic("request").c_str(),2);
        Serial.printf("[MQTT OK] Da ket noi %s:%d | Subscribed: %s\n", MQTT_HOST, MQTT_PORT, TOPIC_COMMAND);
        tMqttPub = 0;
      } else {
        Serial.printf("[MQTT LOI] Broker tu choi CONNACK (rc=%d)\n", buf[1]);
        mqttConnected = false;
        mqttConnecting = false;
        wifiClient.stop();
      }
    }
    // Gói PUBLISH (0x30..0x3F): nhận lệnh JSON điều khiển từ Backend C# / MQTTX
    else if ((type & 0xF0) == 0x30 && nRead >= 2) {
      int topicLen = (buf[0] << 8) | buf[1];
      int payloadStart = 2 + topicLen;
      if (((type >> 1) & 0x03) > 0) payloadStart += 2; // Bỏ qua Packet ID nếu QoS > 0
      if(MQTT_USE_TLS && type==0x30 && nRead<1199 && payloadStart<nRead &&
         String((char*)buf+2,topicLen)==netTopic("request")){
        String reply=soraRemote(String((char*)buf+payloadStart,nRead-payloadStart));
        if(reply.length()) mqttPublish(netTopic("response").c_str(),reply.c_str());
        continue;
      }
      if (payloadStart < nRead && payloadStart < 511) {
        buf[min(nRead, 511)] = '\0';
        String payload = String((char*)&buf[payloadStart]);
        Message incoming{};
        if (nRead <= 511 && topicLen == strlen(TOPIC_COMMAND) &&
            !memcmp(buf+2, TOPIC_COMMAND, topicLen) && !(type & 1)) {
          payload.toCharArray(incoming.text,sizeof(incoming.text));
          xQueueSend(commands,&incoming,0);
        }
      }
    }
  }
}

void guiTelemetryMqtt() {
  if (!mqttConnected) return;
  const char* svMode = (servoMode == SERVO_FORCE_OUT) ? "OUT" :
                       ((servoMode == SERVO_FORCE_IN) ? "IN" : "AUTO");
  char json[380];
  snprintf(json, sizeof(json),
    "{\"temp\":%.1f,\"hum\":%.0f,\"soil\":%d,\"flame\":%d,\"fireAlert\":%s,"
    "\"pir\":%s,\"pirLocked\":%s,\"rain\":%s,\"servoAngle\":%d,\"servoMode\":\"%s\","
    "\"lightOn\":%s,\"redLedOn\":%s,\"pumpOn\":%s,\"pumpLocked\":%s,\"pumpCount\":%d}",
    nhietDo, doAmKhi, phanTramDat, giaTriLua, coLua ? "true" : "false",
    coNguoi ? "true" : "false", khoaPIR ? "true" : "false",
    coMua ? "true" : "false", gocServoHienTai, svMode,
    denBat ? "true" : "false", denDoBat ? "true" : "false",
    (bomState == BOM_CHAY) ? "true" : "false", khoaBom ? "true" : "false", soLanTuoi
  );
  Message sample{};
  strlcpy(sample.text,json,sizeof(sample.text));
  xQueueOverwrite(readings,&sample);
}

void capNhatWiFiVaMqtt() {
  static uint32_t offlineSince=0, lastClockSync=0, brokerDownSince=0;
  static bool tlsFailed=false;
  if (WiFi.status() != WL_CONNECTED) {
    networkHint="Dang tim WiFi";
    if (wifiClient.connected()) wifiClient.stop();
    if(!offlineSince) offlineSince=millis();
    if(millis()-offlineSince>=15000U){
      soraStartBle();
      offlineSince=millis();
    }
    brokerDownSince=0;
    lastClockSync=0;
    mqttConnected = false;
    mqttConnecting = false;
    return;
  }

  offlineSince=0;
  unsigned long now = millis();
  // If DNS, NTP or the broker stays unreachable, allow local setup again.
  // Give TLS an interval between windows, and never start BLE over a live socket.
  if(mqttConnected) brokerDownSince=0;
  else if(!brokerDownSince) brokerDownSince=now;
  else if(now-brokerDownSince>=75000U && !wifiClient.connected() && !motorBusy.load()){
    soraStartBle();
    brokerDownSince=now;
  }
  if(MQTT_USE_TLS && (!lastClockSync || (time(nullptr)<1704067200 && now-lastClockSync>=30000U))){
    configTime(0,0,"pool.ntp.org","time.google.com","time.cloudflare.com");
    lastClockSync=now;
  }
  if (!wifiClient.connected()) {
    mqttConnected = false;
    mqttConnecting = false;
    // Không thực hiện TCP connect mới khi bơm/servo đang chạy để ưu tiên nguồn & tránh sụt áp
    if (motorBusy.load()) return;
    if (tMqttReconnect != 0 && (now - tMqttReconnect < 5000)) return; // Thử kết nối lại mỗi 5 giây
    tMqttReconnect = now;

    if (MQTT_USE_TLS) {
      if (strlen(MQTT_CA_CERT)==0) {networkHint="Thieu CA";Serial.println("[MQTT] CA missing");return;}
      if (time(nullptr)<1704067200) {networkHint="Cho dong bo gio";Serial.println("[MQTT] Waiting for NTP");return;}
      // mbedTLS uses two 16 KiB record buffers plus handshake allocations.
      // Avoid exhausting the heap while provisioning is active.
      if ((ESP.getFreeHeap()<57344U || ESP.getMaxAllocHeap()<18432U || tlsFailed)
          && !soraMakeRoomForTls()) {networkHint="Cho BLE / TLS";return;}
      IPAddress broker;
      if(!WiFi.hostByName(MQTT_HOST,broker)){
        networkHint="Loi DNS";
        Serial.println("[MQTT] DNS failed");
        return;
      }
      secureClient.setCACert(MQTT_CA_CERT);
      secureClient.setHandshakeTimeout(12);
    }
    networkHint="Dang noi VPS";
    bool socketConnected = MQTT_USE_TLS
      ? secureClient.connect(MQTT_HOST, MQTT_PORT, 5000)
      : plainClient.connect(MQTT_HOST, MQTT_PORT, 400);
    if(!socketConnected && MQTT_USE_TLS){
      networkHint="Loi TLS / TCP";
      char detail[96]={};
      int error=secureClient.lastError(detail,sizeof(detail));
      Serial.printf("[MQTT] TLS/TCP failed code=%d heap=%u largest=%u min=%u\n",
                    error,ESP.getFreeHeap(),ESP.getMaxAllocHeap(),ESP.getMinFreeHeap());
      tlsFailed=true;
      secureClient.stop();
      tMqttReconnect=millis();
      return;
    }
    if (socketConnected) {
      tlsFailed=false;
      networkHint="Cho MQTT";
      String clientId = "VietduinoESP32-" + String((uint32_t)ESP.getEfuseMac(), HEX);
      int idLen = clientId.length();
      bool hasCredentials = strlen(MQTT_USER) > 0 && strlen(MQTT_PASSWORD) > 0;
      int userLen = strlen(MQTT_USER), passwordLen = strlen(MQTT_PASSWORD);
      int remLen = 10 + 2 + idLen + (hasCredentials ? 4 + userLen + passwordLen : 0);
      uint8_t pkt[256];
      if ((MQTT_USE_TLS && !hasCredentials) ||
          (strlen(MQTT_USER) > 0) != (strlen(MQTT_PASSWORD) > 0) ||
          remLen + 5 > sizeof(pkt)) {
        Serial.println("[MQTT CONFIG] Thieu tai khoan hoac CONNECT vuot 256 byte");
        wifiClient.stop();
        return;
      }
      int idx = 0;
      pkt[idx++] = 0x10; // CONNECT
      mqttWriteLength(pkt, idx, remLen);
      pkt[idx++] = 0x00; pkt[idx++] = 0x04;
      pkt[idx++] = 'M';  pkt[idx++] = 'Q'; pkt[idx++] = 'T'; pkt[idx++] = 'T';
      pkt[idx++] = 0x04; // Protocol Level 4 (MQTT 3.1.1)
      pkt[idx++] = hasCredentials ? 0xC2 : 0x02; // Username + Password + Clean Session
      pkt[idx++] = 0x00; pkt[idx++] = 30; // Keep Alive 30s
      pkt[idx++] = (idLen >> 8) & 0xFF;
      pkt[idx++] = idLen & 0xFF;
      memcpy(&pkt[idx], clientId.c_str(), idLen);
      idx += idLen;
      if (hasCredentials) {
        pkt[idx++] = (userLen >> 8) & 0xFF;
        pkt[idx++] = userLen & 0xFF;
        memcpy(&pkt[idx], MQTT_USER, userLen); idx += userLen;
        pkt[idx++] = (passwordLen >> 8) & 0xFF;
        pkt[idx++] = passwordLen & 0xFF;
        memcpy(&pkt[idx], MQTT_PASSWORD, passwordLen); idx += passwordLen;
      }
      if(wifiClient.write(pkt,idx)!=size_t(idx)){
        Serial.println("[MQTT] CONNECT write failed");
        wifiClient.stop();
        return;
      }
      mqttConnecting = true;
      tMqttConnectSent = millis();
      tMqttPing = tMqttConnectSent;
    }
    return;
  }

  docGoiTinMqtt();

  // Nếu gửi CONNECT nhưng quá 4 giây Broker chưa trả CONNACK -> đóng socket để thử lại
  if (!mqttConnected) {
    if (mqttConnecting && (now - tMqttConnectSent >= 4000)) {
      Serial.println("[MQTT TIMEOUT] Khong nhan duoc CONNACK, se thu ket noi lai...");
      mqttConnecting = false;
      wifiClient.stop();
    }
    return;
  }

  Message sample;
  if (xQueueReceive(readings,&sample,0)==pdTRUE) mqttPublish(TOPIC_TELEMETRY,sample.text);

  if (now - tMqttPing >= 15000) {
    tMqttPing = now;
    const uint8_t pingReq[2] = {0xC0, 0x00};
    wifiClient.write(pingReq, 2);
  }
}

void inSerial() {
  if (millis() - tSerial < 500) return;
  tSerial = millis();

  const char* bom = (bomState == BOM_CHAY) ? "ON" : "OFF";
  const char* ttPir = khoaPIR ? "KHOA" : (coNguoi ? "CO" : "KO");
  const char* net = (WiFi.status() == WL_CONNECTED) ? (mqttConnected ? "MQTT:OK" : "WIFI:OK") : "OFFLINE";

  Serial.printf("[%s] Nhiet:%.1f*C | AmKhi:%.0f%% | Dat:%d%% | PIR:%s | Mua:%s | DenTrang:%s | DenDo:%s | Lua:%d | Bom:%s",
                net, nhietDo, doAmKhi, phanTramDat, ttPir,
                coMua ? "CO_MUA" : "Kho",
                denBat ? "ON" : "OFF",
                denDoBat ? "NHAY" : "OFF",
                giaTriLua, bom);
  if (khoaBom) Serial.print(" [KHOA BOM]");
  if (coLua)   Serial.print(" ==> [BAO CHAY!]");
  Serial.println();
}

// ============================================================
//  SETUP & LOOP
// ============================================================
void networkWorker(void*) {
  while(recoveryButton && millis()<=15000U) vTaskDelay(pdMS_TO_TICKS(20));
  // Explicit one-time provisioning is only enabled in a private board build.
#if defined(SORA_IMPORT_INITIAL_WIFI_ONCE) && SORA_IMPORT_INITIAL_WIFI_ONCE
  soraStart(WIFI_SSID,WIFI_PASSWORD,true);
#else
  soraStart(WIFI_SSID,WIFI_PASSWORD);
#endif
  for (;;) {
    if (soraTick(mqttConnected)) {
      wifiClient.stop();
      mqttConnected=false;
      mqttConnecting=false;
      xQueueReset(commands);
      xQueueReset(readings);
    } else capNhatWiFiVaMqtt();
    vTaskDelay(pdMS_TO_TICKS(10));
  }
}

void setup() {
  Serial.begin(115200);
  Serial.printf("[SORA] firmware=%s LCD=setup-v2 portal=v3\n",SORA_FIRMWARE_VERSION);

  pinMode(RELAY_PIN, OUTPUT);     digitalWrite(RELAY_PIN, RELAY_OFF);
  pinMode(BUZZER_PIN, OUTPUT);    digitalWrite(BUZZER_PIN, LOW);
  pinMode(LIGHT_PIN, INPUT);
  pinMode(ALARM_LED_PIN, OUTPUT); digitalWrite(ALARM_LED_PIN, LOW);

  pinMode(LED_PIN, OUTPUT);
  pinMode(FLAME_PIN, INPUT);
  pinMode(SOIL_PIN, INPUT);
  pinMode(PIR_PIN, INPUT);
  pinMode(RAIN_PIN, INPUT_PULLUP);
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  recoveryButton=digitalRead(BUTTON_PIN)==LOW;

  if(!ledcAttach(SERVO_PIN, 50, 12)) Serial.println("[SERVO] PWM init failed");
  quayServo(GOC_PHOI_DO);

  Wire.begin(21, 22);
  Wire.setClock(50000);
  delay(200);
  quetI2C();

  dht20.begin();
  lcd.init();
  lcd.backlight();
  inLCD(0, "SMART HOME ESP32");
  inLCD(1, "KHOI DONG WIFI..");

  // Khởi động Wi-Fi chế độ chạy ngầm (Non-blocking: không dùng while() chờ tránh treo mạch!)
  commands=xQueueCreate(4,sizeof(Message));
  readings=xQueueCreate(1,sizeof(Message));
  if (!commands || !readings || xTaskCreate(networkWorker,"sora-net",14336,nullptr,1,nullptr)!=pdPASS)
    Serial.println("[SORA] Network unavailable. Local controls active.");

  if (dht20.read() == DHT20_OK) {
    nhietDo = dht20.getTemperature();
    doAmKhi = dht20.getHumidity();
  }
  tDHT = millis();
  capNhatDat();

  digitalWrite(BUZZER_PIN, HIGH);
  digitalWrite(ALARM_LED_PIN, HIGH);
  delay(120);
  digitalWrite(BUZZER_PIN, LOW);
  digitalWrite(ALARM_LED_PIN, LOW);

  delay(600);
  lcd.clear();
  lcdCheDo = -1;
}

void loop() {
  unsigned long now = millis();
  coNguoi = (digitalRead(PIR_PIN) == HIGH);

  capNhatNutBam();
  if (now - tLua >= 100) { tLua = now; capNhatLua(); }
  if (now - tDat >= 500) { tDat = now; capNhatDat(); }
  if (now - tMua >= 200) { tMua = now; capNhatMuaVaServo(); }

  capNhatBom();
  capNhatDHT();
  dieuKhienCoi();
  dieuKhienDen();
  dieuKhienDenCanhBao();
  capNhatLCD();
  nhapNhayLED();
  motorBusy=bomState==BOM_CHAY || servoDangQuay;
  Message incoming;
  if(commands && xQueueReceive(commands,&incoming,0)==pdTRUE && mqttConnected)
    xuLyLenhMqtt(String(incoming.text));
  static uint32_t lastSample=0;
  if(readings && mqttConnected && (canGuiCapNhatNgay || now-lastSample>=1000)){
    guiTelemetryMqtt();
    lastSample=now;
    canGuiCapNhatNgay=false;
  }
  inSerial();
}
