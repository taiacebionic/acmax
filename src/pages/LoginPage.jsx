import React from 'react';
import { ArrowLeft, LogIn } from 'lucide-react';

export default function LoginPage({ form, setForm, onSubmit, onBack, error, appLanguage }) {
  const lang = appLanguage || 'ms';
  const text = {
    en: {
      title: 'Login', back: 'Back', email: 'Email', password: 'Password',
      emailPlaceholder: 'you@example.com', passwordPlaceholder: 'Enter your password',
      submit: 'Sign in'
    },
    ms: {
      title: 'Log Masuk', back: 'Kembali', email: 'E-mel', password: 'Kata laluan',
      emailPlaceholder: 'anda@contoh.com', passwordPlaceholder: 'Masukkan kata laluan',
      submit: 'Log masuk'
    },
    id: {
      title: 'Masuk', back: 'Kembali', email: 'Email', password: 'Kata sandi',
      emailPlaceholder: 'anda@contoh.com', passwordPlaceholder: 'Masukkan kata sandi',
      submit: 'Masuk'
    }
  }[lang] || {
    title: 'Log Masuk', back: 'Kembali', email: 'E-mel', password: 'Kata laluan',
    emailPlaceholder: 'anda@contoh.com', passwordPlaceholder: 'Masukkan kata laluan',
    submit: 'Log masuk'
  };

  return (
    <div className="min-h-screen bg-slate-100 px-5 py-8">
      <div className="mx-auto max-w-md rounded-[30px] bg-white p-5 shadow-xl">
        <div className="mb-6 flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition hover:bg-slate-200"
            aria-label={text.back}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h2 className="text-lg font-black text-slate-800">{text.title}</h2>
        </div>

        <div className="space-y-4">
          <label className="block space-y-2">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">{text.email}</span>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder={text.emailPlaceholder}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:bg-white"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">{text.password}</span>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder={text.passwordPlaceholder}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:bg-white"
            />
          </label>

          {error && <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div>}

          <button
            onClick={onSubmit}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-emerald-700"
          >
            <LogIn className="h-4 w-4" />
            {text.submit}
          </button>
        </div>
      </div>
    </div>
  );
}
