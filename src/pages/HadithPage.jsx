import React from 'react';
import { BookOpen, Play, ArrowLeft } from 'lucide-react';

export default function HadithPage({ HADITHS, selectedHadith, setSelectedHadith, handleAudioTrigger, appLanguage, setActiveTab }) {
  const lang = appLanguage || 'ms';
  const text = {
    en: {
      title: 'Prayer Hadith Selection',
      subtitle: 'Arabic matan reminder and official translation.'
    },
    ms: {
      title: 'Hadis Pilihan Solat',
      subtitle: 'Peringatan matan Arab dan terjemahan rasmi.'
    },
    id: {
      title: 'Hadits Pilihan Sholat',
      subtitle: 'Pengingat teks Arab dan terjemahan resmi.'
    }
  }[lang] || {
    title: 'Hadis Pilihan Solat',
    subtitle: 'Peringatan matan Arab dan terjemahan rasmi.'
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
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-600" /> {text.title}
          </h2>
        </div>
        <div />
      </div>

      <div className="space-y-3">
        {HADITHS.map((h) => (
          <div
            key={h.id}
            onClick={() => { setSelectedHadith(h.id); handleAudioTrigger(h.id); }}
            className={`p-4 rounded-2xl border cursor-pointer space-y-2 transition ${
              selectedHadith === h.id ? 'bg-emerald-50/80 border-emerald-400 text-emerald-950' : 'border-slate-100 text-slate-700 hover:border-slate-200'
            }`}
          >
            <div className="flex justify-between items-center">
              <div className="text-xs font-bold text-emerald-900">{h.title}</div>
              <button
                onClick={(e) => { e.stopPropagation(); handleAudioTrigger(h.id); }}
                className="p-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-xl"
              >
                <Play className="w-3 h-3 fill-emerald-800" />
              </button>
            </div>
            <div className="font-serif text-right text-base text-slate-800 font-bold leading-relaxed pt-1" dir="rtl">
              {h.arab}
            </div>
            <div className="text-[11px] text-slate-600 italic">
              "{h.desc}"
            </div>
            <div className="text-[10px] text-emerald-700 font-bold">
              {h.perawi}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
