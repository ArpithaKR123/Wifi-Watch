export type DeviceType = 'Router' | 'Laptop' | 'Phone' | 'Smart TV' | 'Unknown';

export type DeviceStatus = 'Online' | 'Offline' | 'New';

export type DeviceSource = 'live-probe' | 'arp-table' | 'manual';

export type NavSection =
  | 'dashboard'
  | 'devices'
  | 'history'
  | 'speedtest'
  | 'profile'
  | 'settings';

export interface DeviceRecord {
  id: string;
  name: string;
  ip: string;
  mac: string;
  vendor: string;
  osHardware: string;
  type: DeviceType;
  status: DeviceStatus;
  lastSeen: string;
  latencyMs?: number;
  source?: DeviceSource;
}

export interface ScanHistoryEntry {
  id: string;
  timestamp: string;
  networkName: string;
  subnet: string;
  durationSec: number;
  totalFound: number;
  onlineCount: number;
  newDevicesCount: number;
  status: 'Completed' | 'Alert Triggered';
}

export interface SpeedTestRun {
  id: string;
  timestamp: string;
  server: string;
  downloadMbps: number;
  uploadMbps: number;
  pingMs: number;
  jitterMs: number;
  quality: 'Optimal' | 'Moderate';
}

export interface NetworkSettings {
  networkName: string;
  subnet: string;
  autoScanEnabled: boolean;
  scanIntervalSec: number;
  alertPopupEnabled: boolean;
}

export interface LiveScanTelemetry {
  hostName: string;
  platform: string;
  interfacesCount: number;
  arpCount: number;
  dnsServers: string[];
  clientIp: string;
  durationSec: number;
  scannedAt: string;
  rxKbps?: number;
  txKbps?: number;
  uptimeSec?: number;
  streamConnected?: boolean;
}

