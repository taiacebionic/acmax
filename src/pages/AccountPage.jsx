import React from 'react';
import { ArrowLeft, LogOut, User, Mail, ShieldCheck } from 'lucide-react';

export default function AccountPage({ user, onBack, onLogout, onSaveName, appLanguage }) {
  const [name, setName] = React.useState(user?.name || 'User');
  const lang = appLanguage || 'ms';
  const text = {
    en: {
      title: 'Account', back: 'Back', name: 'Name', protectedProfile: 'Protected profile',
      save: 'Save changes', logout: 'Logout'
    },
    ms: {
      title: 'Akaun', back: 'Kembali', name: 'Nama', protectedProfile: 'Profil dilindungi',
      save: 'Simpan perubahan', logout: 'Log keluar'
    },
    id: {
      title: 'Akun', back: 'Kembali', name: 'Nama', protectedProfile: 'Profil terlindungi',
      save: 'Simpan perubahan', logout: 'Keluar'
    }
  }[lang] || {
    title: 'Akaun', back: 'Kembali', name: 'Nama', protectedProfile: 'Profil dilindungi',
    save: 'Simpan perubahan', logout: 'Log keluar'
  };

  const handleSave = () => {
    onSaveName(name);
  };

  return (
    <div className="min-h-screen bg-slate-100 px-5 py-8">
      <div className="mx-auto max-w-md rounded-[30px] bg-white p-5 shadow-xl">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition hover:bg-slate-200"
              aria-label={text.back}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <h2 className="text-lg font-black text-slate-800">{text.title}</h2>
          </div>
        </div>

        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md">
            <User className="h-7 w-7" />
          </div>

          <div className="space-y-4">
            <label className="block space-y-2">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500">{text.name}</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-500"
              />
            </label>

            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-sm text-slate-700">
              <Mail className="h-4 w-4 text-slate-400" />
              <span>{user?.email || 'user@example.com'}</span>
            </div>

            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-sm text-slate-700">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>{text.protectedProfile}</span>
            </div>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          <button
            onClick={handleSave}
            className="w-full rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-emerald-700"
          >
            {text.save}
          </button>

          <button
            onClick={onLogout}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700 transition hover:bg-rose-100"
          >
            <LogOut className="h-4 w-4" />
            {text.logout}
          </button>
        </div>
      </div>
    </div>
  );
}
