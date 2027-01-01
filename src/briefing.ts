import {
  CAFFEINE_GOAL,
  CALORIE_GOAL,
  CARBS_GOAL,
  EFFORT_MIX,
  FAT_GOAL,
  FITNESS_SERIES,
  HRV_BAND,
  LOAD_CHECK,
  MEALS,
  MUSCLE_LOAD,
  MUSCLE_RECOVERY,
  PROTEIN_GOAL,
  READINESS_PILLARS,
  RUNS,
  SESSIONS,
  SLEEP_TODAY,
  STEPS,
  SUGAR_GOAL,
  VITALS,
  WATER_GOAL,
  WEEK_KCAL,
  caffeineAtBedtime,
  caffeineTotal,
  dailyGoalsDone,
  dayTotals,
  entryFoodName,
  entryFoodServing,
  entryNutrition,
  formatDistance,
  formatDuration,
  formatHoursMinutes,
  formatMinutes,
  formatPace,
  formatPaceValue,
  generateMealIdeas,
  mealTotals,
  monthSummary,
  runStats,
  toISODate,
  type DailyLog,
  type FoodDay,
  type GroceryItem,
  type PantryItem,
  type Run,
  type Task,
  type Unit,
} from './data';
import { garminSyncedLabel, type GarminData } from './garmin';
import { computeReadiness, defaultReadiness, loadCheckAverage, MUSCLE_NAME, topMuscle, fitnessChangePct } from './highlights';

export type BriefingInput = {
  name: string;
  unit: Unit;
  now: Date;
  food: FoodDay;
  log: DailyLog;
  gpxRun: Run | null;
  overrides: Record<string, boolean>;
  tasks: Task[];
  checkins: string[];
  groceries: GroceryItem[];
  pantry: PantryItem[];
  garmin?: GarminData | null;
};

const MUSCLE_ORDER = ['quads', 'hamstrings', 'glutes', 'calves', 'core', 'upper'] as const;

function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function recoveryLabel(value: number): string {
  if (value >= 67) return 'Fresh';
  if (value >= 45) return 'Building';
  return 'Needs rest';
}

/** Build one plain-text sheet with all results. Any AI can read it and write a morning briefing. */
export function buildBriefing(input: BriefingInput): string {
  const { name, unit, now, food, log, gpxRun, overrides, tasks, checkins, groceries, pantry, garmin } = input;
  const lines: string[] = [];
  const dateLabel = now.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const todayISO = toISODate(now);
  const cleanName = name.trim() || 'there';

  lines.push('# BASELINE 2026 — MORNING BRIEFING DATA');
  lines.push('');
  lines.push('Read all of the results below and write a short morning briefing that I can listen to.');
  lines.push('Use simple spoken sentences. Cover these points in order:');
  lines.push('1. How ready I am today.');
  lines.push('2. One thing that is going well.');
  lines.push('3. One thing to fix or watch today.');
  lines.push('4. Today\'s training and food plan.');
  lines.push('5. The result of my last activity.');
  lines.push('Do not add facts that are not in this data. If a value is missing, say "unknown".');
  lines.push('');
  lines.push(`Date: ${dateLabel}`);
  lines.push(`Name: ${cleanName}`);
  lines.push(`Units: ${unit === 'mi' ? 'miles, minutes per mile' : 'kilometers, minutes per kilometer'}`);
  lines.push(
    `Data source: ${garmin ? `Garmin sync (${garminSyncedLabel(garmin)}) with sample values where missing` : 'sample data (no Garmin sync yet)'}`,
  );
  lines.push('');

  /* ------------------------------ Today ------------------------------ */
  lines.push('## Today — vitals and readiness');
  const vitals = VITALS.map((vital) => {
    if (!garmin) return vital;
    if (vital.id === 'hrv' && garmin.hrv !== undefined) {
      return { ...vital, value: String(Math.round(garmin.hrv)), status: garmin.hrv >= HRV_BAND.low ? 'In range' : 'Below typical' };
    }
    if (vital.id === 'rhr' && garmin.restingHr !== undefined) {
      return { ...vital, value: String(Math.round(garmin.restingHr)), status: garmin.restingHr <= 55 ? 'In range' : 'Above usual' };
    }
    if (vital.id === 'breathing' && garmin.breathing !== undefined) {
      return { ...vital, value: garmin.breathing.toFixed(1) };
    }
    if (vital.id === 'oxygen' && garmin.oxygen !== undefined) {
      return { ...vital, value: garmin.oxygen.toFixed(1), status: garmin.oxygen >= 95 ? 'In range' : 'Low' };
    }
    if (vital.id === 'vo2' && garmin.vo2 !== undefined) {
      return { ...vital, value: garmin.vo2.toFixed(1) };
    }
    return vital;
  });
  vitals.forEach((vital) => {
    lines.push(`- ${vital.label}: ${vital.value} ${vital.unit} (${vital.status})`);
  });
  lines.push(`- Typical HRV band: ${HRV_BAND.low}–${HRV_BAND.high} ms`);
  const stepsToday = garmin?.steps ?? STEPS.today;
  const stepsGoal = garmin?.stepsGoal ?? STEPS.goal;
  lines.push(
    `- Steps: ${stepsToday.toLocaleString('en-US')} of ${stepsGoal.toLocaleString('en-US')} goal (${Math.round(
      (stepsToday / Math.max(1, stepsGoal)) * 100,
    )}%)`,
  );
  const sleepTotal = garmin?.sleepMinutes ?? SLEEP_TODAY.deep + SLEEP_TODAY.rem + SLEEP_TODAY.light;
  const deepMinutes = garmin?.deepMinutes ?? SLEEP_TODAY.deep;
  const readiness =
    garmin?.readiness !== undefined
      ? { ...computeReadiness({ hrv: garmin.hrv ?? 77, sleepMinutes: sleepTotal, deepMinutes, steps: stepsToday, stepsGoal }), score: Math.round(garmin.readiness), label: readinessLabelFor(Math.round(garmin.readiness)), copy: readinessCopyFor(Math.round(garmin.readiness)) }
      : garmin
        ? computeReadiness({ hrv: garmin.hrv ?? 77, sleepMinutes: sleepTotal, deepMinutes, steps: stepsToday, stepsGoal })
        : defaultReadiness();
  lines.push(
    `- Readiness: ${readiness.score} of 100. Status: "${readiness.label}". ${readiness.copy}`,
  );
  lines.push(
    `- Readiness pillars: ${garmin ? `HRV ${readiness.hrv}, Sleep ${readiness.sleepPct}, Deep ${readiness.deepPct}, Steps ${readiness.stepsPct}` : READINESS_PILLARS.map((p) => `${p.label} ${p.value}`).join(', ')}`,
  );
  lines.push('');

  /* ------------------------------ Sleep ------------------------------ */
  const remMinutes = garmin?.remMinutes ?? SLEEP_TODAY.rem;
  const lightMinutes = Math.max(0, sleepTotal - deepMinutes - remMinutes);
  lines.push('## Sleep');
  lines.push(
    `- Last night: ${formatHoursMinutes(sleepTotal)} total, ${Math.round((sleepTotal / 480) * 100)}% of 8-hour need (deep ${formatHoursMinutes(
      deepMinutes,
    )}, REM ${formatHoursMinutes(remMinutes)}, light ${formatHoursMinutes(lightMinutes)})`,
  );
  lines.push('');
  lines.push('');

  /* ------------------------------ Training --------------------------- */
  lines.push('## Training');
  const top = topMuscle(MUSCLE_LOAD['7d']);
  lines.push(`- Top muscle group, last 7 days: ${MUSCLE_NAME[top]} (${pct(MUSCLE_LOAD['7d'][top])})`);
  lines.push(`- Muscle load, last 7 days: ${MUSCLE_ORDER.map((key) => `${MUSCLE_NAME[key]} ${pct(MUSCLE_LOAD['7d'][key])}`).join(', ')}`);
  lines.push(`- Muscle load, last 28 days: ${MUSCLE_ORDER.map((key) => `${MUSCLE_NAME[key]} ${pct(MUSCLE_LOAD['28d'][key])}`).join(', ')}`);
  lines.push(
    `- Recovery right now: ${MUSCLE_RECOVERY.map((m) => `${m.label} ${m.value}% (${recoveryLabel(m.value)})`).join(', ')}`,
  );
  const loadAvg = loadCheckAverage(LOAD_CHECK);
  const recentLoad = loadCheckAverage(LOAD_CHECK.slice(-7));
  const earlierLoad = loadCheckAverage(LOAD_CHECK.slice(0, 7));
  const loadMultiple = (recentLoad / Math.max(0.01, earlierLoad)).toFixed(1);
  lines.push(
    `- Load check: ${loadMultiple}x your usual week (14-day average index ${loadAvg.toFixed(2)}).`,
  );
  const fitness = FITNESS_SERIES.fitness[FITNESS_SERIES.fitness.length - 1];
  const fatigue = FITNESS_SERIES.fatigue[FITNESS_SERIES.fatigue.length - 1];
  lines.push(`- Fitness: ${fitness} (${fitnessChangePct() >= 0 ? `up ${fitnessChangePct()}%` : `down ${Math.abs(fitnessChangePct())}%`} this month), fatigue: ${fatigue}.`);
  lines.push(`- Effort mix this month: ${EFFORT_MIX.map((e) => `${e.label} ${e.value}%`).join(', ')} (17h in total)`);
  lines.push('- Recent sessions:');
  SESSIONS.forEach((session) => {
    const value =
      session.kind === 'run' && session.miles ? formatDistance(session.miles, unit) : formatMinutes(session.duration);
    lines.push(`  - ${session.day}, ${session.date} ${session.time} — ${session.title} (${session.kind}): ${value}`);
  });
  lines.push('');

  /* ------------------------------ Route ------------------------------ */
  const lastRun = gpxRun ?? RUNS[0];
  const stats = runStats(lastRun);
  lines.push('## Last activity (route)');
  lines.push(`- Source: ${gpxRun ? 'your imported GPX file (true track from Garmin Connect)' : 'sample data (no GPX file imported yet)'}`);
  lines.push(`- Activity: ${lastRun.name} (${lastRun.tag}) on ${lastRun.day}, ${lastRun.date} at ${lastRun.time}`);
  lines.push(`- Distance: ${formatDistance(stats.totalMiles, unit)}`);
  lines.push(`- Time: ${formatDuration(stats.totalSeconds)}`);
  lines.push(`- Average pace: ${formatPace(stats.avgPace, unit)}`);
  lines.push(`- Fastest full ${unit === 'mi' ? 'mile' : 'km'}: ${formatPaceValue(stats.fastestFullPace, unit)}`);
  lines.push(`- Elevation gain: ${lastRun.gain} m`);
  lines.push(`- Splits: ${lastRun.splits.map((s) => `${formatDistance(s.miles, unit)} in ${formatDuration(s.seconds)}`).join('; ')}`);
  lines.push(`- Note: ${lastRun.note}`);
  lines.push('');

  /* ------------------------------ Planner ---------------------------- */
  const summary = monthSummary(now.getFullYear(), now.getMonth(), overrides, todayISO);
  const monthName = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const todayEntry = summary.entries.find((entry) => entry.date === todayISO);
  const nextUp = summary.entries.filter((entry) => entry.date > todayISO && entry.kind !== 'rest').slice(0, 3);
  lines.push(`## Planner — ${monthName}`);
  lines.push(`- Sessions complete: ${summary.doneCount}. Sessions to go: ${summary.toGoCount}.`);
  lines.push(
    `- Distance: ${formatDistance(summary.doneMiles, unit)} done of ${formatDistance(summary.totalMiles, unit)} planned (${formatDistance(
      summary.remainingMiles,
      unit,
    )} still planned)`,
  );
  if (todayEntry) {
    const todayValue = todayEntry.kind === 'run' ? `, ${formatDistance(todayEntry.miles ?? 0, unit)}` : '';
    lines.push(`- Today: ${todayEntry.title} (${todayEntry.kind}${todayValue}) — ${todayEntry.done ? 'done' : 'not done yet'}`);
  } else {
    lines.push('- Today: no planned session');
  }
  if (nextUp.length > 0) {
    lines.push(
      `- Next sessions: ${nextUp
        .map((entry) => `${entry.date}: ${entry.title} (${entry.kind}${entry.kind === 'run' && entry.miles ? `, ${formatDistance(entry.miles, unit)}` : ''})`)
        .join('; ')}`,
    );
  }
  lines.push('');

  /* ------------------------------ Daily log -------------------------- */
  const totals = dayTotals(food);
  const totalWater = Math.round(log.water + totals.water);
  const totalProtein = Math.round(log.protein + totals.protein);
  const goals = dailyGoalsDone(log, totals.water, totals.protein);
  const waterPct = Math.round((totalWater / WATER_GOAL) * 100);
  const proteinPct = Math.round((totalProtein / PROTEIN_GOAL) * 100);
  const totalMg = caffeineTotal(log.drinks);
  const atBed = Math.round(caffeineAtBedtime(log.drinks));
  const energyScore = 3 + (goals.count >= 2 ? 1 : 0) + (goals.count === 3 ? 1 : 0);
  const energyLabel = energyScore >= 5 ? 'High' : energyScore === 4 ? 'Strong' : 'Good';
  lines.push('## Daily log');
  lines.push(`- Water: ${totalWater} oz of ${WATER_GOAL} oz (${waterPct}%)${goals.water ? ' — goal met' : ''} (${Math.round(totals.water)} oz from food, ${log.water} oz from quick add)`);
  lines.push(`- Protein: ${totalProtein} g of ${PROTEIN_GOAL} g (${proteinPct}%)${goals.protein ? ' — goal met' : ''} (${Math.round(totals.protein)} g from food, ${log.protein} g from quick add)`);
  lines.push(
    `- Caffeine: ${totalMg} mg today, about ${atBed} mg left at bedtime (${atBed <= 50 ? 'sleep-friendly' : 'may affect sleep'}). Daily goal: under ${CAFFEINE_GOAL} mg. Drinks: ${
      log.drinks.length > 0 ? log.drinks.map((drink) => `${drink.label} ${drink.mg} mg`).join(', ') : 'none'
    }`,
  );
  lines.push(`- Energy: ${energyLabel} (${energyScore}/5). Goals done: ${goals.count} of 3.`);
  lines.push('');

  /* ------------------------------ Food ------------------------------- */
  const kcalLeft = Math.max(0, CALORIE_GOAL - totals.kcal);
  lines.push('## Food');
  lines.push(
    `- Calories: ${Math.round(totals.kcal).toLocaleString('en-US')} of ${CALORIE_GOAL.toLocaleString('en-US')} kcal (${
      totals.kcal > CALORIE_GOAL ? `${Math.round(totals.kcal - CALORIE_GOAL)} kcal over goal` : `${kcalLeft.toLocaleString('en-US')} kcal left`
    })`,
  );
  lines.push(
    `- Macros: protein ${Math.round(totals.protein)} of ${PROTEIN_GOAL} g, carbs ${Math.round(totals.carbs)} of ${CARBS_GOAL} g, fat ${Math.round(totals.fat)} of ${FAT_GOAL} g, sugar ${Math.round(totals.sugar)} of ${SUGAR_GOAL} g (${totals.sugar > SUGAR_GOAL ? `${Math.round(totals.sugar - SUGAR_GOAL)} g over` : 'within goal'})`,
  );
  lines.push(`- Water from food: ${Math.round(totals.water)} oz of ${WATER_GOAL} oz goal`);
  lines.push('- Meals:');
  MEALS.forEach((meal) => {
    const items = food.entries.filter((entry) => entry.meal === meal.id);
    const mealKcal = Math.round(mealTotals(food, meal.id).kcal);
    if (items.length === 0) {
      lines.push(`  - ${meal.label} (${mealKcal} kcal): nothing logged`);
    } else {
      const text = items
        .map((entry) => {
          const n = entryNutrition(entry);
          const name = entryFoodName(entry);
          const serving = entryFoodServing(entry);
          return `${entry.qty !== 1 ? `${entry.qty} x ` : ''}${name} (${serving}; ${Math.round(n.kcal)} kcal, ${Math.round(n.protein)} g protein, ${Math.round(n.carbs)} g carbs, ${Math.round(n.sugar)} g sugar, ${Math.round(n.water)} oz water)`;
        })
        .join(', ');
      lines.push(`  - ${meal.label} (${mealKcal} kcal): ${text}`);
    }
  });
  const week = WEEK_KCAL.map((item) => (item.today ? { ...item, value: totals.kcal } : item));
  const pastDays = week.filter((item) => !item.today);
  const weekAverage = Math.round(pastDays.reduce((sum, item) => sum + item.value, 0) / Math.max(1, pastDays.length));
  const onGoalDays = week.filter((item) => item.value > 0 && item.value <= CALORIE_GOAL).length;
  lines.push(`- 6-day average: ${weekAverage.toLocaleString('en-US')} kcal. On goal: ${onGoalDays} of 7 days.`);
  const leftGroceries = groceries.filter((item) => !item.done).map((item) => item.name);
  lines.push(`- Groceries still to buy: ${leftGroceries.length > 0 ? leftGroceries.join(', ') : 'none'}`);
  lines.push('');

  /* ------------------------------ Pantry ----------------------------- */
  lines.push('## In the house (pantry)');
  lines.push(`- Items: ${pantry.length > 0 ? pantry.map((item) => item.name).join(', ') : 'none added yet'}`);
  const ideas = generateMealIdeas(pantry, 4);
  if (ideas.length > 0) {
    lines.push('- Meal ideas from what I have:');
    ideas.forEach((idea) => {
      lines.push(
        `  - ${idea.name} (${Math.round(idea.match * 100)}% match; ${idea.kcal} kcal, ${idea.protein} g protein): ${idea.missing.length === 0 ? 'you have every ingredient' : `missing ${idea.missing.join(', ')}`}. ${idea.steps}`,
      );
    });
  }
  lines.push('');

  /* ------------------------------ Tasks ------------------------------ */
  lines.push('## Today\'s plan (tasks)');
  if (tasks.length === 0) {
    lines.push('- No tasks');
  } else {
    tasks.forEach((task) => {
      lines.push(`- [${task.done ? 'x' : ' '}] ${task.title} — ${task.detail}`);
    });
  }
  lines.push('');
  lines.push('## Check-ins');
  if (checkins.length === 0) {
    lines.push('- No check-ins logged');
  } else {
    checkins.slice(0, 5).forEach((entry) => lines.push(`- ${entry}`));
  }
  lines.push('');

  return lines.join('\n');
}

function readinessLabelFor(score: number): string {
  if (score >= 85) return 'Primed to push';
  if (score >= 70) return 'Ready to train';
  if (score >= 50) return 'Keep it steady';
  return 'Rest and reset';
}

function readinessCopyFor(score: number): string {
  if (score >= 85) return 'HRV and sleep are strong. A harder session fits today.';
  if (score >= 70) return 'A solid base today. Train well and keep the easy miles easy.';
  if (score >= 50) return 'Some signals are low today. Keep the effort light.';
  return 'Recovery is low. Pick rest or easy movement today.';
}
