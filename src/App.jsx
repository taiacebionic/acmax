import React, { useState, useEffect, useMemo } from 'react';
import { 
  Home, 
  Clock, 
  Calendar as CalendarIcon, 
  MapPin, 
  Volume2, 
  RefreshCw, 
  Play, 
  Square, 
  CheckCircle2, 
  AlertCircle, 
  Sliders,
  Settings,
  Sun, 
  BookOpen, 
  Check, 
  Wind, 
  Sparkles, 
  ChevronDown, 
  Compass, 
  Tv
} from 'lucide-react';

import HomePage from './pages/HomePage';
import PrayerPage from './pages/PrayerPage';
import CalendarPage from './pages/CalendarPage';
import AudioPage from './pages/AudioPage';
import SyncPage from './pages/SyncPage';
import HadithPage from './pages/HadithPage';
import SettingsPage from './pages/SettingsPage';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AccountPage from './pages/AccountPage';
import AppHeader from './components/AppHeader';
import BottomNavigation from './components/BottomNavigation';
import DeviceSwitcherModal from './components/DeviceSwitcherModal';
import { MODES_BY_LANG, AZAN_VOICES_BY_LANG, HADITHS_BY_LANG } from './data/prayerData';
import {
  cleanHostInput,
  getDeviceAddress,
  loadActiveDeviceId,
  loadSavedDevices,
  mergeDiscoveredDevice,
  probeDeviceStatus,
  renameEspDevice,
  saveActiveDeviceId,
  saveDevices,
  scanAllDevices,
  startContinuousDiscovery
} from './services/deviceDiscovery';

// =================================================================
// 1. DATA 60 ZON RASMI JAKIM (MALAYSIA)
// =================================================================
const ZONES_MY = [
  { code: 'JHR01', country: 'MY', negeri: 'Johor', name: 'Pulau Aur dan Pulau Pemanggil', zoneIdx: 0, timeZone: 8, lat: 2.45, lng: 104.51 },
  { code: 'JHR02', country: 'MY', negeri: 'Johor', name: 'Johor Bahru, Kota Tinggi, Mersing, Kulai', zoneIdx: 0, timeZone: 8, lat: 1.49, lng: 103.74 },
  { code: 'JHR03', country: 'MY', negeri: 'Johor', name: 'Kluang, Pontian', zoneIdx: 0, timeZone: 8, lat: 2.03, lng: 103.32 },
  { code: 'JHR04', country: 'MY', negeri: 'Johor', name: 'Batu Pahat, Muar, Segamat, Gemas Johor, Tangkak', zoneIdx: 0, timeZone: 8, lat: 1.85, lng: 102.93 },
  { code: 'KDH01', country: 'MY', negeri: 'Kedah', name: 'Kota Setar, Kubang Pasu, Pokok Sena', zoneIdx: 0, timeZone: 8, lat: 6.12, lng: 100.37 },
  { code: 'KDH02', country: 'MY', negeri: 'Kedah', name: 'Kuala Muda, Yan, Pendang', zoneIdx: 0, timeZone: 8, lat: 5.64, lng: 100.49 },
  { code: 'KDH03', country: 'MY', negeri: 'Kedah', name: 'Padang Terap, Sik', zoneIdx: 0, timeZone: 8, lat: 6.00, lng: 100.75 },
  { code: 'KDH04', country: 'MY', negeri: 'Kedah', name: 'Baling', zoneIdx: 0, timeZone: 8, lat: 5.68, lng: 100.92 },
  { code: 'KDH05', country: 'MY', negeri: 'Kedah', name: 'Bandar Baharu, Kulim', zoneIdx: 0, timeZone: 8, lat: 5.37, lng: 100.55 },
  { code: 'KDH06', country: 'MY', negeri: 'Kedah', name: 'Langkawi', zoneIdx: 0, timeZone: 8, lat: 6.35, lng: 99.80 },
  { code: 'KDH07', country: 'MY', negeri: 'Kedah', name: 'Puncak Gunung Jerai', zoneIdx: 0, timeZone: 8, lat: 5.79, lng: 100.43 },
  { code: 'KTN01', country: 'MY', negeri: 'Kelantan', name: 'Kota Bharu, Bachok, Pasir Puteh, Tumpat, Pasir Mas, Tanah Merah, Machang, Kuala Krai, Mukim Chiku', zoneIdx: 0, timeZone: 8, lat: 6.13, lng: 102.24 },
  { code: 'KTN02', country: 'MY', negeri: 'Kelantan', name: 'Gua Musang (Galas & Bertam), Jeli, Lojing', zoneIdx: 0, timeZone: 8, lat: 4.88, lng: 101.96 },
  { code: 'MLK01', country: 'MY', negeri: 'Melaka', name: 'Seluruh Negeri Melaka', zoneIdx: 0, timeZone: 8, lat: 2.20, lng: 102.25 },
  { code: 'NGS01', country: 'MY', negeri: 'Negeri Sembilan', name: 'Tampin, Jempol', zoneIdx: 0, timeZone: 8, lat: 2.70, lng: 102.30 },
  { code: 'NGS02', country: 'MY', negeri: 'Negeri Sembilan', name: 'Jelebu, Kuala Pilah, Rembau', zoneIdx: 0, timeZone: 8, lat: 2.74, lng: 102.25 },
  { code: 'NGS03', country: 'MY', negeri: 'Negeri Sembilan', name: 'Port Dickson, Seremban, Nilai', zoneIdx: 0, timeZone: 8, lat: 2.72, lng: 101.94 },
  { code: 'PHG01', country: 'MY', negeri: 'Pahang', name: 'Pulau Tioman', zoneIdx: 0, timeZone: 8, lat: 2.79, lng: 104.16 },
  { code: 'PHG02', country: 'MY', negeri: 'Pahang', name: 'Kuantan, Pekan, Muadzam Shah', zoneIdx: 0, timeZone: 8, lat: 3.81, lng: 103.33 },
  { code: 'PHG03', country: 'MY', negeri: 'Pahang', name: 'Jerantut, Temerloh, Maran, Bera, Chenor, Jengka', zoneIdx: 0, timeZone: 8, lat: 3.45, lng: 102.42 },
  { code: 'PHG04', country: 'MY', negeri: 'Pahang', name: 'Bentong, Lipis, Raub', zoneIdx: 0, timeZone: 8, lat: 3.52, lng: 101.91 },
  { code: 'PHG05', country: 'MY', negeri: 'Pahang', name: 'Genting Sempah, Janda Baik, Bukit Tinggi', zoneIdx: 0, timeZone: 8, lat: 3.31, lng: 101.86 },
  { code: 'PHG06', country: 'MY', negeri: 'Pahang', name: 'Cameron Highlands, Genting Highlands, Bukit Fraser', zoneIdx: 0, timeZone: 8, lat: 4.47, lng: 101.38 },
  { code: 'PHG07', country: 'MY', negeri: 'Pahang', name: 'Zon Khas Daerah Rompin (Mukim Rompin, Endau, Pontian)', zoneIdx: 0, timeZone: 8, lat: 2.80, lng: 103.48 },
  { code: 'PLS01', country: 'MY', negeri: 'Perlis', name: 'Kangar, Padang Besar, Arau (Seluruh Perlis)', zoneIdx: 0, timeZone: 8, lat: 6.44, lng: 100.20 },
  { code: 'PNG01', country: 'MY', negeri: 'Pulau Pinang', name: 'Seluruh Negeri Pulau Pinang', zoneIdx: 0, timeZone: 8, lat: 5.41, lng: 100.33 },
  { code: 'PRK01', country: 'MY', negeri: 'Perak', name: 'Tapah, Slim River, Tanjung Malim', zoneIdx: 0, timeZone: 8, lat: 3.68, lng: 101.52 },
  { code: 'PRK02', country: 'MY', negeri: 'Perak', name: 'Kuala Kangsar, Sg. Siput, Ipoh, Batu Gajah, Kampar', zoneIdx: 0, timeZone: 8, lat: 4.59, lng: 101.09 },
  { code: 'PRK03', country: 'MY', negeri: 'Perak', name: 'Lenggong, Pengkalan Hulu, Grik', zoneIdx: 0, timeZone: 8, lat: 5.43, lng: 101.13 },
  { code: 'PRK04', country: 'MY', negeri: 'Perak', name: 'Temengor, Belum', zoneIdx: 0, timeZone: 8, lat: 5.75, lng: 101.35 },
  { code: 'PRK05', country: 'MY', negeri: 'Perak', name: 'Kg Gajah, Teluk Intan, Bagan Datuk, Seri Iskandar, Beruas, Parit, Lumut, Sitiawan, Pulau Pangkor', zoneIdx: 0, timeZone: 8, lat: 4.02, lng: 100.74 },
  { code: 'PRK06', country: 'MY', negeri: 'Perak', name: 'Selama, Taiping, Bagan Serai, Parit Buntar', zoneIdx: 0, timeZone: 8, lat: 4.85, lng: 100.73 },
  { code: 'PRK07', country: 'MY', negeri: 'Perak', name: 'Bukit Larut', zoneIdx: 0, timeZone: 8, lat: 4.86, lng: 100.80 },
  { code: 'SBH01', country: 'MY', negeri: 'Sabah', name: 'Bahagian Sandakan (Timur), Bukit Garam, Semawang, Sukau', zoneIdx: 0, timeZone: 8, lat: 5.84, lng: 118.12 },
  { code: 'SBH02', country: 'MY', negeri: 'Sabah', name: 'Beluran, Telupid, Pinangah, Terusan, Kuamut, Sandakan (Barat)', zoneIdx: 0, timeZone: 8, lat: 5.60, lng: 117.40 },
  { code: 'SBH03', country: 'MY', negeri: 'Sabah', name: 'Lahad Datu, Silabukan, Kunak, Sahabat, Semporna, Tungku', zoneIdx: 0, timeZone: 8, lat: 5.03, lng: 118.33 },
  { code: 'SBH04', country: 'MY', negeri: 'Sabah', name: 'Bandar Tawau, Balong, Merotai, Kalabakan', zoneIdx: 0, timeZone: 8, lat: 4.24, lng: 117.89 },
  { code: 'SBH05', country: 'MY', negeri: 'Sabah', name: 'Kudat, Kota Marudu, Pitas, Pulau Banggi', zoneIdx: 0, timeZone: 8, lat: 6.88, lng: 116.85 },
  { code: 'SBH06', country: 'MY', negeri: 'Sabah', name: 'Gunung Kinabalu', zoneIdx: 0, timeZone: 8, lat: 6.07, lng: 116.56 },
  { code: 'SBH07', country: 'MY', negeri: 'Sabah', name: 'Kota Kinabalu, Ranau, Kota Belud, Tuaran, Penampang, Papar, Putatan', zoneIdx: 0, timeZone: 8, lat: 5.98, lng: 116.07 },
  { code: 'SBH08', country: 'MY', negeri: 'Sabah', name: 'Pensiangan, Keningau, Tambunan, Nabawan', zoneIdx: 0, timeZone: 8, lat: 5.34, lng: 116.16 },
  { code: 'SBH09', country: 'MY', negeri: 'Sabah', name: 'Beaufort, Kuala Penyu, Sipitang, Tenom, Long Pasia, Membakut', zoneIdx: 0, timeZone: 8, lat: 5.35, lng: 115.74 },
  { code: 'SGR01', country: 'MY', negeri: 'Selangor', name: 'Gombak, Petaling, Sepang, Hulu Langat, Hulu Selangor, Shah Alam', zoneIdx: 0, timeZone: 8, lat: 3.07, lng: 101.52 },
  { code: 'SGR02', country: 'MY', negeri: 'Selangor', name: 'Kuala Selangor, Sabak Bernam', zoneIdx: 0, timeZone: 8, lat: 3.35, lng: 101.25 },
  { code: 'SGR03', country: 'MY', negeri: 'Selangor', name: 'Klang, Kuala Langat', zoneIdx: 0, timeZone: 8, lat: 3.04, lng: 101.45 },
  { code: 'SWK01', country: 'MY', negeri: 'Sarawak', name: 'Limbang, Lawas, Sundar, Trusan', zoneIdx: 0, timeZone: 8, lat: 4.75, lng: 115.00 },
  { code: 'SWK02', country: 'MY', negeri: 'Sarawak', name: 'Miri, Niah, Bekenu, Sibuti, Marudi', zoneIdx: 0, timeZone: 8, lat: 4.40, lng: 114.00 },
  { code: 'SWK03', country: 'MY', negeri: 'Sarawak', name: 'Pandan, Belaga, Suai, Tatau, Sebauh, Bintulu', zoneIdx: 0, timeZone: 8, lat: 3.17, lng: 113.04 },
  { code: 'SWK04', country: 'MY', negeri: 'Sarawak', name: 'Sibu, Mukah, Dalat, Song, Igan, Oya, Balingian, Kanowit, Kapit', zoneIdx: 0, timeZone: 8, lat: 2.29, lng: 111.83 },
  { code: 'SWK05', country: 'MY', negeri: 'Sarawak', name: 'Sarikei, Matu, Julau, Rajang, Daro, Bintangor, Belawai', zoneIdx: 0, timeZone: 8, lat: 2.12, lng: 111.52 },
  { code: 'SWK06', country: 'MY', negeri: 'Sarawak', name: 'Lubok Antu, Sri Aman, Roban, Debak, Kabong, Lingga, Engkelili, Betong, Spaoh, Pusa, Saratok', zoneIdx: 0, timeZone: 8, lat: 1.23, lng: 111.46 },
  { code: 'SWK07', country: 'MY', negeri: 'Sarawak', name: 'Serian, Simunjan, Samarahan, Sebuyau, Meludam', zoneIdx: 0, timeZone: 8, lat: 1.45, lng: 110.50 },
  { code: 'SWK08', country: 'MY', negeri: 'Sarawak', name: 'Kuching, Bau, Lundu, Sematan', zoneIdx: 0, timeZone: 8, lat: 1.55, lng: 110.35 },
  { code: 'SWK09', country: 'MY', negeri: 'Sarawak', name: 'Zon Khas (Kampung Patarikan)', zoneIdx: 0, timeZone: 8, lat: 1.50, lng: 110.10 },
  { code: 'TRG01', country: 'MY', negeri: 'Terengganu', name: 'Kuala Terengganu, Marang, Kuala Nerus', zoneIdx: 0, timeZone: 8, lat: 5.33, lng: 103.14 },
  { code: 'TRG02', country: 'MY', negeri: 'Terengganu', name: 'Besut, Setiu', zoneIdx: 0, timeZone: 8, lat: 5.80, lng: 102.55 },
  { code: 'TRG03', country: 'MY', negeri: 'Terengganu', name: 'Hulu Terengganu', zoneIdx: 0, timeZone: 8, lat: 5.07, lng: 103.02 },
  { code: 'TRG04', country: 'MY', negeri: 'Terengganu', name: 'Dungun, Kemaman', zoneIdx: 0, timeZone: 8, lat: 4.23, lng: 103.42 },
  { code: 'WLY01', country: 'MY', negeri: 'Wilayah Persekutuan', name: 'Kuala Lumpur, Putrajaya', zoneIdx: 0, timeZone: 8, lat: 3.14, lng: 101.69 },
  { code: 'WLY02', country: 'MY', negeri: 'Wilayah Persekutuan', name: 'Labuan', zoneIdx: 0, timeZone: 8, lat: 5.28, lng: 115.24 }
];

const ZONES_ID = [
  { code: '1301', country: 'ID', negeri: 'DKI Jakarta (WIB)', name: 'Kota Jakarta Pusat', zoneIdx: 1, timeZone: 7, lat: -6.2088, lng: 106.8456 },
  { code: '1206', country: 'ID', negeri: 'Jawa Barat (WIB)', name: 'Kota Bandung', zoneIdx: 1, timeZone: 7, lat: -6.9175, lng: 107.6191 },
  { code: '1221', country: 'ID', negeri: 'Jawa Barat (WIB)', name: 'Kota Bekasi', zoneIdx: 1, timeZone: 7, lat: -6.2383, lng: 106.9756 },
  { code: '1222', country: 'ID', negeri: 'Jawa Barat (WIB)', name: 'Kota Depok', zoneIdx: 1, timeZone: 7, lat: -6.4025, lng: 106.7942 },
  { code: '1204', country: 'ID', negeri: 'Jawa Barat (WIB)', name: 'Kota Bogor', zoneIdx: 1, timeZone: 7, lat: -6.5971, lng: 106.8060 },
  { code: '1505', country: 'ID', negeri: 'Jawa Timur (WIB)', name: 'Kota Surabaya', zoneIdx: 1, timeZone: 7, lat: -7.2575, lng: 112.7521 },
  { code: '1503', country: 'ID', negeri: 'Jawa Timur (WIB)', name: 'Kota Malang', zoneIdx: 1, timeZone: 7, lat: -7.9666, lng: 112.6326 },
  { code: '1410', country: 'ID', negeri: 'Jawa Tengah (WIB)', name: 'Kota Semarang', zoneIdx: 1, timeZone: 7, lat: -6.9667, lng: 110.4167 },
  { code: '1409', country: 'ID', negeri: 'Jawa Tengah (WIB)', name: 'Kota Surakarta (Solo)', zoneIdx: 1, timeZone: 7, lat: -7.5755, lng: 110.8243 },
  { code: '1401', country: 'ID', negeri: 'DI Yogyakarta (WIB)', name: 'Kota Yogyakarta', zoneIdx: 1, timeZone: 7, lat: -7.7956, lng: 110.3695 },
  { code: '1106', country: 'ID', negeri: 'Banten (WIB)', name: 'Kota Tangerang', zoneIdx: 1, timeZone: 7, lat: -6.1783, lng: 106.6319 },
  { code: '0201', country: 'ID', negeri: 'Sumatera Utara (WIB)', name: 'Kota Medan', zoneIdx: 1, timeZone: 7, lat: 3.5952, lng: 98.6722 },
  { code: '0601', country: 'ID', negeri: 'Sumatera Selatan (WIB)', name: 'Kota Palembang', zoneIdx: 1, timeZone: 7, lat: -2.9761, lng: 104.7754 },
  { code: '1001', country: 'ID', negeri: 'Lampung (WIB)', name: 'Kota Bandar Lampung', zoneIdx: 1, timeZone: 7, lat: -5.4500, lng: 105.2667 },
  { code: '0401', country: 'ID', negeri: 'Riau (WIB)', name: 'Kota Pekanbaru', zoneIdx: 1, timeZone: 7, lat: 0.5071, lng: 101.4478 },
  { code: '0101', country: 'ID', negeri: 'Aceh (WIB)', name: 'Kota Banda Aceh', zoneIdx: 1, timeZone: 7, lat: 5.5483, lng: 95.3238 },
  { code: '0301', country: 'ID', negeri: 'Sumatera Barat (WIB)', name: 'Kota Padang', zoneIdx: 1, timeZone: 7, lat: -0.9471, lng: 100.4172 },
  { code: '0501', country: 'ID', negeri: 'Kepulauan Riau (WIB)', name: 'Kota Batam', zoneIdx: 1, timeZone: 7, lat: 1.1301, lng: 104.0529 },
  { code: '1601', country: 'ID', negeri: 'Kalimantan Barat (WIB)', name: 'Kota Pontianak', zoneIdx: 1, timeZone: 7, lat: -0.0263, lng: 109.3425 },
  { code: '1701', country: 'ID', negeri: 'Bali (WITA)', name: 'Kota Denpasar', zoneIdx: 2, timeZone: 8, lat: -8.6705, lng: 115.2126 },
  { code: '2301', country: 'ID', negeri: 'Sulawesi Selatan (WITA)', name: 'Kota Makassar', zoneIdx: 2, timeZone: 8, lat: -5.1477, lng: 119.4327 },
  { code: '2101', country: 'ID', negeri: 'Kalimantan Timur (WITA)', name: 'Kota Samarinda / IKN', zoneIdx: 2, timeZone: 8, lat: -0.5021, lng: 117.1537 },
  { code: '2102', country: 'ID', negeri: 'Kalimantan Timur (WITA)', name: 'Kota Balikpapan', zoneIdx: 2, timeZone: 8, lat: -1.2379, lng: 116.8529 },
  { code: '1901', country: 'ID', negeri: 'Kalimantan Selatan (WITA)', name: 'Kota Banjarmasin', zoneIdx: 2, timeZone: 8, lat: -3.3194, lng: 114.5908 },
  { code: '2401', country: 'ID', negeri: 'Sulawesi Utara (WITA)', name: 'Kota Manado', zoneIdx: 2, timeZone: 8, lat: 1.4748, lng: 124.8428 },
  { code: '1801', country: 'ID', negeri: 'Nusa Tenggara Barat (WITA)', name: 'Kota Mataram (Lombok)', zoneIdx: 2, timeZone: 8, lat: -8.5799, lng: 116.0999 },
  { code: '2001', country: 'ID', negeri: 'Nusa Tenggara Timur (WITA)', name: 'Kota Kupang', zoneIdx: 2, timeZone: 8, lat: -10.1772, lng: 123.6070 },
  { code: '2501', country: 'ID', negeri: 'Maluku (WIT)', name: 'Kota Ambon', zoneIdx: 3, timeZone: 9, lat: -3.6547, lng: 128.1906 },
  { code: '2601', country: 'ID', negeri: 'Papua (WIT)', name: 'Kota Jayapura', zoneIdx: 3, timeZone: 9, lat: -2.5916, lng: 140.6690 },
  { code: '2801', country: 'ID', negeri: 'Papua Barat (WIT)', name: 'Kota Sorong / Raja Ampat', zoneIdx: 3, timeZone: 9, lat: -0.8615, lng: 134.0620 }
];

const ZONES_BN = [
  { code: 'BRN01', country: 'BN', negeri: 'Brunei-Muara, Tutong & Temburong', name: 'Bandar Seri Begawan (Zon 1)', zoneIdx: 0, timeZone: 8, lat: 4.9031, lng: 114.9398 },
  { code: 'BRN02', country: 'BN', negeri: 'Belait', name: 'Kuala Belait & Seria (Zon 2)', zoneIdx: 0, timeZone: 8, lat: 4.5836, lng: 114.2312 }
];

const ALL_ZONES = [...ZONES_MY, ...ZONES_ID, ...ZONES_BN];

const MODES = [
  { id: 1, name: 'Full Azan Lengkap', desc: 'Audio Azan Penuh (Pilihan 0001 - 0004.mp3)' },
  { id: 2, name: 'Takbir Sahaja', desc: 'Bunyi Takbir Ringkas 2x (0005.mp3)' },
  { id: 3, name: 'Buzzer Alert', desc: 'Buzzer Aktif Perkakasan (GPIO 14)' },
  { id: 4, name: 'Suara Masuk Waktu', desc: 'Pengumuman Suara Formal (0006 - 0010.mp3)' },
  { id: 5, name: 'Suara Awal Waktu', desc: 'Galakan Solat di Awal Waktu (0011 - 0015.mp3)' },
  { id: 6, name: 'Hadis Pilihan', desc: 'Matan Arab + Terjemahan (0016 - 0018.mp3)' }
];

const AZAN_VOICES = [
  { id: 1, name: 'Makkah (Masjidil Haram)' },
  { id: 2, name: 'Madinah (Masjid Nabawi)' },
  { id: 3, name: 'Mesir (Kaherah)' },
  { id: 4, name: 'Nusantara / Malaysia / Brunei' }
];

const HADITHS = [
  { 
    id: 16, 
    title: 'Hadis 1: Solat di Awal Waktu', 
    arab: 'أَحَبُّ الْأَعْمَالِ إِلَى اللَّهِ الصَّلَاةُ لِوَقْتِهَا',
    desc: 'Amalan yang paling dicintai oleh Allah SWT ialah solat pada waktunya.',
    perawi: 'Riwayat al-Bukhari & Muslim' 
  },
  { 
    id: 17, 
    title: 'Hadis 2: Arihna Ya Bilal', 
    arab: 'يَا بِلَالُ أَقِمِ الصَّلَاةَ أَرِحْنَا بِهَا',
    desc: 'Wahai Bilal, serukanlah azan solat dan rehatkan serta tenangkan jiwa kami dengannya.',
    perawi: 'Riwayat Abu Daud' 
  },
  { 
    id: 18, 
    title: 'Hadis 3: Solat Berjemaah', 
    arab: 'صَلَاةُ الْجَمَاعَةِ أَفْضَلُ مِنْ صَلَاةِ الْفَذِّ بِسَبْعٍ وَعِشْرِينَ دَرَجَةً',
    desc: 'Solat berjemaah itu lebih afdal daripada solat bersendirian dengan kelebihan 27 darjat.',
    perawi: 'Riwayat al-Bukhari' 
  }
];

const MONTH_NAMES = [
  'Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun',
  'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'
];

const MONTH_MAP = {
  'jan': '01', 'januari': '01', 'january': '01',
  'feb': '02', 'februari': '02', 'february': '02',
  'mar': '03', 'mac': '03', 'march': '03',
  'apr': '04', 'april': '04',
  'may': '05', 'mei': '05',
  'jun': '06', 'june': '06',
  'jul': '07', 'julai': '07', 'july': '07',
  'aug': '08', 'ogo': '08', 'ogos': '08', 'august': '08',
  'sep': '09', 'sept': '09', 'september': '09',
  'oct': '10', 'okt': '10', 'oktober': '10', 'october': '10',
  'nov': '11', 'november': '11',
  'dec': '12', 'dis': '12', 'disember': '12', 'december': '12'
};

export default function App() {
  const [devices, setDevices] = useState(() => loadSavedDevices());
  const [activeDeviceId, setActiveDeviceId] = useState(() => loadActiveDeviceId());
  const [isScanningDevices, setIsScanningDevices] = useState(false);
  const [isDeviceSwitcherOpen, setIsDeviceSwitcherOpen] = useState(false);
  const [manualIp, setManualIp] = useState(() => localStorage.getItem('hpem_target_ip') || '');
  const [activeTab, setActiveTab] = useState('utama');
  const [selectedCountry, setSelectedCountry] = useState('MY');
  const [selectedZone, setSelectedZone] = useState('NGS03');
  
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);
  const [syncStatus, setSyncStatus] = useState(null);
  
  const [prayerTimes, setPrayerTimes] = useState(null);
  const [yearlyPrayerData, setYearlyPrayerData] = useState([]);
  const [selectedMonthView, setSelectedMonthView] = useState(new Date().getMonth());
  const [isLoadingTimes, setIsLoadingTimes] = useState(false);
  const [isLoadingYearly, setIsLoadingYearly] = useState(false);

  const [activeMode, setActiveMode] = useState(1);
  const [selectedAzanVoice, setSelectedAzanVoice] = useState(1);
  const [selectedHadith, setSelectedHadith] = useState(16);
  const [volume, setVolume] = useState(70);
  const [hasSyncedInitialVolume, setHasSyncedInitialVolume] = useState(false);

  // --- STATE KAWALAN PAPARAN PINTAR ---
  const [displayMode, setDisplayMode] = useState(1); // 0=OFF, 1=ALWAYS_ON, 2=AUTO_SMART
  const [displayPreMinutes, setDisplayPreMinutes] = useState(10);
  const [isDisplayHardwareActive, setIsDisplayHardwareActive] = useState(true);

  const [brightness, setBrightness] = useState(7);
  const [is24Hour, setIs24Hour] = useState(true);
  const [showImsak, setShowImsak] = useState(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem('hpem_show_imsak');
    return saved === null ? true : saved === '1';
  });
  const [showSyuruk, setShowSyuruk] = useState(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem('hpem_show_syuruk');
    return saved === null ? true : saved === '1';
  });
  const [appLanguage, setAppLanguage] = useState(() => {
    if (typeof window === 'undefined') return 'en';
    return localStorage.getItem('hpem_app_language') || 'en';
  });
  const [accountName, setAccountName] = useState(() => {
    if (typeof window === 'undefined') return 'Pengguna';
    return localStorage.getItem('hpem_account_name') || 'Pengguna';
  });
  const [authView, setAuthView] = useState('landing');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [currentUser, setCurrentUser] = useState(() => {
    if (typeof window === 'undefined') return null;
    const saved = localStorage.getItem('hpem_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const isAuthenticated = !!currentUser;

  const getRegisteredUsers = () => {
    if (typeof window === 'undefined') return [];
    try {
      return JSON.parse(localStorage.getItem('hpem_registered_users') || '[]');
    } catch {
      return [];
    }
  };

  const persistSessionUser = (user) => {
    setCurrentUser(user);
    setAccountName(user.name);
    localStorage.setItem('hpem_current_user', JSON.stringify(user));
    localStorage.setItem('hpem_account_name', user.name);
  };

  const pickLang = (msText, enText, idText) => {
    if (appLanguage === 'en') return enText;
    if (appLanguage === 'id') return idText;
    return msText;
  };

  const handleLogin = () => {
    const email = authForm.email.trim();
    const password = authForm.password.trim();

    if (!email || !password) {
      setAuthError(pickLang(
        'E-mel dan kata laluan diperlukan.',
        'Email and password are required.',
        'Email dan kata sandi wajib diisi.'
      ));
      return;
    }

    const users = getRegisteredUsers();
    const match = users.find((user) => user.email.toLowerCase() === email.toLowerCase() && user.password === password);

    if (!match) {
      setAuthError(pickLang(
        'Akaun tidak ditemui. Sila daftar terlebih dahulu.',
        'This account was not found. Please register first.',
        'Akun tidak ditemukan. Silakan daftar terlebih dahulu.'
      ));
      return;
    }

    persistSessionUser({ name: match.name, email: match.email });
    setAuthForm({ name: '', email: '', password: '' });
    setAuthError('');
    setAuthView('main');
  };

  const handleRegister = () => {
    const name = authForm.name.trim();
    const email = authForm.email.trim();
    const password = authForm.password.trim();

    if (!name || !email || !password) {
      setAuthError(pickLang(
        'Sila lengkapkan semua ruangan.',
        'Please complete all fields.',
        'Silakan lengkapi semua kolom.'
      ));
      return;
    }

    const users = getRegisteredUsers();
    const alreadyExists = users.some((user) => user.email.toLowerCase() === email.toLowerCase());

    if (alreadyExists) {
      setAuthError(pickLang(
        'E-mel ini telah didaftarkan. Sila log masuk.',
        'This email is already registered. Please login instead.',
        'Email ini sudah terdaftar. Silakan masuk.'
      ));
      return;
    }

    const nextUsers = [...users, { name, email, password }];
    localStorage.setItem('hpem_registered_users', JSON.stringify(nextUsers));
    persistSessionUser({ name, email });
    setAuthForm({ name: '', email: '', password: '' });
    setAuthError('');
    setAuthView('main');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAccountName('Pengguna');
    localStorage.removeItem('hpem_current_user');
    localStorage.setItem('hpem_account_name', 'Pengguna');
    setAuthForm({ name: '', email: '', password: '' });
    setAuthError('');
    setAuthView('landing');
  };

  const handleSaveAccountName = (newName) => {
    const safeName = (newName || '').trim() || currentUser?.name || 'Pengguna';
    const updatedUser = { ...currentUser, name: safeName };
    persistSessionUser(updatedUser);

    const users = getRegisteredUsers();
    const updatedUsers = users.map((user) => (
      user.email.toLowerCase() === updatedUser.email.toLowerCase() ? { ...user, name: safeName } : user
    ));
    localStorage.setItem('hpem_registered_users', JSON.stringify(updatedUsers));
  };

  const localeText = useMemo(() => ({
    ms: {
      greeting: 'Assalamualaikum,',
      title: 'Waktu Solat',
      nav: {
        utama: 'Utama',
        solat: 'Solat',
        takwim: 'Takwim',
        audio: 'Audio',
        sync: 'Sync',
        setting: 'Tetapan'
      }
    },
    en: {
      greeting: 'Assalamualaikum,',
      title: 'Prayer Time',
      nav: {
        utama: 'Home',
        solat: 'Prayer',
        takwim: 'Calendar',
        audio: 'Audio',
        sync: 'Sync',
        setting: 'Settings'
      }
    },
    id: {
      greeting: 'Assalamualaikum,',
      title: 'Jadwal Sholat',
      nav: {
        utama: 'Beranda',
        solat: 'Sholat',
        takwim: 'Kalender',
        audio: 'Audio',
        sync: 'Sinkron',
        setting: 'Pengaturan'
      }
    }
  }), []);

  const currentLocale = localeText[appLanguage] || localeText.ms;
  const dateLocale = appLanguage === 'en' ? 'en-US' : appLanguage === 'id' ? 'id-ID' : 'ms-MY';
  const localizedModes = MODES_BY_LANG[appLanguage] || MODES_BY_LANG.ms;
  const localizedVoices = AZAN_VOICES_BY_LANG[appLanguage] || AZAN_VOICES_BY_LANG.ms;
  const localizedHadiths = HADITHS_BY_LANG[appLanguage] || HADITHS_BY_LANG.ms;
  const countryLabelMap = {
    MY: 'Malaysia',
    ID: 'Indonesia',
    BN: 'Brunei'
  };
  const closeLabel = pickLang('Tutup', 'Close', 'Tutup');
  const headerTitle = 'AHLAN WA SAHLAN AND WELCOME :)';
  const greetingLabel = 'Assalamualaikum,';
  const statusMessages = {
    online: 'ESP32 Online',
    offline: 'ESP32 Offline',
    gpsFailed: pickLang(
      'Gagal mendapatkan koordinat GPS',
      'Unable to get GPS coordinates',
      'Gagal mendapatkan koordinat GPS'
    ),
    locationSent: (target) => pickLang(
      `Lokasi Aktif: [${target.code}] ${target.name} (${target.country}) dihantar ke ESP32!`,
      `Active location: [${target.code}] ${target.name} (${target.country}) sent to ESP32!`,
      `Lokasi Aktif: [${target.code}] ${target.name} (${target.country}) dikirim ke ESP32!`
    ),
    yearlySaved: (count) => pickLang(
      `Berjaya simpan ${count} hari takwim rasmi ke LittleFS ESP32!`,
      `Successfully saved ${count} days of official timetable to the ESP32 LittleFS!`,
      `Berhasil menyimpan ${count} hari jadwal sholat resmi ke LittleFS ESP32!`
    ),
    syncError: (msg) => pickLang(`Ralat Sync: ${msg}`, `Sync error: ${msg}`, `Gagal Sinkron: ${msg}`),
    audioTrack: (trackId) => pickLang(
      trackId === 0 ? 'Memainkan isyarat buzzer.' : trackId === 999 ? 'Audio dihentikan.' : 'Memainkan audio pilihan.',
      trackId === 0 ? 'Playing buzzer tone.' : trackId === 999 ? 'Audio stopped.' : 'Playing selected audio.',
      trackId === 0 ? 'Memutar nada buzzer.' : trackId === 999 ? 'Audio dihentikan.' : 'Memutar audio pilihan.'
    ),
    displaySet: (modeVal, usePre) => pickLang(
      `Mod Paparan Diset: ${modeVal === 0 ? 'OFF Sepenuhnya' : modeVal === 1 ? 'Sentiasa ON' : `Pintar (${usePre}m Sebelum Azan)`}`,
      `Display mode set: ${modeVal === 0 ? 'OFF completely' : modeVal === 1 ? 'Always ON' : `Smart (${usePre} min before prayer)`}`,
      `Mode Layar Diatur: ${modeVal === 0 ? 'Mati Penuh (OFF)' : modeVal === 1 ? 'Selalu Nyala' : `Pintar (${usePre} mnt Sebelum Adzan)`}`
    ),
    hardwareSaved: pickLang(
      'Tetapan Perkakasan Berjaya Disimpan ke ESP32!',
      'Hardware settings successfully saved to ESP32!',
      'Pengaturan Perangkat Berhasil Disimpan ke ESP32!'
    )
  };

  const [espStats, setEspStats] = useState({
    status: 'Checking...',
    rssi: -55,
    freeHeap: 0,
    totalHeap: 0,
    littlefsUsed: 0,
    littlefsTotal: 0,
    littlefsFree: 0,
    rtc: 'Unknown',
    hardware: 'AC_AZAN_V2',
    mdns: 'azan.local',
    audioFiles: []
  });

  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('hpem_app_language', appLanguage);
    }
  }, [appLanguage]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('hpem_account_name', accountName);
    }
  }, [accountName]);

  const activeDevice = useMemo(() => {
    if (!devices.length) return null;
    return devices.find((d) => d.id === activeDeviceId) || devices[0];
  }, [devices, activeDeviceId]);

  const espIp = useMemo(() => {
    return getDeviceAddress(activeDevice) || cleanHostInput(manualIp);
  }, [activeDevice, manualIp]);

  useEffect(() => {
    saveDevices(devices);
  }, [devices]);

  useEffect(() => {
    if (activeDevice?.id && activeDevice.id !== activeDeviceId) {
      setActiveDeviceId(activeDevice.id);
    }
    saveActiveDeviceId(activeDevice?.id || activeDeviceId);
  }, [activeDevice, activeDeviceId]);

  const getCleanEspHost = (rawIp = espIp) => {
    return cleanHostInput(rawIp);
  };

  const handleIpChange = (newIp) => {
    setManualIp(newIp);
    localStorage.setItem('hpem_target_ip', newIp);
  };

  const handleManualConnect = async (rawIp) => {
    const clean = cleanHostInput(rawIp);
    handleIpChange(clean);
    if (!clean) return false;

    const probe = await probeDeviceStatus({ ip: clean, host: clean }, 3000);
    if (probe.ok && probe.device) {
      setDevices((prev) => mergeDiscoveredDevice(prev, probe.device));
      setActiveDeviceId(probe.device.id);
      setSyncStatus({
        type: 'success',
        msg: pickLang(
          `Berjaya disambung ke ${probe.device.name} (${probe.device.id}) di ${probe.device.ip}`,
          `Connected to ${probe.device.name} (${probe.device.id}) at ${probe.device.ip}`,
          `Berhasil terhubung ke ${probe.device.name} (${probe.device.id}) di ${probe.device.ip}`
        )
      });
      return true;
    }

    const fallbackId = `MANUAL_${clean.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase() || 'IP'}`;
    setDevices((prev) => mergeDiscoveredDevice(prev, {
      id: fallbackId,
      name: `Aircond Azan (${clean})`,
      ip: clean,
      host: clean,
      online: false
    }));
    setActiveDeviceId(fallbackId);
    setSyncStatus({
      type: 'error',
      msg: pickLang(
        `Alamat ${clean} disimpan, namun ESP32 belum membalas.`,
        `Saved ${clean}, but ESP32 did not respond yet.`,
        `Alamat ${clean} disimpan, namun ESP32 belum merespons.`
      )
    });
    return false;
  };

  const handleScanDevices = async ({ silent = false } = {}) => {
    setIsScanningDevices(true);
    try {
      const currentSnapshot = loadSavedDevices();
      const foundList = await scanAllDevices(currentSnapshot, (liveDev) => {
        setDevices((prev) => mergeDiscoveredDevice(prev, { ...liveDev, online: true }));
      });

      setDevices(foundList);

      const onlineUnits = foundList.filter((d) => d.online);
      if (onlineUnits.length === 1 && !activeDeviceId) {
        setActiveDeviceId(onlineUnits[0].id);
      } else if (foundList.length > 0 && !foundList.some((d) => d.id === activeDeviceId)) {
        setActiveDeviceId((onlineUnits[0] || foundList[0]).id);
      }

      if (!silent) {
        if (onlineUnits.length > 0) {
          setSyncStatus({
            type: 'success',
            msg: pickLang(
              `Ditemui ${onlineUnits.length} unit Aircond Azan aktif.`,
              `Found ${onlineUnits.length} active Aircond Azan unit(s).`,
              `Ditemukan ${onlineUnits.length} unit Aircond Azan aktif.`
            )
          });
        } else {
          setSyncStatus({
            type: 'error',
            msg: pickLang(
              'Tiada unit Aircond Azan ditemui pada Wi-Fi tempatan.',
              'No Aircond Azan units found on local Wi-Fi.',
              'Tidak ada unit Aircond Azan ditemukan di Wi-Fi lokal.'
            )
          });
        }
      }
    } finally {
      setIsScanningDevices(false);
    }
  };

  const handleSelectDevice = (deviceId) => {
    setActiveDeviceId(deviceId);
    setHasSyncedInitialVolume(false);
    const chosen = devices.find((d) => d.id === deviceId);
    if (chosen) {
      setSyncStatus({
        type: 'success',
        msg: pickLang(
          `Unit aktif ditukar ke ${chosen.name}`,
          `Switched active unit to ${chosen.name}`,
          `Unit aktif diganti ke ${chosen.name}`
        )
      });
    }
  };

  const handleRenameDevice = async (deviceId, newName) => {
    const targetDev = devices.find((d) => d.id === deviceId);
    if (!targetDev) return false;
    try {
      const res = await renameEspDevice(targetDev, newName);
      setDevices((prev) =>
        prev.map((d) => (d.id === deviceId ? { ...d, name: res.deviceName } : d))
      );
      setSyncStatus({
        type: 'success',
        msg: pickLang(
          `Nama unit dikemas kini kepada "${res.deviceName}"!`,
          `Unit renamed to "${res.deviceName}"!`,
          `Nama unit berhasil diubah menjadi "${res.deviceName}"!`
        )
      });
      return true;
    } catch (err) {
      setSyncStatus({
        type: 'error',
        msg: pickLang(
          `Gagal tukar nama: ${err.message}`,
          `Rename failed: ${err.message}`,
          `Gagal ubah nama: ${err.message}`
        )
      });
      return false;
    }
  };

  const handleRemoveDevice = (deviceId) => {
    setDevices((prev) => {
      const next = prev.filter((d) => d.id !== deviceId);
      if (activeDeviceId === deviceId) {
        setActiveDeviceId(next[0]?.id || '');
      }
      return next;
    });
  };

  // Auto-imbas sebaik aplikasi dibuka + pantau servis _acazan._tcp secara berterusan
  useEffect(() => {
    let cleanupWatch = () => {};
    handleScanDevices({ silent: true });

    startContinuousDiscovery((liveDev) => {
      setDevices((prev) => {
        const merged = mergeDiscoveredDevice(prev, { ...liveDev, online: true });
        return merged;
      });
    }).then((stopFn) => {
      cleanupWatch = stopFn;
    });

    return () => {
      cleanupWatch();
    };
  }, []);

  // Semakan Status ESP32 aktif & auto-kemas kini DHCP IP melalui deviceId/mDNS
  useEffect(() => {
    const checkStatus = async () => {
      const targetDevice = activeDevice || (manualIp ? { id: 'MANUAL', ip: manualIp, host: manualIp } : null);
      if (!targetDevice) {
        setEspStats((prev) => ({ ...prev, status: 'Offline' }));
        return;
      }

      const probe = await probeDeviceStatus(targetDevice, 3000);
      if (probe.ok && probe.data) {
        const data = probe.data;
        setEspStats({
          status: 'Online',
          rssi: data.rssi ?? -55,
          freeHeap: data.freeHeap ?? 0,
          totalHeap: data.totalHeap ?? 0,
          littlefsUsed: data.littlefsUsed ?? 0,
          littlefsTotal: data.littlefsTotal ?? 0,
          littlefsFree: data.littlefsFree ?? Math.max(0, (data.littlefsTotal ?? 0) - (data.littlefsUsed ?? 0)),
          rtc: data.rtc ?? 'Unknown',
          hardware: data.hardware ?? 'AC_AZAN_V2',
          mdns: data.mdns ?? probe.device.host,
          audioFiles: Array.isArray(data.audioFiles) ? data.audioFiles : []
        });

        setDevices((prev) => mergeDiscoveredDevice(prev, probe.device));
        if (!activeDeviceId && probe.device?.id) {
          setActiveDeviceId(probe.device.id);
        }

        if (data.displayMode !== undefined) setDisplayMode(data.displayMode);
        if (data.preMinutes !== undefined) setDisplayPreMinutes(data.preMinutes);
        if (data.isDisplayActive !== undefined) setIsDisplayHardwareActive(data.isDisplayActive);
        if (data.showImsak !== undefined) {
          const val = Boolean(data.showImsak);
          setShowImsak(val);
          localStorage.setItem('hpem_show_imsak', val ? '1' : '0');
        }
        if (data.showSyuruk !== undefined) {
          const val = Boolean(data.showSyuruk);
          setShowSyuruk(val);
          localStorage.setItem('hpem_show_syuruk', val ? '1' : '0');
        }
        if (data.volume !== undefined && !hasSyncedInitialVolume) {
          setVolume(Math.max(0, Math.min(100, Number(data.volume))));
          setHasSyncedInitialVolume(true);
        }
      } else {
        setEspStats((prev) => ({ ...prev, status: 'Offline' }));
        if (activeDevice?.id) {
          setDevices((prev) =>
            prev.map((d) => (d.id === activeDevice.id ? { ...d, online: false } : d))
          );
        }
      }
    };
    checkStatus();
    const interval = setInterval(checkStatus, 5000);
    return () => clearInterval(interval);
  }, [activeDevice?.id, activeDevice?.ip, activeDevice?.host, manualIp, hasSyncedInitialVolume]);

  const activeZoneObj = useMemo(() => {
    return ALL_ZONES.find(z => z.code === selectedZone) || ALL_ZONES[0];
  }, [selectedZone]);

  const fetchAllTakwim = async (targetZoneCode) => {
    setIsLoadingTimes(true);
    setIsLoadingYearly(true);
    const targetObj = ALL_ZONES.find(z => z.code === targetZoneCode) || ALL_ZONES[0];

    try {
      if (targetObj.country === 'MY') {
        const resToday = await fetch(`https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat&period=today&zone=${targetZoneCode}`);
        const dataToday = await resToday.json();
        
        if (dataToday?.prayerTime?.[0]) {
          const t = dataToday.prayerTime[0];
          setPrayerTimes(t);

          const sSubuh = t.fajr ? t.fajr.substring(0, 5) : '05:50';
          const sZohor = t.dhuhr ? t.dhuhr.substring(0, 5) : '13:15';
          const sAsar = t.asr ? t.asr.substring(0, 5) : '16:24';
          const sMaghrib = t.maghrib ? t.maghrib.substring(0, 5) : '19:19';
          const sIsyak = t.isha ? t.isha.substring(0, 5) : '20:28';

          const cleanIp = getCleanEspHost();
          if (cleanIp) {
            fetch(`http://${cleanIp}/setTodayDirect?subuh=${sSubuh}&zohor=${sZohor}&asar=${sAsar}&maghrib=${sMaghrib}&isyak=${sIsyak}`)
              .catch(() => {});
          }
        }

        const resYear = await fetch(`https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat&period=year&zone=${targetZoneCode}`);
        const dataYear = await resYear.json();
        
        if (dataYear?.prayerTime && Array.isArray(dataYear.prayerTime)) {
          const parsedList = dataYear.prayerTime.map((item) => {
            let mIdx = 0;
            let dateKey = '';
            const parts = item.date ? item.date.split('-') : [];
            
            if (parts.length === 3) {
              if (isNaN(parts[1])) {
                const dayStr = parts[0].padStart(2, '0');
                const monKey = parts[1].toLowerCase().trim();
                const monStr = MONTH_MAP[monKey] || '08';
                mIdx = parseInt(monStr) - 1;
                dateKey = `${monStr}-${dayStr}`;
              } else {
                const monStr = parts[1].padStart(2, '0');
                const dayStr = parts[2].padStart(2, '0');
                mIdx = parseInt(monStr) - 1;
                dateKey = `${monStr}-${dayStr}`;
              }
            }

            return {
              dateKey: dateKey,
              rawDate: item.date,
              month: mIdx,
              dayDisplay: item.day || item.date,
              imsak: item.imsak ? item.imsak.substring(0, 5) : '--:--',
              fajr: item.fajr ? item.fajr.substring(0, 5) : '--:--',
              syuruk: item.syuruk ? item.syuruk.substring(0, 5) : '--:--',
              dhuhr: item.dhuhr ? item.dhuhr.substring(0, 5) : '--:--',
              asr: item.asr ? item.asr.substring(0, 5) : '--:--',
              maghrib: item.maghrib ? item.maghrib.substring(0, 5) : '--:--',
              isha: item.isha ? item.isha.substring(0, 5) : '--:--'
            };
          });

          setYearlyPrayerData(parsedList);
        }
      } else if (targetObj.country === 'ID') {
        const currentYear = new Date().getFullYear();
        let allKemenagDays = [];

        for (let m = 1; m <= 12; m++) {
          const mStr = m.toString().padStart(2, '0');
          try {
            const url = `https://api.myquran.com/v2/sholat/jadwal/${targetObj.code}/${currentYear}/${mStr}`;
            const res = await fetch(url);
            const json = await res.json();

            if (json.status && json.data?.jadwal) {
              const monthData = json.data.jadwal.map((d) => {
                const dateParts = d.date ? d.date.split('-') : ['2026', mStr, '01'];
                const dateKey = `${dateParts[1]}-${dateParts[2]}`;
                return {
                  dateKey: dateKey,
                  rawDate: d.tanggal,
                  month: m - 1,
                  dayDisplay: d.hari || dateParts[2],
                  imsak: d.imsak ? d.imsak.substring(0, 5) : '--:--',
                  fajr: d.subuh ? d.subuh.substring(0, 5) : '--:--',
                  syuruk: d.terbit ? d.terbit.substring(0, 5) : '--:--',
                  dhuhr: d.dzuhur ? d.dzuhur.substring(0, 5) : '--:--',
                  asr: d.ashar ? d.ashar.substring(0, 5) : '--:--',
                  maghrib: d.maghrib ? d.maghrib.substring(0, 5) : '--:--',
                  isha: d.isya ? d.isya.substring(0, 5) : '--:--'
                };
              });
              allKemenagDays = [...allKemenagDays, ...monthData];
            }
          } catch (e) {
            console.warn(`Bulan ${mStr} Kemenag gagal:`, e.message);
          }
        }

        if (allKemenagDays.length > 0) {
          setYearlyPrayerData(allKemenagDays);
          const today = new Date();
          const todayKey = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
          const foundToday = allKemenagDays.find(x => x.dateKey === todayKey) || allKemenagDays[0];

          if (foundToday) {
            setPrayerTimes(foundToday);
            const cleanIp = getCleanEspHost();
            if (cleanIp) {
              fetch(`http://${cleanIp}/setTodayDirect?subuh=${foundToday.fajr}&zohor=${foundToday.dhuhr}&asar=${foundToday.asr}&maghrib=${foundToday.maghrib}&isyak=${foundToday.isha}`)
                .catch(() => {});
            }
          }
        }
      } else if (targetObj.country === 'BN') {
        const currentYear = new Date().getFullYear();
        const resBn = await fetch(`https://api.aladhan.com/v1/calendar/${currentYear}?latitude=${targetObj.lat}&longitude=${targetObj.lng}&method=20`);
        const dataBn = await resBn.json();

        if (dataBn?.data) {
          const parsedList = [];
          Object.keys(dataBn.data).forEach(mNum => {
            const daysInMonth = dataBn.data[mNum];
            daysInMonth.forEach(d => {
              const timings = d.timings;
              const dateG = d.date.gregorian;
              const monStr = dateG.month.number.toString().padStart(2, '0');
              const dayStr = dateG.day.padStart(2, '0');
              const mIdx = parseInt(monStr) - 1;

              parsedList.push({
                dateKey: `${monStr}-${dayStr}`,
                rawDate: `${dayStr}-${dateG.month.en.substring(0,3)}-${dateG.year}`,
                month: mIdx,
                dayDisplay: dateG.weekday.en,
                imsak: timings.Imsak ? timings.Imsak.substring(0, 5) : '--:--',
                fajr: timings.Fajr ? timings.Fajr.substring(0, 5) : '--:--',
                syuruk: timings.Sunrise ? timings.Sunrise.substring(0, 5) : '--:--',
                dhuhr: timings.Dhuhr ? timings.Dhuhr.substring(0, 5) : '--:--',
                asr: timings.Asr ? timings.Asr.substring(0, 5) : '--:--',
                maghrib: timings.Maghrib ? timings.Maghrib.substring(0, 5) : '--:--',
                isha: timings.Isha ? timings.Isha.substring(0, 5) : '--:--'
              });
            });
          });

          setYearlyPrayerData(parsedList);
          const today = new Date();
          const todayKey = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
          const foundToday = parsedList.find(x => x.dateKey === todayKey) || parsedList[0];

          if (foundToday) {
            setPrayerTimes(foundToday);
            const cleanIp = getCleanEspHost();
            if (cleanIp) {
              fetch(`http://${cleanIp}/setTodayDirect?subuh=${foundToday.fajr}&zohor=${foundToday.dhuhr}&asar=${foundToday.asr}&maghrib=${foundToday.maghrib}&isyak=${foundToday.isha}`)
                .catch(() => {});
            }
          }
        }
      }
    } catch (err) {
      console.error('Ralat Mengambil Takwim:', err.message);
    } finally {
      setIsLoadingTimes(false);
      setIsLoadingYearly(false);
    }
  };

  useEffect(() => {
    fetchAllTakwim(selectedZone);
  }, [selectedZone]);

  const handleCountryChange = (c) => {
    setSelectedCountry(c);
    if (c === 'MY') setSelectedZone('NGS03');
    else if (c === 'ID') setSelectedZone('1301');
    else if (c === 'BN') setSelectedZone('BRN01');
  };

  const handleAutoGPS = () => {
    if (!navigator.geolocation) {
      alert(pickLang(
        'Geolokasi tidak disokong oleh pelayar anda.',
        'Geolocation is not supported by your browser.',
        'Geolokasi tidak didukung oleh perangkat Anda.'
      ));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        let nearestZone = ALL_ZONES[0];
        let minDistance = Infinity;

        ALL_ZONES.forEach((z) => {
          const dist = Math.sqrt(Math.pow(latitude - z.lat, 2) + Math.pow(longitude - z.lng, 2));
          if (dist < minDistance) {
            minDistance = dist;
            nearestZone = z;
          }
        });

        setSelectedCountry(nearestZone.country);
        setSelectedZone(nearestZone.code);
        handleUpdateLocationDirect(nearestZone);
      },
      (err) => alert(`${statusMessages.gpsFailed}: ${err.message}`)
    );
  };

  const handleUpdateLocationDirect = async (target) => {
    const cleanIp = getCleanEspHost();
    if (!cleanIp) return;
    const url = `http://${cleanIp}/updateLocation?zone=${target.zoneIdx}&subzone=${target.code}&lat=${target.lat}&lon=${target.lng}`;
    try {
      await fetch(url);
      setSyncStatus({ 
        type: 'success', 
        msg: statusMessages.locationSent(target)
      });
    } catch {
      const beacon = new Image();
      beacon.src = url + `&t=${Date.now()}`;
      setSyncStatus({ 
        type: 'success', 
        msg: pickLang(
          `Lokasi Aktif: [${target.code}] dihantar ke ESP32!`,
          `Active location: [${target.code}] sent to ESP32!`,
          `Lokasi Aktif: [${target.code}] dikirim ke ESP32!`
        )
      });
    }
  };

  const handleSyncLittleFS = async (syncAll = false) => {
    setIsSyncing(true);
    setSyncProgress(20);
    setSyncStatus(null);
    try {
      const formattedZoneData = {};
      
      yearlyPrayerData.forEach(item => {
        if (item.dateKey) {
          formattedZoneData[item.dateKey] = [
            item.fajr,
            item.dhuhr,
            item.asr,
            item.maghrib,
            item.isha
          ];
        }
      });

      const today = new Date();
      const todayKey = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      
      if (prayerTimes && !formattedZoneData[todayKey]) {
        formattedZoneData[todayKey] = [
          prayerTimes.fajr ? prayerTimes.fajr.substring(0, 5) : '05:50',
          prayerTimes.dhuhr ? prayerTimes.dhuhr.substring(0, 5) : '13:15',
          prayerTimes.asr ? prayerTimes.asr.substring(0, 5) : '16:24',
          prayerTimes.maghrib ? prayerTimes.maghrib.substring(0, 5) : '19:19',
          prayerTimes.isha ? prayerTimes.isha.substring(0, 5) : '20:28'
        ];
      }

      setSyncProgress(55);

      const fullDatabasePayload = {
        [selectedZone]: formattedZoneData
      };
      const payloadJson = JSON.stringify(fullDatabasePayload);

      const uploadToHost = async (targetHost) => {
        const blob = new Blob([payloadJson], { type: 'application/json' });
        const formData = new FormData();
        formData.append('file', blob, 'prayers_db.json');

        // Kemas kini zon lokasi + jadual 365 hari serentak pada unit sasaran
        await fetch(
          `http://${targetHost}/updateLocation?zone=${activeZoneObj.zoneIdx}&subzone=${activeZoneObj.code}&lat=${activeZoneObj.lat}&lon=${activeZoneObj.lng}`
        ).catch(() => {});

        const res = await fetch(`http://${targetHost}/uploadYearlyPrayer?activeZone=${selectedZone}`, {
          method: 'POST',
          body: formData
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return true;
      };

      setSyncProgress(80);

      if (syncAll && devices.length > 0) {
        const targets = devices
          .map((d) => ({ dev: d, host: getDeviceAddress(d) }))
          .filter((x) => !!x.host);

        if (targets.length === 0) {
          throw new Error(pickLang(
            'Tiada unit Aircond Azan ditemui.',
            'No Aircond Azan units available.',
            'Tidak ada unit Aircond Azan yang tersedia.'
          ));
        }

        const results = await Promise.allSettled(targets.map((t) => uploadToHost(t.host)));
        const successCount = results.filter((r) => r.status === 'fulfilled').length;
        setSyncProgress(100);

        if (successCount > 0) {
          setSyncStatus({
            type: 'success',
            msg: pickLang(
              `Berjaya segerakkan takwim ${Object.keys(formattedZoneData).length} hari ke ${successCount}/${targets.length} unit Aircond Azan!`,
              `Synced ${Object.keys(formattedZoneData).length}-day schedule to ${successCount}/${targets.length} Aircond Azan units!`,
              `Berhasil menyinkronkan jadwal ${Object.keys(formattedZoneData).length} hari ke ${successCount}/${targets.length} unit Aircond Azan!`
            )
          });
        } else {
          throw new Error(pickLang(
            'Semua unit gagal membalas.',
            'All units failed to respond.',
            'Semua unit gagal merespons.'
          ));
        }
      } else {
        const cleanIp = getCleanEspHost();
        if (!cleanIp) {
          throw new Error(pickLang(
            'Tiada unit Aircond Azan disambung. Sila imbas peranti dahulu.',
            'No Aircond Azan unit connected. Please scan devices first.',
            'Tidak ada unit Aircond Azan terhubung. Silakan pindai perangkat dahulu.'
          ));
        }
        await uploadToHost(cleanIp);
        setSyncProgress(100);
        const unitSuffix = activeDevice?.name ? ` (${activeDevice.name})` : '';
        setSyncStatus({
          type: 'success',
          msg: `${statusMessages.yearlySaved(Object.keys(formattedZoneData).length)}${unitSuffix}`
        });
      }
    } catch (err) {
      setSyncStatus({ type: 'error', msg: statusMessages.syncError(err.message) });
    } finally {
      setIsSyncing(false);
    }
  };

  // --- FUNGSI AUDIO TRIGGER & PENGURUSAN STORAN FLASH (LITTLEFS) ---
  const handleAudioTrigger = async (trackId) => {
    const cleanIp = getCleanEspHost();
    if (!cleanIp) {
      setSyncStatus({
        type: 'error',
        msg: pickLang(
          'Tiada unit Aircond Azan ditemui. Tekan bar atas untuk mengimbas.',
          'No Aircond Azan unit found. Tap the top status pill to scan.',
          'Tidak ada unit Aircond Azan ditemukan. Ketuk bilah atas untuk memindai.'
        )
      });
      return;
    }
    const safeVol = Math.max(0, Math.min(100, Number(volume)));
    const targetUrl = `http://${cleanIp}/setAzan?style=${trackId}&volume=${safeVol}`;
    try {
      await fetch(targetUrl, { method: 'GET' });
      setSyncStatus({ 
        type: 'success', 
        msg: statusMessages.audioTrack(trackId)
      });
    } catch {
      const beacon = new Image();
      beacon.src = targetUrl + `&t=${Date.now()}`;
      setSyncStatus({ 
        type: 'success', 
        msg: pickLang('Arahan audio dihantar!', 'Audio command sent!', 'Perintah audio dikirim!')
      });
    }
  };

  const handleVolumeCommit = async (newVol) => {
    const cleanIp = getCleanEspHost();
    if (!cleanIp) return;
    const safeVol = Math.max(0, Math.min(100, Number(newVol)));
    try {
      await fetch(`http://${cleanIp}/setAzan?volume=${safeVol}`, { method: 'GET' });
    } catch {
      // Abaikan jika ESP32 offline
    }
  };

  // --- FUNGSI TOGOL IMSAK & SYURUK (APP + ESP32 /setPrayerOptions) ---
  const handleTogglePrayerOption = async (optionKey, nextVal) => {
    const nextImsak = optionKey === 'imsak' ? nextVal : showImsak;
    const nextSyuruk = optionKey === 'syuruk' ? nextVal : showSyuruk;

    setShowImsak(nextImsak);
    setShowSyuruk(nextSyuruk);
    localStorage.setItem('hpem_show_imsak', nextImsak ? '1' : '0');
    localStorage.setItem('hpem_show_syuruk', nextSyuruk ? '1' : '0');

    const label = optionKey === 'imsak'
      ? 'Imsak'
      : pickLang('Syuruk', 'Sunrise', 'Syuruq / Terbit');
    const stateLabel = nextVal ? 'ON' : 'OFF';

    const cleanIp = getCleanEspHost();
    if (!cleanIp) {
      setSyncStatus({
        type: 'success',
        msg: pickLang(
          `Paparan ${label} diset ke ${stateLabel} (disimpan pada aplikasi).`,
          `${label} display set to ${stateLabel} (saved in app).`,
          `Tampilan ${label} diatur ke ${stateLabel} (disimpan di aplikasi).`
        )
      });
      return;
    }

    const targetUrl = `http://${cleanIp}/setPrayerOptions?imsak=${nextImsak ? 1 : 0}&syuruk=${nextSyuruk ? 1 : 0}`;
    try {
      await fetch(targetUrl, { method: 'GET', cache: 'no-cache' });
      setSyncStatus({
        type: 'success',
        msg: pickLang(
          `Tetapan ${label} (${stateLabel}) berjaya disimpan ke ESP32!`,
          `${label} (${stateLabel}) setting saved to ESP32!`,
          `Pengaturan ${label} (${stateLabel}) berhasil disimpan ke ESP32!`
        )
      });
    } catch {
      const beacon = new Image();
      beacon.src = targetUrl + `&t=${Date.now()}`;
      setSyncStatus({
        type: 'success',
        msg: pickLang(
          `Tetapan ${label} (${stateLabel}) dihantar ke ESP32!`,
          `${label} (${stateLabel}) setting sent to ESP32!`,
          `Pengaturan ${label} (${stateLabel}) dikirim ke ESP32!`
        )
      });
    }
  };

  // --- FUNGSI KAWALAN MOD PAPARAN ---
  const applyDisplayModeDirect = async (modeVal, preMinVal) => {
    setDisplayMode(modeVal);
    if (preMinVal !== undefined) setDisplayPreMinutes(preMinVal);
    const usePre = preMinVal !== undefined ? preMinVal : displayPreMinutes;

    const cleanIp = getCleanEspHost();
    if (!cleanIp) {
      setSyncStatus({
        type: 'error',
        msg: pickLang(
          'Tiada unit Aircond Azan disambung. Sila imbas peranti.',
          'No Aircond Azan unit connected. Please scan devices.',
          'Tidak ada unit Aircond Azan terhubung. Silakan pindai perangkat.'
        )
      });
      return;
    }
    const targetUrl = `http://${cleanIp}/setDisplayConfig?mode=${modeVal}&pre=${usePre}`;

    try {
      await fetch(targetUrl, { 
        method: 'GET',
        cache: 'no-cache'
      });

      setSyncStatus({ 
        type: 'success', 
        msg: statusMessages.displaySet(modeVal, usePre)
      });
    } catch {
      const beacon = new Image();
      beacon.src = targetUrl + `&t=${Date.now()}`;

      setSyncStatus({ 
        type: 'success', 
        msg: pickLang(
          `Arahan mod paparan (${modeVal === 0 ? 'OFF' : modeVal === 1 ? 'ON' : 'Pintar'}) dihantar!`,
          `Display mode command (${modeVal === 0 ? 'OFF' : modeVal === 1 ? 'ON' : 'Smart'}) sent!`,
          `Perintah mode tampilan (${modeVal === 0 ? 'OFF' : modeVal === 1 ? 'ON' : 'Pintar'}) dikirim!`
        )
      });
    }
  };

  const handleSaveHardwareConfig = async () => {
    const cleanIp = getCleanEspHost();
    if (!cleanIp) return;
    const url = `http://${cleanIp}/updateLocation?zone=${activeZoneObj.zoneIdx}&subzone=${activeZoneObj.code}&lat=${activeZoneObj.lat}&lon=${activeZoneObj.lng}`;
    try {
      await fetch(url);
      setSyncStatus({ type: 'success', msg: statusMessages.hardwareSaved });
    } catch {
      const beacon = new Image();
      beacon.src = url + `&t=${Date.now()}`;
      setSyncStatus({
        type: 'success',
        msg: pickLang('Tetapan dihantar ke ESP32!', 'Settings sent to ESP32!', 'Pengaturan dikirim ke ESP32!')
      });
    }
  };

  const displayFormattedTime = useMemo(() => {
    const parseToMin = (timeStr) => {
      if (!timeStr || timeStr === '--:--') return 0;
      const [h, m] = timeStr.substring(0, 5).split(':').map(Number);
      return h * 60 + m;
    };

    const currentTotalMin = currentTime.getHours() * 60 + currentTime.getMinutes();

    const prayerNames = appLanguage === 'id'
      ? { SUBUH: 'SUBUH', ZOHOR: 'DZUHUR', ASAR: 'ASHAR', MAGHRIB: 'MAGHRIB', ISYAK: 'ISYA' }
      : { SUBUH: 'SUBUH', ZOHOR: 'ZOHOR', ASAR: 'ASAR', MAGHRIB: 'MAGHRIB', ISYAK: 'ISYAK' };

    const prayerList = [
      { key: 'SUBUH', name: prayerNames.SUBUH, time: prayerTimes?.fajr?.substring(0, 5) || '05:50' },
      { key: 'ZOHOR', name: prayerNames.ZOHOR, time: prayerTimes?.dhuhr?.substring(0, 5) || '13:15' },
      { key: 'ASAR', name: prayerNames.ASAR, time: prayerTimes?.asr?.substring(0, 5) || '16:24' },
      { key: 'MAGHRIB', name: prayerNames.MAGHRIB, time: prayerTimes?.maghrib?.substring(0, 5) || '19:19' },
      { key: 'ISYAK', name: prayerNames.ISYAK, time: prayerTimes?.isha?.substring(0, 5) || '20:28' }
    ];

    let nextTarget = prayerList.find(p => parseToMin(p.time) > currentTotalMin) || prayerList[0];
    let [h, m] = (nextTarget.time || '00:00').substring(0, 5).split(':').map(Number);

    let diffMin = parseToMin(nextTarget.time) - currentTotalMin;
    if (diffMin < 0) diffMin += 24 * 60;

    let displayH = h;
    let ampm = displayH >= 12 ? 'PM' : 'AM';
    if (!is24Hour) {
      displayH = displayH % 12 || 12;
    }

    const diffText = appLanguage === 'en'
      ? (diffMin < 60 ? `${diffMin} min left` : `${Math.floor(diffMin / 60)}h ${diffMin % 60}m left`)
      : appLanguage === 'id'
        ? (diffMin < 60 ? `${diffMin} mnt lagi` : `${Math.floor(diffMin / 60)}j ${diffMin % 60}m lagi`)
        : (diffMin < 60 ? `${diffMin} min lagi` : `${Math.floor(diffMin / 60)}j ${diffMin % 60}m lagi`);

    return {
      key: nextTarget.key,
      name: nextTarget.name,
      time: `${displayH.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')} ${ampm}`,
      diff: diffText,
      hh: displayH.toString().padStart(2, '0'),
      mm: m.toString().padStart(2, '0'),
      rawDiffMin: diffMin
    };
  }, [currentTime, prayerTimes, is24Hour, appLanguage]);

  const currentZoneList = useMemo(() => {
    if (selectedCountry === 'MY') return ZONES_MY;
    if (selectedCountry === 'ID') return ZONES_ID;
    return ZONES_BN;
  }, [selectedCountry]);

  return (
    <>
      {!isAuthenticated ? (
        <>
          {authView === 'landing' && (
            <LandingPage
              appLanguage={appLanguage}
              onLogin={() => {
                setAuthView('login');
                setAuthError('');
              }}
              onRegister={() => {
                setAuthView('register');
                setAuthError('');
              }}
            />
          )}

          {authView === 'login' && (
            <LoginPage
              appLanguage={appLanguage}
              form={authForm}
              setForm={setAuthForm}
              onSubmit={handleLogin}
              onBack={() => setAuthView('landing')}
              error={authError}
            />
          )}

          {authView === 'register' && (
            <RegisterPage
              appLanguage={appLanguage}
              form={authForm}
              setForm={setAuthForm}
              onSubmit={handleRegister}
              onBack={() => setAuthView('landing')}
              error={authError}
            />
          )}
        </>
      ) : (
        authView === 'account' ? (
          <AccountPage
            user={currentUser}
            appLanguage={appLanguage}
            onBack={() => setAuthView('main')}
            onLogout={handleLogout}
            onSaveName={handleSaveAccountName}
          />
        ) : (
          <div className="app-shell min-h-screen text-slate-800 flex justify-center selection:bg-emerald-100">
            <div className="w-full max-w-md bg-[#f4f1e9] min-h-screen shadow-2xl flex flex-col justify-between relative overflow-hidden pb-20">
              <AppHeader
                activeZoneObj={activeZoneObj}
                countryLabelMap={countryLabelMap}
                currentTime={currentTime}
                dateLocale={dateLocale}
                greetingLabel={greetingLabel}
                headerTitle={headerTitle}
                appLanguage={appLanguage}
                onLogout={handleLogout}
                setActiveTab={setActiveTab}
                activeDevice={activeDevice}
                devices={devices}
                espStats={espStats}
                isScanningDevices={isScanningDevices}
                onOpenDeviceSwitcher={() => setIsDeviceSwitcherOpen(true)}
              />

              <div className="px-5 -mt-8 flex-1 space-y-4 z-10">
                {syncStatus && (
                  <div className={`p-3.5 rounded-2xl flex items-center justify-between text-xs font-medium border shadow-md ${
                    syncStatus.type === 'success' ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-rose-50 border-rose-300 text-rose-900'
                  }`}>
                    <div className="flex items-center gap-2">
                      {syncStatus.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />}
                      <span>{syncStatus.msg}</span>
                    </div>
                    <button onClick={() => setSyncStatus(null)} className="text-[11px] text-slate-400 hover:text-slate-700 font-bold pl-2">{closeLabel}</button>
                  </div>
                )}

                {activeTab === 'utama' && (
                  <HomePage
                    activeZoneObj={activeZoneObj}
                    espStats={espStats}
                    currentTime={currentTime}
                    displayFormattedTime={displayFormattedTime}
                    prayerTimes={prayerTimes}
                    setActiveTab={setActiveTab}
                    displayMode={displayMode}
                    displayPreMinutes={displayPreMinutes}
                    applyDisplayModeDirect={applyDisplayModeDirect}
                    isDisplayHardwareActive={isDisplayHardwareActive}
                    showImsak={showImsak}
                    showSyuruk={showSyuruk}
                    appLanguage={appLanguage}
                  />
                )}

                {activeTab === 'solat' && (
                  <PrayerPage
                    prayerTimes={prayerTimes}
                    displayFormattedTime={displayFormattedTime}
                    activeZoneObj={activeZoneObj}
                    showImsak={showImsak}
                    showSyuruk={showSyuruk}
                    appLanguage={appLanguage}
                    setActiveTab={setActiveTab}
                  />
                )}

                {activeTab === 'takwim' && (
                  <CalendarPage
                    yearlyPrayerData={yearlyPrayerData}
                    selectedMonthView={selectedMonthView}
                    setSelectedMonthView={setSelectedMonthView}
                    isLoadingYearly={isLoadingYearly}
                    MONTH_NAMES={MONTH_NAMES}
                    showImsak={showImsak}
                    showSyuruk={showSyuruk}
                    appLanguage={appLanguage}
                    setActiveTab={setActiveTab}
                  />
                )}

                {activeTab === 'audio' && (
                  <AudioPage
                    MODES={localizedModes}
                    AZAN_VOICES={localizedVoices}
                    activeMode={activeMode}
                    setActiveMode={setActiveMode}
                    selectedAzanVoice={selectedAzanVoice}
                    setSelectedAzanVoice={setSelectedAzanVoice}
                    selectedHadith={selectedHadith}
                    volume={volume}
                    setVolume={setVolume}
                    handleAudioTrigger={handleAudioTrigger}
                    handleVolumeCommit={handleVolumeCommit}
                    appLanguage={appLanguage}
                    setActiveTab={setActiveTab}
                  />
                )}

                {activeTab === 'sync' && (
                  <SyncPage
                    selectedCountry={selectedCountry}
                    handleCountryChange={handleCountryChange}
                    currentZoneList={currentZoneList}
                    selectedZone={selectedZone}
                    setSelectedZone={setSelectedZone}
                    ALL_ZONES={ALL_ZONES}
                    handleAutoGPS={handleAutoGPS}
                    handleUpdateLocationDirect={handleUpdateLocationDirect}
                    handleSyncLittleFS={handleSyncLittleFS}
                    isSyncing={isSyncing}
                    syncProgress={syncProgress}
                    devices={devices}
                    activeDevice={activeDevice}
                    appLanguage={appLanguage}
                    setActiveTab={setActiveTab}
                  />
                )}

                {activeTab === 'hadis' && (
                  <HadithPage
                    HADITHS={localizedHadiths}
                    selectedHadith={selectedHadith}
                    setSelectedHadith={setSelectedHadith}
                    handleAudioTrigger={handleAudioTrigger}
                    appLanguage={appLanguage}
                    setActiveTab={setActiveTab}
                  />
                )}

                {activeTab === 'tetapan' && (
                  <SettingsPage
                    espIp={manualIp || espIp}
                    espStats={espStats}
                    devices={devices}
                    activeDevice={activeDevice}
                    isScanningDevices={isScanningDevices}
                    onScanDevices={() => handleScanDevices({ silent: false })}
                    onOpenDeviceSwitcher={() => setIsDeviceSwitcherOpen(true)}
                    handleIpChange={handleIpChange}
                    handleManualConnect={handleManualConnect}
                    showImsak={showImsak}
                    showSyuruk={showSyuruk}
                    handleTogglePrayerOption={handleTogglePrayerOption}
                    appLanguage={appLanguage}
                    setAppLanguage={setAppLanguage}
                    accountName={accountName}
                    setActiveTab={setActiveTab}
                    onOpenAccount={() => setAuthView('account')}
                  />
                )}
              </div>

              <DeviceSwitcherModal
                isOpen={isDeviceSwitcherOpen}
                onClose={() => setIsDeviceSwitcherOpen(false)}
                devices={devices}
                activeDeviceId={activeDevice?.id || activeDeviceId}
                isScanning={isScanningDevices}
                onScanDevices={() => handleScanDevices({ silent: false })}
                onManualConnect={handleManualConnect}
                onSelectDevice={handleSelectDevice}
                onRenameDevice={handleRenameDevice}
                onRemoveDevice={handleRemoveDevice}
                appLanguage={appLanguage}
              />

              <BottomNavigation
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                currentLocale={currentLocale}
              />
            </div>
          </div>
        )
      )}
    </>
  );
}