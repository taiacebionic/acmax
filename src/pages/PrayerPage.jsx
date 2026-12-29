import React from 'react';
import { Clock, ArrowLeft } from 'lucide-react';

export default function PrayerPage({
  prayerTimes,
  displayFormattedTime,
  activeZoneObj,
  showImsak = true,
  showSyuruk = true,
  appLanguage,
  setActiveTab
}) {
  const lang = appLanguage || 'ms';
  const text = {
    en: {
      title: 'Prayer Time Schedule',
      imsak: 'Imsak',
      subuh: 'Fajr',
      syuruk: 'Sunrise',
      zohor: 'Dhuhr',
      asar: 'Asr',
      maghrib: 'Maghrib',
      isyak: 'Isha',
      desc: {
        imsak: 'Sahur stop time',
        subuh: 'Fajr time',
        syuruk: 'Sunrise',
        zohor: 'Sun transit',
        asar: 'Shadow exceeds object',
        maghrib: 'Sunset',
        isyak: 'Night begins'
      }
    },
    ms: {
      title: 'Jadual Waktu Solat',
      imsak: 'Imsak',
      subuh: 'Subuh',
      syuruk: 'Syuruk',
      zohor: 'Zohor',
      asar: 'Asar',
      maghrib: 'Maghrib',
      isyak: 'Isyak',
      desc: {
        imsak: 'Waktu berhenti sahur',
        subuh: 'Fajar Sadiq',
        syuruk: 'Terbit Matahari',
        zohor: 'Gelincir Matahari',
        asar: 'Bayang melebihi objek',
        maghrib: 'Terbenam Matahari',
        isyak: 'Hilang mega merah'
      }
    },
    id: {
      title: 'Jadwal Waktu Sholat',
      imsak: 'Imsak',
      subuh: 'Subuh',
      syuruk: 'Syuruq / Terbit',
      zohor: 'Dzuhur',
      asar: 'Ashar',
      maghrib: 'Maghrib',
      isyak: 'Isya',
      desc: {
        imsak: 'Batas akhir waktu sahur',
        subuh: 'Terbit fajar shadiq',
        syuruk: 'Matahari terbit',
        zohor: 'Matahari tergelincir',
        asar: 'Bayangan melebihi benda',
        maghrib: 'Matahari terbenam',
        isyak: 'Hilangnya cahaya merah senja'
      }
    }
  }[lang] || {
    title: 'Jadual Waktu Solat',
    imsak: 'Imsak',
    subuh: 'Subuh',
    syuruk: 'Syuruk',
    zohor: 'Zohor',
    asar: 'Asar',
    maghrib: 'Maghrib',
    isyak: 'Isyak',
    desc: {
      imsak: 'Waktu berhenti sahur',
      subuh: 'Fajar Sadiq',
      syuruk: 'Terbit Matahari',
      zohor: 'Gelincir Matahari',
      asar: 'Bayang melebihi objek',
      maghrib: 'Terbenam Matahari',
      isyak: 'Hilang mega merah'
    }
  };

  const rows = [
    showImsak ? { name: text.imsak, time: prayerTimes?.imsak ? prayerTimes.imsak.substring(0, 5) : '05:40', desc: text.desc.imsak } : null,
    { name: text.subuh, time: prayerTimes?.fajr ? prayerTimes.fajr.substring(0, 5) : '05:50', desc: text.desc.subuh, active: displayFormattedTime.key === 'SUBUH' },
    showSyuruk ? { name: text.syuruk, time: prayerTimes?.syuruk ? prayerTimes.syuruk.substring(0, 5) : '07:05', desc: text.desc.syuruk } : null,
    { name: text.zohor, time: prayerTimes?.dhuhr ? prayerTimes.dhuhr.substring(0, 5) : '13:15', desc: text.desc.zohor, active: displayFormattedTime.key === 'ZOHOR' },
    { name: text.asar, time: prayerTimes?.asr ? prayerTimes.asr.substring(0, 5) : '16:24', desc: text.desc.asar, active: displayFormattedTime.key === 'ASAR' },
    { name: text.maghrib, time: prayerTimes?.maghrib ? prayerTimes.maghrib.substring(0, 5) : '19:19', desc: text.desc.maghrib, active: displayFormattedTime.key === 'MAGHRIB' },
    { name: text.isyak, time: prayerTimes?.isha ? prayerTimes.isha.substring(0, 5) : '20:28', desc: text.desc.isyak, active: displayFormattedTime.key === 'ISYAK' }
  ].filter(Boolean);

  return (
    <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xl space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('utama')}
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-600" /> {text.title}
          </h2>
        </div>
        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
          {activeZoneObj.code}
        </span>
      </div>

      <div className="space-y-2">
        {rows.map((item, idx) => (
          <div key={idx} className={`p-3 rounded-2xl flex items-center justify-between border transition ${
            item.active ? 'bg-emerald-50/80 border-emerald-400 text-emerald-950 font-bold' : 'border-slate-100 text-slate-700 hover:border-slate-200'
          }`}>
            <div>
              <div className="text-xs font-bold">{item.name}</div>
              <div className="text-[10px] text-slate-400">{item.desc}</div>
            </div>
            <span className="font-mono text-sm font-bold text-emerald-700">{item.time}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
