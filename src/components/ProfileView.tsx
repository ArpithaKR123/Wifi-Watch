import { DeviceRecord } from '../types/network';
import { PantherAvatarCanvas } from './AmbientCanvases';
import { DeviceStatusPill, DeviceTypeIcon } from './DeviceHelpers';

interface ProfileViewProps {
  networkName: string;
  subnet: string;
  devices: DeviceRecord[];
  trustedMacs: string[];
  userDisplayName?: string;
  userEmail?: string;
  userUid?: string;
}

export function ProfileView({
  networkName,
  subnet,
  devices,
  trustedMacs,
  userDisplayName,
  userEmail,
  userUid,
}: ProfileViewProps) {
  const displayName = userDisplayName || 'Authenticated Operator';
  const email = userEmail || 'Verified Google Account';
  const badgeId = userUid ? `UID: ${userUid.slice(0, 12)}` : 'Authenticated';
  const trustedSet = new Set(trustedMacs);
  const trustedDevices = Array.from(
    new Map(
      devices.filter((d) => trustedSet.has(d.mac)).map((d) => [d.id, d])
    ).values()
  );

  return (
    <div className="flex flex-col gap-5">
      {/* User Details Card */}
      <section
        aria-label="User Details"
        className="bg-[#17233B] border border-[#263656] rounded-xl p-6 flex flex-col gap-6"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#263656]">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-[#030b14] border-2 border-[#32D6FF] overflow-hidden shrink-0 shadow-[0_0_20px_rgba(50,214,255,0.22)]">
              <PantherAvatarCanvas
                size={160}
                className="w-full h-full block"
                label={`${displayName} animated cyber guardian avatar`}
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-lg font-semibold text-[#F4F7FB]">
                  {displayName}
                </h2>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#103229] text-[#35D07F] text-xs font-semibold">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[#35D07F]"
                    aria-hidden="true"
                  />
                  <span>Verified Owner</span>
                </span>
              </div>
              <p className="text-sm text-[#98A7BD]">
                Authorized WiFiWatch Operator · Live Account Session
              </p>
            </div>
          </div>

          <span className="px-3.5 py-2 rounded-lg bg-[#111A2E] border border-[#263656] font-mono text-xs text-[#98A7BD] self-start md:self-auto">
            {badgeId}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-[#111A2E] border border-[#263656] rounded-lg p-4 flex flex-col gap-1">
            <span className="text-xs font-semibold text-[#98A7BD]">
              Email Address
            </span>
            <span className="text-sm text-[#F4F7FB] truncate">{email}</span>
          </div>

          <div className="bg-[#111A2E] border border-[#263656] rounded-lg p-4 flex flex-col gap-1">
            <span className="text-xs font-semibold text-[#98A7BD]">
              Authorized Network
            </span>
            <span className="font-mono text-xs text-[#32D6FF] truncate">
              {networkName} ({subnet})
            </span>
          </div>

          <div className="bg-[#111A2E] border border-[#263656] rounded-lg p-4 flex flex-col gap-1">
            <span className="text-xs font-semibold text-[#98A7BD]">
              Role &amp; Access
            </span>
            <span className="text-sm text-[#F4F7FB]">
              Account Owner · Read &amp; Trust
            </span>
          </div>

          <div className="bg-[#111A2E] border border-[#263656] rounded-lg p-4 flex flex-col gap-1">
            <span className="text-xs font-semibold text-[#98A7BD]">
              Trusted Devices
            </span>
            <span className="text-lg font-bold text-[#F4F7FB] tabular-nums">
              {trustedDevices.length} Trusted
            </span>
          </div>
        </div>
      </section>

      {/* Trusted Personal & Saved Devices Table */}
      <section
        aria-label="Trusted Account Devices"
        className="bg-[#17233B] border border-[#263656] rounded-xl overflow-hidden"
      >
        <div className="p-5 border-b border-[#263656] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-semibold text-[#F4F7FB]">
              Trusted Hardware Allowlist
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-[#111A2E] text-[#98A7BD] font-mono text-xs tabular-nums">
              {trustedDevices.length}
            </span>
          </div>
          <p className="text-xs text-[#98A7BD]">
            Hardware verified and saved to your WiFiWatch account
          </p>
        </div>

        {trustedDevices.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#98A7BD]">
            No trusted devices saved yet. Trust a discovered device on the
            Dashboard or register hardware manually.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#263656] bg-[#111A2E]">
                  <th className="px-4 py-3 text-xs font-semibold text-[#98A7BD]">
                    Device Name
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-[#98A7BD]">
                    OS / Hardware
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-[#98A7BD]">
                    IP Address
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-[#98A7BD]">
                    MAC / ID
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-[#98A7BD]">
                    Status
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-[#98A7BD]">
                    Last Seen
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263656]">
                {trustedDevices.map((device) => (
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
                        <span className="text-sm font-semibold text-[#F4F7FB]">
                          {device.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-[#98A7BD] whitespace-nowrap">
                      {device.osHardware}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#F4F7FB] tabular-nums whitespace-nowrap">
                      {device.ip}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#98A7BD] tabular-nums whitespace-nowrap">
                      {device.mac}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <DeviceStatusPill status={device.status} />
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#98A7BD] tabular-nums whitespace-nowrap">
                      {device.lastSeen}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
