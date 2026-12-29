import { AcAzanDiscovery } from 'capacitor-acazan-discovery';

const STORAGE_DEVICES_KEY = 'hpem_devices_v2';
const STORAGE_ACTIVE_ID_KEY = 'hpem_active_device_id';

export function cleanHostInput(raw) {
  return (raw || '')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '')
    .trim();
}

export function normalizeDeviceId(id, fallbackHost = '') {
  const clean = String(id || '').trim().toUpperCase();
  if (clean) return clean;
  const hostLower = String(fallbackHost || '').toLowerCase();
  const match = hostLower.match(/ac-azan-([a-f0-9]{4})/);
  if (match) return match[1].toUpperCase();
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

/**
 * Padankan peranti menggunakan deviceId kekal (MAC).
 * Jika IP berubah akibat DHCP router, IP dikemas kini secara automatik tanpa mencipta duplikat.
 */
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
      statusData: incoming.statusData ? incoming.statusData : prev.statusData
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
      statusData: incoming.statusData || null
    }
  ];
}

export function getDeviceAddress(device) {
  if (!device) return '';
  return cleanHostInput(device.ip) || cleanHostInput(device.host);
}

/**
 * Semak /status satu peranti. Cuba IP dahulu; jika gagal (contoh IP DHCP berubah), cuba hostname mDNS unik.
 */
export async function probeDeviceStatus(device, timeoutMs = 2600) {
  const candidates = [];
  const cleanIp = cleanHostInput(device?.ip);
  const cleanHost = cleanHostInput(device?.host);
  if (cleanIp) candidates.push(cleanIp);
  if (cleanHost && cleanHost !== cleanIp) candidates.push(cleanHost);

  for (const target of candidates) {
    try {
      const res = await fetch(`http://${target}/status`, {
        signal: AbortSignal.timeout(timeoutMs)
      });
      if (res.ok) {
        const data = await res.json();
        const resolvedIp = cleanHostInput(data.ip) || (target.endsWith('.local') ? cleanIp : target);
        const resolvedId = normalizeDeviceId(data.deviceId || device?.id, data.mdns || target);
        return {
          ok: true,
          target: resolvedIp || target,
          device: {
            id: resolvedId,
            name: (data.deviceName || device?.name || `Aircond Azan ${resolvedId}`).trim(),
            ip: resolvedIp,
            host: cleanHostInput(data.mdns || device?.host || `ac-azan-${resolvedId.toLowerCase()}.local`),
            rssi: data.rssi ?? -55,
            model: data.hardware || 'AC_AZAN_V2',
            online: true,
            statusData: data
          },
          data
        };
      }
    } catch {
      // Cuba calon alamat seterusnya
    }
  }

  return { ok: false, target: candidates[0] || '', device: null, data: null };
}

/**
 * Imbas semua unit Aircond Azan dalam Wi-Fi tempatan menggunakan:
 * 1) Zeroconf / mDNS natif (_acazan._tcp via Android NSD / iOS Bonjour)
 * 2) UDP Broadcast Discovery (port 4210: "DISCOVER_AC_AZAN")
 * 3) Pengesahan semula peranti tersimpan (auto-kemas kini DHCP IP)
 */
export async function scanAllDevices(savedDevices = [], onLiveDeviceFound) {
  let merged = [...savedDevices];
  let listenerHandle = null;

  try {
    listenerHandle = await AcAzanDiscovery.addListener('deviceFound', (dev) => {
      merged = mergeDiscoveredDevice(merged, { ...dev, online: true });
      if (onLiveDeviceFound) onLiveDeviceFound(dev);
    });
  } catch {
    // Web fallback tanpa listener natif
  }

  let nativeDevices = [];
  try {
    const res = await AcAzanDiscovery.discover({
      serviceType: '_acazan._tcp',
      udpPort: 4210,
      timeoutMs: 3200
    });
    if (Array.isArray(res?.devices)) {
      nativeDevices = res.devices;
    }
  } catch {
    nativeDevices = [];
  } finally {
    if (listenerHandle && typeof listenerHandle.remove === 'function') {
      listenerHandle.remove().catch(() => {});
    }
  }

  // Fallback mod Web Dev (localhost Vite): guna middleware /api/discover (UDP 4210 + imbasan LAN /status)
  if (nativeDevices.length === 0 && typeof window !== 'undefined' && /^https?:$/i.test(window.location.protocol)) {
    try {
      const webRes = await fetch('/api/discover', {
        signal: AbortSignal.timeout(7000)
      });
      if (webRes.ok) {
        const webJson = await webRes.json();
        if (Array.isArray(webJson?.devices) && webJson.devices.length > 0) {
          nativeDevices = webJson.devices;
        }
      }
    } catch {
      // Abaikan jika bukan dalam Vite dev server
    }
  }

  for (const dev of nativeDevices) {
    merged = mergeDiscoveredDevice(merged, { ...dev, online: true });
  }

  // Semak /status bagi semua peranti yang ditemui & tersimpan secara selari
  const probeTargets = [...merged];
  const probeResults = await Promise.allSettled(
    probeTargets.map((d) => probeDeviceStatus(d, 2500))
  );

  probeResults.forEach((result, idx) => {
    const original = probeTargets[idx];
    if (result.status === 'fulfilled' && result.value.ok) {
      merged = mergeDiscoveredDevice(merged, result.value.device);
    } else if (original) {
      const stillMatched = nativeDevices.some(
        (n) => normalizeDeviceId(n.id, n.host || n.ip) === original.id
      );
      if (!stillMatched) {
        merged = merged.map((d) =>
          d.id === original.id ? { ...d, online: false } : d
        );
      }
    }
  });

  return merged;
}

export async function startContinuousDiscovery(onDeviceFound) {
  let listenerHandle = null;
  try {
    listenerHandle = await AcAzanDiscovery.addListener('deviceFound', (dev) => {
      if (onDeviceFound) onDeviceFound(dev);
    });
    await AcAzanDiscovery.watch({ serviceType: '_acazan._tcp' });
  } catch {
    // Web mode - tiada NSD/Bonjour
  }

  return () => {
    if (listenerHandle && typeof listenerHandle.remove === 'function') {
      listenerHandle.remove().catch(() => {});
    }
    AcAzanDiscovery.unwatch().catch(() => {});
  };
}

export async function renameEspDevice(device, newName) {
  const cleanName = (newName || '').trim().slice(0, 32);
  if (!cleanName) throw new Error('Nama bilik tidak boleh kosong.');
  const target = getDeviceAddress(device);
  if (!target) throw new Error('Peranti tidak mempunyai alamat rangkaian.');

  const res = await fetch(`http://${target}/setDeviceName?name=${encodeURIComponent(cleanName)}`, {
    signal: AbortSignal.timeout(4000)
  });
  if (!res.ok) {
    throw new Error('ESP32 menolak pertukaran nama.');
  }
  const data = await res.json().catch(() => ({ ok: true, deviceName: cleanName }));
  return {
    ok: true,
    deviceId: data.deviceId || device.id,
    deviceName: data.deviceName || cleanName
  };
}
