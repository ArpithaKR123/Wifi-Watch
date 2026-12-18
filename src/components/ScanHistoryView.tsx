import { ScanHistoryEntry } from '../types/network';

export function ScanHistoryView({ history }: { history: ScanHistoryEntry[] }) {
  return (
    <section
      aria-label="Scan History"
      className="bg-[#17233B] border border-[#263656] rounded-xl overflow-hidden"
    >
      <div className="p-5 border-b border-[#263656] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-semibold text-[#F4F7FB]">
            Authorized Scan Log
          </h2>
          <span className="px-2.5 py-0.5 rounded-full bg-[#111A2E] text-[#98A7BD] font-mono text-xs tabular-nums">
            {history.length}
          </span>
        </div>
        <p className="text-xs text-[#98A7BD]">
          Audit trail of completed live network discovery runs
        </p>
      </div>

      {history.length === 0 ? (
        <div className="p-10 text-center text-sm text-[#98A7BD]">
          No scans recorded yet. Run Scan Network to log live discovery results.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#263656] bg-[#111A2E]">
                <th className="px-4 py-3 text-xs font-semibold text-[#98A7BD]">
                  Timestamp
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-[#98A7BD]">
                  Network / Subnet
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-[#98A7BD]">
                  Duration
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-[#98A7BD]">
                  Devices Found
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-[#98A7BD]">
                  New / Untrusted
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-[#98A7BD]">
                  Outcome
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#263656]">
              {history.map((entry) => (
                <tr
                  key={entry.id}
                  className="hover:bg-[#1E2D4A] transition-colors"
                >
                  <td className="px-4 py-3.5 font-mono text-xs text-[#98A7BD] tabular-nums whitespace-nowrap">
                    {entry.timestamp}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-[#F4F7FB]">
                        {entry.networkName}
                      </span>
                      <span className="font-mono text-xs text-[#98A7BD]">
                        {entry.subnet}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-[#F4F7FB] tabular-nums whitespace-nowrap">
                    {entry.durationSec.toFixed(2)}s
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-[#F4F7FB] tabular-nums whitespace-nowrap">
                    {entry.totalFound} ({entry.onlineCount} online)
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs tabular-nums whitespace-nowrap">
                    <span
                      className={
                        entry.newDevicesCount > 0
                          ? 'text-[#F7B84B] font-semibold'
                          : 'text-[#98A7BD]'
                      }
                    >
                      {entry.newDevicesCount}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        entry.status === 'Completed'
                          ? 'bg-[#103229] text-[#35D07F]'
                          : 'bg-[#332818] text-[#F7B84B]'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          entry.status === 'Completed'
                            ? 'bg-[#35D07F]'
                            : 'bg-[#F7B84B]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{entry.status}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
