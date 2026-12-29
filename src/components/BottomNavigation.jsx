import React from 'react';
import { Home, Clock, Calendar as CalendarIcon, Volume2, Settings } from 'lucide-react';

export default function BottomNavigation({ activeTab, setActiveTab, currentLocale }) {
  const items = [
    { key: 'utama', label: currentLocale.nav.utama, icon: Home },
    { key: 'solat', label: currentLocale.nav.solat, icon: Clock },
    { key: 'takwim', label: currentLocale.nav.takwim, icon: CalendarIcon },
    { key: 'tetapan', label: currentLocale.nav.setting, icon: Settings }
  ];

  return (
    <div className="bg-[#fffdf8]/95 border-t border-[#d9e1dc] px-4 pb-[calc(0.65rem+env(safe-area-inset-bottom))] pt-2.5 flex justify-between items-center fixed bottom-0 max-w-md w-full z-50 shadow-[0_-8px_24px_rgba(23,59,54,0.08)] backdrop-blur-md">
      {items.map(({ key, label, icon: Icon }) => (
        <button
          key={key}
          onClick={() => setActiveTab(key)}
          className={`flex min-w-[48px] flex-col items-center gap-1 rounded-xl px-2 py-1 transition ${activeTab === key ? 'text-[#176c59] font-bold' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <Icon className="w-5 h-5" />
          <span className="text-[10px]">{label}</span>
        </button>
      ))}
    </div>
  );
}
