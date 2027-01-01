import { useEffect, useState } from 'react';
import { Activity, CalendarDays, ClipboardCheck, Map as MapIcon, RotateCcw, Salad, SunMedium } from 'lucide-react';
import Food from './pages/Food';
import Log from './pages/Log';
import Planner from './pages/Planner';
import Routes from './pages/Routes';
import Today from './pages/Today';
import Training from './pages/Training';
import { Segmented } from './components/ui';
import {
  CALORIE_GOAL,
  DEFAULT_FOOD_DAY,
  DEFAULT_LOG,
  PROTEIN_GOAL,
  RUNS,
  dailyGoalsDone,
  dayTotals,
  formatDistance,
  formatPaceValue,
  monthSummary,
  runStats,
  toISODate,
  type DailyLog,
  type FoodDay,
  type PageId,
  type Unit,
} from './data';
import { useLocalStorage } from './hooks';

const NAV_ITEMS = [
  { id: 'today' as PageId, label: 'Today', icon: SunMedium },
  { id: 'training' as PageId, label: 'Training', icon: Activity },
  { id: 'routes' as PageId, label: 'Routes', icon: MapIcon },
  { id: 'planner' as PageId, label: 'Planner', icon: CalendarDays },
  { id: 'log' as PageId, label: 'Log', icon: ClipboardCheck },
  { id: 'food' as PageId, label: 'Food', icon: Salad },
];

const PAGES: PageId[] = ['today', 'training', 'routes', 'planner', 'log', 'food'];

function pageFromHash(): PageId {
  const hash = window.location.hash.replace('#', '') as PageId;
  return PAGES.includes(hash) ? hash : 'today';
}

function isoWeekNumber(date: Date): number {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNumber = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNumber);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  return Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export default function App() {
  const [page, setPage] = useState<PageId>(pageFromHash);
  const [unit, setUnit] = useLocalStorage<Unit>('baseline.unit.v1', 'mi');
  const [name, setName] = useLocalStorage<string>('baseline.name.v1', 'Alex');
  const [selectedRunId, setSelectedRunId] = useState(RUNS[0].id);
  const [profileOpen, setProfileOpen] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [log, setLog] = useLocalStorage<DailyLog>('baseline.log.v1', DEFAULT_LOG);
  const [food, setFood] = useLocalStorage<FoodDay>('baseline.food.v1', DEFAULT_FOOD_DAY);
  const [calOverrides, setCalOverrides] = useLocalStorage<Record<string, boolean>>('baseline.calendar.v1', {});
  const [plannerMonth, setPlannerMonth] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  useEffect(() => {
    const onHash = () => setPage(pageFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (window.location.hash.replace('#', '') !== page) {
      window.history.replaceState(null, '', `#${page}`);
    }
    window.scrollTo(0, 0);
  }, [page]);

  useEffect(() => {
    if (!profileOpen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setProfileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [profileOpen]);

  const now = new Date();
  const year = now.getFullYear();
  const dateLabel = now.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const week = isoWeekNumber(now);
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const cleanName = name.trim();
  const initials = (cleanName[0] ?? 'A').toUpperCase();

  const selectedRun = RUNS.find((run) => run.id === selectedRunId) ?? RUNS[0];
  const selectedStats = runStats(selectedRun);

  const todayISO = toISODate(now);
  const plannerSummary = monthSummary(plannerMonth.year, plannerMonth.month, calOverrides, todayISO);
  const plannerMonthName = new Date(plannerMonth.year, plannerMonth.month, 1).toLocaleDateString('en-US', {
    month: 'long',
  });
  const goalCount = dailyGoalsDone(log).count;
  const foodTotals = dayTotals(food);
  const kcalLeft = Math.max(0, CALORIE_GOAL - foodTotals.kcal);
  const proteinLeft = Math.max(0, PROTEIN_GOAL - foodTotals.protein);
  const kcalText = foodTotals.kcal.toLocaleString('en-US');
  const kcalLeftText = kcalLeft.toLocaleString('en-US');
  const sessionLabel = (count: number) => `${count} session${count === 1 ? '' : 's'}`;

  const heroTitle =
    page === 'today' ? (
      <>
        {greeting}
        {cleanName ? `, ${cleanName}` : ''}. <em>You’re ready to push.</em>
      </>
    ) : page === 'training' ? (
      <>
        Fitness is up 6%. <em>Quads worked hardest.</em>
      </>
    ) : page === 'routes' ? (
      <>
        {formatDistance(selectedStats.totalMiles, unit)} on {selectedRun.day}.{' '}
        <em>
          Fastest {unit === 'mi' ? 'mile' : 'km'}: {formatPaceValue(selectedStats.fastestFullPace, unit)}.
        </em>
      </>
    ) : page === 'planner' ? (
      plannerSummary.toGoCount > 0 && plannerSummary.doneCount > 0 ? (
        <>
          {sessionLabel(plannerSummary.doneCount)} complete.{' '}
          <em>
            {plannerSummary.toGoCount} more to go in {plannerMonthName}.
          </em>
        </>
      ) : plannerSummary.toGoCount > 0 ? (
        <>
          {plannerMonthName} is set. <em>{sessionLabel(plannerSummary.toGoCount)} to go.</em>
        </>
      ) : plannerSummary.doneCount > 0 ? (
        <>
          {sessionLabel(plannerSummary.doneCount)} complete. <em>{plannerMonthName} is wrapped up.</em>
        </>
      ) : (
        <>
          A quiet month. <em>Nothing planned for {plannerMonthName}.</em>
        </>
      )
    ) : page === 'log' ? (
      <>
        Check in. <em>{goalCount} of 3 daily goals done.</em>
      </>
    ) : kcalLeft > 0 && proteinLeft > 0 ? (
      <>
        {kcalText} kcal in. <em>{kcalLeftText} kcal and {proteinLeft} g protein to go.</em>
      </>
    ) : kcalLeft > 0 ? (
      <>
        {Math.round(foodTotals.protein)} g protein in. <em>{kcalLeftText} kcal left today.</em>
      </>
    ) : proteinLeft > 0 ? (
      <>
        {kcalText} kcal in. <em>{proteinLeft} g protein to go.</em>
      </>
    ) : (
      <>
        {kcalText} kcal in. <em>Every food goal is met.</em>
      </>
    );

  const resetDemo = () => {
    [
      'baseline.plan.v1',
      'baseline.checkins.v1',
      'baseline.name.v1',
      'baseline.unit.v1',
      'baseline.log.v1',
      'baseline.food.v1',
      'baseline.groceries.v1',
      'baseline.calendar.v1',
    ].forEach((key) => {
      try {
        window.localStorage.removeItem(key);
      } catch {
        /* ignore storage errors */
      }
    });
    setResetKey((key) => key + 1);
    setName('Alex');
    setUnit('mi');
    setLog(DEFAULT_LOG);
    setFood(DEFAULT_FOOD_DAY);
    setCalOverrides({});
    const d = new Date();
    setPlannerMonth({ year: d.getFullYear(), month: d.getMonth() });
    setSelectedRunId(RUNS[0].id);
    setPage('today');
    setProfileOpen(false);
  };

  return (
    <div className="app">
      <header className="topbar">
        <button type="button" className="brand" onClick={() => setPage('today')} aria-label="Baseline — go to Today">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M4.5 16.6c3.4 0 4.3-6.6 7.9-6.6 2.3 0 3.2 2.3 5.9 2.3"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <circle cx="18.6" cy="6.7" r="1.9" fill="currentColor" />
            </svg>
          </span>
          <span className="brand-word">Baseline</span>
          <span className="brand-year">{year}</span>
        </button>

        <div className="top-actions">
          <span className="status-pill">
            <i className="status-dot" />
            {year} · Sample data
          </span>
          <Segmented
            options={[
              { value: 'mi', label: 'mi' },
              { value: 'km', label: 'km' },
            ]}
            value={unit}
            onChange={setUnit}
            label="Distance units"
            small
          />
          <div className="profile-wrap">
            <button
              type="button"
              className="avatar-btn"
              aria-label="Open profile and settings"
              aria-expanded={profileOpen}
              onClick={() => setProfileOpen((open) => !open)}
            >
              <span className="avatar">{initials}</span>
            </button>
            {profileOpen && (
              <>
                <button
                  type="button"
                  className="profile-backdrop"
                  aria-label="Close profile"
                  onClick={() => setProfileOpen(false)}
                />
                <div className="profile-popover" role="dialog" aria-label="Profile and settings">
                  <p className="profile-title">Your planner</p>
                  <label className="profile-field">
                    Your name
                    <input
                      type="text"
                      value={name}
                      maxLength={18}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Alex"
                      autoFocus
                    />
                  </label>
                  <p className="profile-note">
                    Saved only in this browser. Your name, tasks, check-ins and units stay on this device.
                  </p>
                  <button type="button" className="reset-btn" onClick={resetDemo}>
                    <RotateCcw size={13} />
                    Reset demo data
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="hero">
        <div className="eyebrow">
          <span className="eyebrow-strong">Baseline</span>
          <span className="dot-sep" />
          <span>{dateLabel}</span>
          <span className="dot-sep" />
          <span>Week {week}</span>
        </div>
        <h1>{heroTitle}</h1>
      </div>

      <main className="stage">
        {page === 'today' && <Today key={`today-${resetKey}`} />}
        {page === 'training' && <Training unit={unit} />}
        {page === 'routes' && (
          <Routes run={selectedRun} onSelectRun={setSelectedRunId} unit={unit} />
        )}
        {page === 'planner' && (
          <Planner
            key={`planner-${plannerMonth.year}-${plannerMonth.month}-${resetKey}`}
            year={plannerMonth.year}
            month={plannerMonth.month}
            todayISO={todayISO}
            overrides={calOverrides}
            setOverrides={setCalOverrides}
            onMonthChange={(year, month) => setPlannerMonth({ year, month })}
            unit={unit}
          />
        )}
        {page === 'log' && <Log key={`log-${resetKey}`} log={log} setLog={setLog} />}
        {page === 'food' && <Food key={`food-${resetKey}`} day={food} setDay={setFood} />}
      </main>

      <nav className="bottom-nav" aria-label="Primary">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = page === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={active ? 'is-active' : ''}
              aria-current={active ? 'page' : undefined}
              onClick={() => setPage(item.id)}
            >
              <Icon size={16} strokeWidth={2.2} />
              {item.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
