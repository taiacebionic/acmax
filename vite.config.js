import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import dgram from 'node:dgram'
import os from 'node:os'
import http from 'node:http'

function getLocalSubnets() {
  const subnets = []
  const ifaces = os.networkInterfaces()
  for (const list of Object.values(ifaces)) {
    if (!list) continue
    for (const info of list) {
      if (info.family === 'IPv4' && !info.internal && !info.address.startsWith('169.254.')) {
        const parts = info.address.split('.')
        if (parts.length === 4) {
          subnets.push({
            address: info.address,
            prefix: `${parts[0]}.${parts[1]}.${parts[2]}`,
            broadcast: `${parts[0]}.${parts[1]}.${parts[2]}.255`,
          })
        }
      }
    }
  }
  return subnets
}

function probeHttpStatus(ip, timeoutMs = 450) {
  return new Promise((resolve) => {
    const req = http.get(
      { host: ip, port: 80, path: '/status', timeout: timeoutMs },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume()
          resolve(null)
          return
        }
        let body = ''
        res.setEncoding('utf8')
        res.on('data', (chunk) => {
          body += chunk
          if (body.length > 16384) req.destroy()
        })
        res.on('end', () => {
          try {
            const data = JSON.parse(body)
            if (data && (data.hardware === 'AC_AZAN_V2' || data.deviceId || data.status === 'Online')) {
              resolve({
                id: String(data.deviceId || ip.split('.').pop()).toUpperCase(),
                name: data.deviceName || `Aircond Azan ${data.deviceId || ''}`.trim(),
                ip: data.ip || ip,
                host: data.mdns || '',
                rssi: data.rssi ?? -55,
                model: data.hardware || 'AC_AZAN_V2',
                online: true,
                statusData: data,
              })
              return
            }
          } catch {
            // Bukan JSON AC_AZAN
          }
          resolve(null)
        })
      }
    )
    req.on('timeout', () => {
      req.destroy()
      resolve(null)
    })
    req.on('error', () => resolve(null))
  })
}

function udpDiscover(subnets, timeoutMs = 1800) {
  return new Promise((resolve) => {
    const found = new Map()
    const sock = dgram.createSocket({ type: 'udp4', reuseAddr: true })
    let closed = false
    const finish = () => {
      if (closed) return
      closed = true
      try { sock.close() } catch {}
      resolve(Array.from(found.values()))
    }

    sock.on('error', finish)
    sock.on('message', (msg, rinfo) => {
      try {
        const data = JSON.parse(msg.toString('utf8'))
        const ip = data.ip || rinfo.address
        const id = String(data.id || data.deviceId || ip).toUpperCase()
        found.set(id, {
          id,
          name: data.name || data.deviceName || `Aircond Azan ${id}`,
          ip,
          host: data.host || data.mdns || '',
          rssi: data.rssi ?? -55,
          model: data.model || 'AC_AZAN_V2',
          online: true,
        })
      } catch {
        // Abaikan paket tidak sah
      }
    })

    sock.bind(0, () => {
      try {
        sock.setBroadcast(true)
        const payload = Buffer.from('DISCOVER_AC_AZAN')
        const targets = new Set(['255.255.255.255', ...subnets.map((s) => s.broadcast)])
        for (const t of targets) {
          sock.send(payload, 4210, t)
        }
        // Hantar kali kedua selepas 400ms untuk kestabilan Wi-Fi
        setTimeout(() => {
          if (closed) return
          for (const t of targets) {
            try { sock.send(payload, 4210, t) } catch {}
          }
        }, 400)
      } catch {
        // Abaikan ralat hantar
      }
      setTimeout(finish, timeoutMs)
    })
  })
}

async function httpSubnetScan(subnets) {
  const primary = subnets[0]
  if (!primary) return []
  const ips = []
  for (let i = 2; i <= 254; i++) {
    const ip = `${primary.prefix}.${i}`
    if (ip !== primary.address) ips.push(ip)
  }

  const found = []
  const batchSize = 48
  for (let i = 0; i < ips.length; i += batchSize) {
    const batch = ips.slice(i, i + batchSize)
    const results = await Promise.all(batch.map((ip) => probeHttpStatus(ip, 420)))
    for (const item of results) {
      if (item) found.push(item)
    }
  }
  return found
}

function acAzanDiscoveryPlugin() {
  return {
    name: 'acazan-lan-discovery',
    configureServer(server) {
      server.middlewares.use('/api/discover', async (_req, res) => {
        try {
          const subnets = getLocalSubnets()
          const byId = new Map()

          // 1. Cuba UDP broadcast port 4210 dahulu (pantas)
          const udpDevices = await udpDiscover(subnets, 1500)
          for (const d of udpDevices) byId.set(d.id, d)

          // 2. Jika UDP belum jumpa (cth. broadcast ditapis), buat imbasan HTTP /status subnet tempatan
          if (byId.size === 0) {
            const httpDevices = await httpSubnetScan(subnets)
            for (const d of httpDevices) byId.set(d.id, d)
          }

          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: true, devices: Array.from(byId.values()) }))
        } catch (err) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: false, devices: [], error: String(err?.message || err) }))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    acAzanDiscoveryPlugin(),
  ],
})
