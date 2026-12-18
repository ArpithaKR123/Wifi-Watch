import crypto from 'node:crypto';
import dns from 'node:dns';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3000;

interface DiscoveredDevicePayload {
  name: string;
  ip: string;
  mac: string;
  vendor: string;
  osHardware: string;
  type: 'Router' | 'Laptop' | 'Phone' | 'Smart TV' | 'Unknown';
  status: 'Online' | 'Offline' | 'New';
  lastSeen: string;
  latencyMs?: number;
  source: 'live-probe' | 'arp-table';
}

const OUI_VENDORS: Record<string, string> = {
  '3C:22:FB': 'Apple Inc.',
  'F0:18:98': 'Apple Inc.',
  'A4:83:E7': 'Apple Inc.',
  'DC:A6:32': 'Raspberry Pi / Google',
  'D8:3A:DD': 'Raspberry Pi Trading',
  '24:6F:28': 'Espressif Inc.',
  'A4:2B:8C': 'ASUS Network Systems',
  '78:28:CA': 'Sonos / LG Electronics',
  '00:1A:2B': 'Ayecom / Lenovo Group',
  'B8:27:EB': 'Raspberry Pi Foundation',
  'E4:5F:01': 'Raspberry Pi Trading',
  '00:50:56': 'VMware Virtual NIC',
  '42:00:4E': 'Cloud Virtual Network Interface',
};

function resolveVendor(mac: string): string {
  const upper = mac.toUpperCase();
  const prefix = upper.slice(0, 8);
  if (OUI_VENDORS[prefix]) {
    return OUI_VENDORS[prefix];
  }
  const firstByte = Number.parseInt(upper.slice(0, 2), 16);
  if (!Number.isNaN(firstByte) && (firstByte & 0x02) !== 0) {
    return 'Locally Administered / Private MAC';
  }
  return 'IEEE Registered Interface';
}

function parseUserAgent(ua: string): {
  label: string;
  osHardware: string;
  type: 'Laptop' | 'Phone' | 'Unknown';
} {
  const lower = ua.toLowerCase();
  let deviceType: 'Laptop' | 'Phone' | 'Unknown' = 'Laptop';
  let osName = 'Desktop Browser';

  if (lower.includes('iphone')) {
    deviceType = 'Phone';
    osName = 'iOS · iPhone';
  } else if (lower.includes('android')) {
    deviceType = 'Phone';
    osName = 'Android Mobile';
  } else if (lower.includes('ipad')) {
    deviceType = 'Phone';
    osName = 'iPadOS Tablet';
  } else if (lower.includes('mac os x') || lower.includes('macintosh')) {
    deviceType = 'Laptop';
    osName = 'macOS Workstation';
  } else if (lower.includes('windows')) {
    deviceType = 'Laptop';
    osName = 'Windows Workstation';
  } else if (lower.includes('cros')) {
    deviceType = 'Laptop';
    osName = 'ChromeOS Client';
  } else if (lower.includes('linux')) {
    deviceType = 'Laptop';
    osName = 'Linux Workstation';
  } else {
    deviceType = 'Unknown';
  }

  let browser = 'Web Browser';
  if (lower.includes('edg/')) browser = 'Microsoft Edge';
  else if (lower.includes('chrome/') && !lower.includes('chromium')) browser = 'Google Chrome';
  else if (lower.includes('firefox/')) browser = 'Mozilla Firefox';
  else if (lower.includes('safari/') && !lower.includes('chrome/')) browser = 'Apple Safari';

  return {
    label: `This ${deviceType === 'Phone' ? 'Mobile Device' : 'Workstation'} (${browser})`,
    osHardware: `${osName} · ${browser}`,
    type: deviceType,
  };
}

function extractClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const raw = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0]
      : req.socket.remoteAddress || '127.0.0.1';
  const cleaned = raw.trim().replace(/^::ffff:/, '');
  return cleaned || '127.0.0.1';
}

function probeTcpLatency(host: string, port: number, timeoutMs = 240): Promise<number | null> {
  return new Promise((resolve) => {
    const start = performance.now();
    const socket = net.createConnection({ host, port });
    let settled = false;

    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(ok ? Math.max(1, Math.round(performance.now() - start)) : null);
    };

    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
  });
}

async function probeHostFastLatency(host: string): Promise<number | null> {
  const ports = [80, 443, 53, 22];
  const results = await Promise.all(ports.map((p) => probeTcpLatency(host, p, 200)));
  const valid = results.filter((ms): ms is number => ms !== null);
  return valid.length > 0 ? Math.min(...valid) : null;
}

async function readLocalArpNeighbors(): Promise<
  Array<{ ip: string; mac: string; iface: string }>
> {
  const entries: Array<{ ip: string; mac: string; iface: string }> = [];

  try {
    const raw = await fs.readFile('/proc/net/arp', 'utf8');
    const lines = raw.trim().split('\n').slice(1);
    for (const line of lines) {
      const parts = line.trim().split(/\s+/);
      if (parts.length >= 6) {
        const ip = parts[0];
        const mac = parts[3].toUpperCase();
        const iface = parts[5];
        if (mac && mac !== '00:00:00:00:00:00') {
          entries.push({ ip, mac, iface });
        }
      }
    }
    return entries;
  } catch {
    // /proc/net/arp unavailable on non-Linux hosts
  }

  try {
    const out = await new Promise<string>((resolve) => {
      execFile('arp', ['-a'], { timeout: 500 }, (err, stdout) => {
        resolve(err ? '' : stdout);
      });
    });
    for (const line of out.split('\n')) {
      const ipMatch = line.match(/(\d{1,3}(?:\.\d{1,3}){3})/);
      const macMatch = line.match(/([0-9a-fA-F]{1,2}(?:[:-][0-9a-fA-F]{1,2}){5})/);
      if (ipMatch && macMatch) {
        const normalizedMac = macMatch[1].replace(/-/g, ':').toUpperCase();
        if (normalizedMac !== 'FF:FF:FF:FF:FF:FF' && normalizedMac !== '00:00:00:00:00:00') {
          entries.push({
            ip: ipMatch[1],
            mac: normalizedMac,
            iface: 'lan',
          });
        }
      }
    }
  } catch {
    // arp command unavailable
  }

  return entries;
}

let prevNetCounters: { ts: number; rxBytes: number; txBytes: number } | null = null;

async function readInterfaceThroughputKbps(): Promise<{
  rxKbps: number;
  txKbps: number;
}> {
  try {
    const raw = await fs.readFile('/proc/net/dev', 'utf8');
    const lines = raw.trim().split('\n').slice(2);
    let totalRx = 0;
    let totalTx = 0;
    for (const line of lines) {
      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) continue;
      const iface = line.slice(0, colonIdx).trim();
      if (iface === 'lo') continue;
      const fields = line.slice(colonIdx + 1).trim().split(/\s+/);
      if (fields.length >= 9) {
        totalRx += Number(fields[0]) || 0;
        totalTx += Number(fields[8]) || 0;
      }
    }
    const now = performance.now();
    let rxKbps = 0;
    let txKbps = 0;
    if (prevNetCounters && now > prevNetCounters.ts) {
      const elapsedSec = (now - prevNetCounters.ts) / 1000;
      const dRx = Math.max(0, totalRx - prevNetCounters.rxBytes);
      const dTx = Math.max(0, totalTx - prevNetCounters.txBytes);
      rxKbps = Number(((dRx * 8) / (elapsedSec * 1000)).toFixed(1));
      txKbps = Number(((dTx * 8) / (elapsedSec * 1000)).toFixed(1));
    }
    prevNetCounters = { ts: now, rxBytes: totalRx, txBytes: totalTx };
    return { rxKbps, txKbps };
  } catch {
    return { rxKbps: 0, txKbps: 0 };
  }
}

async function collectLiveNetworkSnapshot(req: Request) {
  const scanStart = performance.now();
  const devices: DiscoveredDevicePayload[] = [];
  const seenKeys = new Set<string>();

  // 1. Live client browser endpoint connecting to WiFiWatch
  const clientIp = extractClientIp(req);
  const ua = String(req.headers['user-agent'] || '');
  const parsedUa = parseUserAgent(ua);
  const clientMacKey = `CLIENT-${clientIp.slice(0, 20)}`;

  devices.push({
    name: parsedUa.label,
    ip: clientIp,
    mac: clientMacKey,
    vendor: 'Active Browser Session',
    osHardware: parsedUa.osHardware,
    type: parsedUa.type,
    status: 'Online',
    lastSeen: 'Just now',
    latencyMs: 1,
    source: 'live-probe',
  });
  seenKeys.add(clientIp);

  // 2. Real OS network interfaces on host runtime
  const interfaces = os.networkInterfaces();
  let interfaceCount = 0;
  for (const [ifaceName, addrs] of Object.entries(interfaces)) {
    if (!addrs) continue;
    for (const info of addrs) {
      if (info.internal || info.family !== 'IPv4') continue;
      interfaceCount += 1;
      if (seenKeys.has(info.address)) continue;
      seenKeys.add(info.address);
      const normalizedMac =
        info.mac && info.mac !== '00:00:00:00:00:00'
          ? info.mac.toUpperCase()
          : `IFACE-${ifaceName.toUpperCase()}`;

      devices.push({
        name: `${os.hostname()}-${ifaceName}`,
        ip: info.address,
        mac: normalizedMac,
        vendor:
          info.mac && info.mac !== '00:00:00:00:00:00'
            ? resolveVendor(normalizedMac)
            : 'Host Virtual Interface',
        osHardware: `${os.type()} ${os.release()} · ${info.cidr || ifaceName}`,
        type: 'Router',
        status: 'Online',
        lastSeen: 'Just now',
        latencyMs: 1,
        source: 'live-probe',
      });
    }
  }

  // 3. Parallel fetch: ARP neighbor table, interface Rx/Tx counters, and DNS TCP probes
  const dnsServers = dns
    .getServers()
    .filter((ip) => ip && ip !== '127.0.0.1' && ip !== '::1')
    .slice(0, 2);

  const [arpNeighbors, netRates, dnsResults] = await Promise.all([
    readLocalArpNeighbors(),
    readInterfaceThroughputKbps(),
    Promise.all(
      dnsServers.map(async (dnsIp) => ({
        dnsIp,
        rtt: await probeTcpLatency(dnsIp, 53, 250),
      }))
    ),
  ]);

  // Measure latency for discovered ARP neighbors in parallel (capped to 16 hosts)
  const uniqueArp = arpNeighbors.filter((n) => !seenKeys.has(n.ip)).slice(0, 16);
  const arpLatencies = await Promise.all(
    uniqueArp.map((n) => probeHostFastLatency(n.ip))
  );

  uniqueArp.forEach((neighbor, idx) => {
    seenKeys.add(neighbor.ip);
    const isGateway = neighbor.ip.endsWith('.1');
    const rtt = arpLatencies[idx];
    devices.push({
      name: isGateway
        ? `Gateway-${neighbor.ip}`
        : `LAN-Host-${neighbor.ip.split('.').pop()}`,
      ip: neighbor.ip,
      mac: neighbor.mac,
      vendor: resolveVendor(neighbor.mac),
      osHardware: `ARP Neighbor (${neighbor.iface})`,
      type: isGateway ? 'Router' : 'Unknown',
      status: 'Online',
      lastSeen: 'Just now',
      ...(rtt !== null ? { latencyMs: rtt } : {}),
      source: 'arp-table',
    });
  });

  for (const { dnsIp, rtt } of dnsResults) {
    if (seenKeys.has(dnsIp) || rtt === null) continue;
    seenKeys.add(dnsIp);
    devices.push({
      name: `Upstream-DNS (${dnsIp})`,
      ip: dnsIp,
      mac: `DNS-${dnsIp.replace(/[^0-9A-Fa-f]/g, '').slice(0, 12)}`,
      vendor: 'Configured DNS Resolver',
      osHardware: 'TCP/53 Reachable Gateway',
      type: 'Router',
      status: 'Online',
      lastSeen: 'Just now',
      latencyMs: rtt,
      source: 'live-probe',
    });
  }

  const durationSec = Number(
    Math.max(0.05, (performance.now() - scanStart) / 1000).toFixed(2)
  );

  return {
    devices,
    telemetry: {
      hostName: os.hostname(),
      platform: `${os.type()} ${os.arch()}`,
      interfacesCount: interfaceCount,
      arpCount: arpNeighbors.length,
      dnsServers,
      clientIp,
      durationSec,
      scannedAt: new Date().toISOString(),
      rxKbps: netRates.rxKbps,
      txKbps: netRates.txKbps,
      uptimeSec: Math.round(os.uptime()),
    },
  };
}

const SPEED_CHUNK = crypto.randomBytes(65536);

async function startServer() {
  const app = express();
  app.set('trust proxy', true);

  // Instant live network inspection endpoint
  app.get('/api/network/scan', async (req: Request, res: Response) => {
    try {
      const snapshot = await collectLiveNetworkSnapshot(req);
      res.setHeader('Cache-Control', 'no-store');
      res.json(snapshot);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Live scan failed',
      });
    }
  });

  // Real-time Server-Sent Events (SSE) telemetry & device stream
  app.get('/api/network/stream', async (req: Request, res: Response) => {
    const rawInterval = Number(req.query.intervalMs) || 3000;
    const intervalMs = Math.min(15000, Math.max(2000, Math.round(rawInterval)));

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let closed = false;
    let inFlight = false;

    const pushSnapshot = async () => {
      if (closed || inFlight) return;
      inFlight = true;
      try {
        const snapshot = await collectLiveNetworkSnapshot(req);
        if (!closed) {
          res.write(`event: snapshot\ndata: ${JSON.stringify(snapshot)}\n\n`);
        }
      } catch {
        // Keep stream resilient across transient probe timeouts
      } finally {
        inFlight = false;
      }
    };

    await pushSnapshot();
    const timer = setInterval(() => {
      void pushSnapshot();
    }, intervalMs);

    const keepAlive = setInterval(() => {
      if (!closed) {
        res.write(`: heartbeat ${Date.now()}\n\n`);
      }
    }, 15000);

    req.on('close', () => {
      closed = true;
      clearInterval(timer);
      clearInterval(keepAlive);
    });
  });

  // Real HTTP ping endpoint for latency & jitter measurement
  app.get('/api/speedtest/ping', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, serverTs: Date.now() });
  });

  // Real binary stream download test endpoint
  app.get('/api/speedtest/download', (req: Request, res: Response) => {
    const requested = Number(req.query.bytes) || 3 * 1024 * 1024;
    const totalBytes = Math.min(6 * 1024 * 1024, Math.max(65536, Math.floor(requested)));

    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Length', String(totalBytes));

    let sent = 0;
    const pump = () => {
      while (sent < totalBytes) {
        const remaining = totalBytes - sent;
        const slice =
          remaining >= SPEED_CHUNK.length
            ? SPEED_CHUNK
            : SPEED_CHUNK.subarray(0, remaining);
        sent += slice.length;
        const canContinue = res.write(slice);
        if (!canContinue && sent < totalBytes) {
          res.once('drain', pump);
          return;
        }
      }
      res.end();
    };
    pump();
  });

  // Real binary upload test endpoint
  app.post(
    '/api/speedtest/upload',
    express.raw({ type: '*/*', limit: '8mb' }),
    (req: Request, res: Response) => {
      const receivedBytes = Buffer.isBuffer(req.body) ? req.body.length : 0;
      res.setHeader('Cache-Control', 'no-store');
      res.json({ receivedBytes, serverTs: Date.now() });
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WiFiWatch server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
