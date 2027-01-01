import {
  CALORIE_GOAL,
  CARBS_GOAL,
  FAT_GOAL,
  FITNESS_SERIES,
  HRV_BAND,
  MUSCLE_LOAD,
  PROTEIN_GOAL,
  SLEEP_TODAY,
  STEPS,
  SUGAR_GOAL,
  WATER_GOAL,
  type FoodTotals,
  type MuscleKey,
} from './data';

function clampPct(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export type ReadinessInfo = {
  score: number;
  label: string;
  copy: string;
  hrv: number;
  sleepPct: number;
  deepPct: number;
  stepsPct: number;
};

/** Readiness from today's signal: HRV, sleep, deep sleep and steps. */
export function computeReadiness(input: {
  hrv: number;
  sleepMinutes: number;
  deepMinutes: number;
  steps: number;
  stepsGoal: number;
}): ReadinessInfo {
  const hrvScore = clampPct((input.hrv / HRV_BAND.high) * 100);
  const sleepPct = clampPct((input.sleepMinutes / 480) * 100);
  const deepPct = clampPct((input.deepMinutes / 120) * 100);
  const stepsPct = clampPct((input.steps / Math.max(1, input.stepsGoal)) * 100);
  const score = Math.round(0.35 * hrvScore + 0.35 * sleepPct + 0.15 * deepPct + 0.15 * stepsPct);
  if (score >= 85) {
    return {
      score,
      label: 'Primed to push',
      copy: 'HRV and sleep are strong. A harder session fits today.',
      hrv: Math.round(hrvScore),
      sleepPct: Math.round(sleepPct),
      deepPct: Math.round(deepPct),
      stepsPct: Math.round(stepsPct),
    };
  }
  if (score >= 70) {
    return {
      score,
      label: 'Ready to train',
      copy: 'A solid base today. Train well and keep the easy miles easy.',
      hrv: Math.round(hrvScore),
      sleepPct: Math.round(sleepPct),
      deepPct: Math.round(deepPct),
      stepsPct: Math.round(stepsPct),
    };
  }
  if (score >= 50) {
    return {
      score,
      label: 'Keep it steady',
      copy: 'Some signals are low today. Keep the effort light.',
      hrv: Math.round(hrvScore),
      sleepPct: Math.round(sleepPct),
      deepPct: Math.round(deepPct),
      stepsPct: Math.round(stepsPct),
    };
  }
  return {
    score,
    label: 'Rest and reset',
    copy: 'Recovery is low. Pick rest or easy movement today.',
    hrv: Math.round(hrvScore),
    sleepPct: Math.round(sleepPct),
    deepPct: Math.round(deepPct),
    stepsPct: Math.round(stepsPct),
  };
}

/** Readiness from the sample values, used when Garmin has no fresh values. */
export function defaultReadiness(): ReadinessInfo {
  const sleepTotal = SLEEP_TODAY.deep + SLEEP_TODAY.rem + SLEEP_TODAY.light;
  return computeReadiness({
    hrv: 77,
    sleepMinutes: sleepTotal,
    deepMinutes: SLEEP_TODAY.deep,
    steps: STEPS.today,
    stepsGoal: STEPS.goal,
  });
}

export const MUSCLE_NAME: Record<MuscleKey, string> = {
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  glutes: 'Glutes',
  calves: 'Calves',
  core: 'Core',
  upper: 'Upper body',
};

export function topMuscle(loads: Record<MuscleKey, number>): MuscleKey {
  return (Object.keys(loads) as MuscleKey[]).reduce((best, key) => (loads[key] > loads[best] ? key : best));
}

export function fitnessChangePct(): number {
  const series = FITNESS_SERIES.fitness;
  const monthAgo = series[Math.max(0, series.length - 5)];
  const last = series[series.length - 1];
  if (!monthAgo) return 0;
  return Math.round(((last - monthAgo) / monthAgo) * 100);
}

export function loadCheckMultiple(): number {
  return 1.3;
}

export function loadCheckAverage(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / Math.max(1, values.length);
}

export function trainingHighlights() {
  const top = topMuscle(MUSCLE_LOAD['7d']);
  const change = fitnessChangePct();
  return {
    top,
    topName: MUSCLE_NAME[top],
    change,
    direction: change >= 0 ? 'up' : 'down',
    changeAbs: Math.abs(change),
  };
}

export type FoodHighlight = {
  main: string;
  accent: string;
};

function fmtNum(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}

/** Top-line food highlight from the live food totals. */
export function foodHighlights(totals: FoodTotals): FoodHighlight {
  const kcalLeft = Math.round(Math.max(0, CALORIE_GOAL - totals.kcal));
  const proteinLeft = Math.round(Math.max(0, PROTEIN_GOAL - totals.protein));
  const waterLeft = Math.round(Math.max(0, WATER_GOAL - totals.water));
  const carbLeft = Math.round(Math.max(0, CARBS_GOAL - totals.carbs));
  const sugarOver = Math.round(Math.max(0, totals.sugar - SUGAR_GOAL));
  const fatLeft = Math.round(Math.max(0, FAT_GOAL - totals.fat));

  if (totals.kcal === 0) {
    return { main: 'Nothing logged yet.', accent: `Goal: ${fmtNum(CALORIE_GOAL)} kcal and ${PROTEIN_GOAL} g protein.` };
  }
  if (sugarOver > 0) {
    return {
      main: `${fmtNum(totals.kcal)} kcal in.`,
      accent: `Sugar is ${sugarOver} g over your ${SUGAR_GOAL} g goal.`,
    };
  }
  if (kcalLeft > 0) {
    return {
      main: `${fmtNum(totals.kcal)} kcal in.`,
      accent: `${fmtNum(kcalLeft)} kcal, ${proteinLeft} g protein and ${waterLeft} oz water to go.`,
    };
  }
  if (proteinLeft > 0 || waterLeft > 0) {
    const parts: string[] = [];
    if (proteinLeft > 0) parts.push(`${proteinLeft} g protein`);
    if (waterLeft > 0) parts.push(`${waterLeft} oz water`);
    if (carbLeft > 0) parts.push(`${carbLeft} g carbs`);
    return { main: `${fmtNum(totals.kcal)} kcal in.`, accent: `${parts.join(', ')} to go.` };
  }
  if (fatLeft > 0) {
    return { main: `${fmtNum(totals.kcal)} kcal in.`, accent: `Calories, protein and water are met. ${fatLeft} g fat left.` };
  }
  return { main: `${fmtNum(totals.kcal)} kcal in.`, accent: 'Every food goal is met.' };
}
