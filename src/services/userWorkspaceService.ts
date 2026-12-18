import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  type User,
} from '../firebase';
import {
  DeviceRecord,
  NetworkSettings,
  ScanHistoryEntry,
  SpeedTestRun,
} from '../types/network';
import { toSafeDocId } from './networkScanner';

// In-memory cache of server device IDs per uid to eliminate redundant getDocs round-trips on live updates
const knownServerDeviceIds = new Map<string, Set<string>>();
const configExistsCache = new Map<string, boolean>();

function sanitizeSubnet(subnet: string): string {
  const cleaned = subnet.trim().replace(/[^0-9./]/g, '');
  if (cleaned.length >= 7 && cleaned.length <= 32) {
    return cleaned;
  }
  return '192.168.1.0/24';
}

function sanitizeNetworkName(name: string): string {
  const cleaned = name.trim();
  return (cleaned || 'Local-WiFi').slice(0, 64);
}

function sanitizeMacs(macs: string[]): string[] {
  return macs
    .filter((m) => typeof m === 'string' && m.trim().length > 0)
    .map((m) => m.trim().slice(0, 32))
    .slice(0, 50);
}

export async function syncUserProfile(user: User): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== user.uid) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);

  const displayName = (user.displayName || 'Network Operator').trim().slice(0, 100);
  const email = (user.email || 'operator@local.net').trim().slice(0, 254);
  const photoURL = user.photoURL ? user.photoURL.slice(0, 512) : undefined;

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email,
        ...(photoURL ? { photoURL } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return;
  }

  const current = existingSnap.data();
  const changed =
    current.displayName !== displayName ||
    current.email !== email ||
    (photoURL ?? undefined) !== (current.photoURL ?? undefined);

  if (!changed) return;

  try {
    await updateDoc(ref, {
      displayName,
      email,
      ...(photoURL ? { photoURL } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface LoadedUserWorkspace {
  settings: Partial<NetworkSettings> | null;
  trustedMacs: string[] | null;
  devices: DeviceRecord[];
  scans: ScanHistoryEntry[];
  speedTests: SpeedTestRun[];
}

export async function loadUserWorkspace(
  uid: string
): Promise<LoadedUserWorkspace> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    return {
      settings: null,
      trustedMacs: null,
      devices: [],
      scans: [],
      speedTests: [],
    };
  }

  const configPath = `users/${uid}/config/network`;
  const devicesPath = `users/${uid}/devices`;
  const scansPath = `users/${uid}/scans`;
  const speedPath = `users/${uid}/speedTests`;

  const configRef = doc(db, 'users', uid, 'config', 'network');
  const devicesQuery = query(
    collection(db, 'users', uid, 'devices'),
    where('ownerId', '==', uid),
    limit(200)
  );
  const scansQuery = query(
    collection(db, 'users', uid, 'scans'),
    where('ownerId', '==', uid),
    limit(25)
  );
  const speedQuery = query(
    collection(db, 'users', uid, 'speedTests'),
    where('ownerId', '==', uid),
    limit(25)
  );

  // Execute all 4 workspace reads in parallel for fast initial load
  const [configSnap, devicesSnap, scansSnap, speedSnap] = await Promise.all([
    getDoc(configRef).catch((error) =>
      handleFirestoreError(error, OperationType.GET, configPath)
    ),
    getDocs(devicesQuery).catch((error) =>
      handleFirestoreError(error, OperationType.LIST, devicesPath)
    ),
    getDocs(scansQuery).catch((error) =>
      handleFirestoreError(error, OperationType.LIST, scansPath)
    ),
    getDocs(speedQuery).catch((error) =>
      handleFirestoreError(error, OperationType.LIST, speedPath)
    ),
  ]);

  let settings: Partial<NetworkSettings> | null = null;
  let trustedMacs: string[] | null = null;

  configExistsCache.set(uid, configSnap.exists());
  if (configSnap.exists()) {
    const data = configSnap.data();
    settings = {
      networkName:
        typeof data.networkName === 'string' ? data.networkName : 'Local-WiFi',
      subnet: typeof data.subnet === 'string' ? data.subnet : '192.168.1.0/24',
      autoScanEnabled: Boolean(data.autoScanEnabled),
      scanIntervalSec:
        typeof data.scanIntervalSec === 'number' ? data.scanIntervalSec : 60,
      alertPopupEnabled:
        typeof data.alertPopupEnabled === 'boolean'
          ? data.alertPopupEnabled
          : true,
    };
    if (Array.isArray(data.trustedMacs)) {
      trustedMacs = sanitizeMacs(data.trustedMacs as string[]);
    }
  }

  const serverIds = new Set<string>();
  const rawDevices: Array<{ updatedMs: number; device: DeviceRecord }> = [];
  devicesSnap.forEach((d) => {
    serverIds.add(d.id);
    const data = d.data();
    const updatedMs =
      data.updatedAt && typeof data.updatedAt.toMillis === 'function'
        ? (data.updatedAt.toMillis() as number)
        : 0;
    rawDevices.push({
      updatedMs,
      device: {
        id: d.id,
        name: String(data.name ?? 'Unknown Host'),
        ip: String(data.ip ?? ''),
        mac: String(data.mac ?? ''),
        vendor: String(data.vendor ?? 'Unknown Vendor'),
        osHardware: String(data.osHardware ?? 'Network Host'),
        type: (data.type as DeviceRecord['type']) || 'Unknown',
        status: (data.status as DeviceRecord['status']) || 'Offline',
        lastSeen: String(data.lastSeen ?? '—'),
        latencyMs:
          typeof data.latencyMs === 'number' ? data.latencyMs : undefined,
        source: (data.source as DeviceRecord['source']) || 'live-probe',
      },
    });
  });
  knownServerDeviceIds.set(uid, serverIds);
  rawDevices.sort((a, b) => b.updatedMs - a.updatedMs);
  const devices = rawDevices.map((x) => x.device);

  const rawScans: Array<{ createdAtMs: number; entry: ScanHistoryEntry }> = [];
  scansSnap.forEach((d) => {
    const data = d.data();
    const createdAtMs =
      data.createdAt && typeof data.createdAt.toMillis === 'function'
        ? (data.createdAt.toMillis() as number)
        : 0;
    rawScans.push({
      createdAtMs,
      entry: {
        id: d.id,
        timestamp: String(data.timestampLabel ?? ''),
        networkName: String(data.networkName ?? 'Local-WiFi'),
        subnet: String(data.subnet ?? '192.168.1.0/24'),
        durationSec: Number(data.durationSec ?? 0),
        totalFound: Number(data.totalFound ?? 0),
        onlineCount: Number(data.onlineCount ?? 0),
        newDevicesCount: Number(data.newDevicesCount ?? 0),
        status:
          data.status === 'Alert Triggered' ? 'Alert Triggered' : 'Completed',
      },
    });
  });
  rawScans.sort((a, b) => b.createdAtMs - a.createdAtMs);
  const scans = rawScans.map((item) => item.entry);

  const rawSpeed: Array<{ createdAtMs: number; run: SpeedTestRun }> = [];
  speedSnap.forEach((d) => {
    const data = d.data();
    const createdAtMs =
      data.createdAt && typeof data.createdAt.toMillis === 'function'
        ? (data.createdAt.toMillis() as number)
        : 0;
    rawSpeed.push({
      createdAtMs,
      run: {
        id: d.id,
        timestamp: String(data.timestampLabel ?? ''),
        server: String(data.server ?? ''),
        downloadMbps: Number(data.downloadMbps ?? 0),
        uploadMbps: Number(data.uploadMbps ?? 0),
        pingMs: Number(data.pingMs ?? 0),
        jitterMs: Number(data.jitterMs ?? 0),
        quality: data.quality === 'Moderate' ? 'Moderate' : 'Optimal',
      },
    });
  });
  rawSpeed.sort((a, b) => b.createdAtMs - a.createdAtMs);
  const speedTests = rawSpeed.map((x) => x.run);

  return { settings, trustedMacs, devices, scans, speedTests };
}

export async function saveUserNetworkConfig(
  uid: string,
  settings: NetworkSettings,
  trustedMacs: string[]
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const path = `users/${uid}/config/network`;
  const ref = doc(db, 'users', uid, 'config', 'network');

  const payload = {
    networkName: sanitizeNetworkName(settings.networkName),
    subnet: sanitizeSubnet(settings.subnet),
    autoScanEnabled: Boolean(settings.autoScanEnabled),
    scanIntervalSec: Math.min(
      3600,
      Math.max(15, Math.round(settings.scanIntervalSec || 60))
    ),
    alertPopupEnabled: Boolean(settings.alertPopupEnabled),
    trustedMacs: sanitizeMacs(trustedMacs),
  };

  let exists = configExistsCache.get(uid);
  if (exists === undefined) {
    try {
      const snap = await getDoc(ref);
      exists = snap.exists();
      configExistsCache.set(uid, exists);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  if (!exists) {
    try {
      await setDoc(ref, {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      configExistsCache.set(uid, true);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return;
  }

  try {
    await updateDoc(ref, {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveUserDevicesBatch(
  uid: string,
  devices: DeviceRecord[]
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid || devices.length === 0) {
    return;
  }
  const path = `users/${uid}/devices`;

  let serverExistingIds = knownServerDeviceIds.get(uid);
  if (!serverExistingIds) {
    serverExistingIds = new Set<string>();
    try {
      const existingSnap = await getDocs(
        query(
          collection(db, 'users', uid, 'devices'),
          where('ownerId', '==', uid),
          limit(500)
        )
      );
      existingSnap.forEach((docSnap) => {
        serverExistingIds!.add(docSnap.id);
      });
      knownServerDeviceIds.set(uid, serverExistingIds);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  const uniqueBySafeId = new Map<string, DeviceRecord>();
  for (const d of devices) {
    const safeId = toSafeDocId(d.id);
    if (!uniqueBySafeId.has(safeId)) {
      uniqueBySafeId.set(safeId, d);
    }
  }

  const batch = writeBatch(db);
  const createdIds: string[] = [];

  for (const [safeId, d] of Array.from(uniqueBySafeId.entries()).slice(0, 50)) {
    const ref = doc(db, 'users', uid, 'devices', safeId);
    const rawIp = (d.ip || '').trim();
    const rawMac = (d.mac || '').trim();
    const fields = {
      name: ((d.name || '').trim() || 'Network Host').slice(0, 80),
      ip: (rawIp.length >= 2 ? rawIp : '0.0.0.0').slice(0, 64),
      mac: (rawMac.length >= 2 ? rawMac : 'UNKNOWN').slice(0, 32),
      vendor: ((d.vendor || '').trim() || 'Unknown Vendor').slice(0, 80),
      osHardware: ((d.osHardware || '').trim() || 'Network Host').slice(0, 120),
      type: d.type,
      status: d.status,
      lastSeen: ((d.lastSeen || '').trim() || 'Just now').slice(0, 64),
      ...(typeof d.latencyMs === 'number' && Number.isFinite(d.latencyMs)
        ? { latencyMs: Math.min(10000, Math.max(0, Math.round(d.latencyMs))) }
        : {}),
      source: d.source || 'live-probe',
      updatedAt: serverTimestamp(),
    };

    if (serverExistingIds.has(safeId)) {
      batch.update(ref, fields);
    } else {
      createdIds.push(safeId);
      batch.set(ref, {
        ownerId: uid,
        ...fields,
        createdAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
    createdIds.forEach((id) => serverExistingIds!.add(id));
  } catch (error) {
    // Invalidate cache in case external state changed, then rethrow formatted error
    knownServerDeviceIds.delete(uid);
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserDevice(
  uid: string,
  deviceId: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const safeId = toSafeDocId(deviceId);
  const path = `users/${uid}/devices/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'devices', safeId));
    knownServerDeviceIds.get(uid)?.delete(safeId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveUserScanRecord(
  uid: string,
  entry: ScanHistoryEntry
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const safeId = toSafeDocId(entry.id);
  const path = `users/${uid}/scans/${safeId}`;
  const ref = doc(db, 'users', uid, 'scans', safeId);

  try {
    await setDoc(ref, {
      ownerId: uid,
      timestampLabel: entry.timestamp.slice(0, 64),
      networkName: sanitizeNetworkName(entry.networkName),
      subnet: sanitizeSubnet(entry.subnet),
      durationSec: Math.min(600, Math.max(0, Number(entry.durationSec) || 0)),
      totalFound: Math.min(1024, Math.max(0, Math.round(entry.totalFound))),
      onlineCount: Math.min(1024, Math.max(0, Math.round(entry.onlineCount))),
      newDevicesCount: Math.min(
        1024,
        Math.max(0, Math.round(entry.newDevicesCount))
      ),
      status:
        entry.status === 'Alert Triggered' ? 'Alert Triggered' : 'Completed',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveUserSpeedTest(
  uid: string,
  run: SpeedTestRun
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const safeId = toSafeDocId(run.id);
  const path = `users/${uid}/speedTests/${safeId}`;
  const ref = doc(db, 'users', uid, 'speedTests', safeId);

  try {
    await setDoc(ref, {
      ownerId: uid,
      timestampLabel: run.timestamp.slice(0, 64),
      server: (run.server || 'Local Endpoint').slice(0, 100),
      downloadMbps: Math.min(100000, Math.max(0, Number(run.downloadMbps) || 0)),
      uploadMbps: Math.min(100000, Math.max(0, Number(run.uploadMbps) || 0)),
      pingMs: Math.min(10000, Math.max(0, Number(run.pingMs) || 0)),
      jitterMs: Math.min(10000, Math.max(0, Number(run.jitterMs) || 0)),
      quality: run.quality === 'Moderate' ? 'Moderate' : 'Optimal',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
