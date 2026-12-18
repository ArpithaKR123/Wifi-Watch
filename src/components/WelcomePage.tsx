import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Gauge,
  Laptop,
  Radar,
  ShieldCheck,
  Terminal,
  Wifi,
} from 'lucide-react';
import { HexCircuitBackdrop, PantherAvatarCanvas } from './AmbientCanvases';
import { getBrowserNetworkSnapshot } from '../services/networkScanner';

interface WelcomePageProps {
  networkName: string;
  subnet: string;
  isAuthenticated: boolean;
  onUpdateNetwork: (networkName: string, subnet: string) => void;
  onOpenLogin: () => void;
  onEnterDashboard: (startEmpty?: boolean) => void;
}

export function WelcomePage({
  networkName,
  subnet,
  isAuthenticated,
  onUpdateNetwork,
  onOpenLogin,
  onEnterDashboard,
}: WelcomePageProps) {
  const [ssidInput, setSsidInput] = useState(networkName);
  const [subnetInput, setSubnetInput] = useState(subnet);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const browserConn = getBrowserNetworkSnapshot();

  const handleLaunch = (startEmpty = false) => {
    const cleanSsid = ssidInput.trim() || 'CampusLab-5G';
    const cleanSubnet = subnetInput.trim() || '192.168.1.0/24';
    onUpdateNetwork(cleanSsid, cleanSubnet);
    onEnterDashboard(startEmpty);
  };

  const handleCopyCommand = async () => {
    const cmd = 'pip install customtkinter>=5.2.2 && python app.py';
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      setCopiedCmd(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F4F7FB] relative flex flex-col justify-between overflow-x-hidden">
      <HexCircuitBackdrop opacity={0.22} />

      {/* Top Navigation Bar — 3-zone contract */}
      <header className="relative z-10 border-b border-[#263656] bg-[#0B1220]/95">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#overview"
            className="text-lg font-bold tracking-tight text-[#F4F7FB] whitespace-nowrap shrink-0"
          >
            WiFiWatch
          </a>

          <nav
            aria-label="Welcome Navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#98A7BD]"
          >
            <a
              href="#overview"
              className="hover:text-[#F4F7FB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#capabilities"
              className="hover:text-[#F4F7FB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#architecture"
              className="hover:text-[#F4F7FB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Architecture
            </a>
            <a
              href="#desktop-setup"
              className="hover:text-[#F4F7FB] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Desktop App
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {!isAuthenticated && (
              <button
                type="button"
                onClick={onOpenLogin}
                className="px-4 py-2 rounded-lg bg-[#17233B] hover:bg-[#1E2D4A] border border-[#263656] text-[#F4F7FB] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#32D6FF] cursor-pointer"
              >
                Sign In
              </button>
            )}
            <button
              type="button"
              onClick={() => handleLaunch(false)}
              className="px-4 py-2 rounded-lg bg-[#32D6FF] hover:bg-[#1EC2EB] text-[#0B1220] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#32D6FF] cursor-pointer"
            >
              Open Dashboard
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1">
        {/* Hero Split */}
        <section
          id="overview"
          className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-20 lg:pb-24"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Proposition Column */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-8">
              <div className="flex flex-col gap-5">
                <p className="text-xs font-medium text-[#32D6FF] tracking-wide">
                  Authorized Local Network Monitor · Computer Networks Suite
                </p>

                <h1
                  className="font-bold tracking-tight text-[#F4F7FB] leading-[1.08] max-w-2xl"
                  style={{
                    fontSize: 'clamp(2.25rem, 4vw, 3.65rem)',
                    textWrap: 'balance',
                  }}
                >
                  See every device on your authorized local Wi-Fi network.
                </h1>

                <p className="text-base leading-relaxed text-[#98A7BD] max-w-xl">
                  WiFiWatch pairs clean ARP discovery, MAC allowlist alerting,
                  and local gateway speed diagnostics in one unified dark-mode
                  console built for campus labs and trusted home networks.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => handleLaunch(false)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#32D6FF] hover:bg-[#1EC2EB] text-[#0B1220] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#32D6FF] cursor-pointer"
                  >
                    <span>Enter Network Dashboard</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleLaunch(true)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#17233B] hover:bg-[#1E2D4A] border border-[#263656] text-[#F4F7FB] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#32D6FF] cursor-pointer"
                  >
                    <span>Start With Fresh Scan</span>
                  </button>
                </div>
              </div>

              {/* Clean unboxed operational context */}
              <div className="pt-6 border-t border-[#263656] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#98A7BD]">
                <span className="font-mono tabular-nums text-[#35D07F]">
                  {browserConn.online ? 'Link Online' : 'Link Offline'}
                </span>
                {browserConn.effectiveType && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-[#F4F7FB]">
                      {browserConn.effectiveType}
                      {browserConn.downlinkMbps
                        ? ` (${browserConn.downlinkMbps} Mbps est.)`
                        : ''}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Live Interface &amp; ARP Probe
                </span>
                <span aria-hidden="true">·</span>
                <span>Real HTTP Speed Benchmark</span>
                <span aria-hidden="true">·</span>
                <span>Firestore Account Sync</span>
              </div>
            </div>

            {/* Right Interactive Authorization & Visual Card */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="h-full bg-[#17233B] border border-[#263656] rounded-xl p-6 flex flex-col justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full border border-[#32D6FF]/60 bg-[#030b14] overflow-hidden shrink-0">
                    <PantherAvatarCanvas
                      size={128}
                      className="w-full h-full block"
                      label="WiFiWatch cyber guardian emblem"
                    />
                  </div>
                  <div className="flex flex-col gap-1 min-w-0">
                    <h2 className="text-lg font-semibold text-[#F4F7FB]">
                      Authorized Scope Setup
                    </h2>
                    <p className="text-xs text-[#98A7BD]">
                      Confirm your local SSID and subnet before entering the
                      monitor.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#98A7BD]">
                      Local Wi-Fi SSID
                    </span>
                    <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-[#111A2E] border border-[#263656] focus-within:border-[#32D6FF] transition-colors">
                      <Wifi
                        className="w-4 h-4 text-[#32D6FF] shrink-0"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        value={ssidInput}
                        onChange={(e) => setSsidInput(e.target.value)}
                        placeholder="CampusLab-5G"
                        className="w-full bg-transparent text-sm text-[#F4F7FB] placeholder-[#98A7BD]/60 focus:outline-none"
                      />
                    </div>
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#98A7BD]">
                      Authorized IPv4 Subnet (CIDR)
                    </span>
                    <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-[#111A2E] border border-[#263656] focus-within:border-[#32D6FF] transition-colors">
                      <Radar
                        className="w-4 h-4 text-[#35D07F] shrink-0"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        value={subnetInput}
                        onChange={(e) => setSubnetInput(e.target.value)}
                        placeholder="192.168.1.0/24"
                        className="w-full bg-transparent font-mono text-sm text-[#F4F7FB] placeholder-[#98A7BD]/60 focus:outline-none tabular-nums"
                      />
                    </div>
                  </label>
                </div>

                <div className="pt-4 border-t border-[#263656] flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs text-[#98A7BD]">
                    <ShieldCheck
                      className="w-4 h-4 text-[#35D07F] shrink-0"
                      aria-hidden="true"
                    />
                    <span>Authorized Network Only</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleLaunch(false)}
                    className="text-xs font-semibold text-[#32D6FF] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Connect &amp; Monitor →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities Asymmetric Bento Section */}
        <section
          id="capabilities"
          className="max-w-7xl mx-auto px-6 py-12 border-t border-[#263656]"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div className="flex flex-col gap-2">
              <h2 className="text-2xl font-bold text-[#F4F7FB]">
                Core Monitoring Capabilities
              </h2>
              <p className="text-sm text-[#98A7BD] max-w-xl">
                Built around clear situational awareness so students and lab
                administrators spot rogue devices in seconds.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <article className="lg:col-span-2 bg-[#17233B] border border-[#263656] rounded-xl p-6 flex flex-col justify-between gap-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-mono text-[#32D6FF]">
                    01. Local Subnet Discovery
                  </span>
                  <h3 className="text-xl font-semibold text-[#F4F7FB]">
                    Live IP, MAC, and Hardware Classification
                  </h3>
                  <p className="text-sm text-[#98A7BD] leading-relaxed max-w-xl">
                    Inspect every connected router, workstation, mobile handset,
                    and smart display across your subnet. Search instantly by
                    hostname, IPv4 address, or MAC hardware identifier, and
                    filter by Online, Offline, or New status.
                  </p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-[#0F3147] text-[#32D6FF] flex items-center justify-center shrink-0">
                  <Laptop className="w-5 h-5" aria-hidden="true" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#263656] text-xs">
                <div>
                  <p className="text-[#98A7BD]">Scan Speed</p>
                  <p className="font-mono text-base font-semibold text-[#F4F7FB] tabular-nums mt-0.5">
                    1.8s /24
                  </p>
                </div>
                <div>
                  <p className="text-[#98A7BD]">Device Types</p>
                  <p className="font-mono text-base font-semibold text-[#F4F7FB] tabular-nums mt-0.5">
                    5 Classes
                  </p>
                </div>
                <div>
                  <p className="text-[#98A7BD]">Row Actions</p>
                  <p className="font-mono text-base font-semibold text-[#32D6FF] mt-0.5">
                    Trust · Copy
                  </p>
                </div>
              </div>
            </article>

            <article className="bg-[#17233B] border border-[#263656] rounded-xl p-6 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-2">
                <span className="text-xs font-mono text-[#FF5C70]">
                  02. Security Alerting
                </span>
                <h3 className="text-xl font-semibold text-[#F4F7FB]">
                  Unknown Device Detection
                </h3>
                <p className="text-sm text-[#98A7BD] leading-relaxed">
                  Unrecognized MAC addresses trigger an alert banner and modal
                  prompt so you can verify, trust, or remove unknown clients
                  immediately.
                </p>
              </div>
              <div className="pt-4 border-t border-[#263656] text-xs font-mono text-[#FF5C70]">
                Allowlist Enforcement Active
              </div>
            </article>

            <article className="bg-[#17233B] border border-[#263656] rounded-xl p-6 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-2">
                <span className="text-xs font-mono text-[#35D07F]">
                  03. Throughput Diagnostics
                </span>
                <h3 className="text-xl font-semibold text-[#F4F7FB]">
                  Local Gateway Speed Test
                </h3>
                <p className="text-sm text-[#98A7BD] leading-relaxed">
                  Measure local download, upload, ping latency, and jitter
                  against your core gateway without leaving the authorized LAN.
                </p>
              </div>
              <div className="pt-4 border-t border-[#263656] flex items-center gap-2 text-xs font-mono text-[#35D07F]">
                <Gauge className="w-4 h-4" aria-hidden="true" />
                <span>Radial Gauge &amp; Run History</span>
              </div>
            </article>

            <article
              id="architecture"
              className="lg:col-span-2 bg-[#17233B] border border-[#263656] rounded-xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col gap-2">
                <span className="text-xs font-mono text-[#F7B84B]">
                  04. Modular Project Architecture
                </span>
                <h3 className="text-xl font-semibold text-[#F4F7FB]">
                  Clean Separation Between UI &amp; Network Scanner
                </h3>
                <p className="text-sm text-[#98A7BD] leading-relaxed max-w-2xl">
                  Designed for computer networks coursework: device discovery,
                  filtering, and trust allowlist rules live in a dedicated
                  scanner service module, paired with both this web console and
                  the Python CustomTkinter desktop app.
                </p>
              </div>
              <div className="pt-4 border-t border-[#263656] flex flex-wrap items-center gap-6 text-xs text-[#98A7BD] font-mono">
                <span>/api/network/scan · Live Probe</span>
                <span>/api/speedtest · HTTP Throughput</span>
                <span>Firestore · Per-User Sync</span>
              </div>
            </article>
          </div>
        </section>

        {/* Desktop Companion Setup Section */}
        <section
          id="desktop-setup"
          className="max-w-7xl mx-auto px-6 py-12 border-t border-[#263656]"
        >
          <div className="bg-[#111A2E] border border-[#263656] rounded-xl p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex flex-col gap-2 max-w-xl">
              <div className="flex items-center gap-2 text-xs font-mono text-[#32D6FF]">
                <Terminal className="w-4 h-4" aria-hidden="true" />
                <span>Python Desktop Companion</span>
              </div>
              <h2 className="text-xl font-bold text-[#F4F7FB]">
                Running the CustomTkinter Desktop App Locally
              </h2>
              <p className="text-sm text-[#98A7BD]">
                Install CustomTkinter (Python 3.9+) and launch the desktop
                frontend alongside this web workspace.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <code className="px-4 py-2.5 rounded-lg bg-[#0B1220] border border-[#263656] font-mono text-xs text-[#F4F7FB] whitespace-nowrap overflow-x-auto">
                pip install customtkinter&gt;=5.2.2 &amp;&amp; python app.py
              </code>
              <button
                type="button"
                onClick={handleCopyCommand}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#17233B] hover:bg-[#1E2D4A] border border-[#263656] text-xs font-semibold text-[#F4F7FB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedCmd ? (
                  <>
                    <Check className="w-4 h-4 text-[#35D07F]" aria-hidden="true" />
                    <span className="text-[#35D07F]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#32D6FF]" aria-hidden="true" />
                    <span>Copy Command</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 border-t border-[#263656] bg-[#111A2E]/90 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#98A7BD]">
          <p>WiFiWatch monitors only authorized local networks.</p>
          <span className="font-mono tabular-nums">WiFiWatch v1.0.0</span>
        </div>
      </footer>
    </div>
  );
}
