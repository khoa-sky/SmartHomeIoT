// Copy to secrets.h in this folder. secrets.h is ignored by Git.
// Use separate MQTT users for ESP32 and backend, with topic ACLs on the broker.
#define SMARTHOME_WIFI_SSID "YOUR_WIFI_2G"
#define SMARTHOME_WIFI_PASSWORD "YOUR_WIFI_PASSWORD"
#define SMARTHOME_MQTT_HOST "mqtt.example.com"
#define SMARTHOME_MQTT_PORT 8883
#define SMARTHOME_MQTT_USER "esp32-device-user"
#define SMARTHOME_MQTT_PASSWORD "CHANGE_ME"
#define SMARTHOME_MQTT_USE_TLS true
// Paste the MQTT broker's root CA certificate PEM, including BEGIN/END lines.
static const char* SMARTHOME_MQTT_CA_CERT = R"PEM(-----BEGIN CERTIFICATE-----
REPLACE_WITH_BROKER_ROOT_CA
-----END CERTIFICATE-----)PEM";
