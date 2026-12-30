# AC_AZAN_V2 — Cloud MQTTS & HTTPS Integration Contract

Dokumen ini ialah rujukan rasmi untuk integrasi antara **Firmware ESP32 (`AC_AZAN_V2`)**, **Backend Server (DigitalOcean)**, dan **Aplikasi React/Capacitor (`hpem-azan-app`)**.

---

## 1. Spesifikasi Sambungan Broker (MQTTS Outbound TLS)

| Parameter | Ujian Semasa | Produksi (VPS DigitalOcean) |
| :--- | :--- | :--- |
| **Protokol ESP32** | MQTTS (TCP + TLS 1.2) | MQTTS (TCP + TLS 1.2) |
| **Port ESP32** | `8883` | `8883` |
| **Protokol Web/App** | WSS (`wss://broker.emqx.io:8084/mqtt`) | WSS (`wss://<domain>:8084/mqtt` atau REST API) |
| **Host (`MQTT_HOST`)** | `broker.emqx.io` | Domain VPS DigitalOcean |
| **TLS Verification** | `USE_STRICT_TLS 0` (`setInsecure`) | **`USE_STRICT_TLS 1`** (Sijil CA **ISRG Root X1 / Let's Encrypt** sah hingga Jun 2035 sudah tertanam dalam `IDE/cloud_mqtt.h`) |
| **Client ID ESP32** | `AC_AZAN_<deviceID>` (cth. `AC_AZAN_2BD4`) | `AC_AZAN_<deviceID>` |
| **Keep-Alive / Buffer** | `30s` / `3072 bytes` | `30s` / `3072 bytes` |
| **Had Speaker Selamat** | `SPEAKER_MAX_SAFE_GAIN = 0.26f` (`100%` di UI/API = had selamat `26` perkakasan tanpa buzzing) | Sama (dikawal pada firmware) |

> **Penukaran ke VPS DigitalOcean:** Hanya ubah `MQTT_HOST`, `MQTT_USER`, `MQTT_PASS`, dan tukar `#define USE_STRICT_TLS 1` di bahagian atas `IDE/cloud_mqtt.h`.

---

## 2. Skema Topik MQTT

`<deviceID>` ialah 4 aksara heksadesimal huruf besar daripada MAC eFuse perkakasan ESP32 (contoh: `2BD4`).

| Arah | Topik | QoS | Retain | Tujuan |
| :--- | :--- | :---: | :---: | :--- |
| Server / App → ESP32 | `acazan/<deviceID>/cmd` | `1` | `false` | Menghantar arahan JSON kawalan ke unit ESP32 |
| ESP32 → Server / App | `acazan/<deviceID>/status` | `0/1` | **`true`** | Heartbeat setiap `30s` + balasan segera selepas setiap arahan |
| Broker LWT | `acazan/<deviceID>/status` | `1` | **`true`** | Last Will automatik jika unit terputus: `{"status":"Offline"}` |

---

## 3. Format Payload Arahan (`acazan/<deviceID>/cmd`)

Semua arahan dihantar sebagai JSON dengan medan wajib `"cmd"`:

### A. Status & Kawalan Asas
```json
{"cmd": "getStatus"}
{"cmd": "setDeviceName", "name": "Bilik Utama"}
{"cmd": "resetWiFi"}
```

### B. Audio & Azan (`volume`: `0..100` skala UI selamat)
```json
// Mainkan trek ikut ID (0=Buzzer, 1..18=MP3 LittleFS, 999=Henti)
{"cmd": "setAzan", "style": 1, "volume": 70}

// Ubah kelantangan sahaja tanpa memainkan audio
{"cmd": "setAzan", "volume": 80}

// Mainkan fail spesifik dalam /audio/ atau ubah mod senyap
{"cmd": "setAzan", "file": "0004.mp3", "volume": 70, "silent": false}

// Hentikan audio serta-merta
{"cmd": "setAzan", "style": 999}

// Ujian mod kuncian Azan 5 minit (Subuh / Zohor)
{"cmd": "testAzan"}
{"cmd": "testZuhr"}
```

### C. Paparan 87 LED (`HT16K33`), Mod Malam (DND), & Pilihan Solat
```json
// mode: 0=OFF, 1=ALWAYS_ON, 2=SMART; pre: minit sebelum azan; brightness: 0..15
{"cmd": "setDisplayConfig", "mode": 2, "pre": 10, "brightness": 5}

// Mod Malam / Do Not Disturb
{"cmd": "setNightMode", "enabled": true, "startH": 23, "startM": 0, "endH": 5, "endM": 30, "dimOnly": true}

// Paparan Imsak & Syuruk
{"cmd": "setPrayerOptions", "imsak": true, "syuruk": true}
```

### D. Lokasi, Masa, & Takwim Solat
```json
{"cmd": "updateLocation", "zone": 0, "subzone": "NGS03", "lat": 2.72, "lon": 101.94}

{"cmd": "setTodayDirect", "subuh": "05:59", "zohor": "13:14", "asar": "16:38", "maghrib": "19:12", "isyak": "20:27"}

{"cmd": "syncTime", "h": 19, "m": 30, "s": 0}
{"cmd": "syncTime", "epoch": 1798640400}
```

### E. Muat Turun OTA Melalui HTTPS ke LittleFS
*(ESP32 akan memutuskan MQTTS buat sementara semasa muat turun HTTPS untuk menjimatkan ~40 KB RAM TLS, menulis secara atomik ke `.tmp`, lalu menyambung semula MQTTS & menerbitkan status terkini secara automatik.)*
```json
// Muat turun jadual solat tahunan JSON ke /prayers_db.json
{"cmd": "syncPrayerUrl", "url": "https://api.domainanda.com/takwim/NGS03.json", "activeZone": "NGS03"}

// Muat turun fail audio (.mp3/.wav) ke /audio/<filename>
{"cmd": "downloadAudioUrl", "url": "https://cdn.domainanda.com/audio/0001.mp3", "filename": "0001.mp3"}

// Padam fail audio dalam /audio/
{"cmd": "deleteAudio", "file": "0001.mp3"}
```

---

## 4. Format Payload Status (`acazan/<deviceID>/status`, Retained)

### Online (Heartbeat 30s & selepas arahan)
```json
{
  "status": "Online",
  "hardware": "AC_AZAN_V2",
  "deviceId": "2BD4",
  "deviceName": "Aircond Azan 2BD4",
  "ip": "192.168.0.13",
  "mdns": "ac-azan-2bd4.local",
  "wifiConnected": true,
  "ssid": "NamaWiFi",
  "rssi": -55,
  "rtc": "Ready",
  "currentTime": "2026-12-31 03:00:00",
  "audioI2S": "Ready",
  "isAudioPlaying": false,
  "ht16k33": "Ready",
  "storage": "LittleFS",
  "littlefsUsed": 6410240,
  "littlefsTotal": 10354688,
  "littlefsFree": 3944448,
  "totalHeap": 300040,
  "freeHeap": 109240,
  "displayMode": 1,
  "preMinutes": 10,
  "brightness": 3,
  "isDisplayActive": true,
  "isAzanHolding": false,
  "showImsak": true,
  "showSyuruk": true,
  "activeZone": "NGS03",
  "volume": 70,
  "style": 1,
  "dnd": {
    "enabled": true,
    "start": "23:00",
    "end": "5:30",
    "dimOnly": true,
    "isDNDActive": false
  },
  "imsakAlert": true,
  "audioFiles": [
    { "name": "0001.mp3", "path": "/audio/0001.mp3", "size": 1211446, "trackId": 1 }
  ]
}
```

### Offline (LWT automatik dari broker)
```json
{"status":"Offline"}
```

---

## 5. Peta 18 Fail Audio Piawai (`IDE/data/audio/`)
- `0001.mp3` — Azan Makkah (Masjidil Haram) *(default)*
- `0002.mp3` — Azan Madinah (Masjid Nabawi)
- `0003.mp3` — Azan Mesir / Kaherah (Syeikh Abdulbasit Abdusamad)
- `0004.mp3` — Azan Nusantara / Malaysia
- `0005.mp3` — Takbir Ringkas 2x
- `0006.mp3` – `0010.mp3` — Suara Masuk Waktu (Formal BM)
- `0011.mp3` – `0015.mp3` — Suara Awal Waktu (Galakan Solat BM)
- `0016.mp3` – `0018.mp3` — 3 Hadis Pilihan (Matan Arab + Terjemahan BM)
