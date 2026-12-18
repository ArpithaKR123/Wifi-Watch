import { ReactNode } from 'react';
import {
  MonitorSmartphone,
  Gauge,
  History,
  Home,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  RefreshCw,
  Settings,
  ShieldCheck,
  User,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { NavSection } from '../types/network';
import { HexCircuitBackdrop, SidebarPantherCanvas } from './AmbientCanvases';

interface AppShellProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  onReturnWelcome: () => void;
  networkName: string;
  isOnline: boolean;
  streamConnected: boolean;
  liveStreamEnabled: boolean;
  onToggleLiveStream: () => void;
  isScanning: boolean;
  onScanNetwork: () => void;
  onOpenAddDevice: () => void;
  pageTitle: string;
  pageSubtitle: string;
  userDisplayName?: string;
  onSignOut: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'devices', label: 'Devices', icon: MonitorSmartphone },
  { id: 'history', label: 'Scan History', icon: History },
  { id: 'speedtest', label: 'Speed Test', icon: Gauge },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AppShell({
  activeNav,
  onSelectNav,
  onReturnWelcome,
  networkName,
  isOnline,
  streamConnected,
  liveStreamEnabled,
  onToggleLiveStream,
  isScanning,
  onScanNetwork,
  onOpenAddDevice,
  pageTitle,
  pageSubtitle,
  userDisplayName,
  onSignOut,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#0B1220] text-[#F4F7FB] relative">
      {/* Left Sidebar */}
      <aside className="relative z-10 w-full lg:w-[248px] shrink-0 bg-[#111A2E] border-b lg:border-b-0 lg:border-r border-[#263656] flex flex-col justify-between p-5 lg:min-h-screen overflow-hidden">
        {/* Flexible Sidebar Background Image */}
        <div className="hidden lg:block absolute inset-0 pointer-events-none z-0 overflow-hidden">
          <SidebarPantherCanvas className="w-full h-full block" />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#0B1220]/85 via-[#0B1220]/55 to-[#0B1220]/90"
          />
        </div>

        <div className="relative z-10 flex flex-col gap-6">
          {/* WiFiWatch Brand */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onReturnWelcome}
              title="Back to Welcome Page"
              className="flex items-center gap-3 text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#32D6FF] rounded-lg"
            >
              <div className="w-10 h-10 rounded-lg bg-[#0F3147] text-[#32D6FF] border border-[#263656] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-lg text-[#F4F7FB] leading-tight group-hover:text-[#32D6FF] transition-colors">
                  WiFiWatch
                </span>
                <span className="text-xs text-[#98A7BD]">
                  Local Network Monitor
                </span>
              </div>
            </button>
          </div>

          {/* Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="flex flex-row lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectNav(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#0F3147] text-[#32D6FF]'
                      : 'text-[#98A7BD] hover:bg-[#17233B] hover:text-[#F4F7FB]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Authorized Notice + Interactive Preview Controls */}
        <div className="relative z-10 hidden lg:flex flex-col gap-2.5 pt-4 border-t border-[#263656]">
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-[#17233B] border border-[#263656]">
            <ShieldCheck
              className="w-4 h-4 text-[#32D6FF] shrink-0"
              aria-hidden="true"
            />
            <span className="text-xs font-semibold text-[#F4F7FB]">
              Authorized Network Only
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenAddDevice}
            className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#0F3147] hover:bg-[#16425E] border border-[#263656] text-[#32D6FF] text-xs font-semibold transition-colors cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Register Device</span>
          </button>

          <button
            type="button"
            onClick={onReturnWelcome}
            className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[#98A7BD] hover:text-[#F4F7FB] hover:bg-[#17233B] text-xs transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Welcome Page</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#111A2E]/90 hover:bg-[#17233B] border border-[#263656] text-xs text-[#98A7BD] hover:text-[#F4F7FB] transition-colors cursor-pointer"
          >
            <span className="truncate">
              {userDisplayName ? userDisplayName : 'Operator Session'}
            </span>
            <span className="inline-flex items-center gap-1 text-[#32D6FF] font-semibold shrink-0">
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0 justify-between relative z-10">
        <main className="relative flex-1 w-full bg-[#0B1220] overflow-hidden">
          <HexCircuitBackdrop opacity={0.25} scoped />
          <div className="relative z-10 p-6 max-w-7xl w-full mx-auto flex flex-col gap-6">
            {/* Top Header */}
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h1 className="text-2xl font-bold text-[#F4F7FB] tracking-tight">
                  {pageTitle}
                </h1>
                <p className="text-sm text-[#98A7BD]">{pageSubtitle}</p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Current Network + Real-Time Stream Badge */}
                <button
                  type="button"
                  onClick={onToggleLiveStream}
                  title={
                    liveStreamEnabled
                      ? 'Click to pause 3s real-time stream'
                      : 'Click to resume 3s real-time stream'
                  }
                  className="flex items-center gap-2.5 bg-[#17233B] hover:bg-[#1E2D4A] border border-[#263656] rounded-lg px-3.5 py-2 transition-colors cursor-pointer"
                >
                  {isOnline ? (
                    <Wifi className="w-4 h-4 text-[#32D6FF]" aria-hidden="true" />
                  ) : (
                    <WifiOff className="w-4 h-4 text-[#FF5C70]" aria-hidden="true" />
                  )}
                  <span className="text-sm font-semibold text-[#F4F7FB] whitespace-nowrap">
                    {networkName}
                  </span>
                  <span
                    role="status"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                      !isOnline
                        ? 'bg-[#351A28] text-[#FF5C70]'
                        : streamConnected
                          ? 'bg-[#103229] text-[#35D07F]'
                          : liveStreamEnabled
                            ? 'bg-[#0F3147] text-[#32D6FF]'
                            : 'bg-[#332818] text-[#F7B84B]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        !isOnline
                          ? 'bg-[#FF5C70]'
                          : streamConnected
                            ? 'bg-[#35D07F] animate-pulse'
                            : liveStreamEnabled
                              ? 'bg-[#32D6FF]'
                              : 'bg-[#F7B84B]'
                      }`}
                      aria-hidden="true"
                    />
                    <span>
                      {!isOnline
                        ? 'Offline'
                        : streamConnected
                          ? 'Live · 3s'
                          : liveStreamEnabled
                            ? 'Connecting'
                            : 'Paused'}
                    </span>
                  </span>
                </button>

                {/* Scan Network CTA */}
                <button
                  type="button"
                  disabled={isScanning}
                  onClick={onScanNetwork}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#32D6FF] hover:bg-[#1EC2EB] disabled:opacity-70 text-[#0B1220] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#32D6FF]"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isScanning ? 'Scanning...' : 'Scan Network'}</span>
                </button>
              </div>
            </header>

            {children}
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-[#263656] bg-[#111A2E]/90 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#98A7BD]">
          <p>WiFiWatch monitors only authorized local networks.</p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onReturnWelcome}
              className="hover:text-[#F4F7FB] transition-colors cursor-pointer"
            >
              Welcome Page
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="lg:hidden hover:text-[#F4F7FB] transition-colors cursor-pointer"
            >
              Sign Out
            </button>
            <span className="font-mono tabular-nums">WiFiWatch v1.0.0</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
