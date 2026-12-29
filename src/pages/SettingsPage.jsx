import React, { useState } from 'react';
import { Globe, ArrowLeft, Wifi, HardDrive, RefreshCw, ChevronDown, Sliders, Clock } from 'lucide-react';

function formatBytes(bytes) {
  const num = Number(bytes) || 0;
  if (num >= 1024 * 1024) return `${(num / (1024 * 1024)).toFixed(2)} MB`;
  if (num >= 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${num} B`;
}

export default function SettingsPage({
  espIp,
  espStats,
  devices = [],
  activeDevice,
  isScanningDevices,
  onScanDevices,
  onOpenDeviceSwitcher,
  handleIpChange,
  handleManualConnect,
  showImsak = true,
  showSyuruk = true,
  handleTogglePrayerOption,
  appLanguage,
  setAppLanguage,
  accountName,
  setActiveTab,
  onOpenAccount
}) {
  const lang = appLanguage || 'ms';
  const [showManualSection, setShowManualSection] = useState(false);
  const [draftManualIp, setDraftManualIp] = useState(espIp || '');

  const isOnline = espStats?.status === 'Online';
  const lfsUsed = espStats?.littlefsUsed ?? 0;
  const lfsTotal = espStats?.littlefsTotal ?? 0;
  const lfsPercent = lfsTotal > 0 ? Math.min(100, Math.round((lfsUsed / lfsTotal) * 100)) : 0;

  const t = {
    en: {
      title: 'Settings',
      accountDefault: 'Account',
      viewProfile: 'View profile',
      open: 'Open',
      language: 'Language',
      languageSub: 'Melayu / English / Indonesia',
      languageOptionMalay: 'Bahasa Melayu',
      languageOptionEnglish: 'English',
      languageOptionIndonesian: 'Bahasa Indonesia',
      deviceTitle: 'Aircond Azan Unit (Auto-Discovery)',
      noDevice: 'No unit connected yet',
      scanBtn: 'Scan Devices',
      manageBtn: 'Manage Units',
      advancedTitle: 'Manual / Advanced Connection',
      ipLabel: 'Manual IP / Hostname (Emergency / Debug)',
      ipHint: 'Only needed if router blocks mDNS/UDP discovery (e.g. 192.168.1.200 or ac-azan-a1b2.local).',
      connectBtn: 'Connect',
      flashLabel: 'Internal Flash Storage (LittleFS)',
      extraTimesTitle: 'Additional Prayer Times (Imsak & Sunrise)',
      imsakLabel: 'Imsak',
      imsakDesc: 'Show Imsak time & enable pre-Fajr reminder',
      syurukLabel: 'Syuruk / Sunrise',
      syurukDesc: 'Show sunrise time on prayer schedule'
    },
    ms: {
      title: 'Tetapan',
      accountDefault: 'Akaun',
      viewProfile: 'Lihat profil',
      open: 'Buka',
      language: 'Bahasa',
      languageSub: 'Melayu / English / Indonesia',
      languageOptionMalay: 'Bahasa Melayu',
      languageOptionEnglish: 'English',
      languageOptionIndonesian: 'Bahasa Indonesia',
      deviceTitle: 'Unit Aircond Azan (Auto-Discovery)',
      noDevice: 'Tiada unit disambung lagi',
      scanBtn: 'Imbas Peranti',
      manageBtn: 'Urus Unit',
      advancedTitle: 'Sambungan Manual / Lanjutan',
      ipLabel: 'IP / Hostname Manual (Kecemasan / Debug)',
      ipHint: 'Hanya perlu jika router menyekat mDNS/UDP (cth: 192.168.1.200 atau ac-azan-a1b2.local).',
      connectBtn: 'Sambung',
      flashLabel: 'Storan Flash Dalaman (LittleFS)',
      extraTimesTitle: 'Pilihan Waktu Tambahan (Imsak & Syuruk)',
      imsakLabel: 'Imsak',
      imsakDesc: 'Papar waktu Imsak & aktifkan peringatan Imsak',
      syurukLabel: 'Syuruk / Terbit',
      syurukDesc: 'Papar waktu Syuruk pada jadual solat'
    },
    id: {
      title: 'Pengaturan',
      accountDefault: 'Akun',
      viewProfile: 'Lihat profil',
      open: 'Buka',
      language: 'Bahasa',
      languageSub: 'Melayu / English / Indonesia',
      languageOptionMalay: 'Bahasa Melayu',
      languageOptionEnglish: 'English',
      languageOptionIndonesian: 'Bahasa Indonesia',
      deviceTitle: 'Unit Aircond Azan (Deteksi Otomatis)',
      noDevice: 'Tidak ada unit terhubung',
      scanBtn: 'Pindai Perangkat',
      manageBtn: 'Kelola Unit',
      advancedTitle: 'Koneksi Manual / Lanjutan',
      ipLabel: 'IP / Hostname Manual (Darurat / Debug)',
      ipHint: 'Hanya diperlukan jika router memblokir mDNS/UDP (cth: 192.168.1.200 atau ac-azan-a1b2.local).',
      connectBtn: 'Hubungkan',
      flashLabel: 'Penyimpanan Flash Internal (LittleFS)',
      extraTimesTitle: 'Pilihan Waktu Tambahan (Imsak & Syuruq)',
      imsakLabel: 'Imsak',
      imsakDesc: 'Tampilkan waktu Imsak & pengingat sahur',
      syurukLabel: 'Syuruq / Terbit',
      syurukDesc: 'Tampilkan waktu matahari terbit di jadwal'
    }
  }[lang] || {
    title: 'Tetapan',
    accountDefault: 'Akaun',
    viewProfile: 'Lihat profil',
    open: 'Buka',
    language: 'Bahasa',
    languageSub: 'Melayu / English / Indonesia',
    languageOptionMalay: 'Bahasa Melayu',
    languageOptionEnglish: 'English',
    languageOptionIndonesian: 'Bahasa Indonesia',
    deviceTitle: 'Unit Aircond Azan (Auto-Discovery)',
    noDevice: 'Tiada unit disambung lagi',
    scanBtn: 'Imbas Peranti',
    manageBtn: 'Urus Unit',
    advancedTitle: 'Sambungan Manual / Lanjutan',
    ipLabel: 'IP / Hostname Manual (Kecemasan / Debug)',
    ipHint: 'Hanya perlu jika router menyekat mDNS/UDP (cth: 192.168.1.200 atau ac-azan-a1b2.local).',
    connectBtn: 'Sambung',
    flashLabel: 'Storan Flash Dalaman (LittleFS)',
    extraTimesTitle: 'Pilihan Waktu Tambahan (Imsak & Syuruk)',
    imsakLabel: 'Imsak',
    imsakDesc: 'Papar waktu Imsak & aktifkan peringatan Imsak',
    syurukLabel: 'Syuruk / Terbit',
    syurukDesc: 'Papar waktu Syuruk pada jadual solat'
  };

  return (
    <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xl space-y-4">
      <div className="border-b border-slate-100 pb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('utama')}
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h2 className="text-sm font-bold text-slate-800">
            {t.title}
          </h2>
        </div>
        <div />
      </div>

      <div className="space-y-3">
        <button
          onClick={onOpenAccount}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-left"
        >
          <div>
            <div className="text-xs font-bold text-slate-800">{accountName || t.accountDefault}</div>
            <div className="text-[10px] text-slate-500">{t.viewProfile}</div>
          </div>
          <div className="text-xs font-bold text-emerald-700">{t.open}</div>
        </button>

        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
              <Globe className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-800">{t.language}</div>
              <div className="text-[10px] text-slate-400 truncate">{t.languageSub}</div>
            </div>
          </div>

          <select
            value={appLanguage}
            onChange={(e) => setAppLanguage(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-2 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-emerald-500 shrink-0"
          >
            <option value="ms">{t.languageOptionMalay}</option>
            <option value="en">{t.languageOptionEnglish}</option>
            <option value="id">{t.languageOptionIndonesian}</option>
          </select>
        </div>

        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
                <Wifi className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-800 truncate">
                  {activeDevice ? activeDevice.name : t.noDevice}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {activeDevice ? `ID: ${activeDevice.id} • ${activeDevice.host || activeDevice.ip}` : t.deviceTitle}
                </div>
              </div>
            </div>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
              isOnline ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-600 border-rose-200'
            }`}>
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onScanDevices}
              disabled={isScanningDevices}
              className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 text-white rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanningDevices ? 'animate-spin' : ''}`} />
              {t.scanBtn}
            </button>
            <button
              type="button"
              onClick={onOpenDeviceSwitcher}
              className="px-3 py-2 bg-white hover:bg-emerald-50 border border-slate-200 text-slate-700 rounded-xl text-[11px] font-bold transition shrink-0"
            >
              {t.manageBtn} ({devices.length})
            </button>
          </div>

          {lfsTotal > 0 && (
            <div className="pt-1.5 border-t border-slate-200/70 space-y-1">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-600">
                <span className="flex items-center gap-1"><HardDrive className="w-3 h-3 text-emerald-600" /> {t.flashLabel}</span>
                <span className="font-mono text-emerald-700">{formatBytes(lfsUsed)} / {formatBytes(lfsTotal)} ({lfsPercent}%)</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                <div className="bg-emerald-600 h-full transition-all duration-300" style={{ width: `${lfsPercent}%` }} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Pilihan Waktu Tambahan (Imsak & Syuruk) — Disegerakkan terus ke ESP32 */}
      <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-emerald-700" />
          <div className="text-xs font-bold text-slate-800">{t.extraTimesTitle}</div>
        </div>

        <div className="flex items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200/80">
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-800">{t.imsakLabel}</div>
            <div className="text-[10px] text-slate-400 leading-snug">{t.imsakDesc}</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={showImsak}
            onClick={() => handleTogglePrayerOption?.('imsak', !showImsak)}
            className={`relative h-6 w-11 shrink-0 rounded-full transition ${
              showImsak ? 'bg-[#059669]' : 'bg-slate-300'
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition ${
                showImsak ? 'left-[22px]' : 'left-0.5'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200/80">
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-800">{t.syurukLabel}</div>
            <div className="text-[10px] text-slate-400 leading-snug">{t.syurukDesc}</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={showSyuruk}
            onClick={() => handleTogglePrayerOption?.('syuruk', !showSyuruk)}
            className={`relative h-6 w-11 shrink-0 rounded-full transition ${
              showSyuruk ? 'bg-[#059669]' : 'bg-slate-300'
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition ${
                showSyuruk ? 'left-[22px]' : 'left-0.5'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-100 bg-slate-50 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowManualSection((v) => !v)}
          className="w-full p-3 flex items-center justify-between text-left"
        >
          <span className="flex items-center gap-2 text-xs font-bold text-slate-600">
            <Sliders className="w-3.5 h-3.5 text-slate-400" />
            {t.advancedTitle}
          </span>
          <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showManualSection ? 'rotate-180' : ''}`} />
        </button>

        {showManualSection && (
          <div className="px-3 pb-3 pt-1 border-t border-slate-200/70 space-y-2">
            <label className="text-[11px] font-bold text-slate-600 block">{t.ipLabel}</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={draftManualIp}
                onChange={(e) => {
                  setDraftManualIp(e.target.value);
                  handleIpChange(e.target.value);
                }}
                placeholder="192.168.1.200 / ac-azan-a1b2.local"
                className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={() => handleManualConnect?.(draftManualIp)}
                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[11px] font-bold transition shrink-0"
              >
                {t.connectBtn}
              </button>
            </div>
            <div className="text-[10px] text-slate-400">{t.ipHint}</div>
          </div>
        )}
      </div>
    </div>
  );
}
