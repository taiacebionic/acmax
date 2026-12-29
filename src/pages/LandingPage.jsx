import React from 'react';
import { ArrowRight, Compass, LogIn, MoonStar } from 'lucide-react';

export default function LandingPage({ onLogin, onRegister, appLanguage }) {
  const lang = appLanguage || 'ms';
  const text = {
    en: {
      tagline: 'Since prayer matters',
      rhythm: 'Your daily rhythm',
      title: 'A quieter way to keep time.',
      description: 'Prayer schedules, daily reminders, and your connected azan display in one calm space.',
      note: 'Made for home, mosque, and the moments between.',
      login: 'Login',
      register: 'Create account'
    },
    ms: {
      tagline: 'Kerana solat itu penting',
      rhythm: 'Rentak harian anda',
      title: 'Cara tenang mengatur waktu.',
      description: 'Jadual solat, peringatan harian dan paparan azan anda dalam satu ruang yang tenang.',
      note: 'Untuk rumah, masjid dan setiap waktu di antaranya.',
      login: 'Log masuk',
      register: 'Cipta akaun'
    },
    id: {
      tagline: 'Karena sholat itu utama',
      rhythm: 'Ritme harian Anda',
      title: 'Cara tenang menjaga waktu.',
      description: 'Jadwal sholat, pengingat harian, dan layar adzan terhubung Anda dalam satu ruang yang tenang.',
      note: 'Dirancang untuk rumah, masjid, dan setiap momen di antaranya.',
      login: 'Masuk',
      register: 'Buat akun'
    }
  }[lang] || {
    tagline: 'Kerana solat itu penting',
    rhythm: 'Rentak harian anda',
    title: 'Cara tenang mengatur waktu.',
    description: 'Jadual solat, peringatan harian dan paparan azan anda dalam satu ruang yang tenang.',
    note: 'Untuk rumah, masjid dan setiap waktu di antaranya.',
    login: 'Log masuk',
    register: 'Cipta akaun'
  };

  return (
    <div className="landing-shell min-h-screen overflow-hidden px-5 py-8 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col justify-between">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-amber-300/50 bg-amber-300/10">
              <MoonStar className="h-5 w-5 text-amber-200" />
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.32em] text-emerald-200">HPem</div>
              <div className="text-base font-bold tracking-tight">Azan App</div>
            </div>
          </div>
          <div className="text-right text-[10px] uppercase tracking-[0.18em] text-emerald-200/70">{text.tagline}</div>
        </div>

        <div className="py-12">
          <div className="mb-5 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-200">
            <span className="h-px w-8 bg-amber-300" />
            {text.rhythm}
          </div>
          <h1 className="display-serif text-5xl leading-[0.98] text-emerald-50">{text.title}</h1>
          <p className="mt-5 max-w-sm text-sm leading-6 text-emerald-100/75">
            {text.description}
          </p>

          <div className="mt-8 flex items-center gap-3 text-xs text-emerald-100/70">
            <Compass className="h-4 w-4 text-amber-200" />
            <span>{text.note}</span>
          </div>
        </div>

        <div className="border-t border-white/15 pt-5">
          <div className="flex gap-3">
            <button
              onClick={onLogin}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-300 px-4 py-3 text-sm font-bold text-emerald-950 shadow-lg shadow-black/10 transition hover:bg-amber-200"
            >
              <LogIn className="h-4 w-4" />
              {text.login}
            </button>

            <button
              onClick={onRegister}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-4 py-3 text-sm font-bold text-white transition hover:bg-white/10"
            >
              {text.register}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
