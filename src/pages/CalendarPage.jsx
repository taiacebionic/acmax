import React, { useEffect, useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ArrowLeft, ChevronLeft, ChevronRight, Clock } from 'lucide-react';

const EN_MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const ID_MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const SHORT_MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SHORT_MONTHS_MS = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
const SHORT_MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const WEEKDAYS_EN = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const WEEKDAYS_MS = ['Is', 'Se', 'Ra', 'Kh', 'Ju', 'Sa', 'Ah'];
const WEEKDAYS_ID = ['Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb', 'Mg'];

export default function CalendarPage({
  yearlyPrayerData,
  selectedMonthView,
  setSelectedMonthView,
  isLoadingYearly,
  MONTH_NAMES,
  showImsak = true,
  showSyuruk = true,
  appLanguage,
  setActiveTab
}) {
  const lang = appLanguage || 'ms';
  const today = useMemo(() => new Date(), []);
  const currentYear = today.getFullYear();

  const [selectedDay, setSelectedDay] = useState(() => {
    return selectedMonthView === today.getMonth() ? today.getDate() : 1;
  });

  const daysInMonth = useMemo(() => {
    return new Date(currentYear, selectedMonthView + 1, 0).getDate();
  }, [currentYear, selectedMonthView]);

  // Pastikan tarikh yang dipilih sentiasa sah apabila pengguna tukar bulan
  useEffect(() => {
    if (selectedMonthView === today.getMonth()) {
      setSelectedDay(today.getDate());
    } else {
      setSelectedDay((prev) => Math.min(prev, daysInMonth));
    }
  }, [selectedMonthView, daysInMonth, today]);

  // Minggu bermula hari Isnin (Mo = 0 .. Su = 6) mengikut konsep rujukan
  const leadingEmptyDays = useMemo(() => {
    const firstDayJs = new Date(currentYear, selectedMonthView, 1).getDay();
    return (firstDayJs + 6) % 7;
  }, [currentYear, selectedMonthView]);

  const monthPrayerMap = useMemo(() => {
    const map = {};
    const mm = String(selectedMonthView + 1).padStart(2, '0');
    yearlyPrayerData.forEach((item) => {
      if (item.dateKey && item.dateKey.startsWith(`${mm}-`)) {
        const dayNum = parseInt(item.dateKey.split('-')[1], 10);
        if (!Number.isNaN(dayNum)) map[dayNum] = item;
      }
    });
    return map;
  }, [yearlyPrayerData, selectedMonthView]);

  const selectedPrayerRow = monthPrayerMap[selectedDay] || null;
  const selectedDateObj = useMemo(
    () => new Date(currentYear, selectedMonthView, selectedDay),
    [currentYear, selectedMonthView, selectedDay]
  );

  const monthTitle = lang === 'en'
    ? `${EN_MONTH_NAMES[selectedMonthView]} ${currentYear}`
    : lang === 'id'
      ? `${ID_MONTH_NAMES[selectedMonthView]} ${currentYear}`
      : `${MONTH_NAMES[selectedMonthView]} ${currentYear}`;
  const shortMonths = lang === 'en' ? SHORT_MONTHS_EN : lang === 'id' ? SHORT_MONTHS_ID : SHORT_MONTHS_MS;
  const weekdays = lang === 'en' ? WEEKDAYS_EN : lang === 'id' ? WEEKDAYS_ID : WEEKDAYS_MS;

  const text = {
    en: {
      title: 'Prayer Calendar',
      loading: 'Loading prayer calendar data...',
      noData: 'Prayer times for this date are not loaded yet.',
      scheduleFor: 'Prayer Times',
      imsak: 'Imsak',
      subuh: 'Subuh',
      syuruk: 'Sunrise',
      zohor: 'Zohor',
      asar: 'Asar',
      maghrib: 'Maghrib',
      isyak: 'Isyak'
    },
    ms: {
      title: 'Takwim Solat',
      loading: 'Memuat turun data takwim...',
      noData: 'Jadual solat bagi tarikh ini belum dimuatkan.',
      scheduleFor: 'Waktu Solat',
      imsak: 'Imsak',
      subuh: 'Subuh',
      syuruk: 'Syuruk',
      zohor: 'Zohor',
      asar: 'Asar',
      maghrib: 'Maghrib',
      isyak: 'Isyak'
    },
    id: {
      title: 'Kalender Sholat',
      loading: 'Memuat data jadwal sholat...',
      noData: 'Jadwal sholat untuk tanggal ini belum dimuat.',
      scheduleFor: 'Jadwal Sholat',
      imsak: 'Imsak',
      subuh: 'Subuh',
      syuruk: 'Terbit',
      zohor: 'Dzuhur',
      asar: 'Ashar',
      maghrib: 'Maghrib',
      isyak: 'Isya'
    }
  }[lang] || {
    title: 'Takwim Solat',
    loading: 'Memuat turun data takwim...',
    noData: 'Jadual solat bagi tarikh ini belum dimuatkan.',
    scheduleFor: 'Waktu Solat',
    imsak: 'Imsak',
    subuh: 'Subuh',
    syuruk: 'Syuruk',
    zohor: 'Zohor',
    asar: 'Asar',
    maghrib: 'Maghrib',
    isyak: 'Isyak'
  };

  const handlePrevMonth = () => {
    setSelectedMonthView((selectedMonthView + 11) % 12);
  };

  const handleNextMonth = () => {
    setSelectedMonthView((selectedMonthView + 1) % 12);
  };

  const dateLocale = lang === 'en' ? 'en-US' : lang === 'id' ? 'id-ID' : 'ms-MY';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('utama')}
            className="w-8 h-8 rounded-xl bg-white border border-slate-200/80 hover:bg-slate-50 text-slate-700 flex items-center justify-center shadow-xs transition"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h2 className="text-sm font-bold text-[#173b36] flex items-center gap-1.5">
            <CalendarIcon className="w-4 h-4 text-[#176c59]" /> {text.title}
          </h2>
        </div>
      </div>

      {/* Kad Kalendar Utama (Konsep Minimalis Tema Hijau) */}
      <div className="bg-white rounded-[26px] border border-slate-100 shadow-[0_14px_34px_rgba(13,64,56,0.10)] overflow-hidden">
        <div className="px-5 pt-5 pb-4 flex items-center justify-between border-b border-slate-100">
          <div className="text-lg font-bold text-[#173b36] tracking-tight">
            {monthTitle}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="w-9 h-7 rounded-lg bg-[#176c59] hover:bg-[#0d4038] active:scale-95 text-white flex items-center justify-center shadow-sm shadow-[#176c59]/30 transition"
              aria-label="Previous Month"
            >
              <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              className="w-9 h-7 rounded-lg bg-[#176c59] hover:bg-[#0d4038] active:scale-95 text-white flex items-center justify-center shadow-sm shadow-[#176c59]/30 transition"
              aria-label="Next Month"
            >
              <ChevronRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>

        <div className="px-4 py-4">
          <div className="grid grid-cols-7 mb-2.5 text-center">
            {weekdays.map((dayName) => (
              <div key={dayName} className="text-xs font-bold text-slate-800 py-1">
                {dayName}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1.5 text-center">
            {Array.from({ length: leadingEmptyDays }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-9" />
            ))}

            {Array.from({ length: daysInMonth }, (_, idx) => {
              const dayNum = idx + 1;
              const isSelected = dayNum === selectedDay;
              const isToday =
                selectedMonthView === today.getMonth() &&
                dayNum === today.getDate();

              return (
                <button
                  key={dayNum}
                  type="button"
                  onClick={() => setSelectedDay(dayNum)}
                  className="h-9 flex items-center justify-center focus:outline-none"
                >
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs transition ${
                      isSelected
                        ? 'bg-[#176c59] text-white font-bold shadow-md shadow-[#176c59]/35'
                        : isToday
                          ? 'bg-emerald-50 text-[#176c59] font-bold ring-1 ring-[#176c59]/45'
                          : 'text-slate-700 font-medium hover:bg-emerald-50/70 hover:text-[#173b36]'
                    }`}
                  >
                    {dayNum}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bar Pemilih 12 Bulan Berbentuk Titik */}
      <div className="px-1 pt-1">
        <div className="grid grid-cols-12 gap-0.5 text-center">
          {shortMonths.map((label, idx) => {
            const isActiveMonth = idx === selectedMonthView;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setSelectedMonthView(idx)}
                className="flex flex-col items-center gap-1.5 py-1 group focus:outline-none"
              >
                <span
                  className={`text-[9px] leading-none transition ${
                    isActiveMonth
                      ? 'font-bold text-[#173b36]'
                      : 'font-medium text-slate-400 group-hover:text-slate-600'
                  }`}
                >
                  {label}
                </span>
                <span
                  className={`w-3.5 h-3.5 rounded-full transition ${
                    isActiveMonth
                      ? 'bg-[#176c59] shadow-sm shadow-[#176c59]/45 scale-110'
                      : 'bg-white border border-slate-300/80 group-hover:border-[#176c59]/60'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Paparan Waktu Solat bagi Tarikh Dipilih */}
      <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#176c59] flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#173b36]">
                {selectedDateObj.toLocaleDateString(dateLocale, {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}
              </div>
              <div className="text-[10px] text-slate-400 font-medium">
                {selectedDateObj.toLocaleDateString(`${dateLocale}-u-ca-islamic`, {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}
              </div>
            </div>
          </div>
          <span className="text-[10px] font-bold text-[#176c59] bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
            {text.scheduleFor}
          </span>
        </div>

        {isLoadingYearly ? (
          <div className="py-5 text-center text-xs text-slate-400">{text.loading}</div>
        ) : !selectedPrayerRow ? (
          <div className="py-5 text-center text-xs text-slate-400">{text.noData}</div>
        ) : (
          <div className="space-y-2">
            <div className="grid grid-cols-5 gap-1.5 text-center">
              {[
                { label: text.subuh, time: selectedPrayerRow.fajr },
                { label: text.zohor, time: selectedPrayerRow.dhuhr },
                { label: text.asar, time: selectedPrayerRow.asr },
                { label: text.maghrib, time: selectedPrayerRow.maghrib },
                { label: text.isyak, time: selectedPrayerRow.isha }
              ].map((p) => (
                <div
                  key={p.label}
                  className="py-2 px-1 rounded-xl bg-emerald-50/60 border border-emerald-100/80"
                >
                  <div className="text-[9px] font-bold uppercase text-slate-500">{p.label}</div>
                  <div className="text-xs font-mono font-bold text-[#173b36] mt-0.5">{p.time}</div>
                </div>
              ))}
            </div>
            {(showImsak || showSyuruk) && (
              <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-slate-50 text-[11px] text-slate-500">
                {showImsak && <span>{text.imsak}: <strong className="font-mono text-slate-700">{selectedPrayerRow.imsak}</strong></span>}
                {showSyuruk && <span>{text.syuruk}: <strong className="font-mono text-slate-700">{selectedPrayerRow.syuruk}</strong></span>}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
