import React from 'react';
import { MapPin, ChevronDown, Wind, LogOut } from 'lucide-react';

export default function AppHeader({
  activeZoneObj,
  countryLabelMap,
  currentTime,
  dateLocale,
  greetingLabel,
  headerTitle,
  appLanguage,
  onLogout,
  setActiveTab,
  activeDevice,
  devices = [],
  espStats,
  isScanningDevices,
  onOpenDeviceSwitcher
}) {
  const lang = appLanguage || 'ms';
  const copy = {
    ms: {
      scanning: 'Mengimbas...',
      scanAc: 'Imbas AC',
      switcherTitle: 'Tukar atau imbas unit Aircond Azan',
      logout: 'Log keluar',
      goHome: 'Pergi ke waktu solat'
    },
    en: {
      scanning: 'Scanning...',
      scanAc: 'Scan AC',
      switcherTitle: 'Switch or scan Aircond Azan units',
      logout: 'Logout',
      goHome: 'Go to prayer times'
    },
    id: {
      scanning: 'Memindai...',
      scanAc: 'Pindai AC',
      switcherTitle: 'Ganti atau pindai unit Aircond Azan',
      logout: 'Keluar',
      goHome: 'Ke jadwal sholat'
    }
  }[lang] || {
    scanning: 'Mengimbas...',
    scanAc: 'Imbas AC',
    switcherTitle: 'Tukar atau imbas unit Aircond Azan',
    logout: 'Log keluar',
    goHome: 'Pergi ke waktu solat'
  };

  const isOnline = espStats?.status === 'Online' || activeDevice?.online;
  const unitLabel = isScanningDevices
    ? copy.scanning
    : (activeDevice?.name || copy.scanAc);

  return (
    <div className="bg-[linear-gradient(145deg,#0d4038_0%,#176c59_65%,#31816a_100%)] text-white pt-7 pb-14 px-6 relative rounded-b-[2rem] shadow-lg">
      <div className="flex justify-between items-center mb-4 gap-2">
        <div
          onClick={() => setActiveTab('sync')}
          className="flex items-center gap-1.5 bg-emerald-950/40 hover:bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-600/40 cursor-pointer transition min-w-0"
        >
          <MapPin className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          <span className="text-xs font-semibold text-emerald-100 truncate">
            {activeZoneObj.negeri}, {countryLabelMap[activeZoneObj.country] || activeZoneObj.country}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenDeviceSwitcher}
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1.5 border transition max-w-[148px] ${
              isOnline
                ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200 hover:bg-emerald-950/80'
                : 'bg-emerald-950/50 border-amber-300/60 text-amber-100 hover:bg-emerald-950/70'
            }`}
            title={copy.switcherTitle}
          >
            <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              isScanningDevices
                ? 'bg-amber-300 animate-ping'
                : isOnline
                  ? 'bg-emerald-400 animate-pulse'
                  : 'bg-rose-400'
            }`} />
            <span className="truncate">{unitLabel}</span>
            {devices.length > 1 && (
              <span className="text-[9px] bg-emerald-500/30 text-emerald-100 px-1 rounded-full shrink-0">
                {devices.length}
              </span>
            )}
            <ChevronDown className="w-3 h-3 shrink-0 opacity-80" />
          </button>

          <button
            onClick={onLogout}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-emerald-400/60 bg-emerald-950/40 text-emerald-100 transition hover:bg-rose-500/80 hover:text-white shrink-0"
            aria-label={copy.logout}
            title={copy.logout}
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex justify-between items-end gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-200">
            <span className="h-px w-5 bg-amber-300/80" />
            {greetingLabel}
          </div>
          <button
            onClick={() => setActiveTab('utama')}
            className="display-serif block text-left text-[1.45rem] sm:text-[1.65rem] font-bold leading-tight tracking-tight text-white transition hover:text-amber-100"
            aria-label={copy.goHome}
          >
            {headerTitle}
          </button>
          <div className="text-[11px] text-emerald-200/80 mt-1 font-medium">
            {currentTime.toLocaleDateString(dateLocale, { day: 'numeric', month: 'long', year: 'numeric' })}{', '}
            {currentTime.toLocaleDateString(dateLocale, { weekday: 'long' })}
          </div>
          
          <div className="text-[11px] text-emerald-200/80 mt-0.5 font-medium">
            {currentTime.toLocaleDateString(`${dateLocale}-u-ca-islamic`, { day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
        </div>
        
        <div className="w-11 h-11 shrink-0 rounded-2xl bg-emerald-700/80 border border-emerald-400/30 flex items-center justify-center shadow-inner">
          <Wind className="w-6 h-6 text-emerald-200 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
