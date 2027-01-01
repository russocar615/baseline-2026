import { toISODate } from './data';

export type GarminSettings = { url: string; token: string };

export type GarminData = {
  syncedAt: string;
  hrv?: number;
  restingHr?: number;
  breathing?: number;
  oxygen?: number;
  vo2?: number;
  steps?: number;
  stepsGoal?: number;
  sleepMinutes?: number;
  deepMinutes?: number;
  remMinutes?: number;
  readiness?: number;
  source?: string;
};

export const EMPTY_GARMIN_SETTINGS: GarminSettings = { url: '', token: '' };

function toNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const n = parseFloat(value);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

/** Walk a few common wrapper levels (data, summary, dailySummary, ...). */
function flatten(obj: unknown, depth = 0): Record<string, unknown> {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
  const base = obj as Record<string, unknown>;
  if (depth > 3) return base;
  let merged: Record<string, unknown> = { ...base };
  ['data', 'summary', 'dailySummary', 'sleep', 'bodyBattery', 'today', 'metrics', 'dailies'].forEach((key) => {
    const child = base[key];
    if (child && typeof child === 'object' && !Array.isArray(child)) {
      merged = { ...flatten(child, depth + 1), ...merged };
    } else if (Array.isArray(child) && child.length > 0 && typeof child[0] === 'object') {
      merged = { ...flatten(child[0], depth + 1), ...merged };
    }
  });
  return merged;
}

function firstNumber(fields: Record<string, unknown>, keys: string[]): number | undefined {
  for (const key of keys) {
    if (key in fields) {
      const value = toNumber(fields[key]);
      if (value !== undefined) return value;
    }
  }
  // Also accept case-insensitive matches.
  const lower = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k.toLowerCase(), v]));
  for (const key of keys) {
    const value = toNumber(lower[key.toLowerCase()]);
    if (value !== undefined) return value;
  }
  return undefined;
}

/**
 * Read the common Garmin Health API field names from a JSON reply.
 * Sleep fields given in seconds are converted to minutes.
 */
export function parseGarminPayload(payload: unknown): GarminData | null {
  const fields = flatten(payload);
  const hrv = firstNumber(fields, ['hrv', 'hrvMs', 'lastNightAvg', 'hrvStatus', 'hrvRmssd', 'rmssd']);
  const restingHr = firstNumber(fields, ['restingHeartRate', 'restingHr', 'rhr', 'restingHR']);
  const breathing = firstNumber(fields, ['breathingRate', 'avgBreathingRate', 'respirationRate', 'breathing']);
  const oxygen = firstNumber(fields, ['oxygen', 'spo2', 'oxygenSaturation', 'avgSpo2', 'pulseOx']);
  const vo2 = firstNumber(fields, ['vo2Max', 'vo2max', 'vo2']);
  const steps = firstNumber(fields, ['steps', 'totalSteps', 'stepCount', 'stepsToday']);
  const stepsGoal = firstNumber(fields, ['stepsGoal', 'dailyStepGoal', 'stepGoal']);
  let sleepMinutes = firstNumber(fields, ['sleepMinutes', 'totalSleepMinutes', 'sleepTimeMinutes']);
  const sleepSeconds = firstNumber(fields, ['sleepSeconds', 'totalSleepSeconds', 'sleepTimeInSeconds']);
  if (sleepMinutes === undefined && sleepSeconds !== undefined) sleepMinutes = Math.round(sleepSeconds / 60);
  let deepMinutes = firstNumber(fields, ['deepMinutes', 'deepSleepMinutes']);
  let remMinutes = firstNumber(fields, ['remMinutes', 'remSleepMinutes']);
  const deepSeconds = firstNumber(fields, ['deepSeconds', 'deepSleepSeconds']);
  const remSeconds = firstNumber(fields, ['remSeconds', 'remSleepSeconds']);
  if (deepMinutes === undefined && deepSeconds !== undefined) deepMinutes = Math.round(deepSeconds / 60);
  if (remMinutes === undefined && remSeconds !== undefined) remMinutes = Math.round(remSeconds / 60);
  const readiness = firstNumber(fields, ['readiness', 'readinessScore', 'trainingReadiness', 'trainingReadinessScore']);

  const source =
    typeof fields.source === 'string'
      ? fields.source
      : typeof fields.deviceName === 'string'
        ? fields.deviceName
        : undefined;

  const hasAny =
    hrv !== undefined ||
    restingHr !== undefined ||
    breathing !== undefined ||
    oxygen !== undefined ||
    vo2 !== undefined ||
    steps !== undefined ||
    sleepMinutes !== undefined ||
    readiness !== undefined;
  if (!hasAny) return null;

  return {
    syncedAt: new Date().toISOString(),
    hrv,
    restingHr,
    breathing,
    oxygen,
    vo2,
    steps,
    stepsGoal,
    sleepMinutes,
    deepMinutes,
    remMinutes,
    readiness,
    source,
  };
}

/**
 * Pull Garmin data from a user-supplied endpoint (a Garmin Health API bridge or
 * their own proxy). It sends the key as a Bearer token and expects JSON back.
 */
export async function syncGarmin(settings: GarminSettings): Promise<GarminData> {
  const url = settings.url.trim();
  if (!/^https?:\/\//i.test(url)) {
    throw new Error('Add a full URL that starts with https:// first.');
  }
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (settings.token.trim()) headers.Authorization = `Bearer ${settings.token.trim()}`;
  let response: Response;
  try {
    response = await fetch(url, { method: 'GET', headers });
  } catch {
    throw new Error('Could not reach the endpoint. Check the URL, and check that it allows requests from this site (CORS).');
  }
  if (!response.ok) {
    throw new Error(`The endpoint replied with status ${response.status}. Check the URL and your key.`);
  }
  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw new Error('The endpoint did not return JSON.');
  }
  const parsed = parseGarminPayload(json);
  if (!parsed) {
    throw new Error('The reply had no Garmin values I know. Include fields like hrv, restingHeartRate, steps, sleepMinutes, readiness.');
  }
  return parsed;
}

export function garminSyncedLabel(garmin: GarminData | null): string {
  if (!garmin) return '';
  const date = new Date(garmin.syncedAt);
  if (Number.isNaN(date.getTime())) return 'Synced';
  return `Synced ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} at ${date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })}`;
}

export function garminDateStamp(garmin: GarminData | null): string {
  if (!garmin) return '';
  return toISODate(new Date(garmin.syncedAt));
}
