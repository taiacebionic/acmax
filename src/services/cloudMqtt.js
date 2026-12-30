import mqtt from 'mqtt';

// =================================================================
// KONFIGURASI CLOUD MQTTS WEBSOCKET (Tukar ke VPS DigitalOcean nanti)
// =================================================================
export const CLOUD_MQTT_CONFIG = {
  url: import.meta.env.VITE_MQTT_WS_URL || 'wss://broker.emqx.io:8084/mqtt',
  username: import.meta.env.VITE_MQTT_USER || '',
  password: import.meta.env.VITE_MQTT_PASS || '',
  topicPrefix: 'acazan',
};

let client = null;
let connectPromise = null;
const statusListeners = new Set(); // fn(deviceObj, rawData)
const latestByDeviceId = new Map(); // deviceId -> { device, data, receivedAt }

export function extractDeviceIdFromInput(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const mdnsMatch = s.toLowerCase().match(/ac-azan-([a-f0-9]{4})/);
  if (mdnsMatch) return mdnsMatch[1].toUpperCase();
  const topicMatch = s.match(/acazan\/([a-zA-Z0-9_-]+)\//i);
  if (topicMatch) return topicMatch[1].toUpperCase();
  const cleanHex = s.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (/^[A-F0-9]{4}$/.test(cleanHex)) return cleanHex;
  return '';
}

function parseStatusMessage(topic, payloadBuf) {
  const parts = String(topic || '').split('/');
  if (parts.length !== 3 || parts[0] !== CLOUD_MQTT_CONFIG.topicPrefix || parts[2] !== 'status') {
    return null;
  }
  const topicDeviceId = parts[1].trim().toUpperCase();
  if (!topicDeviceId) return null;

  let data = null;
  try {
    data = JSON.parse(payloadBuf.toString('utf8'));
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object') return null;

  const isOffline = String(data.status || '').toLowerCase() === 'offline';
  const id = String(data.deviceId || topicDeviceId).trim().toUpperCase();

  // Pastikan payload datang dari unit Aircond Azan yang sah (atau LWT Offline untuk unit dikenali)
  if (!isOffline && data.hardware !== 'AC_AZAN_V2' && !data.deviceId && !data.activeZone) {
    return null;
  }

  const prev = latestByDeviceId.get(id)?.device;
  const device = {
    id,
    name: (data.deviceName || prev?.name || `Aircond Azan ${id}`).trim(),
    ip: data.ip || prev?.ip || '',
    host: data.mdns || prev?.host || `ac-azan-${id.toLowerCase()}.local`,
    rssi: data.rssi ?? prev?.rssi ?? -55,
    model: data.hardware || prev?.model || 'AC_AZAN_V2',
    online: !isOffline && String(data.status || '').toLowerCase() === 'online',
    statusData: isOffline ? (prev?.statusData || null) : data,
  };

  latestByDeviceId.set(id, { device, data: isOffline ? null : data, receivedAt: Date.now() });
  return { device, data: isOffline ? null : data };
}

export function getCachedCloudDevice(deviceId) {
  const key = String(deviceId || '').trim().toUpperCase();
  return latestByDeviceId.get(key) || null;
}

export function ensureCloudMqttConnected(timeoutMs = 8000) {
  if (client && client.connected) {
    return Promise.resolve(client);
  }
  if (connectPromise) {
    return connectPromise;
  }

  connectPromise = new Promise((resolve, reject) => {
    const rand = Math.random().toString(16).slice(2, 8).toUpperCase();
    const opts = {
      clientId: `HPEM_WEB_${rand}`,
      clean: true,
      keepalive: 30,
      reconnectPeriod: 3000,
      connectTimeout: timeoutMs,
    };
    if (CLOUD_MQTT_CONFIG.username) opts.username = CLOUD_MQTT_CONFIG.username;
    if (CLOUD_MQTT_CONFIG.password) opts.password = CLOUD_MQTT_CONFIG.password;

    const c = mqtt.connect(CLOUD_MQTT_CONFIG.url, opts);
    client = c;

    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        connectPromise = null;
        reject(new Error('Cloud MQTTS connection timed out'));
      }
    }, timeoutMs);

    c.on('connect', () => {
      // Langgan wildcard status semua unit Aircond Azan untuk auto-discovery & kemas kini masa nyata
      c.subscribe(`${CLOUD_MQTT_CONFIG.topicPrefix}/+/status`, { qos: 0 });
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        connectPromise = null;
        resolve(c);
      }
    });

    c.on('message', (topic, payload) => {
      const parsed = parseStatusMessage(topic, payload);
      if (!parsed) return;
      statusListeners.forEach((fn) => {
        try {
          fn(parsed.device, parsed.data);
        } catch {
          // Abaikan ralat listener UI
        }
      });
    });

    c.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        connectPromise = null;
        reject(err);
      }
    });
  });

  return connectPromise;
}

export function onCloudDeviceStatus(listener) {
  statusListeners.add(listener);
  ensureCloudMqttConnected().catch(() => {});
  return () => {
    statusListeners.delete(listener);
  };
}

export async function sendCloudCommand(deviceId, commandObj) {
  const id = extractDeviceIdFromInput(deviceId) || String(deviceId || '').trim().toUpperCase();
  if (!id) throw new Error('Device ID tidak sah.');

  const c = await ensureCloudMqttConnected();
  const topic = `${CLOUD_MQTT_CONFIG.topicPrefix}/${id}/cmd`;
  const payload = JSON.stringify(commandObj);

  return new Promise((resolve, reject) => {
    c.publish(topic, payload, { qos: 1, retain: false }, (err) => {
      if (err) reject(err);
      else resolve({ ok: true, topic, deviceId: id });
    });
  });
}

export async function discoverCloudDevices(timeoutMs = 2400, onLiveDevice) {
  try {
    await ensureCloudMqttConnected(6000);
  } catch {
    return [];
  }

  const foundMap = new Map();
  // Sertakan unit yang sudah diterima daripada mesej retained awal
  for (const [id, entry] of latestByDeviceId.entries()) {
    foundMap.set(id, entry.device);
    if (onLiveDevice && entry.device.online) {
      onLiveDevice(entry.device);
    }
  }

  return new Promise((resolve) => {
    const unsub = onCloudDeviceStatus((device) => {
      foundMap.set(device.id, device);
      if (onLiveDevice) onLiveDevice(device);
    });

    // Pastikan langganan wildcard disegarkan supaya broker hantar retained status
    if (client && client.connected) {
      client.subscribe(`${CLOUD_MQTT_CONFIG.topicPrefix}/+/status`, { qos: 0 });
    }

    setTimeout(() => {
      unsub();
      resolve(Array.from(foundMap.values()));
    }, timeoutMs);
  });
}

export async function probeCloudDeviceStatus(deviceOrId, timeoutMs = 3000) {
  const rawId =
    typeof deviceOrId === 'string'
      ? deviceOrId
      : (deviceOrId?.id || deviceOrId?.host || deviceOrId?.ip || '');
  const id = extractDeviceIdFromInput(rawId) || String(rawId || '').trim().toUpperCase();
  if (!id) {
    return { ok: false, target: '', device: null, data: null };
  }

  try {
    await ensureCloudMqttConnected(6000);
  } catch {
    return { ok: false, target: id, device: null, data: null };
  }

  return new Promise((resolve) => {
    let done = false;
    const finish = (result) => {
      if (done) return;
      done = true;
      unsub();
      clearTimeout(timer);
      resolve(result);
    };

    const unsub = onCloudDeviceStatus((device, data) => {
      if (device.id === id && device.online && data) {
        finish({ ok: true, target: id, device, data });
      }
    });

    const timer = setTimeout(() => {
      // Jika tiada balasan baharu tetapi cache online baru (< 35s), guna cache
      const cached = getCachedCloudDevice(id);
      if (cached && cached.device?.online && cached.data && Date.now() - cached.receivedAt < 35000) {
        finish({ ok: true, target: id, device: cached.device, data: cached.data });
      } else {
        finish({ ok: false, target: id, device: null, data: null });
      }
    }, timeoutMs);

    sendCloudCommand(id, { cmd: 'getStatus' }).catch(() => {});
  });
}
