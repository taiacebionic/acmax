import React, { useState } from 'react';
import { RefreshCw, Check, Pencil, X, Wifi, WifiOff, Trash2 } from 'lucide-react';

export default function DeviceSwitcherModal({
  isOpen,
  onClose,
  devices,
  activeDeviceId,
  isScanning,
  onScanDevices,
  onManualConnect,
  onSelectDevice,
  onRenameDevice,
  onRemoveDevice,
  appLanguage
}) {
  const lang = appLanguage || 'ms';
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [manualInput, setManualInput] = useState('');
  const [isConnectingManual, setIsConnectingManual] = useState(false);

  if (!isOpen) return null;

  const t = {
    en: {
      title: 'Aircond Azan Units',
      subtitle: 'Auto-discovered via mDNS (_acazan._tcp) & UDP',
      scan: 'Scan Devices',
      scanning: 'Scanning...',
      empty: 'No Aircond Azan units found on this Wi-Fi yet.',
      emptyHint: 'Ensure your phone and ESP32 units are on the same home Wi-Fi, then tap Scan Devices.',
      online: 'Online',
      offline: 'Offline',
      active: 'Active',
      renamePlaceholder: 'Room name (e.g. Living Room)',
      save: 'Save',
      cancel: 'Cancel',
      manualPlaceholder: 'Manual IP (e.g. 192.168.0.13)',
      connect: 'Connect',
      connecting: '...'
    },
    ms: {
      title: 'Unit Aircond Azan',
      subtitle: 'Imbasan automatik mDNS (_acazan._tcp) & UDP',
      scan: 'Imbas Peranti',
      scanning: 'Mengimbas...',
      empty: 'Tiada unit Aircond Azan ditemui dalam Wi-Fi ini lagi.',
      emptyHint: 'Pastikan telefon dan unit ESP32 berada pada Wi-Fi rumah yang sama, kemudian tekan Imbas Peranti.',
      online: 'Online',
      offline: 'Offline',
      active: 'Aktif',
      renamePlaceholder: 'Nama bilik (cth: Ruang Tamu)',
      save: 'Simpan',
      cancel: 'Batal',
      manualPlaceholder: 'IP Manual (cth: 192.168.0.13)',
      connect: 'Sambung',
      connecting: '...'
    },
    id: {
      title: 'Unit Aircond Azan',
      subtitle: 'Deteksi otomatis via mDNS (_acazan._tcp) & UDP',
      scan: 'Pindai Perangkat',
      scanning: 'Memindai...',
      empty: 'Belum ada unit Aircond Azan yang ditemukan di Wi-Fi ini.',
      emptyHint: 'Pastikan ponsel dan unit ESP32 terhubung ke Wi-Fi rumah yang sama, lalu tekan Pindai Perangkat.',
      online: 'Online',
      offline: 'Offline',
      active: 'Aktif',
      renamePlaceholder: 'Nama ruangan (cth: Ruang Tamu)',
      save: 'Simpan',
      cancel: 'Batal',
      manualPlaceholder: 'IP Manual (cth: 192.168.0.13)',
      connect: 'Hubungkan',
      connecting: '...'
    }
  }[lang] || {
    title: 'Unit Aircond Azan',
    subtitle: 'Imbasan automatik mDNS (_acazan._tcp) & UDP',
    scan: 'Imbas Peranti',
    scanning: 'Mengimbas...',
    empty: 'Tiada unit Aircond Azan ditemui dalam Wi-Fi ini lagi.',
    emptyHint: 'Pastikan telefon dan unit ESP32 berada pada Wi-Fi rumah yang sama, kemudian tekan Imbas Peranti.',
    online: 'Online',
    offline: 'Offline',
    active: 'Aktif',
    renamePlaceholder: 'Nama bilik (cth: Ruang Tamu)',
    save: 'Simpan',
    cancel: 'Batal',
    manualPlaceholder: 'IP Manual (cth: 192.168.0.13)',
    connect: 'Sambung',
    connecting: '...'
  };

  const startEdit = (dev, e) => {
    e.stopPropagation();
    setEditingId(dev.id);
    setEditValue(dev.name || `Aircond Azan ${dev.id}`);
  };

  const commitEdit = async (dev, e) => {
    e.stopPropagation();
    const trimmed = editValue.trim();
    if (!trimmed) return;
    setSavingId(dev.id);
    try {
      await onRenameDevice(dev.id, trimmed);
      setEditingId(null);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl p-5 border border-slate-100 shadow-2xl space-y-4 max-h-[82vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-800">{t.title}</h3>
            <p className="text-[10px] text-slate-400 mt-0.5">{t.subtitle}</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={onScanDevices}
          disabled={isScanning}
          className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
          {isScanning ? t.scanning : t.scan}
        </button>

        {onManualConnect && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const val = manualInput.trim();
              if (!val || isConnectingManual) return;
              setIsConnectingManual(true);
              try {
                const ok = await onManualConnect(val);
                if (ok) {
                  setManualInput('');
                  onClose();
                }
              } finally {
                setIsConnectingManual(false);
              }
            }}
            className="flex gap-1.5"
          >
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder={t.manualPlaceholder}
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={!manualInput.trim() || isConnectingManual}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 disabled:bg-slate-300 text-white rounded-xl text-xs font-bold transition shrink-0"
            >
              {isConnectingManual ? t.connecting : t.connect}
            </button>
          </form>
        )}

        <div className="space-y-2 overflow-y-auto flex-1 pr-0.5">
          {devices.length === 0 ? (
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center space-y-1.5">
              <div className="text-xs font-bold text-slate-700">{t.empty}</div>
              <div className="text-[11px] text-slate-400 leading-relaxed">{t.emptyHint}</div>
            </div>
          ) : (
            devices.map((dev) => {
              const isSelected = dev.id === activeDeviceId;
              const isEditing = editingId === dev.id;

              return (
                <div
                  key={dev.id}
                  onClick={() => {
                    if (!isEditing) {
                      onSelectDevice(dev.id);
                      onClose();
                    }
                  }}
                  className={`p-3 rounded-2xl border transition cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                      : 'bg-slate-50/70 border-slate-100 hover:border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        dev.online ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-600'
                      }`}>
                        {dev.online ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold truncate">{dev.name || `Aircond Azan ${dev.id}`}</span>
                          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-white border border-slate-200 text-slate-500">
                            {dev.id}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                          <span className={`font-bold ${dev.online ? 'text-emerald-700' : 'text-rose-500'}`}>
                            {dev.online ? t.online : t.offline}
                          </span>
                          <span>&bull;</span>
                          <span className="font-mono truncate">{dev.ip || dev.host}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {!isEditing && (
                        <>
                          <button
                            onClick={(e) => startEdit(dev, e)}
                            className="p-1.5 rounded-lg bg-white hover:bg-emerald-100 text-slate-600 hover:text-emerald-700 border border-slate-200 transition"
                            aria-label="Rename device"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          {devices.length > 1 && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onRemoveDevice(dev.id);
                              }}
                              className="p-1.5 rounded-lg bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 transition"
                              aria-label="Remove device"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                          <div className={`w-5 h-5 rounded-full border flex items-center justify-center ml-0.5 ${
                            isSelected ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300 bg-white'
                          }`}>
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {isEditing && (
                    <div
                      className="flex gap-1.5 pt-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        value={editValue}
                        maxLength={32}
                        onChange={(e) => setEditValue(e.target.value)}
                        placeholder={t.renamePlaceholder}
                        className="flex-1 bg-white border border-emerald-300 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-emerald-500"
                        autoFocus
                      />
                      <button
                        onClick={(e) => commitEdit(dev, e)}
                        disabled={savingId === dev.id}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[11px] font-bold transition"
                      >
                        {t.save}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingId(null);
                        }}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 text-slate-600 rounded-xl text-[11px] font-bold transition"
                      >
                        {t.cancel}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
