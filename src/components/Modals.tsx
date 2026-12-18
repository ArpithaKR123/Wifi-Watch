import { useState } from 'react';
import { PlusCircle, ShieldAlert, X } from 'lucide-react';
import { DeviceRecord, DeviceType } from '../types/network';
import { DeviceStatusPill, DeviceTypeIcon } from './DeviceHelpers';

interface SecurityAlertModalProps {
  device: DeviceRecord | null;
  networkName: string;
  onClose: () => void;
  onTrust: (device: DeviceRecord) => void;
  onRemove: (deviceId: string) => void;
}

export function SecurityAlertModal({
  device,
  networkName,
  onClose,
  onTrust,
  onRemove,
}: SecurityAlertModalProps) {
  if (!device) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="security-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1220]/80 backdrop-blur-sm"
    >
      <div className="w-full max-w-md bg-[#17233B] border border-[#FF5C70] rounded-xl p-6 flex flex-col gap-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-lg bg-[#351A28] text-[#FF5C70] flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="security-modal-title"
                className="text-lg font-semibold text-[#FF5C70]"
              >
                Security Alert
              </h2>
              <p className="text-xs text-[#98A7BD]">
                Unverified device detected on {networkName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close security alert"
            className="w-8 h-8 rounded-lg bg-[#111A2E] text-[#98A7BD] hover:text-[#F4F7FB] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="bg-[#111A2E] border border-[#263656] rounded-lg p-4 flex flex-col gap-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#98A7BD]">Device Name</span>
            <span className="font-mono text-[#F4F7FB]">{device.name}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#98A7BD]">IP Address</span>
            <span className="font-mono text-[#F4F7FB] tabular-nums">
              {device.ip}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#98A7BD]">MAC / ID</span>
            <span className="font-mono text-[#F4F7FB] tabular-nums">
              {device.mac}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#98A7BD]">Device Type</span>
            <span className="text-[#F7B84B] font-medium">
              {device.type} (Unverified)
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => onRemove(device.id)}
            className="px-4 py-2 rounded-lg bg-[#351A28] hover:opacity-90 text-[#FF5C70] text-xs font-semibold cursor-pointer"
          >
            Remove Entry
          </button>
          <button
            type="button"
            onClick={() => onTrust(device)}
            className="px-4 py-2 rounded-lg bg-[#35D07F] hover:opacity-90 text-[#0B1220] text-xs font-semibold cursor-pointer"
          >
            Trust Device
          </button>
        </div>
      </div>
    </div>
  );
}

interface InspectDeviceModalProps {
  device: DeviceRecord | null;
  onClose: () => void;
  onTrust: (device: DeviceRecord) => void;
}

export function InspectDeviceModal({
  device,
  onClose,
  onTrust,
}: InspectDeviceModalProps) {
  if (!device) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspect-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1220]/80 backdrop-blur-sm"
    >
      <div className="w-full max-w-md bg-[#17233B] border border-[#263656] rounded-xl p-6 flex flex-col gap-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-lg bg-[#0F3147] text-[#32D6FF] flex items-center justify-center shrink-0">
              <DeviceTypeIcon type={device.type} className="w-5 h-5" />
            </span>
            <div>
              <h2
                id="inspect-modal-title"
                className="text-lg font-semibold text-[#F4F7FB]"
              >
                {device.name}
              </h2>
              <p className="text-xs text-[#98A7BD]">{device.vendor}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close device details"
            className="w-8 h-8 rounded-lg bg-[#111A2E] text-[#98A7BD] hover:text-[#F4F7FB] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="bg-[#111A2E] border border-[#263656] rounded-lg p-4 flex flex-col gap-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#98A7BD]">Status</span>
            <DeviceStatusPill status={device.status} />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#98A7BD]">IP Address</span>
            <span className="font-mono text-[#F4F7FB] tabular-nums">
              {device.ip}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#98A7BD]">MAC / ID</span>
            <span className="font-mono text-[#F4F7FB] tabular-nums">
              {device.mac}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#98A7BD]">Hardware / OS</span>
            <span className="text-[#F4F7FB] text-right">{device.osHardware}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#98A7BD]">Measured Ping</span>
            <span className="font-mono text-[#32D6FF] tabular-nums">
              {typeof device.latencyMs === 'number'
                ? `${device.latencyMs} ms`
                : '—'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#98A7BD]">Discovery Source</span>
            <span className="font-mono text-[#98A7BD]">
              {device.source || 'live-probe'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#98A7BD]">Last Seen</span>
            <span className="font-mono text-[#98A7BD]">{device.lastSeen}</span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5">
          {device.status !== 'Online' && (
            <button
              type="button"
              onClick={() => {
                onTrust(device);
                onClose();
              }}
              className="px-4 py-2 rounded-lg bg-[#35D07F] hover:opacity-90 text-[#0B1220] text-xs font-semibold cursor-pointer"
            >
              Mark as Trusted
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#111A2E] hover:bg-[#1E2D4A] border border-[#263656] text-[#F4F7FB] text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

interface AddDeviceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddDevice: (input: {
    name: string;
    ip: string;
    mac: string;
    vendor: string;
    osHardware: string;
    type: DeviceType;
    trusted: boolean;
  }) => void;
}

export function AddDeviceModal({
  isOpen,
  onClose,
  onAddDevice,
}: AddDeviceModalProps) {
  const [name, setName] = useState('');
  const [ip, setIp] = useState('');
  const [mac, setMac] = useState('');
  const [vendor, setVendor] = useState('');
  const [osHardware, setOsHardware] = useState('');
  const [type, setType] = useState<DeviceType>('Laptop');
  const [trusted, setTrusted] = useState(true);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !ip.trim() || !mac.trim()) return;
    onAddDevice({
      name: name.trim(),
      ip: ip.trim(),
      mac: mac.trim().toUpperCase(),
      vendor: vendor.trim() || 'Registered Hardware',
      osHardware: osHardware.trim() || `${type} Client`,
      type,
      trusted,
    });
    setName('');
    setIp('');
    setMac('');
    setVendor('');
    setOsHardware('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-device-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1220]/80 backdrop-blur-sm"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-[#17233B] border border-[#263656] rounded-xl p-6 flex flex-col gap-4 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-lg bg-[#0F3147] text-[#32D6FF] flex items-center justify-center shrink-0">
              <PlusCircle className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="add-device-title"
                className="text-lg font-semibold text-[#F4F7FB]"
              >
                Register Network Device
              </h2>
              <p className="text-xs text-[#98A7BD]">
                Save a known local router, workstation, or IoT host
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg bg-[#111A2E] text-[#98A7BD] hover:text-[#F4F7FB] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-[#98A7BD]">
              Device Name *
            </span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Home-Router-AX"
              className="px-3 py-2 rounded-lg bg-[#111A2E] border border-[#263656] focus:border-[#32D6FF] text-sm text-[#F4F7FB] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-[#98A7BD]">
                IP Address *
              </span>
              <input
                type="text"
                required
                value={ip}
                onChange={(e) => setIp(e.target.value)}
                placeholder="192.168.1.1"
                className="px-3 py-2 rounded-lg bg-[#111A2E] border border-[#263656] focus:border-[#32D6FF] font-mono text-xs text-[#F4F7FB] focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-[#98A7BD]">
                MAC Address *
              </span>
              <input
                type="text"
                required
                value={mac}
                onChange={(e) => setMac(e.target.value)}
                placeholder="AA:BB:CC:DD:EE:FF"
                className="px-3 py-2 rounded-lg bg-[#111A2E] border border-[#263656] focus:border-[#32D6FF] font-mono text-xs text-[#F4F7FB] focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-[#98A7BD]">
                Device Type
              </span>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as DeviceType)}
                className="px-3 py-2 rounded-lg bg-[#111A2E] border border-[#263656] focus:border-[#32D6FF] text-sm text-[#F4F7FB] focus:outline-none cursor-pointer"
              >
                <option value="Router">Router</option>
                <option value="Laptop">Laptop</option>
                <option value="Phone">Phone</option>
                <option value="Smart TV">Smart TV</option>
                <option value="Unknown">Unknown</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-[#98A7BD]">
                Vendor
              </span>
              <input
                type="text"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                placeholder="Apple / ASUS / TP-Link"
                className="px-3 py-2 rounded-lg bg-[#111A2E] border border-[#263656] focus:border-[#32D6FF] text-sm text-[#F4F7FB] focus:outline-none"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-[#98A7BD]">
              OS / Hardware Notes
            </span>
            <input
              type="text"
              value={osHardware}
              onChange={(e) => setOsHardware(e.target.value)}
              placeholder="macOS 15 · Wi-Fi 6"
              className="px-3 py-2 rounded-lg bg-[#111A2E] border border-[#263656] focus:border-[#32D6FF] text-sm text-[#F4F7FB] focus:outline-none"
            />
          </label>

          <label className="flex items-center gap-2.5 pt-1 text-xs text-[#F4F7FB] cursor-pointer">
            <input
              type="checkbox"
              checked={trusted}
              onChange={(e) => setTrusted(e.target.checked)}
              className="w-4 h-4 accent-[#35D07F]"
            />
            <span>Add MAC to Trusted Allowlist immediately</span>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#111A2E] hover:bg-[#1E2D4A] border border-[#263656] text-[#F4F7FB] text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#32D6FF] hover:bg-[#1EC2EB] text-[#0B1220] text-xs font-semibold cursor-pointer"
          >
            Save Device
          </button>
        </div>
      </form>
    </div>
  );
}
