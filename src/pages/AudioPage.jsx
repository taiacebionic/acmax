import React, { useEffect, useRef } from 'react';
import { Volume2, VolumeX, Play, Square, Check, ArrowLeft } from 'lucide-react';

export default function AudioPage({
  MODES,
  AZAN_VOICES,
  activeMode,
  setActiveMode,
  selectedAzanVoice,
  setSelectedAzanVoice,
  selectedHadith,
  volume,
  setVolume,
  handleAudioTrigger,
  handleVolumeCommit,
  appLanguage,
  setActiveTab
}) {
  const lang = appLanguage || 'ms';
  const lastNonZeroVolRef = useRef(volume > 0 ? volume : 70);

  useEffect(() => {
    if (volume > 0) {
      lastNonZeroVolRef.current = volume;
    }
  }, [volume]);

  const text = {
    en: {
      title: 'Audio',
      modes: 'ALERT MODE',
      muazzin: 'MUAZZIN VOICE',
      test: 'Test Play',
      stop: 'Stop'
    },
    ms: {
      title: 'Bunyi & Azan',
      modes: 'MOD PERINGATAN',
      muazzin: 'SUARA MUAZZIN',
      test: 'Uji Bunyi',
      stop: 'Henti'
    },
    id: {
      title: 'Suara & Adzan',
      modes: 'MODE PENGINGAT',
      muazzin: 'SUARA MUADZIN',
      test: 'Uji Suara',
      stop: 'Berhenti'
    }
  }[lang] || {
    title: 'Bunyi & Azan',
    modes: 'MOD PERINGATAN',
    muazzin: 'SUARA MUAZZIN',
    test: 'Uji Bunyi',
    stop: 'Henti'
  };

  const clampedVol = Math.max(0, Math.min(100, Number(volume) || 0));

  const getTrackForMode = (modeId) => {
    if (modeId === 1) return selectedAzanVoice;
    if (modeId === 2) return 5;
    if (modeId === 3) return 0;
    if (modeId === 4) return 6;
    if (modeId === 5) return 11;
    if (modeId === 6) return selectedHadith;
    return 1;
  };

  const handleToggleMute = () => {
    const nextVol = clampedVol === 0 ? (lastNonZeroVolRef.current || 70) : 0;
    setVolume(nextVol);
    handleVolumeCommit?.(nextVol);
  };

  return (
    <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xl space-y-5">
      {/* Header Ringkas */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('utama')}
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition shrink-0"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h2 className="text-base font-bold text-[#173b36]">{text.title}</h2>
        </div>
        <span className="text-xs font-mono font-bold text-[#059669] bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/70">
          {clampedVol}%
        </span>
      </div>

      {/* Slider Volume Minimalis Tanpa Outline (Tema Hijau Zamrud) */}
      <div className="py-1">
        <div className="relative flex items-center select-none">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={clampedVol === 0 ? 'Unmute' : 'Mute'}
            className={`relative z-20 w-12 h-12 rounded-full flex items-center justify-center shrink-0 transition active:scale-95 ${
              clampedVol === 0
                ? 'bg-slate-200 text-slate-500 shadow-sm'
                : 'bg-[#059669] text-white shadow-md shadow-emerald-600/30 hover:bg-[#047857]'
            }`}
          >
            {clampedVol === 0 ? (
              <VolumeX className="w-5 h-5" />
            ) : (
              <Volume2 className="w-5 h-5" />
            )}
          </button>

          <div className="relative -ml-3.5 flex-1 h-9 rounded-full bg-emerald-50 flex items-center pl-6 pr-4">
            <div className="relative w-full h-full flex items-center">
              <div className="w-full h-1.5 rounded-full bg-emerald-200/80 overflow-hidden">
                <div
                  className="h-full bg-[#059669] rounded-full"
                  style={{ width: `${clampedVol}%` }}
                />
              </div>

              <div
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white shadow-md shadow-emerald-900/20 flex items-center justify-center"
                style={{ left: `${clampedVol}%` }}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#059669]" />
              </div>

              <input
                type="range"
                min="0"
                max="100"
                value={clampedVol}
                onChange={(e) => setVolume(Number(e.target.value))}
                onMouseUp={(e) => handleVolumeCommit?.(Number(e.target.value))}
                onTouchEnd={(e) => handleVolumeCommit?.(Number(e.target.value))}
                onPointerUp={(e) => handleVolumeCommit?.(Number(e.target.value))}
                aria-label="Volume"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Pilihan 6 Mod Peringatan Solat */}
      <div className="space-y-2">
        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{text.modes}</div>
        {MODES.map((m) => {
          const isSelected = activeMode === m.id;
          return (
            <div
              key={m.id}
              onClick={() => {
                setActiveMode(m.id);
                handleAudioTrigger(getTrackForMode(m.id));
              }}
              className={`px-3.5 py-3 rounded-2xl border cursor-pointer flex items-center justify-between transition ${
                isSelected
                  ? 'bg-emerald-50/80 border-[#059669] text-[#0d4038]'
                  : 'bg-white border-slate-100 text-slate-700 hover:border-slate-200'
              }`}
            >
              <div>
                <div className="text-xs font-bold">{m.name}</div>
                <div className="text-[11px] text-slate-400 font-normal">{m.desc}</div>
              </div>
              <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                isSelected ? 'border-[#059669] bg-[#059669] text-white' : 'border-slate-300'
              }`}>
                {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
              </div>
            </div>
          );
        })}
      </div>

      {/* Pilihan 4 Suara Muazzin */}
      {activeMode === 1 && (
        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{text.muazzin}</div>
          <div className="grid grid-cols-2 gap-2">
            {AZAN_VOICES.map((v) => (
              <button
                key={v.id}
                onClick={() => { setSelectedAzanVoice(v.id); handleAudioTrigger(v.id); }}
                className={`p-2.5 rounded-xl text-left text-[11px] border transition ${
                  selectedAzanVoice === v.id
                    ? 'bg-[#059669] text-white font-bold border-[#059669] shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300'
                }`}
              >
                {v.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Butang Uji & Henti */}
      <div className="flex gap-2 pt-1">
        <button
          onClick={() => handleAudioTrigger(getTrackForMode(activeMode))}
          className="flex-1 py-3 bg-[#059669] hover:bg-[#047857] text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition"
        >
          <Play className="w-4 h-4 fill-white" /> {text.test}
        </button>
        <button
          onClick={() => handleAudioTrigger(999)}
          className="px-5 py-3 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
        >
          <Square className="w-3.5 h-3.5 fill-rose-600" /> {text.stop}
        </button>
      </div>
    </div>
  );
}
