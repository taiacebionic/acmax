#pragma once

#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <PubSubClient.h>
#include <LittleFS.h>
#include <ArduinoJson.h>
#include <esp_task_wdt.h>

// =================================================================
// KONFIGURASI CLOUD MQTTS (TLS 8883) & HTTPS DOWNLOAD
// =================================================================
// Tukar MQTT_HOST, MQTT_USER & MQTT_PASS apabila VPS DigitalOcean siap.
// Lalai sementara: "broker.emqx.io" (broker awam TLS 8883 untuk ujian).
static const char*    MQTT_HOST = "broker.emqx.io";
static const uint16_t MQTT_PORT = 8883;
static const char*    MQTT_USER = "";
static const char*    MQTT_PASS = "";

// 0 = setInsecure() (ujian sementara broker awam / sijil self-signed)
// 1 = Pengesahan ketat sijil CA Let's Encrypt (ISRG Root X1) untuk produksi VPS
#define USE_STRICT_TLS 0

static constexpr uint16_t      MQTT_BUFFER_SIZE          = 3072;
static constexpr uint16_t      MQTT_KEEPALIVE_S          = 30;
static constexpr uint16_t      TLS_HANDSHAKE_TIMEOUT_S   = 5;
static constexpr unsigned long MQTT_RECONNECT_INTERVAL_MS = 5000UL;
static constexpr unsigned long MQTT_HEARTBEAT_INTERVAL_MS = 30000UL;

// Sijil CA Let's Encrypt: ISRG Root X1 (sah sehingga Jun 2035)
static const char ISRG_ROOT_X1_CA[] PROGMEM = R"EOF(
-----BEGIN CERTIFICATE-----
MIIFazCCA1OgAwIBAgIRAIIQz7DSQONZRGPgu2OCiwAwDQYJKoZIhvcNAQELBQAwTzELMAkGA1UE
BhMCVVMxKTAnBgNVBAoTIEludGVybmV0IFNlY3VyaXR5IFJlc2VhcmNoIEdyb3VwMRUwEwYDVQQD
EwxJU1JHIFJvb3QgWDEwHhcNMTUwNjA0MTEwNDM4WhcNMzUwNjA0MTEwNDM4WjBPMQswCQYDVQQG
EwJVUzEpMCcGA1UEChMgSW50ZXJuZXQgU2VjdXJpdHkgUmVzZWFyY2ggR3JvdXAxFTATBgNVBAMT
DElTUkcgUm9vdCBYMTCCAiIwDQYJKoZIhvcNAQEBBQADggIPADCCAgoCggIBAK3oJHP0FDfzm54r
Vygch77ct984kIxuPOZXoHj3dcKi/vVqbvYATyjb3miGbESTtrFj/RQSa78f0uoxmyF+0TM8ukj1
3Xnfs7j/EvEhmkvBioZxaUpmZmyPfjxwv60pIgbz5MDmgK7iS4+3mX6UA5/TR5d8mUgjU+g4rk8K
b4Mu0UlXjIB0ttov0DiNewNwIRt18jA8+o+u3dpjq+sWT8KOEUt+zwvo/7V3LvSye0rgTBIlDHCN
Aymg4VMk7BPZ7hm/ELNKjD+Jo2FR3qyHB5T0Y3HsLuJvW5iB4YlcNHlsdu87kGJ55tukmi8mxdAQ
4Q7e2RCOFvu396j3x+UCB5iPNgiV5+I3lg02dZ77DnKxHZu8A/lJBdiB3QW0KtZB6awBdpUKD9jf
1b0SHzUvKBds0pjBqAlkd25HN7rOrFleaJ1/ctaJxQZBKT5ZPt0m9STJEadao0xAH0ahmbWnOlFu
hjuefXKnEgV4We0+UXgVCwOPjdAvBbI+e0ocS3MFEvzG6uBQE3xDk3SzynTnjh8BCNAw1FtxNrQH
usEwMFxIt4I7mKZ9YIqioymCzLq9gwQbooMDQaHWBfEbwrbwqHyGO0aoSCqI3Haadr8faqU9GY/r
OPNk3sgrDQoo//fb4hVC1CLQJ13hef4Y53CIrU7m2Ys6xt0nUW7/vGT1M0NPAgMBAAGjQjBAMA4G
A1UdDwEB/wQEAwIBBjAPBgNVHRMBAf8EBTADAQH/MB0GA1UdDgQWBBR5tFnme7bl5AFzgAiIyBpY
9umbbjANBgkqhkiG9w0BAQsFAAOCAgEAVR9YqbyyqFDQDLHYGmkgJykIrGF1XIpu+ILlaS/V9lZL
ubhzEFnTIZd+50xx+7LSYK05qAvqFyFWhfFQDlnrzuBZ6brJFe+GnY+EgPbk6ZGQ3BebYhtF8GaV
0nxvwuo77x/Py9auJ/GpsMiu/X1+mvoiBOv/2X/qkSsisRcOj/KKNFtY2PwByVS5uCbMiogziUwt
hDyC3+6WVwW6LLv3xLfHTjuCvjHIInNzktHCgKQ5ORAzI4JMPJ+GslWYHb4phowim57iaztXOoJw
TdwJx4nLCgdNbOhdjsnvzqvHu7UrTkXWStAmzOVyyghqpZXjFaH3pO3JLF+l+/+sKAIuvtd7u+Nx
e5AW0wdeRlN8NwdCjNPElpzVmbUq4JUagEiuTDkHzsxHpFKVK7q4+63SM1N95R1NbdWhscdCb+ZA
JzVcoyi3B43njTOQ5yOf+1CceWxG1bQVs5ZufpsMljq4Ui0/1lvh+wjChP4kqKOJ2qxq4RgqsahD
YVvTH9w7jXbyLeiNdd8XM2w9U/t7y0Ff/9yi0GE44Za4rF2LN9d11TPAmRGunUHBcnWEvgJBQl9n
JEiU0Zsnvgc/ubhPgXRR4Xq37Z0j4r7g1SgEEzwxA57demyPxgcYxn/eR44/KJ4EBs+lVDR3veyJ
m+kXQ99b21/+jh5Xos1AnX5iItreGCc=
-----END CERTIFICATE-----
)EOF";

// =================================================================
// KEADAAN DALAMAN CLOUD MQTTS
// =================================================================
static WiFiClientSecure mqttSecureClient;
static PubSubClient     mqttClient(mqttSecureClient);

static bool          cloudMqttInitialized = false;
static String        mqttTopicCmd         = "";
static String        mqttTopicStatus      = "";
static String        mqttClientId         = "";
static unsigned long lastMqttAttemptMs    = 0;
static unsigned long lastMqttHeartbeatMs  = 0;

// Tugas tertunda (dilaksanakan di luar callback PubSubClient untuk kestabilan stack & RAM TLS)
static bool   mqttPublishStatusNow    = false;
static bool   pendingResetWiFi        = false;
static bool   pendingPrayerSync       = false;
static String pendingPrayerSyncUrl    = "";
static String pendingPrayerSyncZone   = "";
static bool   pendingAudioDownload    = false;
static String pendingAudioDownloadUrl = "";
static String pendingAudioFilename    = "";

// Utiliti konfigurasi TLS (diguna bersama MQTTS dan HTTPS)
static void configureTlsClient(WiFiClientSecure& client) {
  client.setHandshakeTimeout(TLS_HANDSHAKE_TIMEOUT_S);
  client.setTimeout(6000);
#if USE_STRICT_TLS
  client.setCACert(ISRG_ROOT_X1_CA);
#else
  client.setInsecure();
#endif
}

// =================================================================
// TERBITKAN STATUS PENUH KE acazan/<deviceID>/status (RETAINED)
// =================================================================
bool publishCloudStatus() {
  if (!mqttClient.connected()) return false;
  String payload = buildStatusJson();
  bool ok = mqttClient.publish(mqttTopicStatus.c_str(), payload.c_str(), true);
  if (ok) {
    lastMqttHeartbeatMs = millis();
  } else {
    Serial.printf("[MQTT] Gagal terbit status (saiz=%u, buffer=%u)\n",
                  (unsigned)payload.length(), (unsigned)MQTT_BUFFER_SIZE);
  }
  return ok;
}

// =================================================================
// MUAT TURUN FAIL MELALUI HTTPS STREAM KE LITTLEFS (JIMAT RAM TLS)
// =================================================================
static bool downloadHttpsToLittleFS(const String& url, const String& destPath, size_t minValidBytes, size_t& outBytes) {
  outBytes = 0;
  if (!littleFSReady) {
    Serial.println("[HTTPS] LittleFS tidak tersedia!");
    return false;
  }
  if (!url.startsWith("https://") && !url.startsWith("http://")) {
    Serial.printf("[HTTPS] URL tidak sah: %s\n", url.c_str());
    return false;
  }

  // 1. Putuskan sambungan MQTTS buat sementara supaya sesi TLS bebas (~40KB RAM)
  if (mqttClient.connected()) {
    Serial.println("[HTTPS] Putuskan MQTTS sementara untuk menjimatkan RAM TLS...");
    mqttClient.disconnect();
  }
  mqttSecureClient.stop();
  delay(80);
  esp_task_wdt_reset();

  // 2. Sediakan klien HTTPS berasingan & muat turun secara strim ke fail sementara (.tmp)
  String tmpPath = destPath + ".tmp";
  if (LittleFS.exists(tmpPath)) LittleFS.remove(tmpPath);

  HTTPClient http;
  WiFiClientSecure httpsClient;
  WiFiClient plainClient;
  bool useTls = url.startsWith("https://");

  http.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS);
  http.setTimeout(10000);
  http.setConnectTimeout(6000);

  bool begun = false;
  if (useTls) {
    configureTlsClient(httpsClient);
    begun = http.begin(httpsClient, url);
  } else {
    begun = http.begin(plainClient, url);
  }

  if (!begun) {
    Serial.println("[HTTPS] Gagal memulakan HTTPClient.");
    return false;
  }

  Serial.printf("[HTTPS] Memuat turun: %s -> %s\n", url.c_str(), destPath.c_str());
  esp_task_wdt_reset();
  int httpCode = http.GET();
  esp_task_wdt_reset();

  if (httpCode != HTTP_CODE_OK) {
    Serial.printf("[HTTPS] Ralat HTTP: %d (%s)\n", httpCode, http.errorToString(httpCode).c_str());
    http.end();
    return false;
  }

  int contentLen = http.getSize();
  size_t lfsTotal = LittleFS.totalBytes();
  size_t lfsUsed  = LittleFS.usedBytes();
  size_t lfsFree  = (lfsTotal >= lfsUsed) ? (lfsTotal - lfsUsed) : 0;

  if (contentLen > 0 && (size_t)contentLen + 8192 > lfsFree) {
    Serial.printf("[HTTPS] Ruang LittleFS tidak mencukupi (perlu %d, baki %u bait)\n",
                  contentLen, (unsigned)lfsFree);
    http.end();
    return false;
  }

  File f = LittleFS.open(tmpPath, "w");
  if (!f) {
    Serial.printf("[HTTPS] Gagal membuka fail sementara: %s\n", tmpPath.c_str());
    http.end();
    return false;
  }

  WiFiClient* stream = http.getStreamPtr();
  uint8_t buf[1024];
  int remaining = contentLen;
  bool writeOk = true;
  unsigned long lastDataMs = millis();

  while (http.connected() && (remaining > 0 || remaining == -1)) {
    esp_task_wdt_reset();
    size_t avail = stream->available();
    if (avail > 0) {
      size_t toRead = (avail > sizeof(buf)) ? sizeof(buf) : avail;
      if (remaining > 0 && (int)toRead > remaining) toRead = (size_t)remaining;
      int n = stream->readBytes(buf, toRead);
      if (n > 0) {
        size_t written = f.write(buf, n);
        if (written != (size_t)n) {
          Serial.println("[HTTPS] Ralat tulis ke LittleFS!");
          writeOk = false;
          break;
        }
        outBytes += written;
        if (remaining > 0) remaining -= n;
        lastDataMs = millis();
      }
    } else {
      if (millis() - lastDataMs > 8000UL) {
        Serial.println("[HTTPS] Strim tamat masa (timeout)!");
        writeOk = false;
        break;
      }
      delay(2);
    }
    yield();
  }

  f.close();
  http.end();
  if (useTls) httpsClient.stop();
  else plainClient.stop();
  esp_task_wdt_reset();

  if (!writeOk || outBytes < minValidBytes || (contentLen > 0 && (int)outBytes < contentLen)) {
    Serial.printf("[HTTPS] Muat turun tidak lengkap (%u / %d bait). Fail lama dikekalkan.\n",
                  (unsigned)outBytes, contentLen);
    if (LittleFS.exists(tmpPath)) LittleFS.remove(tmpPath);
    return false;
  }

  // Gantikan fail sasaran secara selamat
  if (LittleFS.exists(destPath)) LittleFS.remove(destPath);
  if (!LittleFS.rename(tmpPath, destPath)) {
    Serial.println("[HTTPS] Gagal menamakan semula fail .tmp!");
    LittleFS.remove(tmpPath);
    return false;
  }

  Serial.printf("[HTTPS] Berjaya simpan %s (%u bait)\n", destPath.c_str(), (unsigned)outBytes);
  return true;
}

// Pembantu baca nilai boolean fleksibel daripada JSON (bool atau 0/1)
static bool jsonToBool(JsonVariant v, bool defaultVal) {
  if (v.is<bool>()) return v.as<bool>();
  if (v.is<int>()) return v.as<int>() != 0;
  if (v.is<const char*>()) {
    String s = v.as<const char*>();
    s.toLowerCase();
    return (s == "1" || s == "true" || s == "on" || s == "yes");
  }
  return defaultVal;
}

// =================================================================
// PENGENDALI ARAHAN JSON DARI TOPIK acazan/<deviceID>/cmd
// =================================================================
static void onMqttMessage(char* topic, byte* payload, unsigned int length) {
  if (!payload || length == 0) return;

  JsonDocument doc;
  DeserializationError err = deserializeJson(doc, payload, length);
  if (err) {
    Serial.printf("[MQTT] JSON tidak sah pada %s: %s\n", topic, err.c_str());
    return;
  }

  String cmd = doc["cmd"] | (doc["action"] | "");
  cmd.trim();
  if (cmd.length() == 0) {
    Serial.println("[MQTT] Mesej diabaikan (tiada medan 'cmd').");
    return;
  }

  Serial.printf("[MQTT] Arahan diterima: %s\n", cmd.c_str());

  // 1. getStatus
  if (cmd == "getStatus") {
    mqttPublishStatusNow = true;
    return;
  }

  // 2. setAzan (style, volume, pilihan: file, silent)
  if (cmd == "setAzan") {
    if (!doc["volume"].isNull()) {
      azan_volume = constrain(doc["volume"].as<int>(), 0, 100);
    }
    if (!doc["silent"].isNull()) {
      silent_mode = jsonToBool(doc["silent"], silent_mode);
    }

    if (!doc["file"].isNull()) {
      String fname = sanitizeAudioFilename(doc["file"].as<String>());
      String fullPath = String(AUDIO_DIR) + "/" + fname;
      if (fname.length() > 0 && LittleFS.exists(fullPath)) {
        saveAudioConfig();
        triggerAudioFile(fullPath);
      } else {
        Serial.printf("[MQTT] Fail audio tiada: %s\n", fullPath.c_str());
      }
    } else if (!doc["style"].isNull()) {
      int reqStyle = doc["style"].as<int>();
      if (reqStyle != 999) {
        azan_style = reqStyle;
        saveAudioConfig();
      }
      triggerNotification(reqStyle);
    } else {
      saveAudioConfig();
    }

    mqttPublishStatusNow = true;
    return;
  }

  // 3. setDisplayConfig (mode, pre, pilihan: brightness)
  if (cmd == "setDisplayConfig") {
    if (!doc["mode"].isNull())       display_mode        = doc["mode"].as<int>();
    if (!doc["pre"].isNull())        display_pre_minutes = doc["pre"].as<int>();
    if (!doc["brightness"].isNull()) display_brightness  = constrain(doc["brightness"].as<int>(), 0, 15);

    if (display_mode == 0) {
      shutDownDisplays();
      isDisplayActive = false;
    } else {
      isDisplayActive = true;
    }

    if (littleFSReady) {
      File f = LittleFS.open("/display_cfg.json", "w");
      if (f) {
        JsonDocument cfg;
        cfg["mode"] = display_mode;
        cfg["pre"] = display_pre_minutes;
        cfg["brightness"] = display_brightness;
        serializeJson(cfg, f);
        f.close();
      }
    }

    buzzerBeep(1, 80);
    mqttPublishStatusNow = true;
    return;
  }

  // 4. setNightMode (enabled, startH, startM, endH, endM, dimOnly)
  if (cmd == "setNightMode") {
    if (!doc["enabled"].isNull()) dnd_enabled  = jsonToBool(doc["enabled"], dnd_enabled);
    if (!doc["startH"].isNull())  dnd_start_h  = constrain(doc["startH"].as<int>(), 0, 23);
    if (!doc["startM"].isNull())  dnd_start_m  = constrain(doc["startM"].as<int>(), 0, 59);
    if (!doc["endH"].isNull())    dnd_end_h    = constrain(doc["endH"].as<int>(), 0, 23);
    if (!doc["endM"].isNull())    dnd_end_m    = constrain(doc["endM"].as<int>(), 0, 59);
    if (!doc["dimOnly"].isNull()) dnd_dim_only = jsonToBool(doc["dimOnly"], dnd_dim_only);

    if (littleFSReady) {
      File f = LittleFS.open("/dnd_cfg.json", "w");
      if (f) {
        JsonDocument cfg;
        cfg["enabled"] = dnd_enabled;
        cfg["startH"] = dnd_start_h;
        cfg["startM"] = dnd_start_m;
        cfg["endH"] = dnd_end_h;
        cfg["endM"] = dnd_end_m;
        cfg["dimOnly"] = dnd_dim_only;
        serializeJson(cfg, f);
        f.close();
      }
    }

    buzzerBeep(1, 80);
    mqttPublishStatusNow = true;
    return;
  }

  // 5. setPrayerOptions (imsak, syuruk)
  if (cmd == "setPrayerOptions") {
    if (!doc["imsak"].isNull())  show_imsak  = jsonToBool(doc["imsak"], show_imsak);
    if (!doc["syuruk"].isNull()) show_syuruk = jsonToBool(doc["syuruk"], show_syuruk);

    if (littleFSReady) {
      File f = LittleFS.open("/prayer_opts.json", "w");
      if (f) {
        JsonDocument cfg;
        cfg["imsak"] = show_imsak;
        cfg["syuruk"] = show_syuruk;
        serializeJson(cfg, f);
        f.close();
      }
    }

    buzzerBeep(1, 80);
    mqttPublishStatusNow = true;
    return;
  }

  // 6. setDeviceName (name) -> NVS dev_info
  if (cmd == "setDeviceName" || cmd == "renameDevice") {
    String newName = doc["name"] | "";
    newName.trim();
    if (newName.length() > 0) {
      if (newName.length() > 32) newName = newName.substring(0, 32);
      deviceName = newName;
      preferences.begin("dev_info", false);
      preferences.putString("name", deviceName);
      preferences.end();
#if ENABLE_LOCAL_HTTP_SERVER
      MDNS.addServiceTxt("acazan", "tcp", "name", deviceName.c_str());
      MDNS.addServiceTxt("http", "tcp", "name", deviceName.c_str());
#endif
      buzzerBeep(1, 80);
    }
    mqttPublishStatusNow = true;
    return;
  }

  // 7. updateLocation (zone, subzone, lat, lon)
  if (cmd == "updateLocation") {
    if (!doc["zone"].isNull())    currentZone    = doc["zone"].as<int>();
    if (!doc["subzone"].isNull()) currentZoneKey = doc["subzone"].as<String>();
    if (!doc["lat"].isNull())     latitude       = doc["lat"].as<double>();
    if (!doc["lon"].isNull())     longitude      = doc["lon"].as<double>();

    preferences.begin("loc_info", false);
    preferences.putInt("zone", currentZone);
    preferences.putString("zoneKey", currentZoneKey);
    preferences.putDouble("lat", latitude);
    preferences.putDouble("lon", longitude);
    preferences.end();

    buzzerBeep(1, 80);
    getPrayerTimes();
    mqttPublishStatusNow = true;
    return;
  }

  // 8. setTodayDirect (subuh, zohor, asar, maghrib, isyak)
  if (cmd == "setTodayDirect") {
    String sSubuh   = doc["subuh"]   | "";
    String sZohor   = doc["zohor"]   | "";
    String sAsar    = doc["asar"]    | "";
    String sMaghrib = doc["maghrib"] | "";
    String sIsyak   = doc["isyak"]   | "";

    if (sSubuh.length() >= 4 && sZohor.length() >= 4 && sAsar.length() >= 4 &&
        sMaghrib.length() >= 4 && sIsyak.length() >= 4) {
      sscanf(sSubuh.c_str(),   "%d:%d", &todayTimes.subuhH,   &todayTimes.subuhM);
      sscanf(sZohor.c_str(),   "%d:%d", &todayTimes.zohorH,   &todayTimes.zohorM);
      sscanf(sAsar.c_str(),    "%d:%d", &todayTimes.asarH,    &todayTimes.asarM);
      sscanf(sMaghrib.c_str(), "%d:%d", &todayTimes.maghribH, &todayTimes.maghribM);
      sscanf(sIsyak.c_str(),   "%d:%d", &todayTimes.isyakH,   &todayTimes.isyakM);
      todayTimes.isLoaded = true;
      calculateImsakAndSyuruk();
      buzzerBeep(2, 60, 60);
    }
    mqttPublishStatusNow = true;
    return;
  }

  // 9. syncPrayerUrl (url, activeZone) -> laksana luar callback (putus MQTT -> HTTPS -> sambung semula)
  if (cmd == "syncPrayerUrl") {
    String url = doc["url"] | "";
    url.trim();
    if (url.length() > 0) {
      pendingPrayerSyncUrl  = url;
      pendingPrayerSyncZone = doc["activeZone"] | "";
      pendingPrayerSyncZone.trim();
      pendingPrayerSync = true;
    }
    return;
  }

  // 10. downloadAudioUrl (url, filename) -> laksana luar callback (putus MQTT -> HTTPS -> sambung semula)
  if (cmd == "downloadAudioUrl") {
    String url = doc["url"] | "";
    String fname = doc["filename"] | (doc["file"] | "");
    url.trim();
    fname.trim();

    if (fname.length() == 0 && !doc["track"].isNull()) {
      int tid = doc["track"].as<int>();
      if (tid >= 1 && tid <= 999) {
        char buf[20];
        String lowerUrl = url;
        lowerUrl.toLowerCase();
        const char* ext = lowerUrl.endsWith(".wav") ? ".wav" : ".mp3";
        snprintf(buf, sizeof(buf), "%04d%s", tid, ext);
        fname = String(buf);
      }
    }

    if (url.length() > 0 && fname.length() > 0) {
      pendingAudioDownloadUrl = url;
      pendingAudioFilename    = sanitizeAudioFilename(fname);
      pendingAudioDownload    = true;
    }
    return;
  }

  // 11. testAzan & testZuhr -> cetus mod ujian azan 5 minit sedia ada
  if (cmd == "testAzan") {
    isAzanHolding = true;
    azanHoldStartTime = millis();
    currentAzanName = "SUBH";
    currentAzanH = todayTimes.subuhH;
    currentAzanM = todayTimes.subuhM;
    buzzerBeep(1, 200);
    triggerNotification(azan_style);
    mqttPublishStatusNow = true;
    return;
  }

  if (cmd == "testZuhr") {
    isAzanHolding = true;
    azanHoldStartTime = millis();
    currentAzanName = "ZUHR";
    currentAzanH = todayTimes.zohorH;
    currentAzanM = todayTimes.zohorM;
    buzzerBeep(1, 200);
    triggerNotification(azan_style);
    mqttPublishStatusNow = true;
    return;
  }

  // 12. resetWiFi -> padam NVS wifi_store & restart (dilaksana luar callback)
  if (cmd == "resetWiFi") {
    pendingResetWiFi = true;
    return;
  }

  // Bonus: syncTime & deleteAudio (keserasian penuh dengan ciri sedia ada)
  if (cmd == "syncTime") {
    if (!doc["h"].isNull() && !doc["m"].isNull()) {
      int h = doc["h"].as<int>();
      int m = doc["m"].as<int>();
      int s = doc["s"] | 0;
      SimpleDateTime now = rtcNow();
      rtcAdjust(now.year, now.month, now.day, h, m, s);
      lastPlayedMinute = -1;
      isAzanHolding = false;
      buzzerBeep(1, 100);
    } else if (!doc["epoch"].isNull()) {
      uint32_t epoch = doc["epoch"].as<uint32_t>();
      rtcAdjustEpoch(epoch);
      lastPlayedMinute = -1;
      isAzanHolding = false;
      buzzerBeep(1, 100);
    }
    mqttPublishStatusNow = true;
    return;
  }

  if (cmd == "deleteAudio") {
    String fname = sanitizeAudioFilename(doc["file"] | (doc["filename"] | ""));
    if (littleFSReady && fname.length() > 0 && isAllowedAudioExtension(fname)) {
      String fullPath = String(AUDIO_DIR) + "/" + fname;
      if (LittleFS.exists(fullPath)) {
        if (isAudioPlaying) {
          stopAudioFlag = true;
          delay(60);
        }
        if (LittleFS.remove(fullPath)) {
          buzzerBeep(1, 60);
        }
      }
    }
    mqttPublishStatusNow = true;
    return;
  }

  Serial.printf("[MQTT] Arahan tidak dikenali: %s\n", cmd.c_str());
}

// =================================================================
// INISIALISASI & GELUNG NON-BLOCKING CLOUD MQTTS
// =================================================================
void initCloudMQTT() {
  mqttTopicCmd    = "acazan/" + deviceID + "/cmd";
  mqttTopicStatus = "acazan/" + deviceID + "/status";
  mqttClientId    = "AC_AZAN_" + deviceID;

  configureTlsClient(mqttSecureClient);
  mqttClient.setServer(MQTT_HOST, MQTT_PORT);
  mqttClient.setBufferSize(MQTT_BUFFER_SIZE);
  mqttClient.setKeepAlive(MQTT_KEEPALIVE_S);
  mqttClient.setSocketTimeout(5);
  mqttClient.setCallback(onMqttMessage);

  lastMqttAttemptMs   = 0;
  lastMqttHeartbeatMs = 0;
  cloudMqttInitialized = true;

  Serial.printf("[MQTT] Sedia: mqtts://%s:%u | Sub: %s | Pub: %s\n",
                MQTT_HOST, MQTT_PORT, mqttTopicCmd.c_str(), mqttTopicStatus.c_str());
}

static void executePendingCloudJobs() {
  // A. Reset Wi-Fi
  if (pendingResetWiFi) {
    pendingResetWiFi = false;
    if (mqttClient.connected()) {
      mqttClient.publish(mqttTopicStatus.c_str(), "{\"status\":\"Offline\"}", true);
      mqttClient.loop();
      mqttClient.disconnect();
    }
    preferences.begin("wifi_store", false);
    preferences.clear();
    preferences.end();
    buzzerBeep(3, 100, 100);
    delay(500);
    ESP.restart();
    return;
  }

  // B. Muat turun Takwim Solat melalui HTTPS ke /prayers_db.json
  if (pendingPrayerSync) {
    pendingPrayerSync = false;
    String url  = pendingPrayerSyncUrl;
    String zone = pendingPrayerSyncZone;
    pendingPrayerSyncUrl  = "";
    pendingPrayerSyncZone = "";

    size_t downloaded = 0;
    bool ok = downloadHttpsToLittleFS(url, "/prayers_db.json", 16, downloaded);
    if (ok) {
      if (zone.length() > 0) {
        currentZoneKey = zone;
        preferences.begin("loc_info", false);
        preferences.putString("zoneKey", currentZoneKey);
        preferences.end();
      }
      getPrayerTimes();
      buzzerBeep(2, 80, 80);
    } else {
      buzzerBeep(1, 300);
    }
    // Benarkan sambungan semula MQTT serta-merta dan hantar status baharu
    lastMqttAttemptMs = 0;
    mqttPublishStatusNow = true;
    return;
  }

  // C. Muat turun Fail Audio (.mp3/.wav) melalui HTTPS ke /audio/<filename>
  if (pendingAudioDownload) {
    pendingAudioDownload = false;
    String url   = pendingAudioDownloadUrl;
    String fname = pendingAudioFilename;
    pendingAudioDownloadUrl = "";
    pendingAudioFilename    = "";

    if (fname.length() > 0 && isAllowedAudioExtension(fname)) {
      if (isAudioPlaying) {
        stopAudioFlag = true;
        delay(60);
      }
      if (littleFSReady && !LittleFS.exists(AUDIO_DIR)) {
        LittleFS.mkdir(AUDIO_DIR);
      }
      String destPath = String(AUDIO_DIR) + "/" + fname;
      size_t downloaded = 0;
      bool ok = downloadHttpsToLittleFS(url, destPath, 64, downloaded);
      if (ok) {
        buzzerBeep(2, 60, 60);
      } else {
        buzzerBeep(1, 300);
      }
    } else {
      Serial.printf("[HTTPS] Sambungan fail audio tidak dibenarkan: %s\n", fname.c_str());
    }
    // Sambung semula MQTT secara automatik & kemas kini senarai audioFiles
    lastMqttAttemptMs = 0;
    mqttPublishStatusNow = true;
    return;
  }
}

void handleCloudMQTT() {
  if (!cloudMqttInitialized || isConfigMode) return;

  // Laksanakan tugas berat (HTTPS download / resetWiFi) di luar callback PubSubClient
  executePendingCloudJobs();

  // Jika Wi-Fi belum bersambung, pulangkan segera supaya jam LED & Azan kekal 100% offline
  if (WiFi.status() != WL_CONNECTED) return;

  unsigned long nowMs = millis();

  // Sambungan semula non-blocking (cuba sekali setiap 5 saat)
  if (!mqttClient.connected()) {
    if (lastMqttAttemptMs == 0 || (nowMs - lastMqttAttemptMs >= MQTT_RECONNECT_INTERVAL_MS)) {
      lastMqttAttemptMs = nowMs;

      Serial.printf("[MQTT] Menyambung ke mqtts://%s:%u (ID=%s)...\n",
                    MQTT_HOST, MQTT_PORT, mqttClientId.c_str());
      esp_task_wdt_reset();

      configureTlsClient(mqttSecureClient);
      const char* userPtr = (MQTT_USER && MQTT_USER[0] != '\0') ? MQTT_USER : NULL;
      const char* passPtr = (MQTT_PASS && MQTT_PASS[0] != '\0') ? MQTT_PASS : NULL;

      bool connected = mqttClient.connect(
        mqttClientId.c_str(),
        userPtr,
        passPtr,
        mqttTopicStatus.c_str(),  // LWT topic
        1,                        // LWT QoS
        true,                     // LWT retain
        "{\"status\":\"Offline\"}" // LWT payload
      );
      esp_task_wdt_reset();

      if (connected) {
        Serial.printf("[MQTT BERJAYA] Tersambung! Melanggan %s\n", mqttTopicCmd.c_str());
        mqttClient.subscribe(mqttTopicCmd.c_str(), 1);
        mqttPublishStatusNow = false;
        publishCloudStatus();
      } else {
        Serial.printf("[MQTT] Gagal sambung (rc=%d), cuba lagi dalam 5s.\n", mqttClient.state());
        mqttSecureClient.stop();
      }
    }
    return;
  }

  // Kekalkan sambungan & proses mesej masuk
  mqttClient.loop();

  // Laksanakan segera jika callback baru menjadualkan tugas berat
  executePendingCloudJobs();
  if (!mqttClient.connected()) return;

  // Terbit status segera selepas arahan diproses, atau heartbeat setiap 30 saat
  if (mqttPublishStatusNow || (nowMs - lastMqttHeartbeatMs >= MQTT_HEARTBEAT_INTERVAL_MS)) {
    mqttPublishStatusNow = false;
    publishCloudStatus();
  }
}
