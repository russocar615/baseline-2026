export type Unit = 'mi' | 'km';
export type PageId = 'today' | 'training' | 'routes' | 'planner' | 'log' | 'food';
export type MuscleKey = 'quads' | 'hamstrings' | 'glutes' | 'calves' | 'core' | 'upper';
export type HrvRange = '1M' | '3M' | '6M' | '1Y';

export const KM_PER_MILE = 1.60934;

/* ---------------------------------- Today --------------------------------- */

export type Vital = {
  id: string;
  label: string;
  value: string;
  unit: string;
  status: string;
  pct: number;
  accent: 'lime' | 'peach' | 'mint' | 'lilac' | 'gold';
};

export const VITALS: Vital[] = [
  { id: 'hrv', label: 'Heart rate variability', value: '77', unit: 'ms', status: 'In range', pct: 71, accent: 'lime' },
  { id: 'rhr', label: 'Resting heart rate', value: '48', unit: 'bpm', status: 'In range', pct: 30, accent: 'peach' },
  { id: 'breathing', label: 'Breathing', value: '14.5', unit: '/min', status: 'In range', pct: 45, accent: 'mint' },
  { id: 'oxygen', label: 'Oxygen', value: '97.1', unit: '%', status: 'In range', pct: 63, accent: 'lilac' },
  { id: 'vo2', label: 'VO₂ max', value: '53.9', unit: 'ml/kg', status: 'Above avg', pct: 64, accent: 'gold' },
];

export const STEPS = {
  today: 11240,
  goal: 12000,
  week: [
    { day: 'T', value: 7200 },
    { day: 'F', value: 9840 },
    { day: 'S', value: 6120 },
    { day: 'S', value: 10420 },
    { day: 'M', value: 8420 },
    { day: 'T', value: 13180 },
    { day: 'W', value: 11240, today: true },
  ],
};

export const READINESS_PILLARS = [
  { label: 'HRV', value: 81, accent: 'lime' },
  { label: 'Sleep', value: 94, accent: 'lilac' },
  { label: 'Rest', value: 81, accent: 'mint' },
  { label: 'Deep', value: 90, accent: 'gold' },
] as const;

export type SleepNight = { day: string; deep: number; rem: number; light: number; today?: boolean };

export const SLEEP_WEEK: SleepNight[] = [
  { day: 'T', deep: 104, rem: 88, light: 216 },
  { day: 'F', deep: 118, rem: 94, light: 238 },
  { day: 'S', deep: 132, rem: 106, light: 254 },
  { day: 'S', deep: 120, rem: 100, light: 248 },
  { day: 'M', deep: 98, rem: 82, light: 234 },
  { day: 'T', deep: 112, rem: 92, light: 234 },
  { day: 'W', deep: 114, rem: 98, light: 240, today: true },
];

export const SLEEP_TODAY = { deep: 114, rem: 98, light: 240 };

export const EFFECT_BARS = [
  { day: 'T', value: 0.38 },
  { day: 'F', value: 0.52 },
  { day: 'S', value: -0.16 },
  { day: 'S', value: 0.44 },
  { day: 'M', value: 0.6 },
  { day: 'T', value: 0.3 },
  { day: 'W', value: -0.28 },
  { day: 'T', value: 0.46 },
  { day: 'F', value: 0.64 },
  { day: 'S', value: 0.55 },
  { day: 'S', value: 0.2 },
  { day: 'M', value: 0.72 },
  { day: 'T', value: 0.68 },
  { day: 'W', value: 0.86 },
];

export type Task = {
  id: string;
  title: string;
  detail: string;
  done: boolean;
  tone: 'lime' | 'lilac' | 'gold' | 'peach';
};

export const DEFAULT_TASKS: Task[] = [
  { id: 'tempo', title: 'Tempo run', detail: 'Zone 3–4 · 34:37 target', done: true, tone: 'lime' },
  { id: 'shoes', title: 'Order new running shoes', detail: 'Current pair at 412 mi', done: false, tone: 'peach' },
  { id: 'meals', title: 'Meal prep for the week', detail: '3 of 5 dinners prepped', done: true, tone: 'gold' },
  { id: 'lights', title: 'Lights out by 10:45', detail: 'Wind-down starts at 22:15', done: false, tone: 'lilac' },
];

export const CHECK_IN_CHIPS = [
  'Legs are sore',
  'Slept 7h 30m',
  'Drank 2L of water',
  'Feeling stressed',
];

function makeHrvSeries(n: number, seed: number, base: number, swing: number, end: number): number[] {
  let s = seed;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const values: number[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    const wave = Math.sin(i * 0.72 + seed) * swing + Math.sin(i * 0.31 + seed * 0.5) * swing * 0.55;
    const trend = ((end - base) * i) / (n - 1);
    const noise = (rand() - 0.5) * swing * 0.9;
    values.push(Math.round((base + trend + wave + noise) * 10) / 10);
  }
  values.push(end);
  return values;
}

export const HRV_RANGES: Record<HrvRange, { values: number[]; labels: string[] }> = {
  '1M': { values: makeHrvSeries(24, 7, 68, 4.6, 77), labels: ['Dec 1', 'Dec 10', 'Dec 20', 'Today'] },
  '3M': { values: makeHrvSeries(28, 13, 66, 5.2, 77), labels: ['Oct 1', 'Oct 20', 'Nov 10', 'Dec 1', 'Today'] },
  '6M': { values: makeHrvSeries(30, 21, 64, 5.6, 77), labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] },
  '1Y': { values: makeHrvSeries(36, 34, 62, 6, 77), labels: ['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Dec'] },
};

export const HRV_BAND = { low: 65, high: 92 };

/* -------------------------------- Training ------------------------------- */

export const MUSCLE_RECOVERY: { key: MuscleKey; label: string; value: number }[] = [
  { key: 'calves', label: 'Calves', value: 23 },
  { key: 'quads', label: 'Quads', value: 51 },
  { key: 'hamstrings', label: 'Hamstrings', value: 36 },
  { key: 'glutes', label: 'Glutes', value: 44 },
  { key: 'core', label: 'Core', value: 41 },
  { key: 'upper', label: 'Upper', value: 77 },
];

export const MUSCLE_LOAD: Record<'7d' | '28d', Record<MuscleKey, number>> = {
  '7d': { quads: 0.94, glutes: 0.62, calves: 0.56, hamstrings: 0.44, core: 0.34, upper: 0.22 },
  '28d': { quads: 0.82, glutes: 0.7, hamstrings: 0.62, calves: 0.55, core: 0.45, upper: 0.36 },
};

export type Session = {
  title: string;
  kind: 'run' | 'strength';
  day: string;
  date: string;
  time: string;
  miles?: number;
  duration: number;
  accent: 'lime' | 'mint' | 'gold' | 'lilac' | 'peach';
};

export const SESSIONS: Session[] = [
  { title: 'Tempo run', kind: 'run', day: 'Wed', date: 'Dec 30', time: '6:42 AM', miles: 4.6, duration: 2077, accent: 'lime' },
  { title: 'Push day', kind: 'strength', day: 'Tue', date: 'Dec 29', time: '5:30 PM', duration: 2700, accent: 'lilac' },
  { title: 'Easy shakeout', kind: 'run', day: 'Mon', date: 'Dec 28', time: '7:05 AM', miles: 3.2, duration: 1590, accent: 'mint' },
  { title: 'Interval ladder', kind: 'run', day: 'Sun', date: 'Dec 27', time: '8:10 AM', miles: 5.1, duration: 2244, accent: 'gold' },
  { title: 'Leg day', kind: 'strength', day: 'Sat', date: 'Dec 26', time: '10:00 AM', duration: 2640, accent: 'lilac' },
  { title: 'Long run', kind: 'run', day: 'Thu', date: 'Dec 24', time: '7:20 AM', miles: 8.4, duration: 4260, accent: 'mint' },
];

export const FITNESS_SERIES = {
  labels: ['Sep 7', 'Oct 5', 'Nov 2', 'Dec 7', 'Dec 30'],
  fitness: [48, 51, 50, 56, 58, 60, 63, 65, 64, 69, 72, 70, 74, 76],
  fatigue: [40, 54, 36, 58, 46, 64, 50, 68, 56, 76, 64, 82, 58, 51],
};

export const TRAINING_LOAD = [0.82, 0.91, 1.04, 0.88, 1.12, 0.96, 1.21, 1.07, 1.16, 0.99, 1.24, 1.1, 1.02, 1.08];

export const EFFORT_MIX = [
  { label: 'Easy', value: 56, color: '#a9a5bb' },
  { label: 'Moderate', value: 26, color: '#d6cfeb' },
  { label: 'Hard', value: 18, color: '#b3adc6' },
];

export const LOAD_CHECK = [0.74, 0.92, 0.66, 1.1, 0.84, 1.2, 0.42, 0.94, 1.02, 0.76, 1.28, 0.96, 1.42, 1.3];

/* --------------------------------- Routes -------------------------------- */

export type Split = { miles: number; seconds: number };

export type Run = {
  id: string;
  name: string;
  tag: string;
  day: string;
  date: string;
  time: string;
  note: string;
  splits: Split[];
  points: [number, number][];
  elevation: number[];
  gain: number;
};

export const RUNS: Run[] = [
  {
    id: 'tempo',
    name: 'Tempo run',
    tag: 'Tempo',
    day: 'Wednesday',
    date: 'Dec 30',
    time: '6:42 AM',
    note: 'Even effort with a strong close. The fastest mile came at mile four.',
    splits: [
      { miles: 1, seconds: 472 },
      { miles: 1, seconds: 464 },
      { miles: 1, seconds: 456 },
      { miles: 1, seconds: 438 },
      { miles: 0.6, seconds: 247 },
    ],
    points: [
      [7, 30], [14, 33], [22, 35], [31, 34], [40, 35], [49, 33], [57, 35], [57, 28],
      [49, 26], [42, 28], [36, 22], [31, 14], [23, 9], [15, 11], [10, 18], [7, 24], [7, 30],
    ],
    elevation: [18, 20, 24, 22, 28, 35, 42, 38, 46, 52, 44, 39],
    gain: 40,
  },
  {
    id: 'easy',
    name: 'Easy shakeout',
    tag: 'Easy',
    day: 'Monday',
    date: 'Dec 28',
    time: '7:05 AM',
    note: 'Relaxed lap around the park. Kept the heart rate low the whole way.',
    splits: [
      { miles: 1, seconds: 510 },
      { miles: 1, seconds: 498 },
      { miles: 1, seconds: 486 },
      { miles: 0.2, seconds: 96 },
    ],
    points: [
      [10, 26], [18, 30], [28, 32], [36, 30], [43, 32], [48, 29], [46, 23], [38, 21],
      [31, 23], [24, 18], [18, 19], [13, 23], [10, 26],
    ],
    elevation: [12, 14, 13, 17, 19, 18, 22, 24, 21, 19, 16, 15],
    gain: 14,
  },
  {
    id: 'intervals',
    name: 'Interval ladder',
    tag: 'Intervals',
    day: 'Sunday',
    date: 'Dec 27',
    time: '8:10 AM',
    note: 'Six hard pushes on the east grid. Each rep was faster than the last.',
    splits: [
      { miles: 1, seconds: 458 },
      { miles: 1, seconds: 445 },
      { miles: 1, seconds: 432 },
      { miles: 1, seconds: 420 },
      { miles: 1, seconds: 450 },
      { miles: 0.1, seconds: 39 },
    ],
    points: [
      [38, 29], [46, 31], [54, 30], [62, 32], [66, 27], [61, 23], [53, 24], [47, 21],
      [52, 17], [60, 19], [66, 15], [68, 22], [61, 30], [49, 34], [39, 34], [33, 30], [38, 29],
    ],
    elevation: [20, 24, 29, 27, 32, 36, 34, 39, 43, 41, 37, 34],
    gain: 27,
  },
  {
    id: 'long',
    name: 'Long run',
    tag: 'Long',
    day: 'Thursday',
    date: 'Dec 24',
    time: '7:20 AM',
    note: 'Big perimeter loop. Steady start, then a smooth negative split to finish.',
    splits: [
      { miles: 1, seconds: 530 },
      { miles: 1, seconds: 522 },
      { miles: 1, seconds: 515 },
      { miles: 1, seconds: 508 },
      { miles: 1, seconds: 505 },
      { miles: 1, seconds: 500 },
      { miles: 1, seconds: 498 },
      { miles: 1, seconds: 492 },
      { miles: 0.4, seconds: 190 },
    ],
    points: [
      [4, 20], [8, 12], [16, 7], [26, 5], [36, 8], [46, 7], [58, 10], [66, 16],
      [68, 26], [65, 33], [55, 35], [44, 34], [33, 35], [20, 35], [10, 34], [5, 29], [4, 20],
    ],
    elevation: [14, 16, 21, 26, 30, 33, 31, 35, 38, 36, 32, 28],
    gain: 26,
  },
  {
    id: 'recovery',
    name: 'Recovery jog',
    tag: 'Recovery',
    day: 'Tuesday',
    date: 'Dec 22',
    time: '6:55 AM',
    note: 'Short, soft loop through the park. Exactly what the legs needed.',
    splits: [
      { miles: 1, seconds: 552 },
      { miles: 1, seconds: 546 },
      { miles: 0.8, seconds: 430 },
    ],
    points: [
      [20, 21], [26, 24], [32, 21], [34, 15], [29, 10], [22, 11], [17, 15], [20, 21],
    ],
    elevation: [10, 11, 12, 11, 13, 14, 13, 15, 14, 13, 12, 11],
    gain: 6,
  },
  {
    id: 'hills',
    name: 'Hill loop',
    tag: 'Hills',
    day: 'Sunday',
    date: 'Dec 20',
    time: '8:00 AM',
    note: 'Four climbs in the north end. Slow miles, big effort, good practice.',
    splits: [
      { miles: 1, seconds: 500 },
      { miles: 1, seconds: 505 },
      { miles: 1, seconds: 512 },
      { miles: 1, seconds: 520 },
      { miles: 1, seconds: 515 },
      { miles: 1, seconds: 504 },
      { miles: 0.2, seconds: 98 },
    ],
    points: [
      [40, 12], [46, 8], [52, 10], [57, 14], [63, 12], [67, 18], [62, 23], [56, 22],
      [50, 26], [44, 22], [46, 17], [42, 16], [40, 12],
    ],
    elevation: [24, 30, 36, 34, 42, 49, 45, 53, 58, 50, 44, 40],
    gain: 40,
  },
];

/* -------------------------------- Formatting ------------------------------ */

export function runStats(run: Run) {
  const totalMiles = run.splits.reduce((sum, s) => sum + s.miles, 0);
  const totalSeconds = run.splits.reduce((sum, s) => sum + s.seconds, 0);
  const avgPace = totalSeconds / totalMiles;
  const fullSplits = run.splits.filter((s) => s.miles >= 0.99);
  const fastestFull = fullSplits.reduce((best, s) => (s.seconds / s.miles < best.seconds / best.miles ? s : best), fullSplits[0]);
  const fastestFullPace = fastestFull.seconds / fastestFull.miles;
  const splitPaces = run.splits.map((s) => s.seconds / s.miles);
  const fastestSplitPace = Math.min(...splitPaces);
  const slowestSplitPace = Math.max(...splitPaces);
  return { totalMiles, totalSeconds, avgPace, fastestFullPace, splitPaces, fastestSplitPace, slowestSplitPace };
}

export function formatDuration(totalSeconds: number): string {
  const rounded = Math.round(totalSeconds);
  const h = Math.floor(rounded / 3600);
  const m = Math.floor((rounded % 3600) / 60);
  const s = rounded % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatMinutes(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes >= 60) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h}h ${String(m).padStart(2, '0')}m`;
  }
  return `${minutes} min`;
}

export function formatHoursMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

export function formatPaceValue(secondsPerMile: number, unit: Unit): string {
  const secs = unit === 'km' ? secondsPerMile / KM_PER_MILE : secondsPerMile;
  const rounded = Math.round(secs);
  const m = Math.floor(rounded / 60);
  const s = rounded % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatPace(secondsPerMile: number, unit: Unit): string {
  return `${formatPaceValue(secondsPerMile, unit)} /${unit}`;
}

export function formatDistance(miles: number, unit: Unit, digits = 1): string {
  const value = unit === 'km' ? miles * KM_PER_MILE : miles;
  return `${value.toFixed(digits)} ${unit}`;
}

export function formatSplitDistance(miles: number, unit: Unit): string {
  return formatDistance(miles, unit, 1);
}

/* -------------------------------- Planner -------------------------------- */

export type PlanKind = 'run' | 'strength' | 'rest';
export type PlanAccent = 'lime' | 'mint' | 'gold' | 'lilac' | 'peach';

export type PlanEntry = {
  date: string; // YYYY-MM-DD
  title: string;
  kind: PlanKind;
  miles?: number;
  accent: PlanAccent;
};

export type PlannedEntry = PlanEntry & { done: boolean };

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/* Curated December 2026 plan. It matches the runs and sessions used on the other pages. */
const DEC_2026_ROWS: [number, string, PlanKind, number | undefined, PlanAccent][] = [
  [1, 'Intervals', 'run', 3.4, 'gold'],
  [2, 'Easy run', 'run', 2.8, 'mint'],
  [3, 'Push day', 'strength', undefined, 'lilac'],
  [4, 'Tempo run', 'run', 3.8, 'lime'],
  [5, 'Rest day', 'rest', undefined, 'mint'],
  [6, 'Long run', 'run', 5.6, 'mint'],
  [7, 'Leg day', 'strength', undefined, 'lilac'],
  [8, 'Intervals', 'run', 2.8, 'gold'],
  [9, 'Easy run', 'run', 3.0, 'mint'],
  [10, 'Push day', 'strength', undefined, 'lilac'],
  [11, 'Rest day', 'rest', undefined, 'mint'],
  [12, 'Tempo run', 'run', 3.8, 'lime'],
  [13, 'Rest day', 'rest', undefined, 'mint'],
  [14, 'Leg day', 'strength', undefined, 'lilac'],
  [15, 'Mobility', 'rest', undefined, 'mint'],
  [16, 'Rest day', 'rest', undefined, 'mint'],
  [17, 'Push day', 'strength', undefined, 'lilac'],
  [18, 'Deep stretch', 'rest', undefined, 'mint'],
  [19, 'Rest day', 'rest', undefined, 'mint'],
  [20, 'Hill loop', 'run', 6.2, 'gold'],
  [21, 'Leg day', 'strength', undefined, 'lilac'],
  [22, 'Recovery jog', 'run', 2.8, 'mint'],
  [23, 'Rest day', 'rest', undefined, 'mint'],
  [24, 'Long run', 'run', 8.4, 'mint'],
  [25, 'Mobility', 'rest', undefined, 'mint'],
  [26, 'Leg day', 'strength', undefined, 'lilac'],
  [27, 'Interval ladder', 'run', 5.1, 'gold'],
  [28, 'Easy shakeout', 'run', 3.2, 'mint'],
  [29, 'Push day', 'strength', undefined, 'lilac'],
  [30, 'Tempo run', 'run', 4.6, 'lime'],
  [31, 'Recovery jog', 'run', 2.7, 'mint'],
];

const DEC_2026_PLAN: PlanEntry[] = DEC_2026_ROWS.map(([day, title, kind, miles, accent]) => ({
  date: `2026-12-${String(day).padStart(2, '0')}`,
  title,
  kind,
  miles,
  accent,
}));

/* Repeating week used for every other month: Sunday first. */
const WEEK_TEMPLATE: { title: string; kind: PlanKind; miles?: number; accent: PlanAccent }[] = [
  { title: 'Long run', kind: 'run', miles: 5.8, accent: 'mint' },
  { title: 'Leg day', kind: 'strength', accent: 'lilac' },
  { title: 'Intervals', kind: 'run', miles: 3.4, accent: 'gold' },
  { title: 'Easy run', kind: 'run', miles: 3.0, accent: 'mint' },
  { title: 'Push day', kind: 'strength', accent: 'lilac' },
  { title: 'Tempo run', kind: 'run', miles: 3.8, accent: 'lime' },
  { title: 'Recovery jog', kind: 'run', miles: 2.6, accent: 'mint' },
];

/** Build the plan for one month (month is 0-based). */
export function buildMonthPlan(year: number, month: number): PlanEntry[] {
  if (year === 2026 && month === 11) return DEC_2026_PLAN;
  const days = new Date(year, month + 1, 0).getDate();
  const entries: PlanEntry[] = [];
  for (let day = 1; day <= days; day += 1) {
    const date = new Date(year, month, day, 12);
    const tpl = WEEK_TEMPLATE[date.getDay()];
    entries.push({ date: toISODate(date), title: tpl.title, kind: tpl.kind, miles: tpl.miles, accent: tpl.accent });
  }
  return entries;
}

/** Seconds per mile estimate for a planned run, used for the session preview. */
export function planPace(title: string): number {
  const t = title.toLowerCase();
  if (t.includes('interval')) return 425;
  if (t.includes('tempo')) return 445;
  if (t.includes('hill')) return 505;
  if (t.includes('long')) return 505;
  if (t.includes('easy') || t.includes('shakeout')) return 485;
  if (t.includes('recovery')) return 525;
  return 490;
}

export function isEntryDone(entry: PlanEntry, todayISO: string, overrides: Record<string, boolean>): boolean {
  const override = overrides[entry.date];
  if (typeof override === 'boolean') return override;
  return entry.date < todayISO;
}

export type MonthSummary = {
  entries: PlannedEntry[];
  doneCount: number;
  toGoCount: number;
  doneMiles: number;
  totalMiles: number;
  remainingMiles: number;
};

export function monthSummary(
  year: number,
  month: number,
  overrides: Record<string, boolean>,
  todayISO: string,
): MonthSummary {
  const entries: PlannedEntry[] = buildMonthPlan(year, month).map((entry) => ({
    ...entry,
    done: isEntryDone(entry, todayISO, overrides),
  }));
  const sessions = entries.filter((entry) => entry.kind !== 'rest');
  const runs = entries.filter((entry) => entry.kind === 'run');
  const doneMiles = runs.filter((entry) => entry.done).reduce((sum, entry) => sum + (entry.miles ?? 0), 0);
  const totalMiles = runs.reduce((sum, entry) => sum + (entry.miles ?? 0), 0);
  return {
    entries,
    doneCount: sessions.filter((entry) => entry.done).length,
    toGoCount: sessions.filter((entry) => !entry.done).length,
    doneMiles,
    totalMiles,
    remainingMiles: Math.max(0, totalMiles - doneMiles),
  };
}

/* ---------------------------------- Log ---------------------------------- */

export type Drink = { id: string; label: string; mg: number; hour: number };
export type DailyLog = { water: number; protein: number; drinks: Drink[] };

export const WATER_GOAL = 80; // fl oz
export const PROTEIN_GOAL = 120; // g
export const CAFFEINE_GOAL = 200; // mg per day
export const BEDTIME_HOUR = 22.75; // 10:45 PM
const CAFFEINE_HALF_LIFE = 5; // hours

export const DEFAULT_LOG: DailyLog = {
  water: 28,
  protein: 72,
  drinks: [
    { id: 'coffee-1', label: 'Coffee', mg: 95, hour: 8 },
    { id: 'espresso-1', label: 'Espresso', mg: 60, hour: 12 },
    { id: 'tea-1', label: 'Green tea', mg: 40, hour: 15 },
  ],
};

/** Caffeine still in the body at a given hour of the day. */
export function caffeineLevelAt(drinks: Drink[], hour: number): number {
  return drinks.reduce(
    (sum, drink) =>
      drink.hour <= hour ? sum + drink.mg * 0.5 ** ((hour - drink.hour) / CAFFEINE_HALF_LIFE) : sum,
    0,
  );
}

export function caffeineAtBedtime(drinks: Drink[]): number {
  return caffeineLevelAt(drinks, BEDTIME_HOUR);
}

export function caffeineTotal(drinks: Drink[]): number {
  return drinks.reduce((sum, drink) => sum + drink.mg, 0);
}

export function dailyGoalsDone(log: DailyLog): {
  water: boolean;
  protein: boolean;
  caffeine: boolean;
  count: number;
} {
  const water = log.water >= WATER_GOAL;
  const protein = log.protein >= PROTEIN_GOAL;
  const caffeine = caffeineTotal(log.drinks) <= CAFFEINE_GOAL;
  return { water, protein, caffeine, count: Number(water) + Number(protein) + Number(caffeine) };
}

/* ---------------------------------- Food --------------------------------- */

export type MealId = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export const CALORIE_GOAL = 2400; // kcal per day
export const CARBS_GOAL = 280; // g per day
export const FAT_GOAL = 70; // g per day

export const MEALS: { id: MealId; label: string }[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snacks', label: 'Snacks' },
];

export type FoodBase = {
  id: string;
  name: string;
  aliases: string; // lowercase regex, used by the add-food bar
  serving: string;
  kcal: number;
  protein: number; // g
  carbs: number; // g
  fat: number; // g
};

/* Compound dishes come first so "chicken pesto pasta" is not also read as plain chicken. */
export const FOOD_DB: FoodBase[] = [
  { id: 'miso-salmon', name: 'Miso salmon bowl', aliases: 'miso salmon bowl|miso salmon|salmon bowl', serving: '1 bowl', kcal: 610, protein: 46, carbs: 48, fat: 22 },
  { id: 'pesto-pasta', name: 'Chicken pesto pasta', aliases: 'chicken pesto pasta|pesto pasta|pesto', serving: '1 plate', kcal: 680, protein: 52, carbs: 66, fat: 24 },
  { id: 'chicken-bowl', name: 'Chicken grain bowl', aliases: 'chicken grain bowl|grain bowl|chicken bowl', serving: '1 bowl', kcal: 560, protein: 38, carbs: 62, fat: 16 },
  { id: 'turkey-wrap', name: 'Turkey wrap', aliases: 'turkey wraps?|wrap', serving: '1 wrap', kcal: 420, protein: 32, carbs: 44, fat: 12 },
  { id: 'tofu-stirfry', name: 'Tofu stir-fry', aliases: 'tofu stir[- ]?fry|stir[- ]?fry|tofu', serving: '1 bowl', kcal: 480, protein: 28, carbs: 52, fat: 18 },
  { id: 'veggie-pasta', name: 'Veggie pasta', aliases: 'veggie pasta|pasta', serving: '1 plate', kcal: 540, protein: 18, carbs: 84, fat: 14 },
  { id: 'lentil-soup', name: 'Lentil soup', aliases: 'lentil soup|soup', serving: '1 bowl', kcal: 260, protein: 16, carbs: 40, fat: 4 },
  { id: 'protein-shake', name: 'Protein shake', aliases: 'protein shakes?|whey shake|shake', serving: '1 scoop', kcal: 180, protein: 25, carbs: 8, fat: 3 },
  { id: 'greek-yogurt', name: 'Greek yogurt', aliases: 'greek yogurt|yogurt|yoghurt', serving: '1 cup', kcal: 150, protein: 15, carbs: 9, fat: 4 },
  { id: 'cottage-cheese', name: 'Cottage cheese', aliases: 'cottage cheese', serving: '1 cup', kcal: 110, protein: 12, carbs: 4, fat: 5 },
  { id: 'overnight-oats', name: 'Overnight oats', aliases: 'overnight oats|oats|oatmeal|porridge', serving: '1 bowl', kcal: 380, protein: 14, carbs: 56, fat: 10 },
  { id: 'sourdough-toast', name: 'Sourdough toast', aliases: 'sourdough toast|toast', serving: '1 slice', kcal: 100, protein: 4, carbs: 19, fat: 1 },
  { id: 'peanut-butter', name: 'Peanut butter', aliases: 'peanut butter', serving: '2 tbsp', kcal: 190, protein: 7, carbs: 7, fat: 16 },
  { id: 'rice-cakes', name: 'Rice cakes', aliases: 'rice cakes?', serving: '2 cakes', kcal: 70, protein: 1, carbs: 15, fat: 0 },
  { id: 'brown-rice', name: 'Brown rice', aliases: 'brown rice', serving: '1 cup', kcal: 220, protein: 5, carbs: 46, fat: 2 },
  { id: 'sweet-potato', name: 'Sweet potato', aliases: 'sweet potatoes?', serving: '1 medium', kcal: 180, protein: 4, carbs: 41, fat: 0 },
  { id: 'grilled-chicken', name: 'Grilled chicken', aliases: 'grilled chicken|chicken breasts?|chicken', serving: '1 breast', kcal: 230, protein: 43, carbs: 0, fat: 5 },
  { id: 'salmon-fillet', name: 'Salmon fillet', aliases: 'salmon fillets?|salmon', serving: '1 fillet', kcal: 350, protein: 38, carbs: 0, fat: 21 },
  { id: 'eggs', name: 'Eggs', aliases: 'eggs?', serving: '1 egg', kcal: 90, protein: 6, carbs: 1, fat: 7 },
  { id: 'banana', name: 'Banana', aliases: 'bananas?', serving: '1 medium', kcal: 105, protein: 1, carbs: 27, fat: 0 },
  { id: 'apple', name: 'Apple', aliases: 'apples?', serving: '1 medium', kcal: 95, protein: 1, carbs: 25, fat: 0 },
  { id: 'orange-juice', name: 'Orange juice', aliases: 'orange juice|oj', serving: '1 glass', kcal: 110, protein: 2, carbs: 26, fat: 0 },
  { id: 'trail-mix', name: 'Trail mix', aliases: 'trail mix|mixed nuts', serving: '1 handful', kcal: 160, protein: 4, carbs: 12, fat: 10 },
  { id: 'almonds', name: 'Almonds', aliases: 'almonds?', serving: '1 handful', kcal: 120, protein: 5, carbs: 4, fat: 10 },
  { id: 'broccoli', name: 'Broccoli', aliases: 'broccoli', serving: '1 cup', kcal: 55, protein: 4, carbs: 11, fat: 1 },
  { id: 'dark-chocolate', name: 'Dark chocolate', aliases: 'dark chocolate|chocolate', serving: '3 squares', kcal: 170, protein: 2, carbs: 15, fat: 12 },
];

export const DINNER_IDEAS: FoodBase[] = FOOD_DB.filter((food) =>
  ['miso-salmon', 'pesto-pasta', 'tofu-stirfry'].includes(food.id),
);

export function foodById(id: string): FoodBase {
  return FOOD_DB.find((item) => item.id === id) ?? FOOD_DB[0];
}

export type FoodEntry = { id: string; foodId: string; qty: number; meal: MealId };
export type FoodDay = { entries: FoodEntry[] };
export type FoodTotals = { kcal: number; protein: number; carbs: number; fat: number };

/* Today's meals: 1,355 kcal and 72 g protein, the same protein that the Log page starts with. */
export const DEFAULT_FOOD_DAY: FoodDay = {
  entries: [
    { id: 'food-oats', foodId: 'overnight-oats', qty: 1, meal: 'breakfast' },
    { id: 'food-yogurt', foodId: 'greek-yogurt', qty: 1, meal: 'breakfast' },
    { id: 'food-bowl', foodId: 'chicken-bowl', qty: 1, meal: 'lunch' },
    { id: 'food-banana', foodId: 'banana', qty: 1, meal: 'snacks' },
    { id: 'food-trailmix', foodId: 'trail-mix', qty: 1, meal: 'snacks' },
  ],
};

export function entryNutrition(entry: FoodEntry): FoodTotals {
  const food = FOOD_DB.find((item) => item.id === entry.foodId);
  if (!food) return { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  return {
    kcal: food.kcal * entry.qty,
    protein: food.protein * entry.qty,
    carbs: food.carbs * entry.qty,
    fat: food.fat * entry.qty,
  };
}

function addTotals(a: FoodTotals, b: FoodTotals): FoodTotals {
  return {
    kcal: a.kcal + b.kcal,
    protein: a.protein + b.protein,
    carbs: a.carbs + b.carbs,
    fat: a.fat + b.fat,
  };
}

export function mealTotals(day: FoodDay, meal: MealId): FoodTotals {
  return day.entries
    .filter((entry) => entry.meal === meal)
    .reduce((sum, entry) => addTotals(sum, entryNutrition(entry)), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
}

export function dayTotals(day: FoodDay): FoodTotals {
  return day.entries.reduce((sum, entry) => addTotals(sum, entryNutrition(entry)), {
    kcal: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
  });
}

/** Read foods from a short phrase, like "2 eggs and toast". Each food is matched once. */
export function parseFoodText(text: string): { food: FoodBase; qty: number }[] {
  let work = text.toLowerCase();
  const found: { food: FoodBase; qty: number; index: number }[] = [];

  FOOD_DB.forEach((food) => {
    const withNumber = new RegExp(`(\\d+)\\s*x?\\s*(?:${food.aliases})\\b`);
    const plain = new RegExp(`\\b(?:${food.aliases})\\b`);
    const match = withNumber.exec(work) ?? plain.exec(work);
    if (!match) return;
    const qty = Math.min(6, Math.max(1, parseInt(match[1] ?? '1', 10)));
    found.push({ food, qty, index: match.index });
    work = `${work.slice(0, match.index)} ${work.slice(match.index + match[0].length)}`;
  });

  return found.sort((a, b) => a.index - b.index).map(({ food, qty }) => ({ food, qty }));
}

export type KcalDay = { day: string; value: number; today?: boolean };

/* Last 7 days of calories. The last entry takes today's live total. */
export const WEEK_KCAL: KcalDay[] = [
  { day: 'F', value: 2280 },
  { day: 'S', value: 2510 },
  { day: 'S', value: 2140 },
  { day: 'M', value: 2360 },
  { day: 'T', value: 2190 },
  { day: 'W', value: 2305 },
  { day: 'T', value: 0, today: true },
];

export type GroceryItem = { id: string; name: string; aisle: string; done: boolean };

export const DEFAULT_GROCERIES: GroceryItem[] = [
  { id: 'groc-oats', name: 'Rolled oats', aisle: 'Pantry', done: true },
  { id: 'groc-yogurt', name: 'Greek yogurt', aisle: 'Dairy', done: true },
  { id: 'groc-bananas', name: 'Bananas', aisle: 'Produce', done: true },
  { id: 'groc-chicken', name: 'Chicken breast', aisle: 'Meat', done: false },
  { id: 'groc-salmon', name: 'Salmon fillets', aisle: 'Meat', done: false },
  { id: 'groc-spinach', name: 'Baby spinach', aisle: 'Produce', done: false },
  { id: 'groc-potato', name: 'Sweet potatoes', aisle: 'Produce', done: false },
  { id: 'groc-almonds', name: 'Almonds', aisle: 'Pantry', done: false },
];

/* ------------------------------- GPX import ------------------------------- */

/**
 * Turn a Garmin Connect GPX track into a Run for the Routes page.
 * The map points keep the true shape of the track. Distance comes from the points.
 * Time is used for the splits when the file has timestamps.
 */
export function parseGpxToRun(text: string): Run | null {
  try {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.querySelector('parsererror')) return null;
    let nodes = Array.from(doc.querySelectorAll('trkpt'));
    if (nodes.length < 2) nodes = Array.from(doc.querySelectorAll('rtept'));
    if (nodes.length < 2) return null;

    type GpxPoint = { lat: number; lon: number; ele: number | null; time: number | null };
    const raw: GpxPoint[] = nodes
      .map((node) => ({
        lat: parseFloat(node.getAttribute('lat') ?? ''),
        lon: parseFloat(node.getAttribute('lon') ?? ''),
        ele: node.querySelector('ele') ? parseFloat(node.querySelector('ele')!.textContent ?? '') : null,
        time: node.querySelector('time') ? Date.parse(node.querySelector('time')!.textContent ?? '') : null,
      }))
      .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon));
    if (raw.length < 2) return null;

    const maxPoints = 160;
    const step = Math.max(1, Math.ceil(raw.length / maxPoints));
    const reduced = raw.filter((_, i) => i % step === 0 || i === raw.length - 1);

    const lats = raw.map((p) => p.lat);
    const lons = raw.map((p) => p.lon);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const midLat = (((minLat + maxLat) / 2) * Math.PI) / 180;
    const cosLat = Math.max(Math.cos(midLat), 0.05);
    const xSpan = Math.max((maxLon - minLon) * cosLat, 1e-6);
    const ySpan = Math.max(maxLat - minLat, 1e-6);
    const k = Math.min(64 / xSpan, 36 / ySpan);
    const points: [number, number][] = reduced.map((p) => [
      5 + (p.lon - minLon) * cosLat * k,
      5 + (maxLat - p.lat) * k,
    ]);

    const R = 6371000;
    const rad = (deg: number) => (deg * Math.PI) / 180;
    const haversine = (a: GpxPoint, b: GpxPoint) => {
      const dLat = rad(b.lat - a.lat);
      const dLon = rad(b.lon - a.lon);
      const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
      return 2 * R * Math.asin(Math.sqrt(h));
    };

    let meters = 0;
    const cum: number[] = [0];
    const hasTime =
      raw[0].time != null &&
      raw[raw.length - 1].time != null &&
      Number.isFinite(raw[0].time) &&
      Number.isFinite(raw[raw.length - 1].time) &&
      raw[raw.length - 1].time! > raw[0].time!;
    const t0 = raw[0].time ?? 0;
    const times: number[] = [];
    raw.forEach((p, i) => {
      if (i > 0) {
        meters += haversine(raw[i - 1], p);
        cum.push(meters);
      }
      times.push(hasTime ? ((p.time ?? t0) - t0) / 1000 : 0);
    });

    const totalMiles = meters / 1609.34;
    if (!(totalMiles > 0.05)) return null;

    const splits: Split[] = [];
    if (hasTime) {
      const totalSec = Math.max(1, times[times.length - 1]);
      const timeAt = (m: number) => {
        let lo = 0;
        let hi = cum.length - 2;
        while (lo < hi) {
          const mid = (lo + hi + 1) >> 1;
          if (cum[mid] <= m) lo = mid;
          else hi = mid - 1;
        }
        const span = cum[lo + 1] - cum[lo] || 1;
        const f = (m - cum[lo]) / span;
        return times[lo] + (times[lo + 1] - times[lo]) * f;
      };
      let prevMile = 0;
      let prevTime = 0;
      for (let mile = 1; mile < totalMiles; mile += 1) {
        const t = timeAt(mile * 1609.34);
        splits.push({ miles: 1, seconds: Math.max(1, Math.round(t - prevTime)) });
        prevMile = mile;
        prevTime = t;
      }
      const rest = totalMiles - prevMile;
      if (rest > 0.02) {
        splits.push({ miles: Math.round(rest * 100) / 100, seconds: Math.max(1, Math.round(totalSec - prevTime)) });
      }
    } else {
      let left = totalMiles;
      while (left > 0.001 && splits.length < 40) {
        const part = Math.min(1, Math.round(left * 100) / 100);
        splits.push({ miles: part, seconds: Math.round(part * 510) });
        left -= part;
      }
    }
    if (splits.length === 0) splits.push({ miles: Math.round(totalMiles * 100) / 100, seconds: Math.round(totalMiles * 510) });

    const eles = raw.map((p) => p.ele).filter((e): e is number => e != null && Number.isFinite(e));
    let gain = 0;
    for (let i = 1; i < eles.length; i += 1) gain += Math.max(0, eles[i] - eles[i - 1]);
    const elevation: number[] = [];
    if (eles.length >= 2) {
      const eStep = Math.max(1, Math.floor(eles.length / 12));
      for (let i = 0; i < eles.length && elevation.length < 12; i += eStep) elevation.push(Math.round(eles[i]));
      if (elevation.length < 2) elevation.push(Math.round(eles[eles.length - 1]));
    } else {
      elevation.push(0, 0);
    }

    const start = hasTime ? new Date(raw[0].time!) : new Date();
    const day = start.toLocaleDateString('en-US', { weekday: 'long' });
    const date = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const time = start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const trkName = doc.querySelector('trk > name, metadata > name')?.textContent?.trim();
    const name = trkName && trkName.length <= 26 ? trkName : 'Last activity';

    return {
      id: 'gpx-import',
      name,
      tag: 'GPX',
      day,
      date,
      time,
      note: 'Track shape, distance and elevation come from your Garmin GPX file.',
      splits,
      points,
      elevation,
      gain: Math.round(gain),
    };
  } catch {
    return null;
  }
}
