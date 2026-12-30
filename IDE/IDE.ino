#include <Arduino.h>
#include <WiFi.h>

// =================================================================
// SUIS SENI BINA RANGKAIAN (CLOUD MQTTS vs LOCAL HTTP)
// 0 = Cloud MQTTS (TLS 8883) sahaja dalam mod STA (jimat RAM untuk TLS + minimp3)
//     Captive Portal SmartAC-XXXX tetap aktif dengan WebServer + DNSServer.
// 1 = Hidupkan juga Local HTTP Server, mDNS & UDP 4210 dalam mod STA.
// =================================================================
#define ENABLE_LOCAL_HTTP_SERVER 0

#if ENABLE_LOCAL_HTTP_SERVER
#include <WiFiUdp.h>
#include <ESPmDNS.h>
#endif
#include <WebServer.h>
#include <DNSServer.h>
#include <Preferences.h>
#include <Wire.h>
#include <LittleFS.h>
#include <ArduinoJson.h>
#include <ESP_I2S.h>
#include <math.h>
#include <time.h>
#include <esp_task_wdt.h>
#include <esp_mac.h>
#include "soc/soc.h"
#include "soc/rtc_cntl_reg.h"

// Penyahkod MP3 tulen header-only (serasi ESP32 Arduino Core 3.x + ESP_I2S)
#define MINIMP3_NO_SIMD
#define MINIMP3_ONLY_MP3
#define MINIMP3_IMPLEMENTATION
#include "minimp3.h"

// =================================================================
// 1. PINOUT & PERKAKASAN PCB AC_AZAN_V2 (ESP32-WROOM-32E 16MB FLASH)
// =================================================================
#define I2S_BCLK_PIN  25   // U4 MAX98357A BCLK
#define I2S_LRCK_PIN  26   // U4 MAX98357A LRCLK / WS
#define I2S_DIN_PIN   27   // U4 MAX98357A DIN / DOUT

#define BUZZER_PIN    14   // BZ1 melalui Q1 (4kHz)
#define BOOT_BUTTON   0    // SW1 (Aktif LOW, INPUT_PULLUP)
#define I2C_SDA       21   // I2C SDA (Pull-up 4.7k -> +3V3)
#define I2C_SCL       22   // I2C SCL (Pull-up 4.7k -> +3V3)

#define DS3231_ADDR   0x68 // U3 DS3231SN RTC
#define HT16K33_ADDR  0x70 // U5 HT16K33 LED Matrix Driver (87 LED)

#define DEFAULT_SAMPLE_RATE 16000
#define WDT_TIMEOUT_S       15
#define AUDIO_DIR           "/audio"
#define UDP_DISCOVERY_PORT  4210

I2SClass i2s;
WebServer server(80);
DNSServer dnsServer;
#if ENABLE_LOCAL_HTTP_SERVER
WiFiUDP discoveryUdp;
#endif
Preferences preferences;

const byte DNS_PORT = 53;
IPAddress apIP(192, 168, 4, 1);

bool isConfigMode = false;
String saved_ssid = "";
String saved_pass = "";
String deviceID = "";
String deviceIDLower = "";
String mdnsHostname = "ac-azan";
String deviceName = "Aircond Azan";
#if ENABLE_LOCAL_HTTP_SERVER
bool udpDiscoveryReady = false;
#endif

bool audioI2SReady = false;
uint32_t currentI2SRate = DEFAULT_SAMPLE_RATE;
bool rtcReady = false;
bool ht16Ready = false;
bool littleFSReady = false;
uint8_t ht16Address = HT16K33_ADDR;

// Tetapan Audio: skala UI 0..100% dipetakan ke had perkakasan selamat (100% skrin = 26% output sebenar)
#define SPEAKER_MAX_SAFE_GAIN 0.26f
int azan_style = 1;
int azan_volume = 70; // 0..100% (skala UI; 100% = paras selamat maksimum speaker 26)
bool silent_mode = false;

volatile int reqAudioTrack = -1;
char reqAudioFileBuf[64] = {0};
volatile bool hasReqAudioFile = false;
portMUX_TYPE audioMux = portMUX_INITIALIZER_UNLOCKED;
volatile bool stopAudioFlag = false;
volatile bool isAudioPlaying = false;

// Penimbal statik penyahkod MP3 (menjimatkan stack audioTask)
static mp3dec_t g_mp3d;
static uint8_t g_mp3InBuf[4096];
static int16_t g_mp3Pcm[MINIMP3_MAX_SAMPLES_PER_FRAME];
static int16_t g_mp3Stereo[MINIMP3_MAX_SAMPLES_PER_FRAME * 2];

// Keadaan muat naik fail audio
static File g_uploadAudioFile;
static String g_uploadAudioName = "";
static String g_uploadAudioPath = "";
static size_t g_uploadAudioBytes = 0;
static bool g_uploadAudioOk = false;
static String g_uploadAudioError = "";

// TETAPAN TOGGLE PILIHAN IMSAK & SYURUK
bool show_imsak = true;
bool show_syuruk = true;

// TETAPAN MOD PAPARAN (0=OFF, 1=ALWAYS_ON, 2=SMART)
int display_mode = 1;
int display_pre_minutes = 10;
int display_brightness = 3; // 0..15
bool isDisplayActive = true;

// TETAPAN MOD MALAM / DND
bool dnd_enabled = true;
int dnd_start_h = 23;
int dnd_start_m = 0;
int dnd_end_h   = 5;
int dnd_end_m   = 30;
bool dnd_dim_only = true;
bool isCurrentlyDND = false;

// PERINGATAN IMSAK
bool imsak_alert_enabled = true;
int lastImsakMinute = -1;

int currentZone = 0;
String currentZoneKey = "NGS03";
double latitude = 2.7200;
double longitude = 101.9400;
const long gmtOffset_sec = 8 * 3600;
const int daylightOffset_sec = 0;

struct PrayerTimesStruct {
  int imsakH, imsakM;
  int subuhH, subuhM;
  int syurukH, syurukM;
  int zohorH, zohorM;
  int asarH, asarM;
  int maghribH, maghribM;
  int isyakH, isyakM;
  bool isLoaded;
} todayTimes;

int lastPlayedMinute = -1;
int lastBeepMinute = -1;

// KAWALAN KUNCIAN AZAN (5 MINIT / 300 SAAT PENUH)
unsigned long azanHoldStartTime = 0;
bool isAzanHolding = false;
const unsigned long AZAN_LOCK_DURATION_MS = 300000UL;
String currentAzanName = "";
int currentAzanH = 0;
int currentAzanM = 0;

bool ntpSyncedToday = false;
unsigned long lastNTPAttempt = 0;
const unsigned long NTP_RETRY_INTERVAL = 15000;

unsigned long lastWiFiCheck = 0;
const unsigned long WIFI_CHECK_INTERVAL = 10000;

struct SimpleDateTime {
  int year, month, day, hour, minute, second;
};

// =================================================================
// TEMPLAT HTML CAPTIVE PORTAL ONBOARDING (MULTI-AC + ZON SOLAT)
// =================================================================
String cachedWifiOptionsHtml = "";

String htmlEscape(const String& s) {
  String out;
  out.reserve(s.length() + 8);
  for (size_t i = 0; i < s.length(); i++) {
    char c = s[i];
    if (c == '&') out += "&amp;";
    else if (c == '<') out += "&lt;";
    else if (c == '>') out += "&gt;";
    else if (c == '"') out += "&quot;";
    else if (c == '\'') out += "&#39;";
    else out += c;
  }
  return out;
}

String buildPortalHtml() {
  struct ZoneOption { const char* code; const char* label; };
  const ZoneOption zones[] = {
    {"NGS03", "NGS03 - Seremban, Port Dickson, Nilai"},
    {"WLY01", "WLY01 - Kuala Lumpur & Putrajaya"},
    {"SGR01", "SGR01 - Gombak, Petaling, Shah Alam, Sepang"},
    {"SGR03", "SGR03 - Klang, Kuala Langat"},
    {"JHR02", "JHR02 - Johor Bahru, Kota Tinggi, Kulai"},
    {"JHR04", "JHR04 - Batu Pahat, Muar, Segamat"},
    {"MLK01", "MLK01 - Seluruh Melaka"},
    {"PNG01", "PNG01 - Seluruh Pulau Pinang"},
    {"KDH01", "KDH01 - Kota Setar, Kubang Pasu"},
    {"PRK02", "PRK02 - Ipoh, Kuala Kangsar, Kampar"},
    {"PHG02", "PHG02 - Kuantan, Pekan, Muadzam Shah"},
    {"TRG01", "TRG01 - Kuala Terengganu, Marang"},
    {"KTN01", "KTN01 - Kota Bharu, Bachok, Pasir Mas"},
    {"PLS01", "PLS01 - Seluruh Perlis"},
    {"SBH07", "SBH07 - Kota Kinabalu, Penampang, Tuaran"},
    {"SWK08", "SWK08 - Kuching, Bau, Lundu"},
    {"BRN01", "BRN01 - Brunei (Bandar Seri Begawan)"},
    {"1301",  "1301 - Indonesia (Jakarta Pusat)"},
    {"1206",  "1206 - Indonesia (Bandung)"},
    {"1505",  "1505 - Indonesia (Surabaya)"}
  };

  String html;
  html.reserve(3200);
  html += F("<!DOCTYPE html><html><head><meta charset='UTF-8'><meta name='viewport' content='width=device-width,initial-scale=1'>");
  html += F("<title>SmartAC-");
  html += htmlEscape(deviceID);
  html += F(" Setup</title><style>");
  html += F("body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f4f1e9;padding:18px;margin:0;display:flex;justify-content:center;color:#1e293b}");
  html += F(".card{background:#fff;padding:22px;border-radius:18px;box-shadow:0 8px 24px rgba(13,64,56,.12);width:100%;max-width:380px}");
  html += F(".badge{display:inline-block;background:#e7f1eb;color:#0d4038;font-size:11px;font-weight:700;padding:4px 10px;border-radius:99px;margin-bottom:8px}");
  html += F("h2{margin:0 0 6px;color:#0d4038;font-size:20px}p{font-size:12px;color:#64748b;margin:0 0 18px}");
  html += F("label{font-size:12px;font-weight:700;color:#334155;display:block;margin-bottom:5px}");
  html += F("input,select{width:100%;padding:11px;margin-bottom:14px;border:1px solid #cbd5e1;border-radius:10px;box-sizing:border-box;font-size:14px;background:#f8fafc}");
  html += F("button{width:100%;background:#176c59;color:#fff;padding:13px;border:none;border-radius:12px;font-size:15px;font-weight:700;cursor:pointer}");
  html += F("button:active{background:#0d4038}</style></head><body><div class='card'>");
  html += F("<div class='badge'>ID Unit: ");
  html += htmlEscape(deviceID);
  html += F("</div><h2>Persediaan Aircond Azan</h2><p>Tetapkan nama bilik, Wi-Fi rumah, dan zon waktu solat untuk unit ini.</p>");
  html += F("<form action='/savewifi' method='POST'>");

  html += F("<label>Nama Bilik / Peranti</label>");
  html += F("<input type='text' name='device_name' maxlength='32' value='");
  html += htmlEscape(deviceName);
  html += F("' placeholder='cth: Ruang Tamu / Bilik Utama' required>");

  if (cachedWifiOptionsHtml.length() > 0) {
    html += F("<label>Pilih Wi-Fi Dikesan (Pilihan)</label>");
    html += F("<select onchange=\"if(this.value)document.getElementById('ssid').value=this.value\">");
    html += F("<option value=''>-- Pilih Rangkaian Wi-Fi --</option>");
    html += cachedWifiOptionsHtml;
    html += F("</select>");
  }

  html += F("<label>Nama Wi-Fi Rumah (SSID)</label>");
  html += F("<input type='text' id='ssid' name='ssid' value='");
  html += htmlEscape(saved_ssid);
  html += F("' placeholder='Taip atau pilih SSID Wi-Fi' required>");

  html += F("<label>Kata Laluan Wi-Fi</label>");
  html += F("<input type='password' name='password' placeholder='Kata Laluan Wi-Fi'>");

  html += F("<label>Zon Waktu Solat</label><select name='zone_key'>");
  bool matchedZone = false;
  for (size_t i = 0; i < sizeof(zones) / sizeof(zones[0]); i++) {
    bool sel = (currentZoneKey == zones[i].code);
    if (sel) matchedZone = true;
    html += F("<option value='");
    html += zones[i].code;
    html += sel ? F("' selected>") : F("'>");
    html += zones[i].label;
    html += F("</option>");
  }
  if (!matchedZone && currentZoneKey.length() > 0) {
    html += F("<option value='");
    html += htmlEscape(currentZoneKey);
    html += F("' selected>");
    html += htmlEscape(currentZoneKey);
    html += F("</option>");
  }
  html += F("</select>");
  html += F("<button type='submit'>Simpan &amp; Sambung</button></form></div></body></html>");
  return html;
}

// =================================================================
// 2. PEMACU DALAMAN RTC DS3231SN (TANPA LIBRARY LUAR)
// =================================================================
uint8_t bcdToDec(uint8_t v) { return ((v >> 4) * 10) + (v & 0x0F); }
uint8_t decToBcd(uint8_t v) { return ((v / 10) << 4) | (v % 10); }

bool rtcBegin() {
  Wire.beginTransmission(DS3231_ADDR);
  rtcReady = (Wire.endTransmission() == 0);
  return rtcReady;
}

bool rtcLostPower() {
  if (!rtcReady) return false;
  Wire.beginTransmission(DS3231_ADDR);
  Wire.write(0x0F);
  if (Wire.endTransmission() != 0) return false;
  Wire.requestFrom((uint8_t)DS3231_ADDR, (uint8_t)1);
  if (!Wire.available()) return false;
  return (Wire.read() & 0x80) != 0;
}

void rtcAdjust(int yr, int mo, int dy, int hr, int mn, int sc) {
  if (!rtcReady) return;
  Wire.beginTransmission(DS3231_ADDR);
  Wire.write(0x00);
  Wire.write(decToBcd(sc));
  Wire.write(decToBcd(mn));
  Wire.write(decToBcd(hr));
  Wire.write(1);
  Wire.write(decToBcd(dy));
  Wire.write(decToBcd(mo));
  Wire.write(decToBcd(yr >= 2000 ? yr - 2000 : yr));
  Wire.endTransmission();

  // Padam bendera OSF
  Wire.beginTransmission(DS3231_ADDR);
  Wire.write(0x0F);
  Wire.write(0x00);
  Wire.endTransmission();
}

void rtcAdjustEpoch(uint32_t epoch) {
  time_t t = (time_t)epoch;
  struct tm* g = gmtime(&t);
  if (g) {
    rtcAdjust(g->tm_year + 1900, g->tm_mon + 1, g->tm_mday,
              g->tm_hour, g->tm_min, g->tm_sec);
  }
}

void rtcAdjustCompileTime() {
  const char* months = "JanFebMarAprMayJunJulAugSepOctNovDec";
  char mStr[4];
  int day, year, hour, minute, sec;
  sscanf(__DATE__, "%3s %d %d", mStr, &day, &year);
  sscanf(__TIME__, "%d:%d:%d", &hour, &minute, &sec);
  int month = ((strstr(months, mStr) - months) / 3) + 1;
  rtcAdjust(year, month, day, hour, minute, sec);
}

SimpleDateTime rtcNow() {
  SimpleDateTime dt = {2026, 1, 1, 0, 0, 0};
  if (!rtcReady) return dt;

  Wire.beginTransmission(DS3231_ADDR);
  Wire.write(0x00);
  if (Wire.endTransmission() != 0) return dt;

  Wire.requestFrom((uint8_t)DS3231_ADDR, (uint8_t)7);
  if (Wire.available() < 7) return dt;

  dt.second = bcdToDec(Wire.read() & 0x7F);
  dt.minute = bcdToDec(Wire.read());
  dt.hour   = bcdToDec(Wire.read() & 0x3F);
  Wire.read(); // DOW
  dt.day    = bcdToDec(Wire.read());
  dt.month  = bcdToDec(Wire.read() & 0x1F);
  dt.year   = 2000 + bcdToDec(Wire.read());
  return dt;
}

// =================================================================
// 3. PEMACU PENUH 87 LED HT16K33 (COM0..3: 14-SEG, COM4..7: 7-SEG)
// =================================================================
uint16_t htBuffer[8] = {0};

// Font 7-Segmen (ROW0=A, ROW1=B, ROW2=C, ROW3=D, ROW4=E, ROW5=F, ROW6=G)
const uint8_t FONT_7SEG[10] = {
  0x3F, // 0
  0x06, // 1
  0x5B, // 2
  0x4F, // 3
  0x66, // 4
  0x6D, // 5
  0x7D, // 6
  0x07, // 7
  0x7F, // 8
  0x6F  // 9
};

// Font 14-Segmen mengikut peta fizikal LED D4..D60 pada PCB AC_AZAN_V2
uint16_t charTo14Seg(char c) {
  if (c >= 'a' && c <= 'z') c -= 32;
  switch (c) {
    case ' ': return 0x0000;
    case '-': return 0x00C0;
    case '0': return 0x0C3F;
    case '1': return 0x0406;
    case '2': return 0x00DB;
    case '3': return 0x008F;
    case '4': return 0x00E6;
    case '5': return 0x00ED;
    case '6': return 0x00FD;
    case '7': return 0x0007;
    case '8': return 0x00FF;
    case '9': return 0x00EF;
    case 'A': return 0x00F7;
    case 'B': return 0x128F;
    case 'C': return 0x0039;
    case 'D': return 0x120F;
    case 'E': return 0x00F9;
    case 'F': return 0x0071;
    case 'G': return 0x00BD;
    case 'H': return 0x00F6;
    case 'I': return 0x1209;
    case 'J': return 0x001E;
    case 'K': return 0x2470;
    case 'L': return 0x0038;
    case 'M': return 0x0536;
    case 'N': return 0x2136;
    case 'O': return 0x003F;
    case 'P': return 0x00F3;
    case 'Q': return 0x203F;
    case 'R': return 0x20F3;
    case 'S': return 0x00ED;
    case 'T': return 0x1201;
    case 'U': return 0x003E;
    case 'V': return 0x0C30;
    case 'W': return 0x2836;
    case 'X': return 0x2D00;
    case 'Y': return 0x1500;
    case 'Z': return 0x0C09;
    default:  return 0x0000;
  }
}

void htCmd(uint8_t cmd) {
  if (!ht16Ready) return;
  Wire.beginTransmission(ht16Address);
  Wire.write(cmd);
  Wire.endTransmission();
}

void htFlush() {
  if (!ht16Ready) return;
  Wire.beginTransmission(ht16Address);
  Wire.write(0x00);
  for (int i = 0; i < 8; i++) {
    Wire.write((uint8_t)(htBuffer[i] & 0xFF));
    Wire.write((uint8_t)((htBuffer[i] >> 8) & 0xFF));
  }
  Wire.endTransmission();
}

void htSetBrightness(int level) {
  if (!ht16Ready) return;
  level = constrain(level, 0, 15);
  htCmd(0xE0 | (uint8_t)level);
}

void renderTopText(const char* text, int brightness, bool statusDot = false) {
  if (!ht16Ready) return;
  htCmd(0x81); // Paparan ON
  htSetBrightness(brightness);
  bool endReached = false;
  for (int i = 0; i < 4; i++) {
    char ch = ' ';
    if (!endReached) {
      if (text[i] == '\0') endReached = true;
      else ch = text[i];
    }
    htBuffer[i] = charTo14Seg(ch);
  }
  if (statusDot) htBuffer[3] |= (1 << 14); // D32 (COM3, ROW14)
  htFlush();
}

void renderBottomTime(int hour, int minute, bool showColon, int brightness) {
  if (!ht16Ready) return;
  htCmd(0x81); // Paparan ON
  htSetBrightness(brightness);
  hour   = constrain(hour, 0, 99);
  minute = constrain(minute, 0, 99);

  htBuffer[4] = FONT_7SEG[hour / 10];
  htBuffer[5] = FONT_7SEG[hour % 10] | (showColon ? 0x0080 : 0x0000); // ROW7 = D75 & D76 colon
  htBuffer[6] = FONT_7SEG[minute / 10];
  htBuffer[7] = FONT_7SEG[minute % 10];
  htFlush();
}

void shutDownDisplays() {
  if (!ht16Ready) return;
  for (int i = 0; i < 8; i++) htBuffer[i] = 0;
  htFlush();
  htCmd(0x80); // Paparan OFF
}

// =================================================================
// 4. UTILITI I2C, BUZZER (BZ1) & AUDIO I2S (MAX98357A + LITTLEFS)
// =================================================================
void recoverI2CBus() {
  pinMode(I2C_SDA, INPUT_PULLUP);
  pinMode(I2C_SCL, INPUT_PULLUP);
  delay(10);
  if (digitalRead(I2C_SDA) == LOW) {
    pinMode(I2C_SCL, OUTPUT);
    for (int i = 0; i < 9; i++) {
      digitalWrite(I2C_SCL, HIGH);
      delayMicroseconds(10);
      digitalWrite(I2C_SCL, LOW);
      delayMicroseconds(10);
    }
    pinMode(I2C_SCL, INPUT_PULLUP);
  }
}

void buzzerBeep(int times, int durationMs = 80, int pauseMs = 80) {
  for (int i = 0; i < times; i++) {
    tone(BUZZER_PIN, 4000);
    delay(durationMs);
    noTone(BUZZER_PIN);
    digitalWrite(BUZZER_PIN, LOW);
    if (i < times - 1) delay(pauseMs);
  }
}

int getEffectiveVolumePercent() {
  return constrain(azan_volume, 0, 100);
}

// Skala gain perkakasan sebenar untuk MAX98357A + speaker 30x20x5mm:
// 100% pada skrin/app = tepat 26% paras lama (elak speaker buzzing/pecah)
float getHardwareAudioScale() {
  return (getEffectiveVolumePercent() / 100.0f) * SPEAKER_MAX_SAFE_GAIN * 0.85f;
}

bool configureI2SRate(uint32_t sampleRate) {
  if (sampleRate < 8000 || sampleRate > 48000) sampleRate = DEFAULT_SAMPLE_RATE;
  if (audioI2SReady && currentI2SRate == sampleRate) return true;

  if (audioI2SReady) {
    i2s.end();
    audioI2SReady = false;
  }

  i2s.setPins(I2S_BCLK_PIN, I2S_LRCK_PIN, I2S_DIN_PIN);
  if (!i2s.begin(I2S_MODE_STD, sampleRate, I2S_DATA_BIT_WIDTH_16BIT, I2S_SLOT_MODE_STEREO)) {
    Serial.printf("[AUDIO] Gagal memulakan I2S MAX98357A pada %u Hz!\n", (unsigned)sampleRate);
    audioI2SReady = false;
    return false;
  }

  currentI2SRate = sampleRate;
  audioI2SReady = true;
  return true;
}

bool setupI2S() {
  return configureI2SRate(DEFAULT_SAMPLE_RATE);
}

void playSilenceI2S(int durationMs) {
  if (!audioI2SReady) return;
  int totalSamples = (currentI2SRate * durationMs) / 1000;
  int16_t zeros[512] = {0};
  int remaining = totalSamples * 2;
  while (remaining > 0) {
    int chunk = (remaining < 512) ? remaining : 512;
    i2s.write((const uint8_t*)zeros, chunk * sizeof(int16_t));
    remaining -= chunk;
    vTaskDelay(1);
  }
}

void playToneI2S(float freqHz, int durationMs) {
  if (!audioI2SReady || stopAudioFlag) return;
  configureI2SRate(DEFAULT_SAMPLE_RATE);
  int totalSamples = (currentI2SRate * durationMs) / 1000;
  int16_t buffer[512];
  int bufIdx = 0;
  float maxAmp = (26000.0f * getEffectiveVolumePercent() / 100.0f) * SPEAKER_MAX_SAFE_GAIN;
  int yieldCounter = 0;

  for (int i = 0; i < totalSamples; i++) {
    if (stopAudioFlag) break;
    float env = 1.0f;
    int fadeSamples = currentI2SRate / 80;
    if (i < fadeSamples) env = (float)i / fadeSamples;
    else if (i > totalSamples - fadeSamples) env = (float)(totalSamples - i) / fadeSamples;

    int16_t sample = (int16_t)(sinf(2.0f * PI * freqHz * i / currentI2SRate) * maxAmp * env);
    buffer[bufIdx++] = sample;
    buffer[bufIdx++] = sample;

    if (bufIdx >= 512) {
      i2s.write((const uint8_t*)buffer, sizeof(buffer));
      bufIdx = 0;
      if (++yieldCounter >= 4) {
        yieldCounter = 0;
        vTaskDelay(1);
      }
    }
  }
  if (bufIdx > 0 && !stopAudioFlag) {
    i2s.write((const uint8_t*)buffer, bufIdx * sizeof(int16_t));
  }
}

// Main fail MP3 secara terus dari LittleFS melalui MAX98357A I2S
bool playMp3FromLittleFS(const char* path) {
  if (!littleFSReady || !LittleFS.exists(path)) return false;
  File f = LittleFS.open(path, "r");
  if (!f || f.size() < 64) {
    if (f) f.close();
    return false;
  }

  // Langkau header ID3v2 jika wujud pada permulaan fail MP3
  uint8_t id3[10];
  if (f.read(id3, 10) == 10 && id3[0] == 'I' && id3[1] == 'D' && id3[2] == '3') {
    uint32_t tagSize = ((uint32_t)(id3[6] & 0x7F) << 21) |
                       ((uint32_t)(id3[7] & 0x7F) << 14) |
                       ((uint32_t)(id3[8] & 0x7F) << 7)  |
                       ((uint32_t)(id3[9] & 0x7F));
    size_t skipTo = 10 + tagSize;
    if (skipTo < f.size()) f.seek(skipTo);
    else f.seek(0);
  } else {
    f.seek(0);
  }

  Serial.printf("[AUDIO] Memainkan MP3 LittleFS: %s (%u bait)\n", path, (unsigned)f.size());
  mp3dec_init(&g_mp3d);

  size_t buffered = 0;
  bool eofReached = false;
  int yieldCnt = 0;

  while (!stopAudioFlag) {
    if (!eofReached && buffered < sizeof(g_mp3InBuf)) {
      size_t space = sizeof(g_mp3InBuf) - buffered;
      size_t n = f.read(g_mp3InBuf + buffered, space);
      if (n == 0) eofReached = true;
      else buffered += n;
    }

    if (buffered == 0) break;

    mp3dec_frame_info_t info;
    memset(&info, 0, sizeof(info));
    int samples = mp3dec_decode_frame(&g_mp3d, g_mp3InBuf, (int)buffered, g_mp3Pcm, &info);

    if (info.frame_bytes > 0) {
      if ((size_t)info.frame_bytes < buffered) {
        memmove(g_mp3InBuf, g_mp3InBuf + info.frame_bytes, buffered - info.frame_bytes);
        buffered -= info.frame_bytes;
      } else {
        buffered = 0;
      }
    } else {
      if (eofReached) break;
      // Langkau 1 bait jika belum jumpa frame sync
      if (buffered > 1) {
        memmove(g_mp3InBuf, g_mp3InBuf + 1, buffered - 1);
        buffered--;
      } else {
        buffered = 0;
      }
      continue;
    }

    if (samples > 0 && info.hz > 0) {
      if (!configureI2SRate((uint32_t)info.hz)) break;

      float volScale = getHardwareAudioScale();
      if (info.channels == 1) {
        for (int i = 0; i < samples; i++) {
          int16_t s = (int16_t)(g_mp3Pcm[i] * volScale);
          g_mp3Stereo[i * 2]     = s;
          g_mp3Stereo[i * 2 + 1] = s;
        }
        i2s.write((const uint8_t*)g_mp3Stereo, samples * 2 * sizeof(int16_t));
      } else {
        int totalVals = samples * 2;
        for (int i = 0; i < totalVals; i++) {
          g_mp3Pcm[i] = (int16_t)(g_mp3Pcm[i] * volScale);
        }
        i2s.write((const uint8_t*)g_mp3Pcm, totalVals * sizeof(int16_t));
      }

      if (++yieldCnt >= 2) {
        yieldCnt = 0;
        vTaskDelay(1);
      }
    }
  }

  f.close();
  playSilenceI2S(60);
  return true;
}

// Main fail WAV 16-bit PCM dari LittleFS (menyokong sebarang sample rate)
bool playWavFromLittleFS(const char* path) {
  if (!littleFSReady || !LittleFS.exists(path)) return false;
  File f = LittleFS.open(path, "r");
  if (!f || f.size() <= 44) {
    if (f) f.close();
    return false;
  }

  uint8_t riff[12];
  if (f.read(riff, 12) != 12 || memcmp(riff, "RIFF", 4) != 0 || memcmp(riff + 8, "WAVE", 4) != 0) {
    f.close();
    return false;
  }

  uint16_t audioFormat = 0;
  uint16_t channels = 0;
  uint32_t sampleRate = DEFAULT_SAMPLE_RATE;
  uint16_t bitsPerSample = 0;
  uint32_t dataSize = 0;
  bool foundFmt = false;
  bool foundData = false;

  while (f.available() >= 8) {
    uint8_t chunkHdr[8];
    if (f.read(chunkHdr, 8) != 8) break;
    uint32_t chunkSize = (uint32_t)chunkHdr[4] | ((uint32_t)chunkHdr[5] << 8) |
                         ((uint32_t)chunkHdr[6] << 16) | ((uint32_t)chunkHdr[7] << 24);

    if (memcmp(chunkHdr, "fmt ", 4) == 0 && chunkSize >= 16) {
      uint8_t fmt[16];
      if (f.read(fmt, 16) != 16) break;
      audioFormat   = fmt[0] | (fmt[1] << 8);
      channels      = fmt[2] | (fmt[3] << 8);
      sampleRate    = (uint32_t)fmt[4] | ((uint32_t)fmt[5] << 8) |
                      ((uint32_t)fmt[6] << 16) | ((uint32_t)fmt[7] << 24);
      bitsPerSample = fmt[14] | (fmt[15] << 8);
      if (chunkSize > 16) f.seek(f.position() + (chunkSize - 16));
      foundFmt = true;
    } else if (memcmp(chunkHdr, "data", 4) == 0) {
      dataSize = chunkSize;
      foundData = true;
      break;
    } else {
      f.seek(f.position() + chunkSize + (chunkSize & 1));
    }
  }

  if (!foundFmt || !foundData || audioFormat != 1 || bitsPerSample != 16 || (channels != 1 && channels != 2)) {
    f.close();
    return false;
  }

  if (!configureI2SRate(sampleRate)) {
    f.close();
    return false;
  }

  Serial.printf("[AUDIO] Memainkan WAV LittleFS: %s (%u Hz, %d ch)\n", path, (unsigned)sampleRate, channels);
  int16_t inBuf[256];
  int16_t outBuf[512];
  int yieldCnt = 0;
  uint32_t remaining = dataSize;

  while (f.available() && remaining > 0 && !stopAudioFlag) {
    float volScale = getHardwareAudioScale();
    size_t toRead = min((size_t)sizeof(inBuf), (size_t)remaining);
    size_t bytesRead = f.read((uint8_t*)inBuf, toRead);
    if (bytesRead == 0) break;
    remaining -= bytesRead;
    int samplesRead = bytesRead / sizeof(int16_t);
    if (samplesRead <= 0) break;

    if (channels == 1) {
      for (int i = 0; i < samplesRead; i++) {
        int16_t s = (int16_t)(inBuf[i] * volScale);
        outBuf[i * 2]     = s;
        outBuf[i * 2 + 1] = s;
      }
      i2s.write((const uint8_t*)outBuf, samplesRead * 2 * sizeof(int16_t));
    } else {
      for (int i = 0; i < samplesRead; i++) {
        inBuf[i] = (int16_t)(inBuf[i] * volScale);
      }
      i2s.write((const uint8_t*)inBuf, samplesRead * sizeof(int16_t));
    }

    if (++yieldCnt >= 4) {
      yieldCnt = 0;
      vTaskDelay(1);
    }
  }

  f.close();
  playSilenceI2S(50);
  return true;
}

bool playAudioFileAuto(const String& path) {
  String lower = path;
  lower.toLowerCase();
  if (lower.endsWith(".mp3")) return playMp3FromLittleFS(path.c_str());
  if (lower.endsWith(".wav")) return playWavFromLittleFS(path.c_str());
  return false;
}

// Melodi I2S terbina dalam jika fail MP3/WAV bagi trek tersebut belum dimuat naik
void playBuiltInChime(int trackId) {
  Serial.printf("[AUDIO] Melodi sandaran I2S trek #%d (Vol: %d%%)\n", trackId, getEffectiveVolumePercent());
  if (trackId == 5) {
    // Takbir ringkas (nada bergema)
    const float notes[] = { 440.0f, 523.25f, 659.25f, 523.25f };
    const int durs[]    = { 240, 240, 360, 480 };
    for (int i = 0; i < 4 && !stopAudioFlag; i++) {
      playToneI2S(notes[i], durs[i]);
      playSilenceI2S(60);
    }
  } else if (trackId >= 6 && trackId <= 15) {
    // Isyarat suara masuk / awal waktu
    for (int r = 0; r < 2 && !stopAudioFlag; r++) {
      playToneI2S(659.25f, 180); playSilenceI2S(50);
      playToneI2S(880.00f, 260); playSilenceI2S(120);
    }
  } else if (trackId >= 16 && trackId <= 18) {
    // Isyarat hadis pilihan
    const float notes[] = { 523.25f, 587.33f, 659.25f, 783.99f };
    const int durs[]    = { 200, 200, 200, 420 };
    for (int i = 0; i < 4 && !stopAudioFlag; i++) {
      playToneI2S(notes[i], durs[i]);
      playSilenceI2S(45);
    }
  } else if (trackId == 2) {
    const float notes[] = { 440.0f, 554.37f, 659.25f, 880.0f, 659.25f, 880.0f };
    const int durs[]    = { 280, 280, 280, 450, 220, 600 };
    for (int i = 0; i < 6 && !stopAudioFlag; i++) {
      playToneI2S(notes[i], durs[i]);
      playSilenceI2S(50);
    }
  } else if (trackId == 3) {
    for (int r = 0; r < 2 && !stopAudioFlag; r++) {
      playToneI2S(783.99f, 220); playSilenceI2S(60);
      playToneI2S(659.25f, 220); playSilenceI2S(60);
      playToneI2S(523.25f, 380); playSilenceI2S(180);
    }
  } else {
    for (int r = 0; r < 2 && !stopAudioFlag; r++) {
      playToneI2S(523.25f, 220); playSilenceI2S(45);
      playToneI2S(659.25f, 220); playSilenceI2S(45);
      playToneI2S(783.99f, 220); playSilenceI2S(45);
      playToneI2S(1046.50f, 450); playSilenceI2S(180);
    }
  }
  playSilenceI2S(60);
}

bool playTrackById(int track) {
  char pathBuf[48];

  // 1. Laluan piawai /audio/0001.mp3 .. /audio/0018.mp3
  snprintf(pathBuf, sizeof(pathBuf), "%s/%04d.mp3", AUDIO_DIR, track);
  if (LittleFS.exists(pathBuf)) return playMp3FromLittleFS(pathBuf);

  // 2. Laluan alternatif /audio/0001.wav
  snprintf(pathBuf, sizeof(pathBuf), "%s/%04d.wav", AUDIO_DIR, track);
  if (LittleFS.exists(pathBuf)) return playWavFromLittleFS(pathBuf);

  // 3. Laluan alternatif /audio/1.mp3 atau /audio/1.wav
  snprintf(pathBuf, sizeof(pathBuf), "%s/%d.mp3", AUDIO_DIR, track);
  if (LittleFS.exists(pathBuf)) return playMp3FromLittleFS(pathBuf);

  snprintf(pathBuf, sizeof(pathBuf), "%s/%d.wav", AUDIO_DIR, track);
  if (LittleFS.exists(pathBuf)) return playWavFromLittleFS(pathBuf);

  // 4. Laluan alternatif /audio/azan1.mp3 atau /audio/azan1.wav
  snprintf(pathBuf, sizeof(pathBuf), "%s/azan%d.mp3", AUDIO_DIR, track);
  if (LittleFS.exists(pathBuf)) return playMp3FromLittleFS(pathBuf);

  snprintf(pathBuf, sizeof(pathBuf), "%s/azan%d.wav", AUDIO_DIR, track);
  if (LittleFS.exists(pathBuf)) return playWavFromLittleFS(pathBuf);

  // 5. Laluan akar sandaran /azan1.wav
  snprintf(pathBuf, sizeof(pathBuf), "/azan%d.wav", track);
  if (LittleFS.exists(pathBuf)) return playWavFromLittleFS(pathBuf);

  return false;
}

void audioTask(void* param) {
  while (true) {
    int track = -1;
    char customFileBuf[64] = {0};
    bool playCustom = false;

    portENTER_CRITICAL(&audioMux);
    if (hasReqAudioFile) {
      strncpy(customFileBuf, reqAudioFileBuf, sizeof(customFileBuf) - 1);
      customFileBuf[sizeof(customFileBuf) - 1] = '\0';
      reqAudioFileBuf[0] = '\0';
      hasReqAudioFile = false;
      playCustom = true;
    } else if (reqAudioTrack >= 0) {
      track = reqAudioTrack;
      reqAudioTrack = -1;
    }
    portEXIT_CRITICAL(&audioMux);

    if (playCustom && customFileBuf[0] != '\0') {
      stopAudioFlag = false;
      isAudioPlaying = true;
      if (!playAudioFileAuto(String(customFileBuf))) {
        playBuiltInChime(1);
      }
      isAudioPlaying = false;
      stopAudioFlag = false;
    } else if (track >= 0) {
      stopAudioFlag = false;
      isAudioPlaying = true;

      if (!playTrackById(track)) {
        playBuiltInChime(track);
      }

      isAudioPlaying = false;
      stopAudioFlag = false;
    }
    vTaskDelay(pdMS_TO_TICKS(25));
  }
}

void triggerNotification(int trackNum) {
  static unsigned long lastTriggerTime = 0;

  if (trackNum == 999) {
    stopAudioFlag = true;
    portENTER_CRITICAL(&audioMux);
    reqAudioTrack = -1;
    reqAudioFileBuf[0] = '\0';
    hasReqAudioFile = false;
    portEXIT_CRITICAL(&audioMux);
    Serial.println("[AUDIO] Hentikan mainan.");
    return;
  }

  if (millis() - lastTriggerTime < 800) {
    Serial.println("[AUDIO] Diabaikan (anti-spam throttling)");
    return;
  }
  lastTriggerTime = millis();

  if (trackNum == 0) {
    buzzerBeep(5, 100, 100);
    return;
  }

  if (audioI2SReady || setupI2S()) {
    stopAudioFlag = true; // Hentikan trek lama jika sedang main
    delay(40);
    portENTER_CRITICAL(&audioMux);
    reqAudioFileBuf[0] = '\0';
    hasReqAudioFile = false;
    reqAudioTrack = trackNum;
    portEXIT_CRITICAL(&audioMux);
  } else {
    buzzerBeep(3, 250, 120);
  }
}

void triggerAudioFile(const String& fullPath) {
  if (audioI2SReady || setupI2S()) {
    stopAudioFlag = true;
    delay(40);
    portENTER_CRITICAL(&audioMux);
    reqAudioTrack = -1;
    strncpy(reqAudioFileBuf, fullPath.c_str(), sizeof(reqAudioFileBuf) - 1);
    reqAudioFileBuf[sizeof(reqAudioFileBuf) - 1] = '\0';
    hasReqAudioFile = true;
    portEXIT_CRITICAL(&audioMux);
  } else {
    buzzerBeep(3, 200, 100);
  }
}

// =================================================================
// UTILITI PENGURUSAN FAIL AUDIO LITTLEFS
// =================================================================
String sanitizeAudioFilename(String rawName) {
  rawName.trim();
  int slashIdx = rawName.lastIndexOf('/');
  if (slashIdx >= 0) rawName = rawName.substring(slashIdx + 1);
  int bslashIdx = rawName.lastIndexOf('\\');
  if (bslashIdx >= 0) rawName = rawName.substring(bslashIdx + 1);

  String clean = "";
  for (size_t i = 0; i < rawName.length(); i++) {
    char c = rawName[i];
    if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') ||
        (c >= '0' && c <= '9') || c == '.' || c == '_' || c == '-') {
      clean += c;
    }
  }
  while (clean.startsWith(".")) clean.remove(0, 1);
  if (clean.length() > 40) clean = clean.substring(clean.length() - 40);
  return clean;
}

bool isAllowedAudioExtension(const String& name) {
  String lower = name;
  lower.toLowerCase();
  return lower.endsWith(".mp3") || lower.endsWith(".wav");
}

int parseTrackIdFromFilename(const String& name) {
  // Sokong "0001.mp3", "0016.mp3", "azan2.wav"
  int dotIdx = name.lastIndexOf('.');
  String base = (dotIdx > 0) ? name.substring(0, dotIdx) : name;
  if (base.startsWith("azan")) base = base.substring(4);
  if (base.length() == 0) return -1;
  for (size_t i = 0; i < base.length(); i++) {
    if (!isDigit(base[i])) return -1;
  }
  return base.toInt();
}

void populateAudioFilesJson(JsonArray arr) {
  if (!littleFSReady) return;
  if (!LittleFS.exists(AUDIO_DIR)) LittleFS.mkdir(AUDIO_DIR);

  File root = LittleFS.open(AUDIO_DIR);
  if (!root || !root.isDirectory()) return;

  File entry = root.openNextFile();
  while (entry) {
    if (!entry.isDirectory()) {
      String fname = sanitizeAudioFilename(String(entry.name()));
      if (isAllowedAudioExtension(fname)) {
        JsonObject item = arr.add<JsonObject>();
        item["name"] = fname;
        item["path"] = String(AUDIO_DIR) + "/" + fname;
        item["size"] = (uint32_t)entry.size();
        int tid = parseTrackIdFromFilename(fname);
        if (tid >= 0) item["trackId"] = tid;
      }
    }
    entry.close();
    entry = root.openNextFile();
  }
  root.close();
}

void saveAudioConfig() {
  if (!littleFSReady) return;
  File f = LittleFS.open("/audio_cfg.json", "w");
  if (f) {
    JsonDocument doc;
    doc["style"] = azan_style;
    doc["volume"] = azan_volume;
    doc["silent"] = silent_mode;
    serializeJson(doc, f);
    f.close();
  }
}

// =================================================================
// 5. PENGURUSAN DATA TAKWIM & DND
// =================================================================
bool checkIsDND(int curH, int curM) {
  if (!dnd_enabled) return false;
  int curTotal = (curH * 60) + curM;
  int startTotal = (dnd_start_h * 60) + dnd_start_m;
  int endTotal = (dnd_end_h * 60) + dnd_end_m;

  if (startTotal > endTotal) {
    return (curTotal >= startTotal || curTotal < endTotal);
  } else {
    return (curTotal >= startTotal && curTotal < endTotal);
  }
}

void calculateImsakAndSyuruk() {
  int subuhTotal = (todayTimes.subuhH * 60) + todayTimes.subuhM;

  int imsakTotal = subuhTotal - 10;
  if (imsakTotal < 0) imsakTotal += 1440;
  todayTimes.imsakH = imsakTotal / 60;
  todayTimes.imsakM = imsakTotal % 60;

  int syurukTotal = subuhTotal + 72;
  if (syurukTotal >= 1440) syurukTotal -= 1440;
  todayTimes.syurukH = syurukTotal / 60;
  todayTimes.syurukM = syurukTotal % 60;
}

void getPrayerTimes() {
  SimpleDateTime now = rtcNow();
  char dateKey1[10];
  char dateKey2[10];
  snprintf(dateKey1, sizeof(dateKey1), "%02d-%02d", now.month, now.day);
  snprintf(dateKey2, sizeof(dateKey2), "%02d-%02d", now.day, now.month);

  if (littleFSReady && LittleFS.exists("/prayers_db.json")) {
    File file = LittleFS.open("/prayers_db.json", "r");
    if (file) {
      JsonDocument doc;
      DeserializationError err = deserializeJson(doc, file);
      file.close();

      if (!err && doc[currentZoneKey].is<JsonObject>()) {
        JsonObject zoneData = doc[currentZoneKey];
        JsonArray times;
        if (zoneData[dateKey1].is<JsonArray>()) {
          times = zoneData[dateKey1];
        } else if (zoneData[dateKey2].is<JsonArray>()) {
          times = zoneData[dateKey2];
        }

        if (times && times.size() >= 5) {
          sscanf(times[0].as<const char*>(), "%d:%d", &todayTimes.subuhH, &todayTimes.subuhM);
          sscanf(times[1].as<const char*>(), "%d:%d", &todayTimes.zohorH, &todayTimes.zohorM);
          sscanf(times[2].as<const char*>(), "%d:%d", &todayTimes.asarH, &todayTimes.asarM);
          sscanf(times[3].as<const char*>(), "%d:%d", &todayTimes.maghribH, &todayTimes.maghribM);
          sscanf(times[4].as<const char*>(), "%d:%d", &todayTimes.isyakH, &todayTimes.isyakM);
          todayTimes.isLoaded = true;
          calculateImsakAndSyuruk();
          Serial.println("[TAKWIM] Jadual hari ini dimuatkan dari LittleFS.");
        }
      }
    }
  }
}

void getNextPrayerTime(int &nextH, int &nextM, int &minDifference, String &prayerName) {
  SimpleDateTime now = rtcNow();
  if (!todayTimes.isLoaded) {
    nextH = now.hour;
    nextM = now.minute;
    minDifference = 9999;
    prayerName = "JAM ";
    return;
  }

  int currentTotalMin = (now.hour * 60) + now.minute;

  int pTimes[7][2] = {
    { todayTimes.imsakH,   todayTimes.imsakM },
    { todayTimes.subuhH,   todayTimes.subuhM },
    { todayTimes.syurukH,  todayTimes.syurukM },
    { todayTimes.zohorH,   todayTimes.zohorM },
    { todayTimes.asarH,    todayTimes.asarM },
    { todayTimes.maghribH, todayTimes.maghribM },
    { todayTimes.isyakH,   todayTimes.isyakM }
  };
  const char* names[7] = { "IMSK", "SUBH", "SYUR", "ZUHR", "ASAR", "MAGH", "ISYA" };

  for (int i = 0; i < 7; i++) {
    if (i == 0 && !show_imsak) continue;
    if (i == 2 && !show_syuruk) continue;

    int prayerTotalMin = (pTimes[i][0] * 60) + pTimes[i][1];
    if (prayerTotalMin > currentTotalMin) {
      nextH = pTimes[i][0];
      nextM = pTimes[i][1];
      minDifference = prayerTotalMin - currentTotalMin;
      prayerName = names[i];
      return;
    }
  }

  if (show_imsak) {
    nextH = todayTimes.imsakH;
    nextM = todayTimes.imsakM;
    minDifference = (1440 - currentTotalMin) + (todayTimes.imsakH * 60 + todayTimes.imsakM);
    prayerName = "IMSK";
  } else {
    nextH = todayTimes.subuhH;
    nextM = todayTimes.subuhM;
    minDifference = (1440 - currentTotalMin) + (todayTimes.subuhH * 60 + todayTimes.subuhM);
    prayerName = "SUBH";
  }
}

// =================================================================
// 6. PEMBINA JSON STATUS BERSAMA & REST API TEMPATAN (PILIHAN)
// =================================================================
String buildStatusJson() {
  JsonDocument doc;

  SimpleDateTime now = rtcNow();
  char timeBuf[25];
  snprintf(timeBuf, sizeof(timeBuf), "%04d-%02d-%02d %02d:%02d:%02d",
           now.year, now.month, now.day, now.hour, now.minute, now.second);

  size_t lfsTotal = littleFSReady ? LittleFS.totalBytes() : 0;
  size_t lfsUsed  = littleFSReady ? LittleFS.usedBytes() : 0;
  size_t lfsFree  = (lfsTotal >= lfsUsed) ? (lfsTotal - lfsUsed) : 0;

  doc["status"] = "Online";
  doc["hardware"] = "AC_AZAN_V2";
  doc["deviceId"] = deviceID;
  doc["deviceName"] = deviceName;
  doc["ip"] = WiFi.localIP().toString();
  doc["mdns"] = mdnsHostname + ".local";
  doc["wifiConnected"] = (WiFi.status() == WL_CONNECTED);
  doc["ssid"] = WiFi.SSID();
  doc["rssi"] = WiFi.RSSI();
  doc["rtc"] = rtcReady ? "Ready" : "Error";
  doc["currentTime"] = timeBuf;
  doc["audioI2S"] = audioI2SReady ? "Ready" : "Error";
  doc["isAudioPlaying"] = (bool)isAudioPlaying;
  doc["ht16k33"] = ht16Ready ? "Ready" : "Error";
  doc["storage"] = "LittleFS";
  doc["littlefsUsed"] = (uint32_t)lfsUsed;
  doc["littlefsTotal"] = (uint32_t)lfsTotal;
  doc["littlefsFree"] = (uint32_t)lfsFree;
  doc["totalHeap"] = ESP.getHeapSize();
  doc["freeHeap"] = ESP.getFreeHeap();
  doc["displayMode"] = display_mode;
  doc["preMinutes"] = display_pre_minutes;
  doc["brightness"] = display_brightness;
  doc["isDisplayActive"] = isDisplayActive;
  doc["isAzanHolding"] = isAzanHolding;
  doc["showImsak"] = show_imsak;
  doc["showSyuruk"] = show_syuruk;
  doc["activeZone"] = currentZoneKey;
  doc["volume"] = azan_volume;
  doc["style"] = azan_style;

  JsonObject dndObj = doc["dnd"].to<JsonObject>();
  dndObj["enabled"] = dnd_enabled;
  dndObj["start"] = String(dnd_start_h) + ":" + (dnd_start_m < 10 ? "0" : "") + String(dnd_start_m);
  dndObj["end"] = String(dnd_end_h) + ":" + (dnd_end_m < 10 ? "0" : "") + String(dnd_end_m);
  dndObj["dimOnly"] = dnd_dim_only;
  dndObj["isDNDActive"] = isCurrentlyDND;

  doc["imsakAlert"] = imsak_alert_enabled;

  JsonArray audioArr = doc["audioFiles"].to<JsonArray>();
  populateAudioFilesJson(audioArr);

  String res;
  serializeJson(doc, res);
  return res;
}

#if ENABLE_LOCAL_HTTP_SERVER
void sendCORSHeader() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With, Accept");
  server.sendHeader("Access-Control-Allow-Private-Network", "true");
  server.sendHeader("Access-Control-Max-Age", "86400");
}

void handleOptionsPreflight() {
  sendCORSHeader();
  server.send(204);
}

void handleStatus() {
  sendCORSHeader();
  server.send(200, "application/json", buildStatusJson());
}

void handleListAudio() {
  sendCORSHeader();
  JsonDocument doc;
  size_t lfsTotal = littleFSReady ? LittleFS.totalBytes() : 0;
  size_t lfsUsed  = littleFSReady ? LittleFS.usedBytes() : 0;
  size_t lfsFree  = (lfsTotal >= lfsUsed) ? (lfsTotal - lfsUsed) : 0;

  doc["storage"] = "LittleFS";
  doc["littlefsUsed"] = (uint32_t)lfsUsed;
  doc["littlefsTotal"] = (uint32_t)lfsTotal;
  doc["littlefsFree"] = (uint32_t)lfsFree;

  JsonArray files = doc["files"].to<JsonArray>();
  populateAudioFilesJson(files);
  doc["count"] = files.size();

  String res;
  serializeJson(doc, res);
  server.send(200, "application/json", res);
}

void handleDeleteAudio() {
  sendCORSHeader();
  if (!server.hasArg("file")) {
    server.send(400, "application/json", "{\"ok\":false,\"error\":\"Missing file parameter\"}");
    return;
  }

  String fname = sanitizeAudioFilename(server.arg("file"));
  if (fname.length() == 0 || !isAllowedAudioExtension(fname)) {
    server.send(400, "application/json", "{\"ok\":false,\"error\":\"Invalid audio filename\"}");
    return;
  }

  String fullPath = String(AUDIO_DIR) + "/" + fname;
  if (!LittleFS.exists(fullPath)) {
    server.send(404, "application/json", "{\"ok\":false,\"error\":\"File not found\"}");
    return;
  }

  // Hentikan audio sekiranya sedang dimainkan sebelum memadam
  if (isAudioPlaying) {
    stopAudioFlag = true;
    delay(60);
  }

  bool removed = LittleFS.remove(fullPath);
  JsonDocument doc;
  size_t lfsTotal = littleFSReady ? LittleFS.totalBytes() : 0;
  size_t lfsUsed  = littleFSReady ? LittleFS.usedBytes() : 0;
  size_t lfsFree  = (lfsTotal >= lfsUsed) ? (lfsTotal - lfsUsed) : 0;

  doc["ok"] = removed;
  doc["deleted"] = fname;
  doc["littlefsUsed"] = (uint32_t)lfsUsed;
  doc["littlefsTotal"] = (uint32_t)lfsTotal;
  doc["littlefsFree"] = (uint32_t)lfsFree;

  String res;
  serializeJson(doc, res);
  if (removed) buzzerBeep(1, 60);
  server.send(removed ? 200 : 500, "application/json", res);
}

void handleUploadAudioDone() {
  sendCORSHeader();
  JsonDocument doc;
  size_t lfsTotal = littleFSReady ? LittleFS.totalBytes() : 0;
  size_t lfsUsed  = littleFSReady ? LittleFS.usedBytes() : 0;
  size_t lfsFree  = (lfsTotal >= lfsUsed) ? (lfsTotal - lfsUsed) : 0;

  doc["ok"] = g_uploadAudioOk;
  doc["file"] = g_uploadAudioName;
  doc["path"] = g_uploadAudioPath;
  doc["size"] = (uint32_t)g_uploadAudioBytes;
  if (!g_uploadAudioOk && g_uploadAudioError.length() > 0) {
    doc["error"] = g_uploadAudioError;
  }
  doc["littlefsUsed"] = (uint32_t)lfsUsed;
  doc["littlefsTotal"] = (uint32_t)lfsTotal;
  doc["littlefsFree"] = (uint32_t)lfsFree;

  String res;
  serializeJson(doc, res);
  if (g_uploadAudioOk) {
    buzzerBeep(2, 60, 60);
    server.send(200, "application/json", res);
  } else {
    server.send(400, "application/json", res);
  }
}

void handleUploadAudioStream() {
  HTTPUpload& upload = server.upload();
  if (upload.status == UPLOAD_FILE_START) {
    g_uploadAudioOk = false;
    g_uploadAudioBytes = 0;
    g_uploadAudioError = "";
    g_uploadAudioName = "";
    g_uploadAudioPath = "";

    if (!littleFSReady) {
      g_uploadAudioError = "LittleFS not mounted";
      return;
    }
    if (!LittleFS.exists(AUDIO_DIR)) LittleFS.mkdir(AUDIO_DIR);

    String origName = sanitizeAudioFilename(upload.filename);
    String ext = ".mp3";
    String lowerOrig = origName;
    lowerOrig.toLowerCase();
    if (lowerOrig.endsWith(".wav")) ext = ".wav";
    else if (lowerOrig.endsWith(".mp3")) ext = ".mp3";

    String targetName = "";
    String argFile = server.hasArg("file") ? sanitizeAudioFilename(server.arg("file")) : "";
    if (server.hasArg("track") || server.hasArg("style")) {
      int tid = server.hasArg("track") ? server.arg("track").toInt() : server.arg("style").toInt();
      if (tid >= 1 && tid <= 999) {
        char buf[20];
        snprintf(buf, sizeof(buf), "%04d%s", tid, ext.c_str());
        targetName = String(buf);
      }
    } else if (argFile.length() > 0) {
      targetName = argFile;
      if (!isAllowedAudioExtension(targetName)) {
        targetName += ext;
      }
    } else {
      targetName = origName;
    }

    if (targetName.length() == 0 || !isAllowedAudioExtension(targetName)) {
      g_uploadAudioError = "Only .mp3 or .wav files are supported";
      return;
    }

    if (isAudioPlaying) {
      stopAudioFlag = true;
      delay(40);
    }

    g_uploadAudioName = targetName;
    g_uploadAudioPath = String(AUDIO_DIR) + "/" + targetName;
    g_uploadAudioFile = LittleFS.open(g_uploadAudioPath, "w");
    if (!g_uploadAudioFile) {
      g_uploadAudioError = "Failed to open LittleFS file for writing";
      return;
    }
    Serial.printf("[AUDIO] Memuat naik ke Flash LittleFS: %s\n", g_uploadAudioPath.c_str());
  } else if (upload.status == UPLOAD_FILE_WRITE) {
    if (g_uploadAudioFile) {
      size_t written = g_uploadAudioFile.write(upload.buf, upload.currentSize);
      g_uploadAudioBytes += written;
      if (written != upload.currentSize) {
        g_uploadAudioError = "Insufficient LittleFS flash space";
        g_uploadAudioFile.close();
        LittleFS.remove(g_uploadAudioPath);
      }
      esp_task_wdt_reset();
    }
  } else if (upload.status == UPLOAD_FILE_END) {
    if (g_uploadAudioFile) {
      g_uploadAudioFile.close();
      g_uploadAudioOk = (g_uploadAudioBytes > 0 && g_uploadAudioError.length() == 0);
      Serial.printf("[AUDIO] Muat naik selesai: %s (%u bait)\n",
                    g_uploadAudioPath.c_str(), (unsigned)g_uploadAudioBytes);
    }
  } else if (upload.status == UPLOAD_FILE_ABORTED) {
    if (g_uploadAudioFile) {
      g_uploadAudioFile.close();
      LittleFS.remove(g_uploadAudioPath);
    }
    g_uploadAudioOk = false;
    g_uploadAudioError = "Upload aborted";
  }
}

void handleSetPrayerOptions() {
  sendCORSHeader();
  if (server.hasArg("imsak")) show_imsak = (server.arg("imsak").toInt() == 1);
  if (server.hasArg("syuruk")) show_syuruk = (server.arg("syuruk").toInt() == 1);

  File f = LittleFS.open("/prayer_opts.json", "w");
  if (f) {
    JsonDocument doc;
    doc["imsak"] = show_imsak;
    doc["syuruk"] = show_syuruk;
    serializeJson(doc, f);
    f.close();
  }

  buzzerBeep(1, 80);
  server.send(200, "text/plain", "OPTIONS_SAVED");
}

void handleSetNightMode() {
  sendCORSHeader();
  if (server.hasArg("enabled")) dnd_enabled = server.arg("enabled").toInt() == 1;
  if (server.hasArg("startH"))  dnd_start_h = server.arg("startH").toInt();
  if (server.hasArg("startM"))  dnd_start_m = server.arg("startM").toInt();
  if (server.hasArg("endH"))    dnd_end_h   = server.arg("endH").toInt();
  if (server.hasArg("endM"))    dnd_end_m   = server.arg("endM").toInt();
  if (server.hasArg("dimOnly")) dnd_dim_only = server.arg("dimOnly").toInt() == 1;

  File f = LittleFS.open("/dnd_cfg.json", "w");
  if (f) {
    JsonDocument doc;
    doc["enabled"] = dnd_enabled;
    doc["startH"] = dnd_start_h;
    doc["startM"] = dnd_start_m;
    doc["endH"] = dnd_end_h;
    doc["endM"] = dnd_end_m;
    doc["dimOnly"] = dnd_dim_only;
    serializeJson(doc, f);
    f.close();
  }

  buzzerBeep(1, 80);
  server.send(200, "text/plain", "DND_UPDATED");
}

void handleSetDeviceName() {
  sendCORSHeader();
  if (server.hasArg("name")) {
    String newName = server.arg("name");
    newName.trim();
    if (newName.length() == 0) {
      server.send(400, "application/json", "{\"ok\":false,\"error\":\"Empty name\"}");
      return;
    }
    if (newName.length() > 32) newName = newName.substring(0, 32);
    deviceName = newName;
    preferences.begin("dev_info", false);
    preferences.putString("name", deviceName);
    preferences.end();

    // Kemas kini TXT record mDNS supaya peranti lain nampak nama baharu serta-merta
    MDNS.addServiceTxt("acazan", "tcp", "name", deviceName.c_str());
    MDNS.addServiceTxt("http", "tcp", "name", deviceName.c_str());

    buzzerBeep(1, 80);
    JsonDocument doc;
    doc["ok"] = true;
    doc["deviceId"] = deviceID;
    doc["deviceName"] = deviceName;
    doc["ip"] = WiFi.localIP().toString();
    doc["host"] = mdnsHostname + ".local";
    String res;
    serializeJson(doc, res);
    server.send(200, "application/json", res);
  } else {
    server.send(400, "application/json", "{\"ok\":false,\"error\":\"Missing name\"}");
  }
}

void handleRenameDevice() {
  handleSetDeviceName();
}

void handleResetWiFi() {
  sendCORSHeader();
  preferences.begin("wifi_store", false);
  preferences.clear();
  preferences.end();
  buzzerBeep(3, 100, 100);
  server.send(200, "text/plain", "WIFI_CLEARED_REBOOTING");
  delay(1000);
  ESP.restart();
}

void handleSetDisplayConfig() {
  sendCORSHeader();
  if (server.hasArg("mode") || server.hasArg("brightness") || server.hasArg("pre")) {
    if (server.hasArg("mode")) display_mode = server.arg("mode").toInt();
    if (server.hasArg("pre")) display_pre_minutes = server.arg("pre").toInt();
    if (server.hasArg("brightness")) display_brightness = constrain(server.arg("brightness").toInt(), 0, 15);

    if (display_mode == 0) {
      shutDownDisplays();
      isDisplayActive = false;
    } else {
      isDisplayActive = true;
    }

    File f = LittleFS.open("/display_cfg.json", "w");
    if (f) {
      JsonDocument doc;
      doc["mode"] = display_mode;
      doc["pre"] = display_pre_minutes;
      doc["brightness"] = display_brightness;
      serializeJson(doc, f);
      f.close();
    }

    buzzerBeep(1, 80);
    server.send(200, "text/plain", "SUCCESS");
  } else {
    server.send(400, "text/plain", "Missing mode");
  }
}

void handleSetTodayDirect() {
  sendCORSHeader();
  if (server.hasArg("subuh") && server.hasArg("zohor") && server.hasArg("asar") &&
      server.hasArg("maghrib") && server.hasArg("isyak")) {
    sscanf(server.arg("subuh").c_str(), "%d:%d", &todayTimes.subuhH, &todayTimes.subuhM);
    sscanf(server.arg("zohor").c_str(), "%d:%d", &todayTimes.zohorH, &todayTimes.zohorM);
    sscanf(server.arg("asar").c_str(), "%d:%d", &todayTimes.asarH, &todayTimes.asarM);
    sscanf(server.arg("maghrib").c_str(), "%d:%d", &todayTimes.maghribH, &todayTimes.maghribM);
    sscanf(server.arg("isyak").c_str(), "%d:%d", &todayTimes.isyakH, &todayTimes.isyakM);
    todayTimes.isLoaded = true;
    calculateImsakAndSyuruk();
    buzzerBeep(2, 60, 60);
    server.send(200, "text/plain", "OK");
  } else {
    server.send(400, "text/plain", "Missing args");
  }
}

void handleSetAzan() {
  sendCORSHeader();
  if (server.hasArg("volume")) {
    azan_volume = constrain(server.arg("volume").toInt(), 0, 100);
  }

  if (server.hasArg("file")) {
    String fname = sanitizeAudioFilename(server.arg("file"));
    String fullPath = String(AUDIO_DIR) + "/" + fname;
    if (fname.length() > 0 && LittleFS.exists(fullPath)) {
      saveAudioConfig();
      triggerAudioFile(fullPath);
      server.send(200, "text/plain", "OK");
      return;
    }
    server.send(404, "text/plain", "File not found");
    return;
  }

  if (server.hasArg("style")) {
    int reqStyle = server.arg("style").toInt();
    if (reqStyle != 999) {
      azan_style = reqStyle;
      saveAudioConfig();
    }
    triggerNotification(reqStyle);
    server.send(200, "text/plain", "OK");
  } else if (server.hasArg("volume")) {
    saveAudioConfig();
    server.send(200, "text/plain", "OK");
  } else {
    server.send(400, "text/plain", "Missing style");
  }
}

void handleUpdateLocation() {
  sendCORSHeader();
  if (server.hasArg("zone")) currentZone = server.arg("zone").toInt();
  if (server.hasArg("subzone")) currentZoneKey = server.arg("subzone");
  if (server.hasArg("lat")) latitude = server.arg("lat").toDouble();
  if (server.hasArg("lon")) longitude = server.arg("lon").toDouble();

  preferences.begin("loc_info", false);
  preferences.putInt("zone", currentZone);
  preferences.putString("zoneKey", currentZoneKey);
  preferences.putDouble("lat", latitude);
  preferences.putDouble("lon", longitude);
  preferences.end();

  buzzerBeep(1, 80);
  getPrayerTimes();
  server.send(200, "text/plain", "OK");
}

void handleSyncTime() {
  sendCORSHeader();
  if (server.hasArg("h") && server.hasArg("m")) {
    int h = server.arg("h").toInt();
    int m = server.arg("m").toInt();
    int s = server.hasArg("s") ? server.arg("s").toInt() : 0;

    SimpleDateTime now = rtcNow();
    rtcAdjust(now.year, now.month, now.day, h, m, s);

    lastPlayedMinute = -1;
    isAzanHolding = false;

    buzzerBeep(1, 100);
    server.send(200, "text/plain", "MANUAL_SYNC_OK");
  } else if (server.hasArg("epoch")) {
    uint32_t epoch = strtoul(server.arg("epoch").c_str(), NULL, 10);
    rtcAdjustEpoch(epoch);
    lastPlayedMinute = -1;
    isAzanHolding = false;
    buzzerBeep(1, 100);
    server.send(200, "text/plain", "SYNC_OK");
  } else {
    server.send(400, "text/plain", "Missing args");
  }
}

void handleUploadYearlyPrayer() {
  sendCORSHeader();
  if (server.hasArg("activeZone")) {
    currentZoneKey = server.arg("activeZone");
    preferences.begin("loc_info", false);
    preferences.putString("zoneKey", currentZoneKey);
    preferences.end();
  }
  buzzerBeep(2, 80, 80);
  getPrayerTimes();
  server.send(200, "text/plain", "SUCCESS");
}

void handleYearlyPrayerStream() {
  static File prayerUploadFile;
  HTTPUpload& upload = server.upload();
  if (upload.status == UPLOAD_FILE_START) {
    prayerUploadFile = LittleFS.open("/prayers_db.json", "w");
  } else if (upload.status == UPLOAD_FILE_WRITE) {
    if (prayerUploadFile) {
      prayerUploadFile.write(upload.buf, upload.currentSize);
      esp_task_wdt_reset();
    }
  } else if (upload.status == UPLOAD_FILE_END || upload.status == UPLOAD_FILE_ABORTED) {
    if (prayerUploadFile) prayerUploadFile.close();
  }
}
#endif // ENABLE_LOCAL_HTTP_SERVER

// =================================================================
// 7. WI-FI & SINKRONISASI MASA
// =================================================================
void maintainWiFiConnection() {
  if (millis() - lastWiFiCheck >= WIFI_CHECK_INTERVAL) {
    lastWiFiCheck = millis();
    if (WiFi.status() != WL_CONNECTED) {
      Serial.println("[WIFI] Menyambung semula...");
      WiFi.disconnect();
      WiFi.reconnect();
    }
  }
}

void syncTimeInitialNTP() {
  if (WiFi.status() != WL_CONNECTED) return;
  Serial.println("[NTP] Menyemak masa internet awal (GMT+8) sebelum TLS...");
  esp_task_wdt_reset();
  configTime(gmtOffset_sec, daylightOffset_sec, "time.google.com", "my.pool.ntp.org", "pool.ntp.org");
  struct tm timeinfo;
  if (getLocalTime(&timeinfo, 4000)) {
    if (timeinfo.tm_year + 1900 >= 2024) {
      rtcAdjust(timeinfo.tm_year + 1900, timeinfo.tm_mon + 1, timeinfo.tm_mday,
                timeinfo.tm_hour, timeinfo.tm_min, timeinfo.tm_sec);
      ntpSyncedToday = true;
      Serial.printf("[NTP BERJAYA] Masa: %02d:%02d:%02d\n",
                    timeinfo.tm_hour, timeinfo.tm_min, timeinfo.tm_sec);
    }
  } else {
    Serial.println("[NTP] Belum berjaya semasa boot; akan dicuba semula secara berkala.");
  }
  esp_task_wdt_reset();
}

void maintainTimeSync() {
  if (ntpSyncedToday) return;

  if (WiFi.status() == WL_CONNECTED) {
    if (millis() - lastNTPAttempt >= NTP_RETRY_INTERVAL) {
      lastNTPAttempt = millis();
      Serial.println("[NTP] Menyemak masa internet (GMT+8)...");
      esp_task_wdt_reset();

      configTime(gmtOffset_sec, daylightOffset_sec, "time.google.com", "my.pool.ntp.org", "pool.ntp.org");
      struct tm timeinfo;
      if (getLocalTime(&timeinfo, 4000)) {
        if (timeinfo.tm_year + 1900 >= 2024) {
          rtcAdjust(timeinfo.tm_year + 1900, timeinfo.tm_mon + 1, timeinfo.tm_mday,
                    timeinfo.tm_hour, timeinfo.tm_min, timeinfo.tm_sec);
          ntpSyncedToday = true;
          getPrayerTimes();
          Serial.printf("[NTP BERJAYA] Masa: %02d:%02d:%02d\n",
                        timeinfo.tm_hour, timeinfo.tm_min, timeinfo.tm_sec);
        }
      }
      esp_task_wdt_reset();
    }
  }
}

#if ENABLE_LOCAL_HTTP_SERVER
void handleUdpDiscovery() {
  if (!udpDiscoveryReady) return;
  int packetSize = discoveryUdp.parsePacket();
  if (packetSize <= 0) return;

  char incoming[64];
  int len = discoveryUdp.read(incoming, sizeof(incoming) - 1);
  if (len <= 0) return;
  incoming[len] = '\0';

  String msg = String(incoming);
  msg.trim();
  if (msg == "DISCOVER_AC_AZAN" || msg.startsWith("DISCOVER_AC_AZAN")) {
    JsonDocument doc;
    doc["id"] = deviceID;
    doc["name"] = deviceName;
    doc["ip"] = WiFi.localIP().toString();
    doc["host"] = mdnsHostname + ".local";
    doc["rssi"] = WiFi.RSSI();
    doc["model"] = "AC_AZAN_V2";

    String reply;
    serializeJson(doc, reply);

    discoveryUdp.beginPacket(discoveryUdp.remoteIP(), discoveryUdp.remotePort());
    discoveryUdp.print(reply);
    discoveryUdp.endPacket();
    Serial.printf("[UDP] Balas discovery ke %s:%u -> %s\n",
                  discoveryUdp.remoteIP().toString().c_str(),
                  discoveryUdp.remotePort(),
                  reply.c_str());
  }
}
#endif // ENABLE_LOCAL_HTTP_SERVER

void sendPortalRedirect() {
  server.sendHeader("Cache-Control", "no-cache, no-store, must-revalidate");
  server.sendHeader("Pragma", "no-cache");
  server.sendHeader("Location", "http://192.168.4.1/", true);
  server.send(302, "text/plain", "");
}

void startCaptivePortal() {
  isConfigMode = true;

  // Imbas Wi-Fi berdekatan terlebih dahulu untuk pilihan pantas pada halaman portal
  WiFi.mode(WIFI_STA);
  WiFi.disconnect();
  delay(100);
  esp_task_wdt_reset();
  int n = WiFi.scanNetworks(false, false);
  esp_task_wdt_reset();
  cachedWifiOptionsHtml = "";
  if (n > 0) {
    int limit = min(n, 15);
    for (int i = 0; i < limit; i++) {
      String ssid = WiFi.SSID(i);
      if (ssid.length() == 0) continue;
      String esc = htmlEscape(ssid);
      cachedWifiOptionsHtml += "<option value='" + esc + "'>" + esc + " (" + String(WiFi.RSSI(i)) + " dBm)</option>";
    }
    WiFi.scanDelete();
  }

  WiFi.mode(WIFI_AP);
  WiFi.softAPConfig(apIP, apIP, IPAddress(255, 255, 255, 0));

  String apSSID = "SmartAC-" + deviceID;
  WiFi.softAP(apSSID.c_str());

  dnsServer.setErrorReplyCode(DNSReplyCode::NoError);
  dnsServer.start(DNS_PORT, "*", apIP);

  renderTopText("CONF", 2);
  renderBottomTime(0, 0, true, 2);

  server.on("/", HTTP_GET, []() { server.send(200, "text/html", buildPortalHtml()); });

  // Perangkap Captive Portal Android, iOS & Windows dengan HTTP 302 redirect
  server.on("/generate_204", HTTP_GET, sendPortalRedirect);
  server.on("/gen_204", HTTP_GET, sendPortalRedirect);
  server.on("/hotspot-detect.html", HTTP_GET, sendPortalRedirect);
  server.on("/library/test/success.html", HTTP_GET, sendPortalRedirect);
  server.on("/ncsi.txt", HTTP_GET, sendPortalRedirect);
  server.on("/connecttest.txt", HTTP_GET, sendPortalRedirect);
  server.on("/redirect", HTTP_GET, sendPortalRedirect);
  server.on("/canonical.html", HTTP_GET, sendPortalRedirect);

  server.on("/savewifi", HTTP_POST, []() {
    if (server.hasArg("ssid") && server.arg("ssid").length() > 0) {
      String new_ssid = server.arg("ssid");
      String new_pass = server.arg("password");
      new_ssid.trim();

      preferences.begin("wifi_store", false);
      preferences.putString("ssid", new_ssid);
      preferences.putString("pass", new_pass);
      preferences.end();

      if (server.hasArg("device_name")) {
        String new_dev = server.arg("device_name");
        new_dev.trim();
        if (new_dev.length() > 0) {
          if (new_dev.length() > 32) new_dev = new_dev.substring(0, 32);
          deviceName = new_dev;
          preferences.begin("dev_info", false);
          preferences.putString("name", deviceName);
          preferences.end();
        }
      }

      if (server.hasArg("zone_key")) {
        String new_zone = server.arg("zone_key");
        new_zone.trim();
        if (new_zone.length() > 0) {
          currentZoneKey = new_zone;
          preferences.begin("loc_info", false);
          preferences.putString("zoneKey", currentZoneKey);
          preferences.end();
        }
      }

      String res = "<!DOCTYPE html><html><head><meta charset='UTF-8'><meta name='viewport' content='width=device-width,initial-scale=1'></head>"
                   "<body style='font-family:sans-serif;text-align:center;padding:40px;background:#f4f1e9;color:#0d4038;'>"
                   "<h2>Berjaya Disimpan!</h2>"
                   "<p><b>" + htmlEscape(deviceName) + "</b> (" + htmlEscape(deviceID) + ") sedang menyambung ke <b>" + htmlEscape(new_ssid) + "</b>...</p>"
                   "<p style='font-size:12px;color:#64748b;'>Zon Solat: " + htmlEscape(currentZoneKey) + " &bull; Tutup tetingkap ini dan buka aplikasi Aircond Azan.</p>"
                   "</body></html>";
      server.send(200, "text/html", res);

      buzzerBeep(2, 100, 100);
      delay(2000);
      ESP.restart();
    } else {
      server.send(400, "text/plain", "SSID Diperlukan");
    }
  });

  server.onNotFound([]() { sendPortalRedirect(); });
  server.begin();
  Serial.printf("[AP] Mod Persediaan aktif: %s (http://192.168.4.1)\n", apSSID.c_str());
}

// =================================================================
// 7B. MODUL CLOUD MQTTS (TLS 8883) & HTTPS DOWNLOADER
// =================================================================
#include "cloud_mqtt.h"

// =================================================================
// 8. SETUP
// =================================================================
void setup() {
  WRITE_PERI_REG(RTC_CNTL_BROWN_OUT_REG, 0);
  Serial.begin(115200);
  delay(300);

  esp_task_wdt_config_t wdt_config = {
    .timeout_ms = WDT_TIMEOUT_S * 1000,
    .idle_core_mask = 0, // Hanya pantau task yang didaftar (loopTask)
    .trigger_panic = true
  };
  esp_task_wdt_reconfigure(&wdt_config);
  esp_task_wdt_add(NULL);

  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);
  pinMode(BOOT_BUTTON, INPUT_PULLUP);

  // Mulakan I2C pada 100kHz (GPIO 21 SDA, GPIO 22 SCL)
  recoverI2CBus();
  Wire.begin(I2C_SDA, I2C_SCL);
  Wire.setClock(100000);
  Wire.setTimeOut(25);

  // Mulakan HT16K33 (0x70)
  ht16Ready = false;
  for (uint8_t addr = 0x70; addr <= 0x73; addr++) {
    Wire.beginTransmission(addr);
    if (Wire.endTransmission() == 0) {
      ht16Address = addr;
      ht16Ready = true;
      htCmd(0x21); // Pengayun ON
      htCmd(0x81); // Paparan ON
      renderTopText("AZAN", 2);
      renderBottomTime(0, 0, true, 2);
      break;
    }
  }

  // Mulakan RTC DS3231SN (0x68)
  if (rtcBegin()) {
    if (rtcLostPower()) {
      rtcAdjustCompileTime();
    }
  }

  // Mulakan LittleFS (Storan Flash Dalaman 16MB)
  littleFSReady = LittleFS.begin(true);
  if (littleFSReady) {
    if (!LittleFS.exists(AUDIO_DIR)) LittleFS.mkdir(AUDIO_DIR);
    Serial.printf("[FLASH] LittleFS sedia: %u / %u bait digunakan\n",
                  (unsigned)LittleFS.usedBytes(), (unsigned)LittleFS.totalBytes());
  } else {
    Serial.println("[FLASH] Gagal memulakan LittleFS!");
  }

  // Mulakan Audio I2S MAX98357A di Core 0 (stack 24576 untuk mp3dec_scratch_t ~16.6KB minimp3)
  if (setupI2S()) {
    xTaskCreatePinnedToCore(audioTask, "AudioI2S", 24576, NULL, 1, NULL, 0);
  }

  // Muatkan tetapan tersimpan dari LittleFS
  if (littleFSReady && LittleFS.exists("/audio_cfg.json")) {
    File f = LittleFS.open("/audio_cfg.json", "r");
    if (f) {
      JsonDocument doc;
      deserializeJson(doc, f);
      azan_style  = doc["style"] | 1;
      azan_volume = constrain((int)(doc["volume"] | 70), 0, 100);
      silent_mode = doc["silent"] | false;
      f.close();
    }
  }

  if (littleFSReady && LittleFS.exists("/prayer_opts.json")) {
    File f = LittleFS.open("/prayer_opts.json", "r");
    if (f) {
      JsonDocument doc;
      deserializeJson(doc, f);
      show_imsak = doc["imsak"] | true;
      show_syuruk = doc["syuruk"] | true;
      f.close();
    }
  }

  if (littleFSReady && LittleFS.exists("/display_cfg.json")) {
    File f = LittleFS.open("/display_cfg.json", "r");
    if (f) {
      JsonDocument doc;
      deserializeJson(doc, f);
      display_mode = doc["mode"] | 1;
      display_pre_minutes = doc["pre"] | 10;
      display_brightness = constrain((int)(doc["brightness"] | 3), 0, 15);
      f.close();
    }
  }

  if (littleFSReady && LittleFS.exists("/dnd_cfg.json")) {
    File f = LittleFS.open("/dnd_cfg.json", "r");
    if (f) {
      JsonDocument doc;
      deserializeJson(doc, f);
      dnd_enabled = doc["enabled"] | true;
      dnd_start_h = doc["startH"] | 23;
      dnd_start_m = doc["startM"] | 0;
      dnd_end_h   = doc["endH"] | 5;
      dnd_end_m   = doc["endM"] | 30;
      dnd_dim_only = doc["dimOnly"] | true;
      f.close();
    }
  }

  // Baca alamat MAC perkakasan terus daripada eFuse (sentiasa tepat walaupun sebelum WiFi.begin)
  WiFi.mode(WIFI_STA);
  WiFi.setSleep(false);
  WiFi.setAutoReconnect(true);
  uint8_t mac[6] = {0};
  esp_efuse_mac_get_default(mac);
  if (mac[4] == 0 && mac[5] == 0) {
    WiFi.macAddress(mac);
  }
  char idBuf[8];
  snprintf(idBuf, sizeof(idBuf), "%02X%02X", mac[4], mac[5]);
  deviceID = String(idBuf);
  deviceIDLower = deviceID;
  deviceIDLower.toLowerCase();
  mdnsHostname = "ac-azan-" + deviceIDLower;

  String defaultDevName = "Aircond Azan " + deviceID;
  preferences.begin("dev_info", true);
  deviceName = preferences.getString("name", defaultDevName);
  preferences.end();
  if (deviceName.length() == 0 || deviceName == "Aircond Azan 0000") {
    deviceName = defaultDevName;
  }

  preferences.begin("loc_info", true);
  currentZone = preferences.getInt("zone", 0);
  currentZoneKey = preferences.getString("zoneKey", "NGS03");
  latitude = preferences.getDouble("lat", 2.7200);
  longitude = preferences.getDouble("lon", 101.9400);
  preferences.end();

  preferences.begin("wifi_store", true);
  saved_ssid = preferences.getString("ssid", "");
  saved_pass = preferences.getString("pass", "");
  preferences.end();

  bool wifiSuccess = false;
  if (saved_ssid != "") {
    Serial.printf("[WIFI] Menyambung: %s\n", saved_ssid.c_str());
    WiFi.mode(WIFI_STA);
    WiFi.begin(saved_ssid.c_str(), saved_pass.c_str());

    int percubaan = 0;
    while (WiFi.status() != WL_CONNECTED && percubaan < 30) {
      delay(400);
      esp_task_wdt_reset();
      percubaan++;
    }

    if (WiFi.status() == WL_CONNECTED) {
      wifiSuccess = true;
      WiFi.setSleep(false); // Kekalkan Wi-Fi aktif 100% supaya UDP 4210, mDNS & HTTP tidak timed out
      Serial.print("[WIFI BERJAYA] IP: ");
      Serial.println(WiFi.localIP());

      // Papar dua oktet akhir IP pada skrin selama 2 saat
      IPAddress myIp = WiFi.localIP();
      renderTopText("IP  ", 3, true);
      renderBottomTime(myIp[2], myIp[3], true, 3);
      for (int k = 0; k < 4; k++) {
        delay(500);
        esp_task_wdt_reset();
      }
    }
  }

  if (!wifiSuccess) {
    Serial.println("[WIFI] Buka Portal...");
    startCaptivePortal();
    return;
  }

  // Segerakkan masa NTP/RTC dahulu sebelum TLS handshake Cloud MQTTS
  syncTimeInitialNTP();

#if ENABLE_LOCAL_HTTP_SERVER
  // Aktifkan mDNS unik -> http://ac-azan-<id>.local + servis _acazan._tcp
  if (MDNS.begin(mdnsHostname.c_str())) {
    MDNS.setInstanceName(deviceName.c_str());

    MDNS.addService("acazan", "tcp", 80);
    MDNS.addServiceTxt("acazan", "tcp", "id", deviceID.c_str());
    MDNS.addServiceTxt("acazan", "tcp", "name", deviceName.c_str());
    MDNS.addServiceTxt("acazan", "tcp", "model", "AC_AZAN_V2");

    MDNS.addService("http", "tcp", 80);
    MDNS.addServiceTxt("http", "tcp", "id", deviceID.c_str());
    MDNS.addServiceTxt("http", "tcp", "name", deviceName.c_str());
    MDNS.addServiceTxt("http", "tcp", "model", "AC_AZAN_V2");

    Serial.printf("[mDNS] Akses: http://%s.local (servis _acazan._tcp, ID=%s)\n",
                  mdnsHostname.c_str(), deviceID.c_str());
  }

  // Aktifkan UDP Discovery Responder pada port 4210
  udpDiscoveryReady = discoveryUdp.begin(UDP_DISCOVERY_PORT);
  if (udpDiscoveryReady) {
    Serial.printf("[UDP] Discovery Responder aktif pada port %d\n", UDP_DISCOVERY_PORT);
  }

  server.on("/", HTTP_GET, handleStatus);
  server.on("/", HTTP_OPTIONS, handleOptionsPreflight);

  server.on("/status", HTTP_GET, handleStatus);
  server.on("/status", HTTP_OPTIONS, handleOptionsPreflight);

  server.on("/listAudio", HTTP_GET, handleListAudio);
  server.on("/listAudio", HTTP_OPTIONS, handleOptionsPreflight);

  server.on("/uploadAudio", HTTP_POST, handleUploadAudioDone, handleUploadAudioStream);
  server.on("/uploadAudio", HTTP_OPTIONS, handleOptionsPreflight);

  server.on("/deleteAudio", HTTP_DELETE, handleDeleteAudio);
  server.on("/deleteAudio", HTTP_POST, handleDeleteAudio);
  server.on("/deleteAudio", HTTP_OPTIONS, handleOptionsPreflight);

  server.on("/setPrayerOptions", HTTP_GET, handleSetPrayerOptions);
  server.on("/setPrayerOptions", HTTP_OPTIONS, handleOptionsPreflight);

  server.on("/setNightMode", HTTP_GET, handleSetNightMode);
  server.on("/setNightMode", HTTP_OPTIONS, handleOptionsPreflight);

  server.on("/setDeviceName", HTTP_GET, handleSetDeviceName);
  server.on("/setDeviceName", HTTP_OPTIONS, handleOptionsPreflight);

  server.on("/renameDevice", HTTP_GET, handleRenameDevice);
  server.on("/renameDevice", HTTP_OPTIONS, handleOptionsPreflight);

  server.on("/resetWiFi", HTTP_GET, handleResetWiFi);
  server.on("/resetWiFi", HTTP_OPTIONS, handleOptionsPreflight);

  server.on("/setDisplayConfig", HTTP_GET, handleSetDisplayConfig);
  server.on("/setDisplayConfig", HTTP_OPTIONS, handleOptionsPreflight);

  server.on("/setTodayDirect", HTTP_GET, handleSetTodayDirect);
  server.on("/setTodayDirect", HTTP_OPTIONS, handleOptionsPreflight);

  server.on("/setAzan", HTTP_GET, handleSetAzan);
  server.on("/setAzan", HTTP_OPTIONS, handleOptionsPreflight);

  server.on("/updateLocation", HTTP_GET, handleUpdateLocation);
  server.on("/updateLocation", HTTP_OPTIONS, handleOptionsPreflight);

  server.on("/syncTime", HTTP_GET, handleSyncTime);
  server.on("/syncTime", HTTP_OPTIONS, handleOptionsPreflight);

  server.on("/uploadYearlyPrayer", HTTP_POST, handleUploadYearlyPrayer, handleYearlyPrayerStream);
  server.on("/uploadYearlyPrayer", HTTP_OPTIONS, handleOptionsPreflight);

  // UJIAN TERUS AZAN SUBUH (5 MINIT)
  server.on("/testAzan", HTTP_GET, []() {
    sendCORSHeader();
    isAzanHolding = true;
    azanHoldStartTime = millis();
    currentAzanName = "SUBH";
    currentAzanH = todayTimes.subuhH;
    currentAzanM = todayTimes.subuhM;
    buzzerBeep(1, 200);
    triggerNotification(azan_style);
    server.send(200, "text/plain", "AZAN_SUBUH_STARTED");
  });
  server.on("/testAzan", HTTP_OPTIONS, handleOptionsPreflight);

  // UJIAN TERUS AZAN ZOHOR (5 MINIT)
  server.on("/testZuhr", HTTP_GET, []() {
    sendCORSHeader();
    isAzanHolding = true;
    azanHoldStartTime = millis();
    currentAzanName = "ZUHR";
    currentAzanH = todayTimes.zohorH;
    currentAzanM = todayTimes.zohorM;
    buzzerBeep(1, 200);
    triggerNotification(azan_style);
    server.send(200, "text/plain", "AZAN_ZUHR_STARTED");
  });
  server.on("/testZuhr", HTTP_OPTIONS, handleOptionsPreflight);

  server.onNotFound([]() {
    if (server.method() == HTTP_OPTIONS) handleOptionsPreflight();
    else {
      sendCORSHeader();
      server.send(404, "text/plain", "Not Found");
    }
  });

  server.begin();
#else
  Serial.println("[HTTP] Local HTTP/mDNS/UDP dimatikan (ENABLE_LOCAL_HTTP_SERVER=0) untuk jimat RAM TLS.");
#endif

  todayTimes.subuhH   = 5;   todayTimes.subuhM   = 54;
  todayTimes.zohorH   = 13;  todayTimes.zohorM   = 7;
  todayTimes.asarH    = 16;  todayTimes.asarM    = 11;
  todayTimes.maghribH = 19;  todayTimes.maghribM = 9;
  todayTimes.isyakH   = 20;  todayTimes.isyakM   = 18;
  todayTimes.isLoaded = true;
  calculateImsakAndSyuruk();

  getPrayerTimes();

  // Mulakan klien Cloud MQTTS (TLS 8883) selepas Wi-Fi, NTP & jadual solat sedia
  initCloudMQTT();

  buzzerBeep(1, 150);
}

// =================================================================
// 9. GELUNG UTAMA (LOOP)
// =================================================================
void loop() {
  esp_task_wdt_reset();

  // Tahan butang SW1 (GPIO 0) > 3 saat untuk reset WiFi
  if (digitalRead(BOOT_BUTTON) == LOW) {
    unsigned long pressStart = millis();
    while (digitalRead(BOOT_BUTTON) == LOW) {
      delay(50);
      esp_task_wdt_reset();
      if (millis() - pressStart > 3000) {
        buzzerBeep(3, 100, 100);
        preferences.begin("wifi_store", false);
        preferences.clear();
        preferences.end();
        ESP.restart();
      }
    }
  }

  if (isConfigMode) {
    dnsServer.processNextRequest();
    server.handleClient();
    delay(5);
    return;
  }

  maintainWiFiConnection();
  maintainTimeSync();
#if ENABLE_LOCAL_HTTP_SERVER
  handleUdpDiscovery();
  server.handleClient();
#endif
  handleCloudMQTT();
  SimpleDateTime now = rtcNow();

  if (now.hour == 0 && now.minute == 0 && now.second < 2) {
    ntpSyncedToday = false;
  }

  isCurrentlyDND = checkIsDND(now.hour, now.minute);
  int totalCurrentMin = (now.hour * 60) + now.minute;

  // ---------------------------------------------------------------
  // PENGESANAN WAKTU MASUK SOLAT
  // ---------------------------------------------------------------
  if (!silent_mode && todayTimes.isLoaded) {
    int pMins[5] = {
      (todayTimes.subuhH * 60) + todayTimes.subuhM,
      (todayTimes.zohorH * 60) + todayTimes.zohorM,
      (todayTimes.asarH * 60) + todayTimes.asarM,
      (todayTimes.maghribH * 60) + todayTimes.maghribM,
      (todayTimes.isyakH * 60) + todayTimes.isyakM
    };
    const char* names[5] = { "SUBH", "ZUHR", "ASAR", "MAGH", "ISYA" };
    int hours[5]   = { todayTimes.subuhH, todayTimes.zohorH, todayTimes.asarH, todayTimes.maghribH, todayTimes.isyakH };
    int minutes[5] = { todayTimes.subuhM, todayTimes.zohorM, todayTimes.asarM, todayTimes.maghribM, todayTimes.isyakM };

    // Peringatan Imsak
    int imsakTotalMin = (todayTimes.imsakH * 60) + todayTimes.imsakM;
    if (show_imsak && imsak_alert_enabled && totalCurrentMin == imsakTotalMin && lastImsakMinute != totalCurrentMin) {
      lastImsakMinute = totalCurrentMin;
      buzzerBeep(2, 100, 100);
    }

    // Amaran 1 minit sebelum solat (Buzzer 10 kali)
    if (!isCurrentlyDND) {
      for (int i = 0; i < 5; i++) {
        if (totalCurrentMin == pMins[i] - 1 && lastBeepMinute != totalCurrentMin) {
          lastBeepMinute = totalCurrentMin;
          buzzerBeep(10, 100, 100);
          break;
        }
      }
    }

    // Masuk Waktu Solat -> Mula Kunci Azan 5 Minit & Main Audio I2S
    for (int i = 0; i < 5; i++) {
      if (totalCurrentMin == pMins[i] && lastPlayedMinute != totalCurrentMin) {
        lastPlayedMinute = totalCurrentMin;

        isAzanHolding = true;
        azanHoldStartTime = millis();
        currentAzanName = names[i];
        currentAzanH = hours[i];
        currentAzanM = minutes[i];

        buzzerBeep(1, 200);
        triggerNotification(azan_style);
        break;
      }
    }
  }

  // Kuncian azan tamat selepas 5 minit (300,000 ms)
  if (isAzanHolding && (millis() - azanHoldStartTime >= AZAN_LOCK_DURATION_MS)) {
    isAzanHolding = false;
  }

  // =================================================================
  // PENGENDALI PAPARAN 87 LED (HT16K33)
  // =================================================================
  static unsigned long lastDisplay = 0;
  if (millis() - lastDisplay > 250) {
    lastDisplay = millis();
    bool showColon = (now.second % 2 == 0);
    bool wifiDot   = (WiFi.status() == WL_CONNECTED);

    // 1. FASA AZAN AKTIF: KUNCI MATI SELAMA 5 MINIT PENUH
    if (isAzanHolding) {
      String azanText = ((millis() - azanHoldStartTime) % 8000 < 3000) ? "NOW " : currentAzanName;
      renderTopText(azanText.c_str(), display_brightness, true);
      renderBottomTime(currentAzanH, currentAzanM, showColon, display_brightness);
      delay(5);
      return;
    }

    // 2. FASA RUTIN BIASA
    int nextH = 0, nextM = 0, minDiff = 0;
    String nextPrayerName = "";
    getNextPrayerTime(nextH, nextM, minDiff, nextPrayerName);

    int targetBrightness = display_brightness;
    if (isCurrentlyDND) {
      if (!dnd_dim_only) {
        if (isDisplayActive) {
          shutDownDisplays();
          isDisplayActive = false;
        }
        delay(5);
        return;
      } else {
        targetBrightness = 0;
      }
    }

    if (display_mode == 0) {
      if (isDisplayActive) {
        shutDownDisplays();
        isDisplayActive = false;
      }
    } else if (display_mode == 1) {
      isDisplayActive = true;
      renderTopText(nextPrayerName.c_str(), targetBrightness, wifiDot);
      renderBottomTime(nextH, nextM, showColon, targetBrightness);
    } else if (display_mode == 2) {
      bool shouldLightUp = (minDiff <= display_pre_minutes) || (minDiff >= 1438);
      if (shouldLightUp) {
        isDisplayActive = true;
        renderTopText(nextPrayerName.c_str(), targetBrightness, wifiDot);
        renderBottomTime(nextH, nextM, showColon, targetBrightness);
      } else {
        if (isDisplayActive) {
          shutDownDisplays();
          isDisplayActive = false;
        }
      }
    }
  }

  delay(5);
}
