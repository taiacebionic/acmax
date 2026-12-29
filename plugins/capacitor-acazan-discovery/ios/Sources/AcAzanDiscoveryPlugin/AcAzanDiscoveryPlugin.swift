import Foundation
import Capacitor
import Darwin

@objc(AcAzanDiscoveryPlugin)
public class AcAzanDiscoveryPlugin: CAPPlugin, CAPBridgedPlugin, NetServiceBrowserDelegate, NetServiceDelegate {
    public let identifier = "AcAzanDiscoveryPlugin"
    public let jsName = "AcAzanDiscovery"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "discover", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "watch", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "unwatch", returnType: CAPPluginReturnPromise)
    ]

    private var serviceBrowser: NetServiceBrowser?
    private var resolvingServices: [NetService] = []
    private var discoveredDevices: [String: [String: Any]] = [:]
    private let lock = NSLock()
    private var isWatching = false

    @objc func discover(_ call: CAPPluginCall) {
        let serviceType = call.getString("serviceType") ?? "_acazan._tcp."
        let normalizedType = serviceType.hasSuffix(".") ? serviceType : "\(serviceType)."
        let udpPort = UInt16(call.getInt("udpPort") ?? 4210)
        let timeoutMs = max(1200, min(10000, call.getInt("timeoutMs") ?? 3200))

        lock.lock()
        discoveredDevices.removeAll()
        lock.unlock()

        startBonjourBrowse(type: normalizedType)
        startUdpBroadcast(port: udpPort, timeoutMs: timeoutMs)

        DispatchQueue.main.asyncAfter(deadline: .now() + .milliseconds(timeoutMs)) { [weak self] in
            guard let self = self else { return }
            if !self.isWatching {
                self.stopBonjourBrowse()
            }
            self.lock.lock()
            let list = Array(self.discoveredDevices.values)
            self.lock.unlock()
            call.resolve(["devices": list])
        }
    }

    @objc func watch(_ call: CAPPluginCall) {
        let serviceType = call.getString("serviceType") ?? "_acazan._tcp."
        let normalizedType = serviceType.hasSuffix(".") ? serviceType : "\(serviceType)."
        isWatching = true
        startBonjourBrowse(type: normalizedType)
        call.resolve()
    }

    @objc func unwatch(_ call: CAPPluginCall) {
        isWatching = false
        stopBonjourBrowse()
        call.resolve()
    }

    private func startBonjourBrowse(type: String) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.serviceBrowser?.stop()
            self.resolvingServices.removeAll()

            let browser = NetServiceBrowser()
            browser.delegate = self
            browser.includesPeerToPeer = false
            browser.searchForServices(ofType: type, inDomain: "local.")
            self.serviceBrowser = browser
        }
    }

    private func stopBonjourBrowse() {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.serviceBrowser?.stop()
            self.serviceBrowser = nil
            for svc in self.resolvingServices {
                svc.stop()
            }
            self.resolvingServices.removeAll()
        }
    }

    public func netServiceBrowser(_ browser: NetServiceBrowser, didFind service: NetService, moreComing: Bool) {
        service.delegate = self
        resolvingServices.append(service)
        service.resolve(withTimeout: 3.0)
    }

    public func netServiceDidResolveAddress(_ sender: NetService) {
        var ipAddress = ""
        if let addresses = sender.addresses {
            for addrData in addresses {
                let ip = extractIPv4(from: addrData)
                if !ip.isEmpty {
                    ipAddress = ip
                    break
                }
            }
        }

        var txtId = ""
        var txtName = sender.name
        var txtModel = "AC_AZAN_V2"

        if let txtData = sender.txtRecordData() {
            let dict = NetService.dictionary(fromTXTRecord: txtData)
            if let d = dict["id"], let s = String(data: d, encoding: .utf8), !s.isEmpty {
                txtId = s.uppercased()
            }
            if let d = dict["name"], let s = String(data: d, encoding: .utf8), !s.isEmpty {
                txtName = s
            }
            if let d = dict["model"], let s = String(data: d, encoding: .utf8), !s.isEmpty {
                txtModel = s
            }
        }

        let host = (sender.hostName ?? "").trimmingCharacters(in: CharacterSet(charactersIn: "."))
        if txtId.isEmpty {
            txtId = deriveId(fromHost: host, fallback: ipAddress)
        }
        guard !ipAddress.isEmpty || !host.isEmpty else { return }

        let entry: [String: Any] = [
            "id": txtId,
            "name": txtName,
            "ip": ipAddress,
            "host": host,
            "port": sender.port > 0 ? sender.port : 80,
            "model": txtModel,
            "source": "bonjour"
        ]
        recordAndNotify(entry)
    }

    private func startUdpBroadcast(port: UInt16, timeoutMs: Int) {
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            let sock = socket(AF_INET, SOCK_DGRAM, IPPROTO_UDP)
            guard sock >= 0 else { return }
            defer { close(sock) }

            var broadcastEnable: Int32 = 1
            setsockopt(sock, SOL_SOCKET, SO_BROADCAST, &broadcastEnable, socklen_t(MemoryLayout<Int32>.size))

            var tv = timeval(tv_sec: 0, tv_usec: 300_000)
            setsockopt(sock, SOL_SOCKET, SO_RCVTIMEO, &tv, socklen_t(MemoryLayout<timeval>.size))

            var destAddr = sockaddr_in()
            destAddr.sin_len = UInt8(MemoryLayout<sockaddr_in>.size)
            destAddr.sin_family = sa_family_t(AF_INET)
            destAddr.sin_port = port.bigEndian
            destAddr.sin_addr.s_addr = INADDR_BROADCAST

            let payload = Array("DISCOVER_AC_AZAN".utf8)
            for _ in 0..<2 {
                withUnsafePointer(to: &destAddr) { ptr in
                    ptr.withMemoryRebound(to: sockaddr.self, capacity: 1) { sa in
                        _ = sendto(sock, payload, payload.count, 0, sa, socklen_t(MemoryLayout<sockaddr_in>.size))
                    }
                }
                usleep(120_000)
            }

            let deadline = Date().addingTimeInterval(Double(timeoutMs - 300) / 1000.0)
            var buffer = [UInt8](repeating: 0, count: 1024)
            while Date() < deadline {
                var senderAddr = sockaddr_in()
                var addrLen = socklen_t(MemoryLayout<sockaddr_in>.size)
                let received = withUnsafeMutablePointer(to: &senderAddr) { ptr in
                    ptr.withMemoryRebound(to: sockaddr.self, capacity: 1) { sa in
                        recvfrom(sock, &buffer, buffer.count, 0, sa, &addrLen)
                    }
                }
                if received > 0 {
                    let data = Data(buffer[0..<received])
                    if let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
                        let ip = (json["ip"] as? String) ?? ""
                        let host = (json["host"] as? String) ?? ""
                        let id = ((json["id"] as? String) ?? self?.deriveId(fromHost: host, fallback: ip) ?? "").uppercased()
                        let name = (json["name"] as? String) ?? "Aircond Azan \(id)"
                        let rssi = (json["rssi"] as? Int) ?? -60
                        let model = (json["model"] as? String) ?? "AC_AZAN_V2"
                        if !id.isEmpty && !ip.isEmpty {
                            self?.recordAndNotify([
                                "id": id,
                                "name": name,
                                "ip": ip,
                                "host": host,
                                "port": 80,
                                "rssi": rssi,
                                "model": model,
                                "source": "udp"
                            ])
                        }
                    }
                }
            }
        }
    }

    private func recordAndNotify(_ entry: [String: Any]) {
        guard let id = entry["id"] as? String, !id.isEmpty else { return }
        lock.lock()
        var merged = discoveredDevices[id] ?? [:]
        for (k, v) in entry {
            if let s = v as? String, s.isEmpty, merged[k] != nil { continue }
            merged[k] = v
        }
        discoveredDevices[id] = merged
        lock.unlock()

        notifyListeners("deviceFound", data: merged)
    }

    private func deriveId(fromHost host: String, fallback: String) -> String {
        let lower = host.lowercased()
        if let range = lower.range(of: "ac-azan-") {
            let suffix = lower[range.upperBound...].replacingOccurrences(of: ".local", with: "")
            if !suffix.isEmpty { return suffix.uppercased() }
        }
        return fallback.replacingOccurrences(of: ".", with: "")
    }

    private func extractIPv4(from data: Data) -> String {
        var hostname = [CChar](repeating: 0, count: Int(NI_MAXHOST))
        let result = data.withUnsafeBytes { (pointer: UnsafeRawBufferPointer) -> Bool in
            guard let base = pointer.baseAddress else { return false }
            let sa = base.assumingMemoryBound(to: sockaddr.self)
            guard sa.pointee.sa_family == sa_family_t(AF_INET) else { return false }
            return getnameinfo(sa, socklen_t(data.count), &hostname, socklen_t(hostname.count), nil, 0, NI_NUMERICHOST) == 0
        }
        return result ? String(cString: hostname) : ""
    }
}
