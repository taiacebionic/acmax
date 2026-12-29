# Dasar Privasi / Privacy Policy — Aircond Azan (HPEM)

**Tarikh Kemas Kini Terakhir / Last Updated:** 22 Disember 2026  
**Nama Aplikasi / App Name:** Aircond Azan  
**ID Pakej / Bundle ID:** `com.hpem.aircondazan`

---

## Bahasa Melayu

### 1. Pengenalan
Aplikasi **Aircond Azan** dibangunkan untuk mengawal modul perkakasan pintar **Aircond Azan V2 (ESP32)** melalui rangkaian Wi-Fi tempatan serta memaparkan dan menyegerakkan jadual waktu solat rasmi (Malaysia, Indonesia, dan Brunei). Privasi anda adalah keutamaan kami.

### 2. Pengumpulan Data Peribadi
Kami **tidak mengumpul, menyimpan, menjual, atau berkongsi** sebarang data peribadi pengguna ke mana-mana pelayan luaran atau pihak ketiga.
- Maklumat profil (nama paparan dan tetapan aplikasi) disimpan secara eksklusif di dalam storan tempatan peranti anda (`localStorage`) dan boleh dipadamkan bila-bila masa dengan menyahpasang aplikasi atau log keluar.
- Tiada penjejakan iklan, analitik pihak ketiga, atau telemetri latar belakang digunakan.

### 3. Akses Rangkaian Tempatan (Local Network / Wi-Fi)
Aplikasi ini memerlukan akses kepada rangkaian Wi-Fi tempatan anda (termasuk perkhidmatan Bonjour/mDNS `azan.local` dan alamat IP tempatan seperti `192.168.x.x`) semata-mata untuk:
- Menyemak status perkakasan modul ESP32 `AC_AZAN_V2` (Wi-Fi, RTC, dan Storan Flash Dalaman LittleFS).
- Menghantar jadual waktu solat tahunan ke Storan Flash Dalaman (`LittleFS`) ESP32.
- Mengawal paparan LED HT16K33, kelantangan audio I2S, dan mengurus fail audio MP3/WAV pada modul ESP32.

Semua komunikasi dengan modul ESP32 berlaku **secara terus di dalam rangkaian Wi-Fi tempatan anda sahaja**.

### 4. Sambungan Internet (API Waktu Solat)
Aplikasi ini hanya membuat permintaan HTTPS ke sumber waktu solat rasmi awam bagi memuat turun jadual solat mengikut zon yang dipilih:
- **Malaysia:** e-Solat JAKIM (`https://www.e-solat.gov.my`)
- **Indonesia:** MyQuran / Kemenag RI (`https://api.myquran.com`)
- **Brunei:** Aladhan API (`https://api.aladhan.com`)

Tiada maklumat pengenalan peribadi dihantar dalam permintaan tersebut.

### 5. Kebenaran Lokasi (GPS — Pilihan)
Ciri **Auto GPS** hanya diaktifkan apabila anda menekan butang tersebut secara manual untuk mengenal pasti zon waktu solat terdekat berdasarkan koordinat peranti anda. Koordinat GPS diproses secara setempat di dalam aplikasi dan tidak dihantar ke mana-mana pelayan luar.

### 6. Hubungi Kami
Sekiranya anda mempunyai sebarang pertanyaan berkaitan Dasar Privasi ini, sila hubungi pembangun melalui saluran sokongan rasmi HPEM.

---

## English

### 1. Overview
**Aircond Azan** is designed to control the **Aircond Azan V2 (ESP32)** smart hardware module over your local Wi-Fi network and to display/synchronize official prayer timetables (Malaysia, Indonesia, and Brunei). Your privacy is important to us.

### 2. Personal Data Collection
We **do not collect, store, sell, or share** any personal user data with external servers or third parties.
- App preferences (selected zone, language, target ESP32 IP, and display name) are stored exclusively on your device's local storage.
- The app contains no third-party advertising SDKs, trackers, or background analytics.

### 3. Local Network Access (Wi-Fi & mDNS)
The app requests Local Network access (`azan.local` / `_http._tcp` Bonjour discovery and local LAN IP addresses) solely to communicate directly with your ESP32 `AC_AZAN_V2` hardware module on the same Wi-Fi network in order to:
- Read device health, RTC status, and Internal Flash Storage (`LittleFS`) usage.
- Sync yearly prayer schedules to the ESP32 internal flash memory.
- Control the HT16K33 LED display, adjust I2S audio volume, and upload/delete MP3/WAV alert files on the device.

### 4. External Network Requests (Prayer Timetables)
The app connects over HTTPS to public prayer timetable providers solely to retrieve prayer times for your chosen zone:
- **Malaysia:** JAKIM e-Solat (`https://www.e-solat.gov.my`)
- **Indonesia:** MyQuran / Kemenag (`https://api.myquran.com`)
- **Brunei:** Aladhan API (`https://api.aladhan.com`)

### 5. Location Permission (Optional Auto GPS)
Location access is optional and used only when you explicitly tap **Auto GPS** to detect your nearest prayer zone. Coordinates are matched locally on your device and are never transmitted to any external tracking service.

### 6. Contact
If you have any questions about this Privacy Policy, please contact the HPEM support team via the contact details listed on our Google Play / App Store page.
