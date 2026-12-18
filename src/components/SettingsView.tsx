import { useEffect, useState } from 'react';
import { Check, Copy, Save, Terminal } from 'lucide-react';
import { NetworkSettings } from '../types/network';

interface SettingsViewProps {
  settings: NetworkSettings;
  trustedMacs: string[];
  onSaveSettings: (updated: NetworkSettings) => void;
  onResetTrustedDefaults: () => void;
}

export function SettingsView({
  settings,
  trustedMacs,
  onSaveSettings,
  onResetTrustedDefaults,
}: SettingsViewProps) {
  const [draft, setDraft] = useState<NetworkSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedSetup, setCopiedSetup] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...draft,
      networkName: draft.networkName.trim() || 'CampusLab-5G',
      subnet: draft.subnet.trim() || '192.168.1.0/24',
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleCopyPython = async () => {
    const snippet = 'pip install customtkinter>=5.2.2\ncd wifiwatch_app\npython app.py';
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedSetup(true);
      setTimeout(() => setCopiedSetup(false), 1800);
    } catch {
      setCopiedSetup(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Network Configuration Form */}
      <form
        onSubmit={handleSave}
        className="lg:col-span-7 bg-[#17233B] border border-[#263656] rounded-xl p-6 flex flex-col gap-5"
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#263656]">
          <div>
            <h2 className="text-lg font-semibold text-[#F4F7FB]">
              Authorized Network Configuration
            </h2>
            <p className="text-xs text-[#98A7BD] mt-0.5">
              Define the local Wi-Fi SSID, subnet range, and alerting behavior.
            </p>
          </div>
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#35D07F]">
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Saved</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[#98A7BD]">
              Network Name (SSID)
            </span>
            <input
              type="text"
              value={draft.networkName}
              onChange={(e) =>
                setDraft({ ...draft, networkName: e.target.value })
              }
              className="px-3.5 py-2.5 rounded-lg bg-[#111A2E] border border-[#263656] focus:border-[#32D6FF] text-sm text-[#F4F7FB] focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[#98A7BD]">
              Authorized Subnet (CIDR)
            </span>
            <input
              type="text"
              value={draft.subnet}
              onChange={(e) => setDraft({ ...draft, subnet: e.target.value })}
              className="px-3.5 py-2.5 rounded-lg bg-[#111A2E] border border-[#263656] focus:border-[#32D6FF] font-mono text-sm text-[#F4F7FB] focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-col gap-3 pt-2">
          <label className="flex items-center justify-between gap-4 p-3.5 rounded-lg bg-[#111A2E] border border-[#263656] cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-[#F4F7FB]">
                Real-Time Live Telemetry Stream
              </p>
              <p className="text-xs text-[#98A7BD]">
                Continuously stream live host latency, link rate, and new joins
              </p>
            </div>
            <input
              type="checkbox"
              checked={draft.autoScanEnabled}
              onChange={(e) =>
                setDraft({ ...draft, autoScanEnabled: e.target.checked })
              }
              className="w-4 h-4 accent-[#32D6FF] cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-4 p-3.5 rounded-lg bg-[#111A2E] border border-[#263656] cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-[#F4F7FB]">
                Security Alert Popup on Unknown Device
              </p>
              <p className="text-xs text-[#98A7BD]">
                Open modal dialog immediately when an untrusted MAC joins
              </p>
            </div>
            <input
              type="checkbox"
              checked={draft.alertPopupEnabled}
              onChange={(e) =>
                setDraft({ ...draft, alertPopupEnabled: e.target.checked })
              }
              className="w-4 h-4 accent-[#32D6FF] cursor-pointer"
            />
          </label>
        </div>

        <div className="pt-2 flex items-center justify-end gap-3">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#32D6FF] hover:bg-[#1EC2EB] text-[#0B1220] text-sm font-semibold transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>Save Settings</span>
          </button>
        </div>
      </form>

      {/* Right Column: Trusted MAC Allowlist & Python Setup */}
      <div className="lg:col-span-5 flex flex-col gap-5">
        <section className="bg-[#17233B] border border-[#263656] rounded-xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#F4F7FB]">
              Trusted MAC Allowlist ({trustedMacs.length})
            </h2>
            {trustedMacs.length > 0 && (
              <button
                type="button"
                onClick={onResetTrustedDefaults}
                className="text-xs font-semibold text-[#FF5C70] hover:underline cursor-pointer"
              >
                Clear Allowlist
              </button>
            )}
          </div>
          {trustedMacs.length === 0 ? (
            <div className="px-3 py-4 rounded-lg bg-[#111A2E] border border-[#263656] text-xs text-[#98A7BD]">
              No MAC addresses trusted yet. Run a network scan and click Trust
              Device on verified hardware.
            </div>
          ) : (
            <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto pr-1">
              {trustedMacs.map((mac) => (
                <div
                  key={mac}
                  className="px-3 py-2 rounded-lg bg-[#111A2E] border border-[#263656] font-mono text-xs text-[#F4F7FB] tabular-nums"
                >
                  {mac}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-[#17233B] border border-[#263656] rounded-xl p-6 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-mono text-[#32D6FF]">
              <Terminal className="w-4 h-4" aria-hidden="true" />
              <span>CustomTkinter Desktop Setup</span>
            </div>
            <button
              type="button"
              onClick={handleCopyPython}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#98A7BD] hover:text-[#F4F7FB] cursor-pointer"
            >
              {copiedSetup ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#35D07F]" />
                  <span className="text-[#35D07F]">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <pre className="p-3.5 rounded-lg bg-[#0B1220] border border-[#263656] font-mono text-xs text-[#F4F7FB] overflow-x-auto leading-relaxed">
{`pip install customtkinter>=5.2.2
cd wifiwatch_app
python app.py`}
          </pre>
        </section>
      </div>
    </div>
  );
}
