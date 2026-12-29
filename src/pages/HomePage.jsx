import React from 'react';
import {
  Clock,
  Calendar as CalendarIcon,
  RefreshCw,
  Volume2,
  BookOpen,
  Sliders,
  Sun,
  Wind,
  Tv,
  Check,
  Sparkles,
  ChevronDown,
  MapPin,
  ArrowUp,
  ArrowDown,
  MoonStar,
  SunMedium
} from 'lucide-react';

export default function HomePage({
  activeZoneObj,
  espStats,
  currentTime,
  displayFormattedTime,
  prayerTimes,
  setActiveTab,
  displayMode,
  displayPreMinutes,
  applyDisplayModeDirect,
  isDisplayHardwareActive,
  showImsak = true,
  showSyuruk = true,
  appLanguage
}) {
  const lang = appLanguage || 'ms';
  const text = {
    en: {
      nextPrayer: 'NEXT PRAYER',
      prayerSchedule: 'Prayer Schedule',
      takwim: 'Calendar',
      sync: 'Sync',
      audio: 'Audio & Azan',
      hadith: 'Daily Hadith',
      displayControl: 'LED Display Control',
      on: 'Status: ON',
      off: 'Status: OFF',
      always: 'Always ON',
      hours24: '24 Hours',
      smart: 'Smart Mode',
      offDisplay: 'Turn Off',
      alwaysOff: 'Always Off',
      minutesBefore: 'm before',
      beforeAzan: 'Display duration before prayer:',
      minutesUnit: 'Minutes',
      labelImsak: 'Imsak',
      labelSyuruk: 'Sunrise',
      labelSubuh: 'Subuh',
      labelZohor: 'Zohor',
      labelAsar: 'Asar',
      labelMaghrib: 'Maghrib',
      labelIsyak: 'Isyak'
    },
    ms: {
      nextPrayer: 'SOLAT SETERUSNYA',
      prayerSchedule: 'Jadual Solat',
      takwim: 'Takwim',
      sync: 'Sync',
      audio: 'Audio & Azan',
      hadith: 'Hadis Harian',
      displayControl: 'Kawalan Paparan LED',
      on: 'Status: ON',
      off: 'Status: OFF',
      always: 'Always ON',
      hours24: '24 Jam',
      smart: 'Mod Pintar',
      offDisplay: 'Padam (OFF)',
      alwaysOff: 'Sentiasa Tutup',
      minutesBefore: 'm sblm',
      beforeAzan: 'Tempoh Nyala Sebelum Azan:',
      minutesUnit: 'Minit',
      labelImsak: 'Imsak',
      labelSyuruk: 'Syuruk',
      labelSubuh: 'Subuh',
      labelZohor: 'Zohor',
      labelAsar: 'Asar',
      labelMaghrib: 'Maghrib',
      labelIsyak: 'Isyak'
    },
    id: {
      nextPrayer: 'SHOLAT BERIKUTNYA',
      prayerSchedule: 'Jadwal Sholat',
      takwim: 'Kalender',
      sync: 'Sinkron',
      audio: 'Audio & Adzan',
      hadith: 'Hadits Harian',
      displayControl: 'Kontrol Layar LED',
      on: 'Status: ON',
      off: 'Status: OFF',
      always: 'Selalu Nyala',
      hours24: '24 Jam',
      smart: 'Mode Pintar',
      offDisplay: 'Matikan (OFF)',
      alwaysOff: 'Selalu Mati',
      minutesBefore: 'm sblm',
      beforeAzan: 'Durasi Nyala Sebelum Adzan:',
      minutesUnit: 'Menit',
      labelImsak: 'Imsak',
      labelSyuruk: 'Terbit',
      labelSubuh: 'Subuh',
      labelZohor: 'Dzuhur',
      labelAsar: 'Ashar',
      labelMaghrib: 'Maghrib',
      labelIsyak: 'Isya'
    }
  }[lang] || {
    nextPrayer: 'SOLAT SETERUSNYA',
    prayerSchedule: 'Jadual Solat',
    takwim: 'Takwim',
    sync: 'Sync',
    audio: 'Audio & Azan',
    hadith: 'Hadis Harian',
    displayControl: 'Kawalan Paparan LED',
    on: 'Status: ON',
    off: 'Status: OFF',
    always: 'Always ON',
    hours24: '24 Jam',
    smart: 'Mod Pintar',
    offDisplay: 'Padam (OFF)',
    alwaysOff: 'Sentiasa Tutup',
    minutesBefore: 'm sblm',
    beforeAzan: 'Tempoh Nyala Sebelum Azan:',
    minutesUnit: 'Minit',
    labelImsak: 'Imsak',
    labelSyuruk: 'Syuruk',
    labelSubuh: 'Subuh',
    labelZohor: 'Zohor',
    labelAsar: 'Asar',
    labelMaghrib: 'Maghrib',
    labelIsyak: 'Isyak'
  };

  return (
    <div className="space-y-4">
      <div className="rounded-[28px] bg-[#173b36] p-5 text-white shadow-xl shadow-[#173b36]/20 flex justify-between items-center">
        <div>
          <div className="text-[10px] font-bold text-amber-200 tracking-[0.18em]">{text.nextPrayer}</div>
          <div className="display-serif text-3xl font-bold text-white mt-1">{displayFormattedTime.name}</div>
          <div className="text-3xl font-black text-white font-mono tracking-tight mt-0.5">{displayFormattedTime.time}</div>
          <div className="flex items-center gap-1.5 text-xs text-emerald-100 font-semibold mt-2">
            <Clock className="w-3.5 h-3.5" /> {displayFormattedTime.diff}
          </div>
        </div>

        <div className="relative flex items-center justify-center p-2">
          <div className="w-20 h-20 rounded-full border border-amber-200/30 bg-white/5 flex items-center justify-center shadow-inner">
            <Sun className="w-8 h-8 text-amber-300 animate-spin-slow" />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="grid grid-cols-5 gap-1.5 bg-white/75 p-2.5 rounded-2xl border border-[#d9e1dc] shadow-sm text-center">
          {[
            { name: text.labelSubuh, time: prayerTimes?.fajr ? prayerTimes.fajr.substring(0, 5) : '05:50', active: displayFormattedTime.key === 'SUBUH' },
            { name: text.labelZohor, time: prayerTimes?.dhuhr ? prayerTimes.dhuhr.substring(0, 5) : '13:15', active: displayFormattedTime.key === 'ZOHOR' },
            { name: text.labelAsar, time: prayerTimes?.asr ? prayerTimes.asr.substring(0, 5) : '16:24', active: displayFormattedTime.key === 'ASAR' },
            { name: text.labelMaghrib, time: prayerTimes?.maghrib ? prayerTimes.maghrib.substring(0, 5) : '19:19', active: displayFormattedTime.key === 'MAGHRIB' },
            { name: text.labelIsyak, time: prayerTimes?.isha ? prayerTimes.isha.substring(0, 5) : '20:28', active: displayFormattedTime.key === 'ISYAK' }
          ].map((p, idx) => (
            <div key={idx} className={`py-2 px-1 rounded-xl transition ${
              p.active ? 'bg-emerald-50 text-emerald-900 font-bold border border-emerald-200 shadow-sm' : 'text-slate-600'
            }`}>
              <div className="text-[10px] text-slate-400 font-medium uppercase">{p.name}</div>
              <div className="text-xs font-mono font-bold mt-0.5">{p.time}</div>
            </div>
          ))}
        </div>

        {(showImsak || showSyuruk) && (
          <div className={`grid gap-2 ${showImsak && showSyuruk ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {showImsak && (
              <div className="bg-white/80 px-3.5 py-2 rounded-xl border border-[#d9e1dc] flex items-center justify-between text-xs shadow-xs">
                <span className="text-[11px] font-bold text-slate-500 uppercase">{text.labelImsak}</span>
                <span className="font-mono font-bold text-[#173b36]">{prayerTimes?.imsak ? prayerTimes.imsak.substring(0, 5) : '05:40'}</span>
              </div>
            )}
            {showSyuruk && (
              <div className="bg-white/80 px-3.5 py-2 rounded-xl border border-[#d9e1dc] flex items-center justify-between text-xs shadow-xs">
                <span className="text-[11px] font-bold text-slate-500 uppercase">{text.labelSyuruk}</span>
                <span className="font-mono font-bold text-[#173b36]">{prayerTimes?.syuruk ? prayerTimes.syuruk.substring(0, 5) : '07:05'}</span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <button onClick={() => setActiveTab('audio')} className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm hover:border-emerald-300 flex flex-col items-center justify-center gap-2 group transition">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition">
            <Volume2 className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold text-slate-700">{text.audio}</span>
        </button>

        <button onClick={() => setActiveTab('hadis')} className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm hover:border-emerald-300 flex flex-col items-center justify-center gap-2 group transition">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition">
            <BookOpen className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold text-slate-700">{text.hadith}</span>
        </button>

        <button onClick={() => setActiveTab('sync')} className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm hover:border-emerald-300 flex flex-col items-center justify-center gap-2 group transition">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition">
            <RefreshCw className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold text-slate-700">{text.sync}</span>
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tv className="w-4 h-4 text-emerald-600" />
            <span className="text-xs font-bold text-slate-800">{text.displayControl}</span>
          </div>
          <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
            isDisplayHardwareActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-600 border-rose-200'
          }`}>
            {isDisplayHardwareActive ? text.on : text.off}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <button
            onClick={() => applyDisplayModeDirect(1)}
            className={`py-2.5 rounded-xl text-[11px] font-bold border transition flex flex-col items-center justify-center gap-0.5 ${
              displayMode === 1 ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <span>{text.always}</span>
            <span className="text-[9px] font-normal opacity-80">{text.hours24}</span>
          </button>

          <button
            onClick={() => applyDisplayModeDirect(2)}
            className={`py-2.5 rounded-xl text-[11px] font-bold border transition flex flex-col items-center justify-center gap-0.5 ${
              displayMode === 2 ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <span>{text.smart}</span>
            <span className="text-[9px] font-normal opacity-80">{displayPreMinutes}{text.minutesBefore}</span>
          </button>

          <button
            onClick={() => applyDisplayModeDirect(0)}
            className={`py-2.5 rounded-xl text-[11px] font-bold border transition flex flex-col items-center justify-center gap-0.5 ${
              displayMode === 0 ? 'bg-rose-600 text-white border-rose-600 shadow-sm' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <span>{text.offDisplay}</span>
            <span className="text-[9px] font-normal opacity-80">{text.alwaysOff}</span>
          </button>
        </div>

        {displayMode === 2 && (
          <div className="pt-1 flex items-center justify-between text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <span className="text-[11px] font-bold text-slate-600">{text.beforeAzan}</span>
            <select
              value={displayPreMinutes}
              onChange={(e) => applyDisplayModeDirect(2, Number(e.target.value))}
              className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold text-emerald-800"
            >
              <option value={5}>5 {text.minutesUnit}</option>
              <option value={10}>10 {text.minutesUnit}</option>
              <option value={15}>15 {text.minutesUnit}</option>
              <option value={20}>20 {text.minutesUnit}</option>
            </select>
          </div>
        )}
      </div>
    </div>
  );
}
