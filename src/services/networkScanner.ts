import {
  DeviceRecord,
  DeviceType,
  LiveScanTelemetry,
  SpeedTestRun,
} from '../types/network';

export function toSafeDocId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '-');
  return (cleaned || `id-${Date.now()}`).slice(0, 128);
}

export function formatTimeNow(): string {
  return new Date().toTimeString().slice(0, 8);
}

export function filterDevices(
  devices: DeviceRecord[],
  query: string,
  statusFilter: string
): DeviceRecord[] {
  const q = query.trim().toLowerCase();
  return devices.filter((device) => {
    if (statusFilter !== 'All' && device.status !== statusFilter) {
      return false;
    }
    if (!q) return true;
    return (
      device.name.toLowerCase().includes(q) ||
      device.ip.toLowerCase().includes(q) ||
      device.mac.toLowerCase().includes(q) ||
      device.vendor.toLowerCase().includes(q)
    );
  });
}

export function detectUnknownDevices(
  devices: DeviceRecord[],
  trustedMacs: Set<string>
): DeviceRecord[] {
  return devices.filter(
    (d) => !trustedMacs.has(d.mac) && d.status !== 'Offline'
  );
}

export interface BrowserNetworkSnapshot {
  online: boolean;
  effectiveType: string | null;
  downlinkMbps: number | null;
  rttMs: number | null;
}

export function getBrowserNetworkSnapshot(): BrowserNetworkSnapshot {
  if (typeof navigator === 'undefined') {
    return {
      online: true,
      effectiveType: null,
      downlinkMbps: null,
      rttMs: null,
    };
  }
  const nav = navigator as Navigator & {
    connection?: {
      effectiveType?: string;
      downlink?: number;
      rtt?: number;
    };
  };
  const conn = nav.connection;
  return {
    online: navigator.onLine,
    effectiveType: conn?.effectiveType ? conn.effectiveType.toUpperCase() : null,
    downlinkMbps: typeof conn?.downlink === 'number' ? conn.downlink : null,
    rttMs: typeof conn?.rtt === 'number' ? conn.rtt : null,
  };
}

export interface RawScanDevice {
  name: string;
  ip: string;
  mac: string;
  vendor: string;
  osHardware: string;
  type: DeviceType;
  status: 'Online' | 'Offline' | 'New';
  lastSeen: string;
  latencyMs?: number;
  source: 'live-probe' | 'arp-table';
}

export interface RawNetworkSnapshot {
  devices: RawScanDevice[];
  telemetry: LiveScanTelemetry;
}

export function mergeLiveSnapshot(
  payload: RawNetworkSnapshot,
  trustedMacs: Set<string>,
  existingDevices: DeviceRecord[],
  streamConnected = false
): {
  devices: DeviceRecord[];
  telemetry: LiveScanTelemetry;
} {
  const discoveredMap = new Map<string, DeviceRecord>();
  const nowStr = formatTimeNow();

  for (const raw of payload.devices) {
    const docId = toSafeDocId(`dev-${raw.mac}-${raw.ip}`);
    const isTrusted = trustedMacs.has(raw.mac);
    discoveredMap.set(docId, {
      id: docId,
      name: raw.name.slice(0, 80),
      ip: raw.ip.slice(0, 64),
      mac: raw.mac.slice(0, 32),
      vendor: raw.vendor.slice(0, 80),
      osHardware: raw.osHardware.slice(0, 120),
      type: raw.type,
      status: isTrusted ? 'Online' : 'New',
      lastSeen: nowStr,
      latencyMs: raw.latencyMs,
      source: raw.source,
    });
  }

  for (const prev of existingDevices) {
    if (!discoveredMap.has(prev.id)) {
      discoveredMap.set(prev.id, {
        ...prev,
        status: prev.source === 'manual' ? prev.status : 'Offline',
      });
    }
  }

  return {
    devices: Array.from(discoveredMap.values()),
    telemetry: {
      ...payload.telemetry,
      streamConnected,
    },
  };
}

export async function runLiveNetworkScan(
  trustedMacs: Set<string>,
  existingDevices: DeviceRecord[]
): Promise<{
  devices: DeviceRecord[];
  telemetry: LiveScanTelemetry;
}> {
  const response = await fetch('/api/network/scan', { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Network scan failed (${response.status})`);
  }
  const payload = (await response.json()) as RawNetworkSnapshot;
  return mergeLiveSnapshot(payload, trustedMacs, existingDevices, false);
}

export function subscribeLiveNetworkStream(
  intervalMs: number,
  onSnapshot: (snapshot: RawNetworkSnapshot) => void,
  onConnectionChange?: (connected: boolean) => void
): () => void {
  if (typeof EventSource === 'undefined') {
    return () => {};
  }

  const clamped = Math.min(15000, Math.max(2000, Math.round(intervalMs)));
  const source = new EventSource(`/api/network/stream?intervalMs=${clamped}`);

  const handleSnapshot = (evt: MessageEvent) => {
    try {
      const parsed = JSON.parse(String(evt.data)) as RawNetworkSnapshot;
      onConnectionChange?.(true);
      onSnapshot(parsed);
    } catch {
      // Ignore malformed SSE event payload
    }
  };

  source.addEventListener('snapshot', handleSnapshot as EventListener);
  source.onopen = () => onConnectionChange?.(true);
  source.onerror = () => onConnectionChange?.(false);

  return () => {
    source.removeEventListener('snapshot', handleSnapshot as EventListener);
    source.close();
    onConnectionChange?.(false);
  };
}

export interface SpeedTestProgress {
  phase: 'ping' | 'download' | 'upload' | 'complete';
  label: string;
  downloadMbps?: number;
  uploadMbps?: number;
  pingMs?: number;
  jitterMs?: number;
}

export async function runRealSpeedTest(
  onProgress: (progress: SpeedTestProgress) => void
): Promise<SpeedTestRun> {
  // 1. Live latency & jitter probes
  onProgress({ phase: 'ping', label: 'Measuring Latency…' });
  const rtts: number[] = [];
  for (let i = 0; i < 5; i += 1) {
    const t0 = performance.now();
    const res = await fetch(`/api/speedtest/ping?i=${i}`, {
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error(`Ping probe failed (${res.status})`);
    }
    await res.json();
    rtts.push(Math.max(1, performance.now() - t0));
  }

  const samples = rtts.length > 2 ? rtts.slice(1) : rtts;
  const avgPing = Math.round(
    samples.reduce((sum, v) => sum + v, 0) / samples.length
  );

  let jitterSum = 0;
  for (let i = 1; i < samples.length; i += 1) {
    jitterSum += Math.abs(samples[i] - samples[i - 1]);
  }
  const jitterMs = Number(
    (samples.length > 1 ? jitterSum / (samples.length - 1) : 0).toFixed(1)
  );

  onProgress({
    phase: 'download',
    label: 'Streaming Download…',
    pingMs: avgPing,
    jitterMs,
  });

  // 2. Real streaming binary HTTP download measurement (3 MB)
  const dlBytesTarget = 3 * 1024 * 1024;
  const dlStart = performance.now();
  const dlRes = await fetch(`/api/speedtest/download?bytes=${dlBytesTarget}`, {
    cache: 'no-store',
  });
  if (!dlRes.ok) {
    throw new Error(`Download probe failed (${dlRes.status})`);
  }

  let dlReceived = 0;
  if (dlRes.body) {
    const reader = dlRes.body.getReader();
    let lastEmit = performance.now();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        dlReceived += value.byteLength;
        const now = performance.now();
        if (now - lastEmit >= 90) {
          lastEmit = now;
          const elapsedSec = Math.max(0.01, (now - dlStart) / 1000);
          const liveMbps = Number(
            ((dlReceived * 8) / (elapsedSec * 1_000_000)).toFixed(1)
          );
          onProgress({
            phase: 'download',
            label: 'Streaming Download…',
            pingMs: avgPing,
            jitterMs,
            downloadMbps: liveMbps,
          });
        }
      }
    }
  } else {
    const dlBuffer = await dlRes.arrayBuffer();
    dlReceived = dlBuffer.byteLength;
  }

  const dlSeconds = Math.max(0.01, (performance.now() - dlStart) / 1000);
  const downloadMbps = Number(
    ((dlReceived * 8) / (dlSeconds * 1_000_000)).toFixed(1)
  );

  onProgress({
    phase: 'upload',
    label: 'Streaming Upload…',
    pingMs: avgPing,
    jitterMs,
    downloadMbps,
  });

  // 3. Real progressive binary HTTP upload measurement (4 x 512 KB = 2 MB)
  const chunkSize = 512 * 1024;
  const chunkCount = 4;
  const ulChunk = new Uint8Array(chunkSize);
  for (let i = 0; i < chunkSize; i += 4096) {
    ulChunk[i] = (i >> 8) & 0xff;
  }

  let totalUploaded = 0;
  const ulStart = performance.now();
  for (let c = 0; c < chunkCount; c += 1) {
    const ulRes = await fetch('/api/speedtest/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: ulChunk,
    });
    if (!ulRes.ok) {
      throw new Error(`Upload probe failed (${ulRes.status})`);
    }
    const ulJson = (await ulRes.json()) as { receivedBytes: number };
    totalUploaded += ulJson.receivedBytes || chunkSize;
    const elapsedSec = Math.max(0.01, (performance.now() - ulStart) / 1000);
    const liveUpload = Number(
      ((totalUploaded * 8) / (elapsedSec * 1_000_000)).toFixed(1)
    );
    onProgress({
      phase: 'upload',
      label: 'Streaming Upload…',
      pingMs: avgPing,
      jitterMs,
      downloadMbps,
      uploadMbps: liveUpload,
    });
  }

  const ulSeconds = Math.max(0.01, (performance.now() - ulStart) / 1000);
  const uploadMbps = Number(
    ((totalUploaded * 8) / (ulSeconds * 1_000_000)).toFixed(1)
  );

  onProgress({
    phase: 'complete',
    label: 'Test Complete',
    pingMs: avgPing,
    jitterMs,
    downloadMbps,
    uploadMbps,
  });

  const serverHost =
    typeof window !== 'undefined' && window.location.host
      ? window.location.host
      : 'Local HTTP Endpoint';

  return {
    id: `spd-${Date.now()}`,
    timestamp: `Today, ${formatTimeNow()}`,
    server: serverHost,
    downloadMbps,
    uploadMbps,
    pingMs: avgPing,
    jitterMs,
    quality: avgPing <= 60 ? 'Optimal' : 'Moderate',
  };
}
