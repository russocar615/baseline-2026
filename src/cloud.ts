import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
} from 'firebase/auth';
import {
  collection,
  doc,
  getFirestore,
  getDocs,
  onSnapshot,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import { LOCAL_CHANGE_EVENT } from './hooks';
import {
  SYNC_KEYS,
  isSyncKey,
  normalizeValue,
  parseJson,
  planMerge,
  sameJson,
  type LocalEntry,
  type RemoteEntry,
  type SyncKey,
} from './syncPlan';

export { SYNC_KEYS };

export type CloudUser = { uid: string; email: string };
export type CloudStatus = 'off' | 'signed-out' | 'syncing' | 'synced' | 'error';

export type CloudAccount = {
  configured: boolean;
  ready: boolean;
  user: CloudUser | null;
  status: CloudStatus;
  message: string;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  resetAll: (defaults: Record<string, unknown>) => Promise<void>;
};

type FirebaseWebConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  storageBucket?: string;
  messagingSenderId?: string;
};

const META_KEY = 'baseline.cloud.meta.v1';

/* ------------------------------- Config ---------------------------------- */

function toConfig(raw: unknown): FirebaseWebConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const text = (key: string) => (typeof obj[key] === 'string' ? (obj[key] as string).trim() : '');
  const apiKey = text('apiKey');
  const authDomain = text('authDomain');
  const projectId = text('projectId');
  const appId = text('appId');
  if (!apiKey || !authDomain || !projectId || !appId) return null;
  return {
    apiKey,
    authDomain,
    projectId,
    appId,
    storageBucket: text('storageBucket') || undefined,
    messagingSenderId: text('messagingSenderId') || undefined,
  };
}

/** Accept plain JSON or the `const firebaseConfig = { ... }` snippet from Firebase. */
function parseConfigText(raw: string): FirebaseWebConfig | null {
  const text = raw.trim();
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  const body = start >= 0 && end > start ? text.slice(start, end + 1) : text;
  try {
    return toConfig(JSON.parse(body));
  } catch {
    /* try the relaxed form below */
  }
  try {
    const fixed = body
      .replace(/([{,]\s*)([A-Za-z0-9_]+)\s*:/g, '$1"$2":')
      .replace(/'/g, '"')
      .replace(/,\s*}/g, '}');
    return toConfig(JSON.parse(fixed));
  } catch {
    return null;
  }
}

export function readFirebaseConfig(): FirebaseWebConfig | null {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  const raw = env.VITE_FIREBASE_CONFIG;
  if (raw && raw.trim()) {
    const parsed = parseConfigText(raw);
    if (parsed) return parsed;
  }
  return toConfig({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  });
}

let services: { auth: Auth; db: Firestore } | null = null;

function getServices(config: FirebaseWebConfig): { auth: Auth; db: Firestore } | null {
  if (services) return services;
  try {
    const app = getApps().length ? getApp() : initializeApp(config);
    services = { auth: getAuth(app), db: getFirestore(app) };
    return services;
  } catch {
    return null;
  }
}

/* ------------------------------- Storage --------------------------------- */

type Meta = Record<string, number>;

function readMeta(): Meta {
  try {
    const raw = window.localStorage.getItem(META_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Meta) : {};
  } catch {
    return {};
  }
}

function writeMeta(meta: Meta) {
  try {
    window.localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    /* ignore storage errors */
  }
}

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key: string, raw: string) {
  try {
    window.localStorage.setItem(key, raw);
  } catch {
    /* ignore storage errors */
  }
}

function bumpMeta(key: string, at: number) {
  const meta = readMeta();
  meta[key] = at;
  writeMeta(meta);
}

function resetLocalSyncedState(defaults: Record<string, unknown>) {
  const at = Date.now();
  const meta: Meta = {};
  for (const key of SYNC_KEYS) {
    if (key in defaults) {
      try {
        window.localStorage.setItem(key, JSON.stringify(defaults[key]));
      } catch {
        /* ignore storage errors */
      }
    }
    meta[key] = at;
  }
  writeMeta(meta);
}

/* ------------------------------ Firestore -------------------------------- */

function stateCol(db: Firestore, uid: string) {
  return collection(db, 'users', uid, 'state');
}

function stateDoc(db: Firestore, uid: string, key: SyncKey) {
  return doc(db, 'users', uid, 'state', key);
}

type MergeResult = { localChanged: boolean; pushed: number };

async function mergeOnSignIn(db: Firestore, uid: string): Promise<MergeResult> {
  const snap = await getDocs(stateCol(db, uid));
  const remote: Partial<Record<SyncKey, RemoteEntry>> = {};
  snap.forEach((item) => {
    if (!isSyncKey(item.id)) return;
    const data = item.data() as { value?: unknown; updatedAt?: unknown };
    if (typeof data.updatedAt === 'number') {
      remote[item.id] = { value: data.value, at: data.updatedAt };
    }
  });

  const local: Partial<Record<SyncKey, LocalEntry>> = {};
  const storedMeta = readMeta();
  for (const key of SYNC_KEYS) {
    const raw = readRaw(key);
    if (raw === null) continue;
    const at = storedMeta[key];
    local[key] = typeof at === 'number' ? { raw, at } : { raw };
  }

  const plan = planMerge(local, remote, Date.now());
  writeMeta(plan.meta);
  plan.downloads.forEach((item) => writeRaw(item.key, item.raw));

  if (plan.uploads.length > 0) {
    const batch = writeBatch(db);
    plan.uploads.forEach((item) => {
      batch.set(stateDoc(db, uid, item.key), {
        value: normalizeValue(item.value),
        updatedAt: item.at,
      });
    });
    await batch.commit();
  }

  return { localChanged: plan.downloads.length > 0, pushed: plan.uploads.length };
}

type CloudSession = {
  start: () => Promise<void>;
  queue: (key: SyncKey, raw: string, at: number) => void;
  replaceAll: (defaults: Record<string, unknown>) => Promise<void>;
  stop: () => void;
};

function createCloudSession({
  db,
  uid,
  onStatus,
}: {
  db: Firestore;
  uid: string;
  onStatus: (status: CloudStatus, message?: string) => void;
}): CloudSession {
  let stopped = false;
  let ready = false;
  let reloading = false;
  let unsub: (() => void) | null = null;
  let pending = new Map<SyncKey, { raw: string; at: number }>();
  let timer: number | undefined;
  let failures = 0;

  const clearTimer = () => {
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timer = undefined;
    }
  };

  const scheduleFlush = (delay = 650) => {
    if (stopped) return;
    clearTimer();
    timer = window.setTimeout(() => {
      timer = undefined;
      void flush();
    }, delay);
  };

  async function flush() {
    if (stopped || !ready || pending.size === 0) return;
    const items = Array.from(pending.entries());
    pending = new Map();

    try {
      const batch = writeBatch(db);
      let wrote = 0;
      items.forEach(([key, item]) => {
        const parsed = parseJson(item.raw);
        if (!parsed.ok) return;
        batch.set(stateDoc(db, uid, key), {
          value: normalizeValue(parsed.value),
          updatedAt: item.at,
        });
        wrote += 1;
      });
      if (wrote === 0) return;
      await batch.commit();
      failures = 0;
      if (!stopped) onStatus('synced', 'Saved to your account.');
    } catch (error) {
      failures += 1;
      items.forEach(([key, item]) => {
        if (!pending.has(key)) pending.set(key, item);
      });
      if (stopped) return;
      onStatus('error', firestoreMessage(error));
      if (failures <= 3) scheduleFlush(4000);
    }
  }

  const start = async () => {
    onStatus('syncing', 'Loading your data…');
    try {
      const result = await mergeOnSignIn(db, uid);
      if (stopped) return;

      if (result.localChanged) {
        reloading = true;
        onStatus('syncing', 'Loading your data…');
        window.setTimeout(() => {
          if (!stopped) window.location.reload();
        }, 90);
        return;
      }

      ready = true;
      onStatus('synced', result.pushed > 0 ? 'Your data is saved to your account.' : '');

      unsub = onSnapshot(
        stateCol(db, uid),
        (snap) => {
          if (stopped || reloading) return;
          const meta = readMeta();
          let changed = false;

          snap.forEach((item) => {
            if (!isSyncKey(item.id)) return;
            const data = item.data() as { value?: unknown; updatedAt?: unknown };
            if (typeof data.updatedAt !== 'number') return;

            const localRaw = readRaw(item.id);
            if (localRaw !== null && sameJson(localRaw, data.value)) return;

            const waiting = pending.get(item.id);
            if (waiting && waiting.at >= data.updatedAt) return;
            if ((meta[item.id] ?? 0) > data.updatedAt) return;

            writeRaw(item.id, JSON.stringify(normalizeValue(data.value)));
            meta[item.id] = data.updatedAt;
            changed = true;
          });

          if (changed) {
            writeMeta(meta);
            reloading = true;
            onStatus('syncing', 'Loading new data from another device…');
            window.setTimeout(() => {
              if (!stopped) window.location.reload();
            }, 100);
          }
        },
        (error) => {
          if (!stopped && !reloading) onStatus('error', firestoreMessage(error));
        },
      );
    } catch (error) {
      if (!stopped) onStatus('error', firestoreMessage(error));
    }
  };

  const replaceAll = async (defaults: Record<string, unknown>) => {
    clearTimer();
    pending = new Map();
    if (stopped) return;
    const at = Date.now();
    const meta = readMeta();
    for (const key of SYNC_KEYS) meta[key] = at;
    writeMeta(meta);
    try {
      const batch = writeBatch(db);
      for (const key of SYNC_KEYS) {
        if (!(key in defaults)) continue;
        batch.set(stateDoc(db, uid, key), {
          value: normalizeValue(defaults[key]),
          updatedAt: at,
        });
      }
      await batch.commit();
      if (!stopped) onStatus('synced', 'Demo data reset.');
    } catch (error) {
      if (!stopped) onStatus('error', firestoreMessage(error));
    }
  };

  const stop = () => {
    stopped = true;
    clearTimer();
    pending = new Map();
    if (unsub) {
      unsub();
      unsub = null;
    }
  };

  return {
    start,
    replaceAll,
    stop,
    queue: (key, raw, at) => {
      if (stopped || !ready) return;
      const existing = pending.get(key);
      if (existing && existing.at > at) return;
      pending.set(key, { raw, at });
      scheduleFlush();
    },
  };
}

/* ------------------------------- Messages -------------------------------- */

function errorCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'string') return code;
  }
  return '';
}

function authErrorMessage(error: unknown, mode: 'signin' | 'reset' = 'signin'): string {
  const code = errorCode(error);
  switch (code) {
    case 'auth/invalid-email':
      return 'That email address does not look right.';
    case 'auth/missing-password':
      return 'Add your password first.';
    case 'auth/missing-email':
      return 'Add your email address first.';
    case 'auth/weak-password':
      return 'Use a password with at least 6 characters.';
    case 'auth/email-already-in-use':
      return 'That email already has an account. Sign in instead.';
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/wrong-password':
      return 'Wrong email or password.';
    case 'auth/user-not-found':
      return mode === 'reset' ? 'No account uses that email address.' : 'Wrong email or password.';
    case 'auth/user-disabled':
      return 'This account is turned off.';
    case 'auth/too-many-requests':
      return 'Too many tries. Wait a minute and try again.';
    case 'auth/network-request-failed':
      return 'Could not reach the sign-in service. Check your connection.';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'Email sign-in is not turned on in the Firebase console yet.';
    case 'auth/unauthorized-domain':
      return 'Add russocar615.github.io to Firebase Authentication, Settings, Authorized domains.';
    default:
      if (code.startsWith('auth/api-key-not-valid')) {
        return 'The Firebase web config is not valid. Check the VITE_FIREBASE_CONFIG secret.';
      }
      return 'Could not sign in. Check your email, password and connection, then try again.';
  }
}

function firestoreMessage(error: unknown): string {
  const code = errorCode(error);
  switch (code) {
    case 'permission-denied':
      return 'Cloud access is blocked. Publish the Firestore rules from the setup guide, then sign in again.';
    case 'unauthenticated':
      return 'Sign in again to sync your data.';
    case 'failed-precondition':
      return 'Cloud database is not ready. Check the Firestore steps in the README.';
    case 'unavailable':
    case 'deadline-exceeded':
      return 'Could not reach the cloud database. Check your connection.';
    default:
      return 'Cloud sync failed. Check your connection and try again.';
  }
}

/* --------------------------------- Hook ---------------------------------- */

export function useCloudAccount(): CloudAccount {
  const config = useMemo(() => readFirebaseConfig(), []);
  const [ready, setReady] = useState(!config);
  const [user, setUser] = useState<CloudUser | null>(null);
  const [status, setStatus] = useState<CloudStatus>(config ? 'syncing' : 'off');
  const [message, setMessage] = useState('');
  const sessionRef = useRef<CloudSession | null>(null);
  const servicesRef = useRef<{ auth: Auth; db: Firestore } | null>(null);

  useEffect(() => {
    if (!config) return undefined;
    const resolved = getServices(config);
    if (!resolved) {
      setReady(true);
      setStatus('error');
      setMessage('Cloud sign-in could not start. Check the Firebase config.');
      return undefined;
    }
    servicesRef.current = resolved;
    let disposed = false;

    const onLocal = (event: Event) => {
      const detail = (event as CustomEvent<{ key?: unknown; raw?: unknown }>).detail;
      if (!detail || typeof detail.key !== 'string' || typeof detail.raw !== 'string' || !isSyncKey(detail.key)) return;
      const at = Date.now();
      bumpMeta(detail.key, at);
      sessionRef.current?.queue(detail.key, detail.raw, at);
    };
    window.addEventListener(LOCAL_CHANGE_EVENT, onLocal);

    const offAuth = onAuthStateChanged(resolved.auth, (fbUser) => {
      if (disposed) return;
      sessionRef.current?.stop();
      sessionRef.current = null;

      if (!fbUser) {
        setUser(null);
        setReady(true);
        setStatus('signed-out');
        setMessage('');
        return;
      }

      setUser({ uid: fbUser.uid, email: fbUser.email ?? 'Signed in' });
      setReady(true);
      const session = createCloudSession({
        db: resolved.db,
        uid: fbUser.uid,
        onStatus: (nextStatus, nextMessage) => {
          if (disposed) return;
          setStatus(nextStatus);
          if (nextMessage !== undefined) setMessage(nextMessage);
        },
      });
      sessionRef.current = session;
      void session.start();
    });

    return () => {
      disposed = true;
      window.removeEventListener(LOCAL_CHANGE_EVENT, onLocal);
      offAuth();
      sessionRef.current?.stop();
      sessionRef.current = null;
    };
  }, [config]);

  const signIn = useCallback(async (email: string, password: string) => {
    const current = servicesRef.current;
    if (!current) throw new Error('Cloud sign-in is not set up yet.');
    try {
      await signInWithEmailAndPassword(current.auth, email.trim(), password);
    } catch (error) {
      throw new Error(authErrorMessage(error));
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const current = servicesRef.current;
    if (!current) throw new Error('Cloud sign-in is not set up yet.');
    try {
      await createUserWithEmailAndPassword(current.auth, email.trim(), password);
    } catch (error) {
      throw new Error(authErrorMessage(error));
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const current = servicesRef.current;
    if (!current) throw new Error('Cloud sign-in is not set up yet.');
    try {
      await sendPasswordResetEmail(current.auth, email.trim());
    } catch (error) {
      throw new Error(authErrorMessage(error, 'reset'));
    }
  }, []);

  const signOutUser = useCallback(async () => {
    const current = servicesRef.current;
    if (!current) return;
    try {
      await signOut(current.auth);
    } catch {
      throw new Error('Could not sign out. Try again.');
    }
  }, []);

  const resetAll = useCallback(async (defaults: Record<string, unknown>) => {
    resetLocalSyncedState(defaults);
    if (sessionRef.current) await sessionRef.current.replaceAll(defaults);
  }, []);

  return {
    configured: Boolean(config),
    ready,
    user,
    status,
    message,
    signIn,
    signUp,
    resetPassword,
    signOutUser,
    resetAll,
  };
}
