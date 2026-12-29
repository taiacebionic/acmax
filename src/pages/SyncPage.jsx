import React from 'react';
import { RefreshCw, Compass, ArrowLeft } from 'lucide-react';
import flagMY from '../assets/flags/flag-my.png';
import flagID from '../assets/flags/flag-id.png';
import flagBN from '../assets/flags/flag-bn.png';

export default function SyncPage({
  selectedCountry,
  handleCountryChange,
  currentZoneList,
  selectedZone,
  setSelectedZone,
  ALL_ZONES,
  handleAutoGPS,
  handleUpdateLocationDirect,
  handleSyncLittleFS,
  isSyncing,
  syncProgress,
  devices = [],
  activeDevice,
  appLanguage,
  setActiveTab
}) {
  const lang = appLanguage || 'ms';
  const text = {
    en: {
      title: 'Zone Selection',
      subtitle: 'Choose a country and upload the 365-day prayer schedule to the ESP32.',
      country: 'Select Country',
      zone: 'Official Zone / City',
      autoGps: 'Auto GPS',
      sync: activeDevice?.name ? `Sync to ${activeDevice.name}` : 'Sync Prayer Schedule (Flash)',
      syncAll: `Sync All Units Simultaneously (${devices.length} Units)`,
      syncing: 'Uploading to LittleFS',
      malaysia: 'Malaysia',
      indonesia: 'Indonesia',
      brunei: 'Brunei'
    },
    ms: {
      title: 'Pemilihan Zon',
      subtitle: 'Pilih negara',
      country: 'Pilih Negara',
      zone: 'Zon / Kota Rasmi',
      autoGps: 'Auto GPS',
      sync: activeDevice?.name ? `Sync ke ${activeDevice.name}` : 'Sync Takwim ke Flash ESP32',
      syncAll: `Sync ke Semua Unit Serentak (${devices.length} Unit)`,
      syncing: 'Memuat Naik ke LittleFS',
      malaysia: 'Malaysia',
      indonesia: 'Indonesia',
      brunei: 'Brunei'
    },
    id: {
      title: 'Pemilihan Zona',
      subtitle: 'Pilih negara dan unggah jadwal sholat 365 hari ke ESP32.',
      country: 'Pilih Negara',
      zone: 'Zona / Kota Resmi',
      autoGps: 'Auto GPS',
      sync: activeDevice?.name ? `Sinkron ke ${activeDevice.name}` : 'Sinkron Jadwal ke Flash ESP32',
      syncAll: `Sinkron ke Semua Unit Serentak (${devices.length} Unit)`,
      syncing: 'Mengunggah ke LittleFS',
      malaysia: 'Malaysia',
      indonesia: 'Indonesia',
      brunei: 'Brunei'
    }
  }[lang] || {
    title: 'Pemilihan Zon',
    subtitle: 'Pilih negara',
    country: 'Pilih Negara',
    zone: 'Zon / Kota Rasmi',
    autoGps: 'Auto GPS',
    sync: activeDevice?.name ? `Sync ke ${activeDevice.name}` : 'Sync Takwim ke Flash ESP32',
    syncAll: `Sync ke Semua Unit Serentak (${devices.length} Unit)`,
    syncing: 'Memuat Naik ke LittleFS',
    malaysia: 'Malaysia',
    indonesia: 'Indonesia',
    brunei: 'Brunei'
  };

  const countries = [
    { code: 'MY', flagSrc: flagMY, label: text.malaysia },
    { code: 'ID', flagSrc: flagID, label: text.indonesia },
    { code: 'BN', flagSrc: flagBN, label: text.brunei }
  ];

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
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-[#059669]" /> {text.title}
          </h2>
        </div>
        <div />
      </div>

      <div className="space-y-2">
        <label className="text-xs font-bold text-slate-600 block">{text.country}</label>
        <div className="space-y-2.5">
          {countries.map((c) => {
            const isSelected = selectedCountry === c.code;
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => handleCountryChange(c.code)}
                className={`w-full rounded-2xl px-4 py-3 flex items-center justify-between gap-3 border transition ${
                  isSelected
                    ? 'bg-[#059669] border-[#059669] text-white shadow-md shadow-emerald-600/25'
                    : 'bg-white border-slate-200/80 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/30'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-full overflow-hidden shrink-0 flex items-center justify-center bg-white ${
                      isSelected ? 'ring-2 ring-white/40' : 'ring-1 ring-black/5'
                    }`}
                  >
                    <img
                      src={c.flagSrc}
                      alt={c.label}
                      className="w-full h-full object-cover"
                    />
                  </span>
                  <span className={`text-sm font-semibold truncate ${isSelected ? 'text-white' : 'text-slate-800'}`}>
                    {c.label}
                  </span>
                </div>

                <span
                  className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center transition ${
                    isSelected
                      ? 'border-2 border-white bg-transparent'
                      : 'border-2 border-slate-300 bg-transparent'
                  }`}
                >
                  {isSelected && <span className="w-2.5 h-2.5 rounded-full bg-white" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between items-center">
          <label className="text-xs font-bold text-slate-600">{text.zone}</label>
          <button onClick={handleAutoGPS} className="text-[10px] text-[#059669] font-bold flex items-center gap-1 hover:underline">
            <Compass className="w-3 h-3" /> {text.autoGps}
          </button>
        </div>
        <select
          value={selectedZone}
          onChange={(e) => {
            setSelectedZone(e.target.value);
            const t = ALL_ZONES.find(z => z.code === e.target.value);
            if (t && handleUpdateLocationDirect) {
              handleUpdateLocationDirect(t);
            }
          }}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 font-bold focus:outline-none focus:border-[#059669]"
        >
          {[...new Set(currentZoneList.map(z => z.negeri))].map((negeri) => (
            <optgroup key={negeri} label={`📍 ${negeri}`} className="font-bold text-emerald-800">
              {currentZoneList.filter(z => z.negeri === negeri).map((z) => (
                <option key={z.code} value={z.code}>
                  [{z.code}] {z.name} (UTC+{z.timeZone})
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      <div className="pt-2 space-y-2">
        <button
          onClick={() => handleSyncLittleFS(false)}
          disabled={isSyncing}
          className="w-full py-3.5 bg-[#0B5E4B] hover:bg-[#094c3d] disabled:bg-slate-300 text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/20 transition"
        >
          <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
          {isSyncing ? `${text.syncing} (${syncProgress}%)...` : text.sync}
        </button>

        {devices.length >= 2 && (
          <button
            onClick={() => handleSyncLittleFS(true)}
            disabled={isSyncing}
            className="w-full py-3 bg-emerald-50 hover:bg-emerald-100 disabled:bg-slate-100 text-[#0B5E4B] border border-emerald-300 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            {text.syncAll}
          </button>
        )}

        {isSyncing && (
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div className="bg-[#059669] h-full transition-all duration-300" style={{ width: `${syncProgress}%` }} />
          </div>
        )}
      </div>
    </div>
  );
}
