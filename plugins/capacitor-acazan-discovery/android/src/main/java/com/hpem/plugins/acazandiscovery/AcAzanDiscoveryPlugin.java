package com.hpem.plugins.acazandiscovery;

import android.content.Context;
import android.net.nsd.NsdManager;
import android.net.nsd.NsdServiceInfo;
import android.net.wifi.WifiManager;
import android.os.Handler;
import android.os.Looper;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "AcAzanDiscovery")
public class AcAzanDiscoveryPlugin extends Plugin {
    private NsdManager nsdManager;
    private NsdManager.DiscoveryListener discoveryListener;
    private WifiManager.MulticastLock multicastLock;
    private final Map<String, JSObject> discoveredDevices = new ConcurrentHashMap<>();
    private final ExecutorService executor = Executors.newCachedThreadPool();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private volatile boolean isWatching = false;

    @PluginMethod
    public void discover(PluginCall call) {
        String serviceType = call.getString("serviceType", "_acazan._tcp.");
        int udpPort = call.getInt("udpPort", 4210);
        int timeoutMs = Math.max(1200, Math.min(10000, call.getInt("timeoutMs", 3200)));

        discoveredDevices.clear();
        acquireMulticastLock();
        startNsdDiscovery(serviceType);
        startUdpDiscovery(udpPort, timeoutMs);

        mainHandler.postDelayed(() -> {
            if (!isWatching) {
                stopNsdDiscovery();
                releaseMulticastLock();
            }
            JSArray arr = new JSArray();
            for (JSObject dev : discoveredDevices.values()) {
                arr.put(dev);
            }
            JSObject result = new JSObject();
            result.put("devices", arr);
            call.resolve(result);
        }, timeoutMs);
    }

    @PluginMethod
    public void watch(PluginCall call) {
        String serviceType = call.getString("serviceType", "_acazan._tcp.");
        isWatching = true;
        acquireMulticastLock();
        startNsdDiscovery(serviceType);
        call.resolve();
    }

    @PluginMethod
    public void unwatch(PluginCall call) {
        isWatching = false;
        stopNsdDiscovery();
        releaseMulticastLock();
        call.resolve();
    }

    private void acquireMulticastLock() {
        try {
            if (multicastLock == null) {
                WifiManager wifi = (WifiManager) getContext().getApplicationContext().getSystemService(Context.WIFI_SERVICE);
                if (wifi != null) {
                    multicastLock = wifi.createMulticastLock("acazan_mdns_lock");
                    multicastLock.setReferenceCounted(false);
                }
            }
            if (multicastLock != null && !multicastLock.isHeld()) {
                multicastLock.acquire();
            }
        } catch (Exception ignored) {
        }
    }

    private void releaseMulticastLock() {
        try {
            if (multicastLock != null && multicastLock.isHeld()) {
                multicastLock.release();
            }
        } catch (Exception ignored) {
        }
    }

    private synchronized void startNsdDiscovery(String rawServiceType) {
        stopNsdDiscovery();
        try {
            if (nsdManager == null) {
                nsdManager = (NsdManager) getContext().getSystemService(Context.NSD_SERVICE);
            }
            if (nsdManager == null) return;

            String serviceType = rawServiceType;
            if (!serviceType.endsWith(".")) {
                serviceType = serviceType + ".";
            }

            discoveryListener = new NsdManager.DiscoveryListener() {
                @Override
                public void onDiscoveryStarted(String regType) {
                }

                @Override
                public void onServiceFound(NsdServiceInfo serviceInfo) {
                    resolveService(serviceInfo);
                }

                @Override
                public void onServiceLost(NsdServiceInfo serviceInfo) {
                }

                @Override
                public void onDiscoveryStopped(String serviceType) {
                }

                @Override
                public void onStartDiscoveryFailed(String serviceType, int errorCode) {
                    stopNsdDiscovery();
                }

                @Override
                public void onStopDiscoveryFailed(String serviceType, int errorCode) {
                }
            };

            nsdManager.discoverServices(serviceType, NsdManager.PROTOCOL_DNS_SD, discoveryListener);
        } catch (Exception ignored) {
        }
    }

    private synchronized void stopNsdDiscovery() {
        if (nsdManager != null && discoveryListener != null) {
            try {
                nsdManager.stopServiceDiscovery(discoveryListener);
            } catch (Exception ignored) {
            }
            discoveryListener = null;
        }
    }

    private void resolveService(NsdServiceInfo serviceInfo) {
        if (nsdManager == null) return;
        try {
            nsdManager.resolveService(serviceInfo, new NsdManager.ResolveListener() {
                @Override
                public void onResolveFailed(NsdServiceInfo info, int errorCode) {
                }

                @Override
                public void onServiceResolved(NsdServiceInfo info) {
                    InetAddress hostAddr = info.getHost();
                    String ip = (hostAddr instanceof Inet4Address) ? hostAddr.getHostAddress() : (hostAddr != null ? hostAddr.getHostAddress() : "");
                    int port = info.getPort() > 0 ? info.getPort() : 80;

                    Map<String, byte[]> attrs = info.getAttributes();
                    String id = readTxt(attrs, "id");
                    String name = readTxt(attrs, "name");
                    String model = readTxt(attrs, "model");

                    if (name == null || name.isEmpty()) name = info.getServiceName();
                    if (model == null || model.isEmpty()) model = "AC_AZAN_V2";
                    if (id == null || id.isEmpty()) {
                        id = deriveId(info.getServiceName(), ip);
                    } else {
                        id = id.toUpperCase();
                    }

                    if (ip == null || ip.isEmpty()) return;

                    String host = "ac-azan-" + id.toLowerCase() + ".local";
                    JSObject dev = new JSObject();
                    dev.put("id", id);
                    dev.put("name", name);
                    dev.put("ip", ip);
                    dev.put("host", host);
                    dev.put("port", port);
                    dev.put("model", model);
                    dev.put("source", "nsd");

                    recordAndNotify(dev);
                }
            });
        } catch (Exception ignored) {
        }
    }

    private void startUdpDiscovery(int udpPort, int timeoutMs) {
        executor.execute(() -> {
            DatagramSocket socket = null;
            try {
                socket = new DatagramSocket();
                socket.setBroadcast(true);
                socket.setSoTimeout(300);

                byte[] payload = "DISCOVER_AC_AZAN".getBytes(StandardCharsets.UTF_8);
                InetAddress broadcast = InetAddress.getByName("255.255.255.255");

                for (int i = 0; i < 2; i++) {
                    DatagramPacket packet = new DatagramPacket(payload, payload.length, broadcast, udpPort);
                    socket.send(packet);
                    Thread.sleep(120);
                }

                long deadline = System.currentTimeMillis() + Math.max(800, timeoutMs - 300);
                byte[] buf = new byte[1024];
                while (System.currentTimeMillis() < deadline) {
                    DatagramPacket resp = new DatagramPacket(buf, buf.length);
                    try {
                        socket.receive(resp);
                        String body = new String(resp.getData(), 0, resp.getLength(), StandardCharsets.UTF_8).trim();
                        JSONObject json = new JSONObject(body);
                        String ip = json.optString("ip", resp.getAddress().getHostAddress());
                        String host = json.optString("host", "");
                        String id = json.optString("id", "").toUpperCase();
                        if (id.isEmpty()) id = deriveId(host, ip);
                        String name = json.optString("name", "Aircond Azan " + id);
                        String model = json.optString("model", "AC_AZAN_V2");
                        int rssi = json.optInt("rssi", -60);

                        if (!id.isEmpty() && !ip.isEmpty()) {
                            JSObject dev = new JSObject();
                            dev.put("id", id);
                            dev.put("name", name);
                            dev.put("ip", ip);
                            dev.put("host", host);
                            dev.put("port", 80);
                            dev.put("rssi", rssi);
                            dev.put("model", model);
                            dev.put("source", "udp");
                            recordAndNotify(dev);
                        }
                    } catch (SocketTimeoutException ignored) {
                    }
                }
            } catch (Exception ignored) {
            } finally {
                if (socket != null) {
                    socket.close();
                }
            }
        });
    }

    private void recordAndNotify(JSObject incoming) {
        String id = incoming.optString("id", "");
        if (id.isEmpty()) return;

        JSObject existing = discoveredDevices.get(id);
        if (existing != null) {
            mergeField(existing, incoming, "name");
            mergeField(existing, incoming, "ip");
            mergeField(existing, incoming, "host");
            mergeField(existing, incoming, "model");
            if (incoming.has("rssi")) existing.put("rssi", incoming.optInt("rssi"));
            if (incoming.has("port")) existing.put("port", incoming.optInt("port", 80));
            notifyListeners("deviceFound", existing);
        } else {
            discoveredDevices.put(id, incoming);
            notifyListeners("deviceFound", incoming);
        }
    }

    private void mergeField(JSObject target, JSObject src, String key) {
        String val = src.optString(key, "");
        if (!val.isEmpty()) {
            target.put(key, val);
        }
    }

    private String readTxt(Map<String, byte[]> attrs, String key) {
        if (attrs == null || !attrs.containsKey(key)) return "";
        byte[] val = attrs.get(key);
        return val != null ? new String(val, StandardCharsets.UTF_8).trim() : "";
    }

    private String deriveId(String nameOrHost, String fallbackIp) {
        if (nameOrHost != null) {
            String lower = nameOrHost.toLowerCase();
            int idx = lower.indexOf("ac-azan-");
            if (idx >= 0) {
                String suffix = lower.substring(idx + 8).replace(".local", "").trim();
                if (!suffix.isEmpty()) return suffix.toUpperCase();
            }
        }
        return fallbackIp != null ? fallbackIp.replace(".", "") : "";
    }

    @Override
    protected void handleOnDestroy() {
        isWatching = false;
        stopNsdDiscovery();
        releaseMulticastLock();
        executor.shutdownNow();
        super.handleOnDestroy();
    }
}
