import React from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

export default function StatusBanner({ syncStatus, setSyncStatus, closeLabel }) {
  if (!syncStatus) return null;

  return (
    <div className={`p-3.5 rounded-2xl flex items-center justify-between text-xs font-medium border shadow-md ${
      syncStatus.type === 'success' ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-rose-50 border-rose-300 text-rose-900'
    }`}>
      <div className="flex items-center gap-2">
        {syncStatus.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />}
        <span>{syncStatus.msg}</span>
      </div>
      <button onClick={() => setSyncStatus(null)} className="text-[11px] text-slate-400 hover:text-slate-700 font-bold pl-2">{closeLabel}</button>
    </div>
  );
}
