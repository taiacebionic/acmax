import { AcAzanDiscovery } from 'capacitor-acazan-discovery';
import {
  discoverCloudDevices,
  extractDeviceIdFromInput,
  onCloudDeviceStatus,
  probeCloudDeviceStatus,
  sendCloudCommand,
} from './cloudMqtt';

const STORAGE_DEVICES_KEY = 'hpem_devices_v2';
const STORAGE_ACTIVE_ID_KEY = 'hpem_active_device_id';

export function cleanHostInput(raw) {
  return (raw || '')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '')
    .trim();
}

export function normalizeDeviceId(id, fallbackHost = '') {
  const fromId = extractDeviceIdFromInput(id);
  if (fromId) return fromId;
  const clean = String(id || '').trim().toUpperCase();
  if (clean && !clean.startsWith('MANUAL')) return clean;
  const fromHost = extractDeviceIdFromInput(fallbackHost);
  if (fromHost) return fromHost;
  return cleanHostInput(fallbackHost).replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 12) || 'MANUAL';
}

export function loadSavedDevices() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_DEVICES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDevices(devices) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_DEVICES_KEY, JSON.stringify(devices));
  } catch {
    // Abaikan kuota penuh
  }
}

export function loadActiveDeviceId() {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(STORAGE_ACTIVE_ID_KEY) || '';
}

export function saveActiveDeviceId(id) {
  if (typeof window === 'undefined') return;
  if (id) localStorage.setItem(STORAGE_ACTIVE_ID_KEY, id);
  else localStorage.removeItem(STORAGE_ACTIVE_ID_KEY);
}

export function mergeDiscoveredDevice(list, incoming) {
  if (!incoming) return list;
  const id = normalizeDeviceId(incoming.id || incoming.deviceId, incoming.host || incoming.ip);
  if (!id) return list;

  const ip = cleanHostInput(incoming.ip);
  const host = cleanHostInput(incoming.host || incoming.mdns || (id.length === 4 ? `ac-azan-${id.toLowerCase()}.local` : ''));
  const incomingName = (incoming.name || incoming.deviceName || '').trim();
  const now = Date.now();

  const existingIdx = list.findIndex((d) => d.id === id);
  if (existingIdx >= 0) {
    const prev = list[existingIdx];
    const updated = {
      ...prev,
      id,
      name: incomingName || prev.name || `Aircond Azan ${id}`,
      ip: ip || prev.ip || '',
      host: host || prev.host || '',
      port: incoming.port || prev.port || 80,
      model: incoming.model || prev.model || 'AC_AZAN_V2',
      rssi: incoming.rssi !== undefined ? incoming.rssi : prev.rssi,
      online: incoming.online !== undefined ? incoming.online : true,
      lastSeen: incoming.online === false ? prev.lastSeen : now,
      statusData: incoming.statusData ? incoming.statusData : prev.statusData,
    };
    const next = [...list];
    next[existingIdx] = updated;
    return next;
  }

  return [
    ...list,
    {
      id,
      name: incomingName || `Aircond Azan ${id}`,
      ip,
      host,
      port: incoming.port || 80,
      model: incoming.model || 'AC_AZAN_V2',
      rssi: incoming.rssi ?? -60,
      online: incoming.online !== undefined ? incoming.online : true,
      lastSeen: now,
      statusData: incoming.statusData || null,
    },
  ];
}

export function getDeviceAddress(device) {
  if (!device) return '';
  return cleanHostInput(device.id) || cleanHostInput(device.ip) || cleanHostInput(device.host);
}

/**
 * Semak status satu unit: utamakan Cloud MQTTS (acazan/<deviceID>/status),
 * kemudian fallback HTTP tempatan jika input adalah alamat IP LAN.
 */
export async function probeDeviceStatus(device, timeoutMs = 2800) {
  const candidateId =
    extractDeviceIdFromInput(device?.id) ||
    extractDeviceIdFromInput(device?.host) ||
    extractDeviceIdFromInput(device?.ip);

  if (candidateId) {
    const cloudProbe = await probeCloudDeviceStatus(candidateId, timeoutMs);
    if (cloudProbe.ok && cloudProbe.device) {
      return cloudProbe;
    }
  }

  // Fallback HTTP tempatan (jika ENABLE_LOCAL_HTTP_SERVER=1)
  const candidates = [];
  const cleanIp = cleanHostInput(device?.ip);
  const cleanHost = cleanHostInput(device?.host);
  if (cleanIp && cleanIp.includes('.')) candidates.push(cleanIp);
  if (cleanHost && cleanHost.includes('.') && cleanHost !== cleanIp) candidates.push(cleanHost);

  for (const target of candidates) {
    try {
      const res = await fetch(`http://${target}/status`, {
        signal: AbortSignal.timeout(Math.min(timeoutMs, 1800)),
      });
      if (res.ok) {
        const data = await res.json();
        const resolvedIp = cleanHostInput(data.ip) || (target.endsWith('.local') ? cleanIp : target);
        const resolvedId = normalizeDeviceId(data.deviceId || device?.id, data.mdns || target);
        return {
          ok: true,
          target: resolvedId || resolvedIp || target,
          device: {
            id: resolvedId,
            name: (data.deviceName || device?.name || `Aircond Azan ${resolvedId}`).trim(),
            ip: resolvedIp,
            host: cleanHostInput(data.mdns || device?.host || `ac-azan-${resolvedId.toLowerCase()}.local`),
            rssi: data.rssi ?? -55,
            model: data.hardware || 'AC_AZAN_V2',
            online: true,
            statusData: data,
          },
          data,
        };
      }
    } catch {
      // Cuba calon alamat seterusnya
    }
  }

  return { ok: false, target: candidateId || candidates[0] || '', device: null, data: null };
}

/**
 * Imbas semua unit Aircond Azan menggunakan:
 * 1) Cloud MQTTS (wss://broker.emqx.io:8084/mqtt -> acazan/+/status)
 * 2) Fallback natif Capacitor mDNS/UDP jika offline tanpa Cloud
 */
export async function scanAllDevices(savedDevices = [], onLiveDeviceFound) {
  let merged = [...savedDevices];

  // 1. Imbas Cloud MQTTS (utama — berfungsi dari mana-mana Wi-Fi / 4G)
  const cloudDevices = await discoverCloudDevices(2400, (dev) => {
    merged = mergeDiscoveredDevice(merged, dev);
    if (onLiveDeviceFound) onLiveDeviceFound(dev);
  });

  for (const dev of cloudDevices) {
    merged = mergeDiscoveredDevice(merged, dev);
  }

  // 2. Jika Cloud belum menemui unit, cuba fallback Capacitor / Vite local
  if (cloudDevices.length === 0) {
    let listenerHandle = null;
    try {
      listenerHandle = await AcAzanDiscovery.addListener('deviceFound', (dev) => {
        merged = mergeDiscoveredDevice(merged, { ...dev, online: true });
        if (onLiveDeviceFound) onLiveDeviceFound(dev);
      });
    } catch {
      // Web mode
    }

    try {
      const res = await AcAzanDiscovery.discover({
        serviceType: '_acazan._tcp',
        udpPort: 4210,
        timeoutMs: 2200,
      });
      if (Array.isArray(res?.devices)) {
        for (const dev of res.devices) {
          merged = mergeDiscoveredDevice(merged, { ...dev, online: true });
        }
      }
    } catch {
      // Abaikan
    } finally {
      if (listenerHandle && typeof listenerHandle.remove === 'function') {
        listenerHandle.remove().catch(() => {});
      }
    }
  }

  // 3. Sahkan status terkini setiap unit yang tersimpan/ditemui
  const probeTargets = [...merged];
  const probeResults = await Promise.allSettled(
    probeTargets.map((d) => probeDeviceStatus(d, 2600))
  );

  probeResults.forEach((result, idx) => {
    const original = probeTargets[idx];
    if (result.status === 'fulfilled' && result.value.ok) {
      merged = mergeDiscoveredDevice(merged, result.value.device);
    } else if (original) {
      const cloudMatch = cloudDevices.find((c) => c.id === original.id && c.online);
      if (!cloudMatch) {
        merged = merged.map((d) =>
          d.id === original.id ? { ...d, online: false } : d
        );
      }
    }
  });

  return merged;
}

export async function startContinuousDiscovery(onDeviceFound) {
  const stopCloud = onCloudDeviceStatus((dev) => {
    if (onDeviceFound) onDeviceFound(dev);
  });

  let listenerHandle = null;
  try {
    listenerHandle = await AcAzanDiscovery.addListener('deviceFound', (dev) => {
      if (onDeviceFound) onDeviceFound(dev);
    });
    await AcAzanDiscovery.watch({ serviceType: '_acazan._tcp' });
  } catch {
    // Web mode - Cloud MQTTS sudah aktif
  }

  return () => {
    stopCloud();
    if (listenerHandle && typeof listenerHandle.remove === 'function') {
      listenerHandle.remove().catch(() => {});
    }
    AcAzanDiscovery.unwatch().catch(() => {});
  };
}

export async function renameEspDevice(device, newName) {
  const cleanName = (newName || '').trim().slice(0, 32);
  if (!cleanName) throw new Error('Nama bilik tidak boleh kosong.');

  const cloudId = extractDeviceIdFromInput(device?.id || device?.host);
  if (cloudId) {
    await sendCloudCommand(cloudId, { cmd: 'setDeviceName', name: cleanName });
    return {
      ok: true,
      deviceId: cloudId,
      deviceName: cleanName,
    };
  }

  const target = cleanHostInput(device?.ip) || cleanHostInput(device?.host);
  if (!target) throw new Error('Peranti tidak mempunyai ID atau alamat rangkaian.');

  const res = await fetch(`http://${target}/setDeviceName?name=${encodeURIComponent(cleanName)}`, {
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) {
    throw new Error('ESP32 menolak pertukaran nama.');
  }
  const data = await res.json().catch(() => ({ ok: true, deviceName: cleanName }));
  return {
    ok: true,
    deviceId: data.deviceId || device.id,
    deviceName: data.deviceName || cleanName,
  };
}
