import { useState, useRef, useEffect } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  Info,
  MonitorSmartphone,
  MoreHorizontal,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { DeviceRecord, LiveScanTelemetry } from '../types/network';
import { filterDevices } from '../services/networkScanner';
import { DeviceStatusPill, DeviceTypeIcon } from './DeviceHelpers';

interface DashboardViewProps {
  devices: DeviceRecord[];
  networkName: string;
  subnet: string;
  lastScanTime: string | null;
  lastScanDurationSec: number;
  telemetry: LiveScanTelemetry | null;
  liveStreamEnabled: boolean;
  streamConnected: boolean;
  onToggleLiveStream: () => void;
  isScanning: boolean;
  scanProgress: number;
  unknownDevice: DeviceRecord | null;
  alertDismissed: boolean;
  showSummaryCards?: boolean;
  onScanNetwork: () => void;
  onOpenAddDevice: () => void;
  onViewAlertModal: (device: DeviceRecord) => void;
  onTrustDevice: (device: DeviceRecord) => void;
  onRemoveDevice: (deviceId: string) => void;
  onInspectDevice: (device: DeviceRecord) => void;
  onDismissAlert: () => void;
}

export function DashboardView({
  devices,
  networkName,
  subnet,
  lastScanTime,
  lastScanDurationSec,
  telemetry,
  liveStreamEnabled,
  streamConnected,
  onToggleLiveStream,
  isScanning,
  scanProgress,
  unknownDevice,
  alertDismissed,
  showSummaryCards = true,
  onScanNetwork,
  onOpenAddDevice,
  onViewAlertModal,
  onTrustDevice,
  onRemoveDevice,
  onInspectDevice,
  onDismissAlert,
}: DashboardViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [copiedMacId, setCopiedMacId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const totalCount = devices.length;
  const onlineCount = devices.filter((d) => d.status === 'Online').length;
  const newCount = devices.filter((d) => d.status === 'New').length;

  const filteredDevices = Array.from(
    new Map(
      filterDevices(devices, searchQuery, statusFilter).map((d) => [d.id, d])
    ).values()
  );

  const handleCopyMac = async (device: DeviceRecord) => {
    try {
      await navigator.clipboard.writeText(device.mac);
      setCopiedMacId(device.id);
      setTimeout(() => setCopiedMacId(null), 1500);
    } catch {
      setCopiedMacId(null);
    }
    setOpenMenuId(null);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Summary KPI Cards */}
      {showSummaryCards && (
        <section
          aria-label="Network Summary"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch"
        >
          <article className="bg-[#17233B] border border-[#263656] rounded-xl p-5 flex flex-col justify-between gap-3">
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[#98A7BD]">
                Total Devices
              </h2>
              <span className="w-9 h-9 rounded-lg bg-[#0F3147] text-[#32D6FF] flex items-center justify-center shrink-0">
                <MonitorSmartphone className="w-4 h-4" aria-hidden="true" />
              </span>
            </header>
            <div>
              <p className="text-3xl font-bold text-[#F4F7FB] tabular-nums">
                {totalCount}
              </p>
              <p className="text-xs text-[#98A7BD] mt-1 font-mono">
                Subnet {subnet}
              </p>
            </div>
          </article>

          <article className="bg-[#17233B] border border-[#263656] rounded-xl p-5 flex flex-col justify-between gap-3">
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[#98A7BD]">
                Online Devices
              </h2>
              <span className="w-9 h-9 rounded-lg bg-[#103229] text-[#35D07F] flex items-center justify-center shrink-0">
                <Wifi className="w-4 h-4" aria-hidden="true" />
              </span>
            </header>
            <div>
              <p className="text-3xl font-bold text-[#35D07F] tabular-nums">
                {onlineCount}
              </p>
              <p className="text-xs text-[#98A7BD] mt-1 font-mono tabular-nums">
                {telemetry
                  ? typeof telemetry.rxKbps === 'number'
                    ? `Rx ${telemetry.rxKbps} · Tx ${telemetry.txKbps ?? 0} kbps`
                    : `${telemetry.interfacesCount} interfaces · ${telemetry.arpCount} ARP`
                  : 'Live interface & ARP probes'}
              </p>
            </div>
          </article>

          <article className="bg-[#17233B] border border-[#263656] rounded-xl p-5 flex flex-col justify-between gap-3">
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[#98A7BD]">
                New / Unverified
              </h2>
              <span className="w-9 h-9 rounded-lg bg-[#332818] text-[#F7B84B] flex items-center justify-center shrink-0">
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
              </span>
            </header>
            <div>
              <p className="text-3xl font-bold text-[#F7B84B] tabular-nums">
                {newCount}
              </p>
              <p className="text-xs text-[#98A7BD] mt-1">
                Not yet in trusted allowlist
              </p>
            </div>
          </article>

          <article className="bg-[#17233B] border border-[#263656] rounded-xl p-5 flex flex-col justify-between gap-3">
            <header className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[#98A7BD]">
                Last Live Sync
              </h2>
              <span className="w-9 h-9 rounded-lg bg-[#0F3147] text-[#32D6FF] flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" aria-hidden="true" />
              </span>
            </header>
            <div>
              <p className="text-2xl font-bold font-mono text-[#F4F7FB] tabular-nums">
                {!lastScanTime ? '—' : lastScanTime}
              </p>
              <p className="text-xs text-[#98A7BD] mt-1">
                {!lastScanTime
                  ? 'Connecting live stream…'
                  : `${streamConnected ? 'Real-time' : 'Manual'} · ${lastScanDurationSec.toFixed(2)}s`}
              </p>
            </div>
          </article>
        </section>
      )}

      {/* Unknown Device Alert Banner */}
      {unknownDevice && !alertDismissed && (
        <section
          role="alert"
          aria-live="assertive"
          className="bg-[#351A28] border border-[#FF5C70] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="flex items-start md:items-center gap-3.5">
            <span className="w-10 h-10 rounded-lg bg-[#17233B] text-[#FF5C70] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-0.5">
              <h2 className="text-sm font-semibold text-[#FF5C70]">
                Unknown Device Connected to Network
              </h2>
              <p className="text-xs text-[#F4F7FB]">
                Unrecognized device{' '}
                <span className="font-mono font-semibold">
                  {unknownDevice.name}
                </span>{' '}
                ({unknownDevice.ip} · {unknownDevice.mac}) joined {networkName}.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onViewAlertModal(unknownDevice)}
              className="px-3.5 py-2 rounded-lg bg-[#FF5C70] hover:opacity-90 text-[#0B1220] text-xs font-semibold transition-opacity cursor-pointer"
            >
              View Alert
            </button>
            <button
              type="button"
              onClick={() => onTrustDevice(unknownDevice)}
              className="px-3.5 py-2 rounded-lg bg-[#35D07F] hover:opacity-90 text-[#0B1220] text-xs font-semibold transition-opacity cursor-pointer"
            >
              Trust Device
            </button>
            <button
              type="button"
              onClick={onDismissAlert}
              className="px-3.5 py-2 rounded-lg bg-[#17233B] hover:bg-[#1E2D4A] border border-[#263656] text-[#98A7BD] hover:text-[#F4F7FB] text-xs font-semibold transition-colors cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </section>
      )}

      {/* Scanning Loading Banner */}
      {isScanning && (
        <section
          aria-live="polite"
          className="bg-[#17233B] border border-[#32D6FF] rounded-xl p-5 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <RefreshCw
                className="w-4 h-4 text-[#32D6FF] animate-spin"
                aria-hidden="true"
              />
              <span className="text-sm font-semibold text-[#F4F7FB]">
                Scanning your authorized local network…
              </span>
            </div>
            <span className="font-mono text-xs text-[#32D6FF] tabular-nums">
              {scanProgress}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#111A2E] overflow-hidden">
            <div
              className="h-full bg-[#32D6FF] rounded-full transition-all duration-150"
              style={{ width: `${scanProgress}%` }}
            />
          </div>
        </section>
      )}

      {/* Connected Devices Table Card */}
      <section
        aria-label="Connected Devices"
        className="bg-[#17233B] border border-[#263656] rounded-xl flex flex-col overflow-visible"
      >
        {/* Toolbar */}
        <div className="p-5 border-b border-[#263656] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-lg font-semibold text-[#F4F7FB]">
              Connected Devices
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-[#111A2E] text-[#98A7BD] font-mono text-xs tabular-nums">
              {filteredDevices.length}
            </span>
            <button
              type="button"
              onClick={onToggleLiveStream}
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                liveStreamEnabled
                  ? 'bg-[#103229] text-[#35D07F]'
                  : 'bg-[#111A2E] text-[#98A7BD] hover:text-[#F4F7FB]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  liveStreamEnabled ? 'bg-[#35D07F] animate-pulse' : 'bg-[#98A7BD]'
                }`}
                aria-hidden="true"
              />
              <span>{liveStreamEnabled ? 'Live Feed On' : 'Live Feed Paused'}</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <label className="flex items-center gap-2 bg-[#111A2E] border border-[#263656] focus-within:border-[#32D6FF] rounded-lg px-3 py-2 sm:w-72 transition-colors">
              <Search
                className="w-4 h-4 text-[#98A7BD] shrink-0"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search IP, MAC, or device name..."
                className="w-full bg-transparent text-sm text-[#F4F7FB] placeholder-[#98A7BD] focus:outline-none"
              />
            </label>

            <select
              aria-label="Filter devices by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-[#111A2E] border border-[#263656] focus:border-[#32D6FF] rounded-lg px-3 py-2 text-sm font-semibold text-[#F4F7FB] focus:outline-none cursor-pointer"
            >
              <option value="All">All</option>
              <option value="Online">Online</option>
              <option value="Offline">Offline</option>
              <option value="New">New</option>
            </select>

            <button
              type="button"
              onClick={onOpenAddDevice}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#111A2E] hover:bg-[#1E2D4A] border border-[#263656] text-xs font-semibold text-[#F4F7FB] transition-colors whitespace-nowrap cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-[#32D6FF]" aria-hidden="true" />
              <span>Add Device</span>
            </button>
          </div>
        </div>

        {/* Empty State */}
        {devices.length === 0 ? (
          <div className="p-12 flex flex-col items-center justify-center text-center gap-4">
            <div className="w-16 h-16 rounded-full bg-[#0F3147] text-[#32D6FF] flex items-center justify-center">
              <WifiOff className="w-8 h-8" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1.5 max-w-md">
              <h3 className="text-lg font-semibold text-[#F4F7FB]">
                Ready to discover your network
              </h3>
              <p className="text-sm text-[#98A7BD]">
                No devices scanned yet. Start a network scan to discover
                devices.
              </p>
            </div>
            <button
              type="button"
              onClick={onScanNetwork}
              disabled={isScanning}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#32D6FF] hover:bg-[#1EC2EB] text-[#0B1220] text-sm font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Scan Network</span>
            </button>
          </div>
        ) : filteredDevices.length === 0 ? (
          <div className="p-10 text-center flex flex-col items-center gap-3">
            <p className="text-sm text-[#98A7BD]">
              No devices match "{searchQuery}" under the {statusFilter} filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('All');
              }}
              className="text-xs font-semibold text-[#32D6FF] hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto" ref={menuContainerRef}>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#263656] bg-[#111A2E]">
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-[#98A7BD]"
                  >
                    Device Name
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-[#98A7BD]"
                  >
                    IP Address
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-[#98A7BD]"
                  >
                    MAC Address
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-[#98A7BD]"
                  >
                    Device Type
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-[#98A7BD]"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-[#98A7BD]"
                  >
                    Latency
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-[#98A7BD]"
                  >
                    Last Seen
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-[#98A7BD] text-right"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263656]">
                {filteredDevices.map((device) => {
                  const isMenuOpen = openMenuId === device.id;
                  return (
                    <tr
                      key={device.id}
                      className="hover:bg-[#1E2D4A] transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-lg bg-[#111A2E] border border-[#263656] text-[#32D6FF] flex items-center justify-center shrink-0">
                            <DeviceTypeIcon
                              type={device.type}
                              className="w-4 h-4"
                            />
                          </span>
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm font-semibold text-[#F4F7FB] truncate">
                              {device.name}
                            </span>
                            <span className="text-xs text-[#98A7BD] truncate">
                              {device.vendor}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-[#F4F7FB] tabular-nums whitespace-nowrap">
                        {device.ip}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-[#98A7BD] tabular-nums whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <span>{device.mac}</span>
                          {copiedMacId === device.id && (
                            <Check
                              className="w-3.5 h-3.5 text-[#35D07F]"
                              aria-label="Copied"
                            />
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-[#98A7BD] whitespace-nowrap">
                        {device.type}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <DeviceStatusPill status={device.status} />
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-[#32D6FF] tabular-nums whitespace-nowrap">
                        {typeof device.latencyMs === 'number'
                          ? `${device.latencyMs} ms`
                          : '—'}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-[#98A7BD] tabular-nums whitespace-nowrap">
                        {device.lastSeen}
                      </td>
                      <td className="px-4 py-3.5 text-right relative">
                        <button
                          type="button"
                          aria-label={`Actions for ${device.name}`}
                          onClick={() =>
                            setOpenMenuId(isMenuOpen ? null : device.id)
                          }
                          className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-[#111A2E] border border-[#263656] text-[#98A7BD] hover:text-[#F4F7FB] hover:border-[#32D6FF] transition-colors cursor-pointer"
                        >
                          <MoreHorizontal
                            className="w-4 h-4"
                            aria-hidden="true"
                          />
                        </button>

                        {isMenuOpen && (
                          <div
                            role="menu"
                            className="absolute right-4 top-12 z-30 w-48 bg-[#1E2D4A] border border-[#263656] rounded-lg shadow-xl py-1 text-left"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                onInspectDevice(device);
                                setOpenMenuId(null);
                              }}
                              className="w-full px-3.5 py-2 text-xs font-medium text-[#F4F7FB] hover:bg-[#17233B] flex items-center gap-2.5 cursor-pointer"
                            >
                              <Info
                                className="w-3.5 h-3.5 text-[#32D6FF]"
                                aria-hidden="true"
                              />
                              <span>Inspect Device</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                onTrustDevice(device);
                                setOpenMenuId(null);
                              }}
                              className="w-full px-3.5 py-2 text-xs font-medium text-[#F4F7FB] hover:bg-[#17233B] flex items-center gap-2.5 cursor-pointer"
                            >
                              <ShieldCheck
                                className="w-3.5 h-3.5 text-[#35D07F]"
                                aria-hidden="true"
                              />
                              <span>Mark as Trusted</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleCopyMac(device)}
                              className="w-full px-3.5 py-2 text-xs font-medium text-[#F4F7FB] hover:bg-[#17233B] flex items-center gap-2.5 cursor-pointer"
                            >
                              <Copy
                                className="w-3.5 h-3.5 text-[#98A7BD]"
                                aria-hidden="true"
                              />
                              <span>Copy MAC Address</span>
                            </button>

                            <div className="my-1 border-t border-[#263656]" />

                            <button
                              type="button"
                              onClick={() => {
                                onRemoveDevice(device.id);
                                setOpenMenuId(null);
                              }}
                              className="w-full px-3.5 py-2 text-xs font-medium text-[#FF5C70] hover:bg-[#17233B] flex items-center gap-2.5 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Remove Entry</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
