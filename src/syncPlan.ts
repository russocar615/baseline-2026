/** Data keys that sync to the signed-in account. */
export const SYNC_KEYS = [
  'baseline.unit.v1',
  'baseline.name.v1',
  'baseline.body.v1',
  'baseline.gpx.v1',
  'baseline.food.v1',
  'baseline.calendar.v1',
  'baseline.garmin.cfg.v1',
  'baseline.garmin.v1',
  'baseline.log.v1',
  'baseline.groceries.v1',
  'baseline.pantry.v1',
  'baseline.plan.v1',
] as const;

export type SyncKey = (typeof SYNC_KEYS)[number];

export function isSyncKey(key: string): key is SyncKey {
  return (SYNC_KEYS as readonly string[]).includes(key);
}

export function normalizeValue(value: unknown): unknown {
  return value === undefined ? null : value;
}

export function parseJson(raw: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(raw) as unknown };
  } catch {
    return { ok: false };
  }
}

/** JSON text with object keys in a fixed order, so equal data compares equal. */
export function stableStringify(value: unknown): string {
  if (value === undefined) return 'null';
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return `[${value.map((item) => stableStringify(item)).join(',')}]`;
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record)
    .filter((key) => record[key] !== undefined)
    .sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`).join(',')}}`;
}

export function sameJson(raw: string, value: unknown): boolean {
  const parsed = parseJson(raw);
  if (!parsed.ok) return false;
  try {
    return stableStringify(parsed.value) === stableStringify(normalizeValue(value));
  } catch {
    return false;
  }
}

export type LocalEntry = { raw: string; at?: number };
export type RemoteEntry = { value: unknown; at: number };

export type MergePlan = {
  /** Remote values to write into this browser. */
  downloads: { key: SyncKey; raw: string; value: unknown; at: number }[];
  /** Local values to save to the account. */
  uploads: { key: SyncKey; value: unknown; at: number }[];
  /** New local change times for each key. */
  meta: Record<string, number>;
};

/**
 * Pick the newest copy of each key when a user signs in.
 * Local edits with a newer time win. Data that exists only on one side is kept.
 * Remote data wins over older local data and over data with no change time.
 */
export function planMerge(
  local: Partial<Record<SyncKey, LocalEntry>>,
  remote: Partial<Record<SyncKey, RemoteEntry>>,
  now: number,
): MergePlan {
  const downloads: MergePlan['downloads'] = [];
  const uploads: MergePlan['uploads'] = [];
  const meta: Record<string, number> = {};

  for (const key of SYNC_KEYS) {
    const loc = local[key];
    const rem = remote[key];

    if (rem) {
      const remoteValue = normalizeValue(rem.value);
      if (loc && loc.at !== undefined && loc.at > rem.at) {
        const parsed = parseJson(loc.raw);
        if (parsed.ok) {
          uploads.push({ key, value: parsed.value, at: loc.at });
          meta[key] = loc.at;
          continue;
        }
      }
      meta[key] = rem.at;
      if (!loc || !sameJson(loc.raw, remoteValue)) {
        downloads.push({ key, raw: JSON.stringify(remoteValue), value: remoteValue, at: rem.at });
      }
      continue;
    }

    if (loc) {
      const parsed = parseJson(loc.raw);
      if (!parsed.ok) continue;
      const at = loc.at ?? now;
      uploads.push({ key, value: parsed.value, at });
      meta[key] = at;
    }
  }

  return { downloads, uploads, meta };
}
