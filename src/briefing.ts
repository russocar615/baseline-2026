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
  VITALS,
  WATER_GOAL,
  WEEK_KCAL,
  caffeineAtBedtime,
  caffeineTotal,
  dailyGoalsDone,
  dayTotals,
  entryNutrition,
  foodById,
  formatDistance,
  formatDuration,
  formatHoursMinutes,
  formatMinutes,
  formatPace,
  formatPaceValue,
  mealTotals,
  monthSummary,
  runStats,
  toISODate,
  type DailyLog,
  type FoodDay,
  type GroceryItem,
  type Run,
  type Task,
  type Unit,
} from './data';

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
};

const MUSCLE_ORDER = ['quads', 'hamstrings', 'glutes', 'calves', 'core', 'upper'] as const;
const MUSCLE_NAME: Record<string, string> = {
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  glutes: 'Glutes',
  calves: 'Calves',
  core: 'Core',
  upper: 'Upper body',
};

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
  const { name, unit, now, food, log, gpxRun, overrides, tasks, checkins, groceries } = input;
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
  lines.push('');

  /* ------------------------------ Today ------------------------------ */
  lines.push('## Today — vitals and readiness');
  VITALS.forEach((vital) => {
    lines.push(`- ${vital.label}: ${vital.value} ${vital.unit} (${vital.status})`);
  });
  lines.push(`- Typical HRV band: ${HRV_BAND.low}–${HRV_BAND.high} ms`);
  lines.push(
    `- Steps: ${STEPS.today.toLocaleString('en-US')} of ${STEPS.goal.toLocaleString('en-US')} goal (${Math.round(
      (STEPS.today / STEPS.goal) * 100,
    )}%)`,
  );
  lines.push('- Readiness: 86 of 100. Status: "Primed to push". HRV and sleep are both trending up. A harder session fits today.');
  lines.push(`- Readiness pillars: ${READINESS_PILLARS.map((p) => `${p.label} ${p.value}`).join(', ')}`);
  lines.push('');

  /* ------------------------------ Sleep ------------------------------ */
  const sleepTotal = SLEEP_TODAY.deep + SLEEP_TODAY.rem + SLEEP_TODAY.light;
  lines.push('## Sleep');
  lines.push(
    `- Last night: ${formatHoursMinutes(sleepTotal)} total, 94% of need (deep ${formatHoursMinutes(
      SLEEP_TODAY.deep,
    )}, REM ${formatHoursMinutes(SLEEP_TODAY.rem)}, light ${formatHoursMinutes(SLEEP_TODAY.light)})`,
  );
  lines.push('- Daily log sleep card: 7h 40m, 96% of need. Bedtime 10:45 PM, wake-up 8:00 AM. 20 minutes under the 8-hour goal.');
  lines.push('');

  /* ------------------------------ Training --------------------------- */
  lines.push('## Training');
  lines.push(`- Muscle load, last 7 days: ${MUSCLE_ORDER.map((key) => `${MUSCLE_NAME[key]} ${pct(MUSCLE_LOAD['7d'][key])}`).join(', ')}`);
  lines.push(`- Muscle load, last 28 days: ${MUSCLE_ORDER.map((key) => `${MUSCLE_NAME[key]} ${pct(MUSCLE_LOAD['28d'][key])}`).join(', ')}`);
  lines.push(
    `- Recovery right now: ${MUSCLE_RECOVERY.map((m) => `${m.label} ${m.value}% (${recoveryLabel(m.value)})`).join(', ')}`,
  );
  const loadAvg = LOAD_CHECK.reduce((sum, v) => sum + v, 0) / LOAD_CHECK.length;
  lines.push(
    `- Load check: 1.3x your usual week (14-day average index ${loadAvg.toFixed(2)}). Steady build. Higher than usual, still in a safe range. Keep the next two days easy.`,
  );
  const fitness = FITNESS_SERIES.fitness[FITNESS_SERIES.fitness.length - 1];
  const fatigue = FITNESS_SERIES.fatigue[FITNESS_SERIES.fatigue.length - 1];
  lines.push(`- Fitness: ${fitness} (rising), fatigue: ${fatigue} (falling). Fitness is up 6% this month.`);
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
    const todayValue =
      todayEntry.kind === 'run' ? `, ${formatDistance(todayEntry.miles ?? 0, unit)}` : '';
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
  const goals = dailyGoalsDone(log);
  const waterPct = Math.round((log.water / WATER_GOAL) * 100);
  const proteinPct = Math.round((log.protein / PROTEIN_GOAL) * 100);
  const totalMg = caffeineTotal(log.drinks);
  const atBed = Math.round(caffeineAtBedtime(log.drinks));
  const energyScore = 3 + (goals.count >= 2 ? 1 : 0) + (goals.count === 3 ? 1 : 0);
  const energyLabel = energyScore >= 5 ? 'High' : energyScore === 4 ? 'Strong' : 'Good';
  lines.push('## Daily log');
  lines.push(`- Water: ${log.water} oz of ${WATER_GOAL} oz (${waterPct}%)${goals.water ? ' — goal met' : ''}`);
  lines.push(`- Protein: ${log.protein} g of ${PROTEIN_GOAL} g (${proteinPct}%)${goals.protein ? ' — goal met' : ''}`);
  lines.push(
    `- Caffeine: ${totalMg} mg today, about ${atBed} mg left at bedtime (${atBed <= 50 ? 'sleep-friendly' : 'may affect sleep'}). Daily goal: under ${CAFFEINE_GOAL} mg. Drinks: ${
      log.drinks.length > 0 ? log.drinks.map((drink) => `${drink.label} ${drink.mg} mg`).join(', ') : 'none'
    }`,
  );
  lines.push(`- Energy: ${energyLabel} (${energyScore}/5). Goals done: ${goals.count} of 3.`);
  lines.push('');

  /* ------------------------------ Food ------------------------------- */
  const totals = dayTotals(food);
  const kcalLeft = Math.max(0, CALORIE_GOAL - totals.kcal);
  lines.push('## Food');
  lines.push(
    `- Calories: ${Math.round(totals.kcal).toLocaleString('en-US')} of ${CALORIE_GOAL.toLocaleString('en-US')} kcal (${
      totals.kcal > CALORIE_GOAL ? `${Math.round(totals.kcal - CALORIE_GOAL)} kcal over goal` : `${kcalLeft.toLocaleString('en-US')} kcal left`
    })`,
  );
  lines.push(
    `- Macros: protein ${Math.round(totals.protein)} of ${PROTEIN_GOAL} g, carbs ${Math.round(totals.carbs)} of ${CARBS_GOAL} g, fat ${Math.round(totals.fat)} of ${FAT_GOAL} g`,
  );
  lines.push('- Meals:');
  MEALS.forEach((meal) => {
    const items = food.entries.filter((entry) => entry.meal === meal.id);
    const mealKcal = Math.round(mealTotals(food, meal.id).kcal);
    if (items.length === 0) {
      lines.push(`  - ${meal.label} (${mealKcal} kcal): nothing logged`);
    } else {
      const text = items
        .map((entry) => {
          const item = foodById(entry.foodId);
          return `${entry.qty > 1 ? `${entry.qty} x ` : ''}${item.name} (${Math.round(entryNutrition(entry).kcal)} kcal)`;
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
