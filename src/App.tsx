import { useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { LoginPage } from './components/LoginPage';
import {
  AddDeviceModal,
  InspectDeviceModal,
  SecurityAlertModal,
} from './components/Modals';
import { ProfileView } from './components/ProfileView';
import { ScanHistoryView } from './components/ScanHistoryView';
import { SettingsView } from './components/SettingsView';
import { SpeedTestView } from './components/SpeedTestView';
import { WelcomePage } from './components/WelcomePage';
import { auth, onAuthStateChanged, signOut, type User } from './firebase';
import {
  detectUnknownDevices,
  formatTimeNow,
  mergeLiveSnapshot,
  runLiveNetworkScan,
  subscribeLiveNetworkStream,
  toSafeDocId,
} from './services/networkScanner';
import {
  deleteUserDevice,
  loadUserWorkspace,
  saveUserDevicesBatch,
  saveUserNetworkConfig,
  saveUserScanRecord,
  saveUserSpeedTest,
  syncUserProfile,
} from './services/userWorkspaceService';
import {
  DeviceRecord,
  DeviceType,
  LiveScanTelemetry,
  NavSection,
  NetworkSettings,
  ScanHistoryEntry,
  SpeedTestRun,
} from './types/network';

const SECTION_META: Record<
  NavSection,
  { title: string; subtitle: string }
> = {
  dashboard: {
    title: 'Network Dashboard',
    subtitle: 'Real-time device discovery, host latency, and live link telemetry.',
  },
  devices: {
    title: 'Connected Devices',
    subtitle: 'Inspect IP addresses, MAC hardware IDs, latency, and trust status.',
  },
  history: {
    title: 'Scan History',
    subtitle: 'Review completed live discovery scans and new-device alerts.',
  },
  speedtest: {
    title: 'Network Speed Test',
    subtitle: 'Measure real-time HTTP download, upload, latency, and jitter.',
  },
  profile: {
    title: 'User Profile',
    subtitle:
      'Verified operator details and trusted devices saved to your account.',
  },
  settings: {
    title: 'Settings',
    subtitle:
      'Configure your authorized subnet, real-time stream, and alert rules.',
  },
};

export default function App() {
  const [viewMode, setViewMode] = useState<'welcome' | 'login' | 'app'>('welcome');
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [pendingStartEmpty, setPendingStartEmpty] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  if (fatalError) {
    throw fatalError;
  }

  const [settings, setSettings] = useState<NetworkSettings>({
    networkName: 'Local-WiFi',
    subnet: '192.168.1.0/24',
    autoScanEnabled: true,
    scanIntervalSec: 15,
    alertPopupEnabled: true,
  });

  const [devices, setDevices] = useState<DeviceRecord[]>([]);
  const [trustedMacs, setTrustedMacs] = useState<string[]>([]);
  const [scanHistory, setScanHistory] = useState<ScanHistoryEntry[]>([]);
  const [speedRuns, setSpeedRuns] = useState<SpeedTestRun[]>([]);
  const [telemetry, setTelemetry] = useState<LiveScanTelemetry | null>(null);

  const [liveStreamEnabled, setLiveStreamEnabled] = useState(true);
  const [streamConnected, setStreamConnected] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [lastScanTime, setLastScanTime] = useState<string | null>(null);
  const [lastScanDurationSec, setLastScanDurationSec] = useState(0);
  const [alertDismissed, setAlertDismissed] = useState(false);

  const [alertModalDevice, setAlertModalDevice] =
    useState<DeviceRecord | null>(null);
  const [inspectModalDevice, setInspectModalDevice] =
    useState<DeviceRecord | null>(null);
  const [isAddDeviceOpen, setIsAddDeviceOpen] = useState(false);

  const hydratedUidRef = useRef<string | null>(null);
  const isWorkspaceHydratedRef = useRef(false);
  const pendingAutoScanRef = useRef(false);
  const scanningRef = useRef(false);
  const devicesRef = useRef<DeviceRecord[]>([]);
  const trustedMacsRef = useRef<string[]>([]);
  const lastPersistedSigRef = useRef<string>('');

  useEffect(() => {
    devicesRef.current = devices;
  }, [devices]);

  useEffect(() => {
    trustedMacsRef.current = trustedMacs;
  }, [trustedMacs]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });

    return () => {
      unsubscribe();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const runScanWithState = useCallback(
    async (
      currentDevices: DeviceRecord[],
      currentTrustedMacs: string[],
      currentSettings: NetworkSettings,
      activeUser: User | null
    ) => {
      if (scanningRef.current) return;
      scanningRef.current = true;
      setAlertDismissed(false);
      setIsScanning(true);
      setScanProgress(35);

      try {
        const trustedSet = new Set(currentTrustedMacs);
        const { devices: mergedDevices, telemetry: scanTelemetry } =
          await runLiveNetworkScan(trustedSet, currentDevices);

        setScanProgress(100);
        const nowStr = formatTimeNow();
        setDevices(mergedDevices);
        setTelemetry((prev) => ({
          ...scanTelemetry,
          streamConnected: prev?.streamConnected ?? streamConnected,
        }));
        setLastScanTime(nowStr);
        setLastScanDurationSec(scanTelemetry.durationSec);

        const unknowns = detectUnknownDevices(mergedDevices, trustedSet);
        const onlineCount = mergedDevices.filter(
          (d) => d.status === 'Online'
        ).length;

        const scanEntry: ScanHistoryEntry = {
          id: `scan-${Date.now()}`,
          timestamp: `Today, ${nowStr}`,
          networkName: currentSettings.networkName,
          subnet: currentSettings.subnet,
          durationSec: scanTelemetry.durationSec,
          totalFound: mergedDevices.length,
          onlineCount,
          newDevicesCount: unknowns.length,
          status: unknowns.length > 0 ? 'Alert Triggered' : 'Completed',
        };

        setScanHistory((prev) => [scanEntry, ...prev]);

        if (currentSettings.alertPopupEnabled && unknowns.length > 0) {
          setAlertModalDevice(unknowns[0]);
        }

        if (activeUser) {
          lastPersistedSigRef.current = mergedDevices
            .map((d) => `${d.id}:${d.status}`)
            .sort()
            .join('|');
          await Promise.all([
            saveUserDevicesBatch(activeUser.uid, mergedDevices),
            saveUserScanRecord(activeUser.uid, scanEntry),
          ]);
        }
      } catch (err) {
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        scanningRef.current = false;
        setIsScanning(false);
        setScanProgress(0);
      }
    },
    [streamConnected]
  );

  const handleScanNetwork = useCallback(async () => {
    await runScanWithState(devicesRef.current, trustedMacsRef.current, settings, user);
  }, [runScanWithState, settings, user]);

  // Fast parallel hydration on sign-in
  useEffect(() => {
    if (!authReady || !user) {
      hydratedUidRef.current = null;
      isWorkspaceHydratedRef.current = false;
      return;
    }
    if (hydratedUidRef.current === user.uid) return;
    hydratedUidRef.current = user.uid;
    isWorkspaceHydratedRef.current = false;
    let cancelled = false;

    const hydrateWorkspace = async () => {
      try {
        const [, workspace] = await Promise.all([
          syncUserProfile(user),
          loadUserWorkspace(user.uid),
        ]);
        if (cancelled) return;

        const mergedSettings = workspace.settings
          ? { ...settings, ...workspace.settings }
          : settings;
        const mergedTrusted = workspace.trustedMacs ?? trustedMacs;

        if (workspace.settings) {
          setSettings(mergedSettings);
        }
        if (workspace.trustedMacs) {
          setTrustedMacs(mergedTrusted);
        }
        setDevices(workspace.devices);
        setScanHistory(workspace.scans);
        setSpeedRuns(workspace.speedTests);
        lastPersistedSigRef.current = workspace.devices
          .map((d) => `${d.id}:${d.status}`)
          .sort()
          .join('|');

        if (workspace.scans.length > 0) {
          setLastScanTime(workspace.scans[0].timestamp.replace(/^Today,\s*/, ''));
          setLastScanDurationSec(workspace.scans[0].durationSec);
        }

        isWorkspaceHydratedRef.current = true;
        if (pendingAutoScanRef.current && workspace.devices.length === 0) {
          pendingAutoScanRef.current = false;
          void runScanWithState(
            workspace.devices,
            mergedTrusted,
            mergedSettings,
            user
          );
        }
      } catch (err) {
        if (!cancelled) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    };

    void hydrateWorkspace();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Real-time Server-Sent Events (SSE) live stream when inside the console
  useEffect(() => {
    if (viewMode !== 'app' || !user || !isOnline || !liveStreamEnabled) {
      setStreamConnected(false);
      return;
    }

    const unsubscribe = subscribeLiveNetworkStream(
      3000,
      (rawSnapshot) => {
        const trustedSet = new Set(trustedMacsRef.current);
        const { devices: mergedDevices, telemetry: nextTelemetry } =
          mergeLiveSnapshot(rawSnapshot, trustedSet, devicesRef.current, true);

        setDevices(mergedDevices);
        setTelemetry(nextTelemetry);
        setLastScanTime(formatTimeNow());
        setLastScanDurationSec(nextTelemetry.durationSec);

        // Only persist to Firestore when device roster or status changes
        const sig = mergedDevices
          .map((d) => `${d.id}:${d.status}`)
          .sort()
          .join('|');

        if (isWorkspaceHydratedRef.current && sig !== lastPersistedSigRef.current) {
          lastPersistedSigRef.current = sig;
          void saveUserDevicesBatch(user.uid, mergedDevices).catch(() => {
            // Reset signature if write failed so next event can retry
            lastPersistedSigRef.current = '';
          });
        }
      },
      (connected) => {
        setStreamConnected(connected);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [viewMode, user, isOnline, liveStreamEnabled]);

  const trustedSet = new Set(trustedMacs);
  const activeUnknowns = detectUnknownDevices(devices, trustedSet);
  const primaryUnknown = activeUnknowns[0] ?? null;

  const completeDashboardEntry = (startEmpty = false) => {
    setActiveNav('dashboard');
    setViewMode('app');
    if (startEmpty) {
      pendingAutoScanRef.current = false;
      setLastScanTime(null);
    } else if (isWorkspaceHydratedRef.current) {
      if (devicesRef.current.length === 0) {
        void handleScanNetwork();
      }
    } else {
      pendingAutoScanRef.current = true;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleEnterDashboard = (startEmpty = false) => {
    if (!user) {
      setPendingStartEmpty(startEmpty);
      setViewMode('login');
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    completeDashboardEntry(startEmpty);
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setDevices([]);
    setTrustedMacs([]);
    setScanHistory([]);
    setSpeedRuns([]);
    setLastScanTime(null);
    setStreamConnected(false);
    setViewMode('login');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleTrustDevice = (device: DeviceRecord) => {
    const nextTrusted = trustedMacs.includes(device.mac)
      ? trustedMacs
      : [...trustedMacs, device.mac];
    setTrustedMacs(nextTrusted);

    const nowStr = formatTimeNow();
    const updatedDevice: DeviceRecord = {
      ...device,
      status: 'Online',
      lastSeen: nowStr,
    };
    const nextDevices = devicesRef.current.map((d) =>
      d.id === device.id || d.mac === device.mac
        ? { ...d, status: 'Online' as const, lastSeen: nowStr }
        : d
    );
    setDevices(nextDevices);

    if (user) {
      const matchingDevices = nextDevices.filter(
        (d) => d.id === device.id || d.mac === device.mac
      );
      lastPersistedSigRef.current = nextDevices
        .map((d) => `${d.id}:${d.status}`)
        .sort()
        .join('|');
      void Promise.all([
        saveUserNetworkConfig(user.uid, settings, nextTrusted),
        saveUserDevicesBatch(
          user.uid,
          matchingDevices.length > 0 ? matchingDevices : [updatedDevice]
        ),
      ]);
    }
    if (alertModalDevice?.id === device.id) {
      setAlertModalDevice(null);
    }
  };

  const handleRemoveDevice = (deviceId: string) => {
    setDevices((prev) => prev.filter((d) => d.id !== deviceId));
    if (user) {
      void deleteUserDevice(user.uid, deviceId);
    }
    if (alertModalDevice?.id === deviceId) {
      setAlertModalDevice(null);
    }
  };

  const handleAddManualDevice = (input: {
    name: string;
    ip: string;
    mac: string;
    vendor: string;
    osHardware: string;
    type: DeviceType;
    trusted: boolean;
  }) => {
    const id = toSafeDocId(`manual-${input.mac}-${input.ip}`);
    const newRecord: DeviceRecord = {
      id,
      name: input.name,
      ip: input.ip,
      mac: input.mac,
      vendor: input.vendor,
      osHardware: input.osHardware,
      type: input.type,
      status: input.trusted ? 'Online' : 'New',
      lastSeen: formatTimeNow(),
      source: 'manual',
    };

    setDevices((prev) => {
      const filtered = prev.filter((d) => d.id !== id);
      return [newRecord, ...filtered];
    });

    const nextTrusted =
      input.trusted && !trustedMacs.includes(input.mac)
        ? [...trustedMacs, input.mac]
        : trustedMacs;
    if (nextTrusted !== trustedMacs) {
      setTrustedMacs(nextTrusted);
    }

    if (user) {
      void saveUserDevicesBatch(user.uid, [newRecord]);
      if (nextTrusted !== trustedMacs) {
        void saveUserNetworkConfig(user.uid, settings, nextTrusted);
      }
    }
  };

  if (viewMode === 'welcome') {
    return (
      <WelcomePage
        networkName={settings.networkName}
        subnet={settings.subnet}
        isAuthenticated={Boolean(user)}
        onUpdateNetwork={(networkName, subnet) => {
          const updated = { ...settings, networkName, subnet };
          setSettings(updated);
          if (user) {
            void saveUserNetworkConfig(user.uid, updated, trustedMacs);
          }
        }}
        onOpenLogin={() => {
          setPendingStartEmpty(false);
          setViewMode('login');
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        onEnterDashboard={handleEnterDashboard}
      />
    );
  }

  if (viewMode === 'login' || (authReady && !user)) {
    return (
      <LoginPage
        networkName={settings.networkName}
        subnet={settings.subnet}
        onBackToWelcome={() => {
          setViewMode('welcome');
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        onAuthSuccess={() => completeDashboardEntry(pendingStartEmpty)}
      />
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B1220] text-[#F4F7FB] flex items-center justify-center">
        <div className="text-sm font-mono text-[#32D6FF]">
          Verifying operator session...
        </div>
      </div>
    );
  }

  const meta = SECTION_META[activeNav];

  return (
    <>
      <AppShell
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        onReturnWelcome={() => setViewMode('welcome')}
        networkName={settings.networkName}
        isOnline={isOnline}
        streamConnected={streamConnected}
        liveStreamEnabled={liveStreamEnabled}
        onToggleLiveStream={() => setLiveStreamEnabled((prev) => !prev)}
        isScanning={isScanning}
        onScanNetwork={() => void handleScanNetwork()}
        onOpenAddDevice={() => setIsAddDeviceOpen(true)}
        pageTitle={meta.title}
        pageSubtitle={meta.subtitle}
        userDisplayName={user?.displayName || user?.email || undefined}
        onSignOut={() => void handleSignOut()}
      >
        {(activeNav === 'dashboard' || activeNav === 'devices') && (
          <DashboardView
            devices={devices}
            networkName={settings.networkName}
            subnet={settings.subnet}
            lastScanTime={lastScanTime}
            lastScanDurationSec={lastScanDurationSec}
            telemetry={telemetry}
            liveStreamEnabled={liveStreamEnabled}
            streamConnected={streamConnected}
            onToggleLiveStream={() => setLiveStreamEnabled((prev) => !prev)}
            isScanning={isScanning}
            scanProgress={scanProgress}
            unknownDevice={primaryUnknown}
            alertDismissed={alertDismissed}
            showSummaryCards={activeNav === 'dashboard'}
            onScanNetwork={() => void handleScanNetwork()}
            onOpenAddDevice={() => setIsAddDeviceOpen(true)}
            onViewAlertModal={setAlertModalDevice}
            onTrustDevice={handleTrustDevice}
            onRemoveDevice={handleRemoveDevice}
            onInspectDevice={setInspectModalDevice}
            onDismissAlert={() => setAlertDismissed(true)}
          />
        )}

        {activeNav === 'history' && <ScanHistoryView history={scanHistory} />}

        {activeNav === 'speedtest' && (
          <SpeedTestView
            runs={speedRuns}
            onAddRun={(run) => {
              setSpeedRuns((prev) => [run, ...prev]);
              if (user) {
                void saveUserSpeedTest(user.uid, run);
              }
            }}
          />
        )}

        {activeNav === 'profile' && (
          <ProfileView
            networkName={settings.networkName}
            subnet={settings.subnet}
            devices={devices}
            trustedMacs={trustedMacs}
            userDisplayName={user?.displayName || undefined}
            userEmail={user?.email || undefined}
            userUid={user?.uid}
          />
        )}

        {activeNav === 'settings' && (
          <SettingsView
            settings={settings}
            trustedMacs={trustedMacs}
            onSaveSettings={(updated) => {
              setSettings(updated);
              setLiveStreamEnabled(updated.autoScanEnabled);
              if (user) {
                void saveUserNetworkConfig(user.uid, updated, trustedMacs);
              }
            }}
            onResetTrustedDefaults={() => {
              setTrustedMacs([]);
              if (user) {
                void saveUserNetworkConfig(user.uid, settings, []);
              }
            }}
          />
        )}
      </AppShell>

      <SecurityAlertModal
        device={alertModalDevice}
        networkName={settings.networkName}
        onClose={() => setAlertModalDevice(null)}
        onTrust={handleTrustDevice}
        onRemove={handleRemoveDevice}
      />

      <InspectDeviceModal
        device={inspectModalDevice}
        onClose={() => setInspectModalDevice(null)}
        onTrust={handleTrustDevice}
      />

      <AddDeviceModal
        isOpen={isAddDeviceOpen}
        onClose={() => setIsAddDeviceOpen(false)}
        onAddDevice={handleAddManualDevice}
      />
    </>
  );
}
