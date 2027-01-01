import { useEffect, useRef, useState } from 'react';
import { Activity, CalendarDays, Check, ClipboardCopy, Download, FileText, Map as MapIcon, Maximize2, Minimize2, RotateCcw, Salad, SunMedium, X } from 'lucide-react';
import Food from './pages/Food';
import Planner from './pages/Planner';
import Routes from './pages/Routes';
import Today from './pages/Today';
import Training from './pages/Training';
import { Segmented } from './components/ui';
import {
  CALORIE_GOAL,
  DEFAULT_FOOD_DAY,
  DEFAULT_GROCERIES,
  DEFAULT_LOG,
  DEFAULT_TASKS,
  PROTEIN_GOAL,
  RUNS,
  dayTotals,
  formatDistance,
  formatPaceValue,
  monthSummary,
  parseGpxToRun,
  runStats,
  toISODate,
  type DailyLog,
  type FoodDay,
  type GroceryItem,
  type PageId,
  type Run,
  type Task,
  type Unit,
} from './data';
import { buildBriefing } from './briefing';
import { useLocalStorage } from './hooks';

const NAV_ITEMS = [
  { id: 'today' as PageId, label: 'Today', icon: SunMedium },
  { id: 'training' as PageId, label: 'Training', icon: Activity },
  { id: 'routes' as PageId, label: 'Routes', icon: MapIcon },
  { id: 'planner' as PageId, label: 'Planner', icon: CalendarDays },
  { id: 'food' as PageId, label: 'Food', icon: Salad },
];

const PAGES: PageId[] = ['today', 'training', 'routes', 'planner', 'food'];

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function pageFromHash(): PageId {
  const hash = window.location.hash.replace('#', '') as PageId;
  if (hash === 'log') return 'food';
  return PAGES.includes(hash) ? hash : 'today';
}

function isoWeekNumber(date: Date): number {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNumber = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNumber);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  return Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
};
type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => void;
};

export default function App() {
  const [page, setPage] = useState<PageId>(pageFromHash);
  const [unit, setUnit] = useLocalStorage<Unit>('baseline.unit.v1', 'mi');
  const [name, setName] = useLocalStorage<string>('baseline.name.v1', 'Alex');
  const [gpxRun, setGpxRun] = useLocalStorage<Run | null>('baseline.gpx.v1', null);
  const [selectedRunId, setSelectedRunId] = useState(RUNS[0].id);
  const [profileOpen, setProfileOpen] = useState(false);
  const [briefingOpen, setBriefingOpen] = useState(false);
  const [briefing, setBriefing] = useState('');
  const [copied, setCopied] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [food, setFood] = useLocalStorage<FoodDay>('baseline.food.v1', DEFAULT_FOOD_DAY);
  const [calOverrides, setCalOverrides] = useLocalStorage<Record<string, boolean>>('baseline.calendar.v1', {});
  const [plannerMonth, setPlannerMonth] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const stageRef = useRef<HTMLDivElement>(null);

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
    if (!profileOpen && !briefingOpen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProfileOpen(false);
        setBriefingOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [profileOpen, briefingOpen]);

  useEffect(() => {
    const onFullScreenChange = () => {
      const doc = document as FullscreenDoc;
      if (!doc.fullscreenElement && !doc.webkitFullscreenElement && immersive) setImmersive(false);
    };
    document.addEventListener('fullscreenchange', onFullScreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullScreenChange);
  }, [immersive]);

  // Fit the page to the screen so the dashboard never needs a scroll bar.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    let raf = 0;
    const observer = new ResizeObserver(() => schedule());
    const fit = () => {
      observer.disconnect();
      const target = stage.querySelector<HTMLElement>(':scope > .page');
      if (!target) {
        observer.observe(stage);
        return;
      }
      stage.classList.remove('is-scroll');
      target.style.transform = '';
      target.style.flex = '';
      target.style.height = '';
      target.style.width = '';
      const stageStyle = getComputedStyle(stage);
      const availW = Math.max(1, stage.clientWidth - parseFloat(stageStyle.paddingLeft) - parseFloat(stageStyle.paddingRight));
      const availH = Math.max(1, stage.clientHeight - parseFloat(stageStyle.paddingTop) - parseFloat(stageStyle.paddingBottom) - 4);
      target.style.flex = '0 0 auto';
      target.style.height = 'auto';
      target.style.width = '100%';
      const h = target.scrollHeight;
      const w = target.scrollWidth;
      const scale = Math.min(1, availH / Math.max(1, h), availW / Math.max(1, w));
      if (scale >= 0.999) {
        target.style.flex = '';
        target.style.height = '';
      } else if (scale < 0.6) {
        target.style.flex = '';
        target.style.height = '';
        target.style.width = '';
        stage.classList.add('is-scroll');
      } else {
        target.style.transform = `scale(${scale.toFixed(4)})`;
      }
      observer.observe(stage);
      observer.observe(target);
    };
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fit);
    };
    schedule();
    observer.observe(stage);
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);
    document.fonts?.ready.then(schedule).catch(() => undefined);
    const timers = [window.setTimeout(schedule, 250), window.setTimeout(schedule, 900), window.setTimeout(schedule, 1800)];
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('resize', schedule);
      window.removeEventListener('orientationchange', schedule);
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [page, resetKey, immersive, gpxRun]);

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

  const runs = gpxRun ? [gpxRun, ...RUNS] : RUNS;
  const selectedRun = runs.find((run) => run.id === selectedRunId) ?? runs[0];
  const selectedStats = runStats(selectedRun);

  const todayISO = toISODate(now);
  const plannerSummary = monthSummary(plannerMonth.year, plannerMonth.month, calOverrides, todayISO);
  const plannerMonthName = new Date(plannerMonth.year, plannerMonth.month, 1).toLocaleDateString('en-US', {
    month: 'long',
  });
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

  const importGpx = (text: string) => {
    const run = parseGpxToRun(text);
    if (!run) return false;
    setGpxRun(run);
    setSelectedRunId(run.id);
    return true;
  };

  const clearGpx = () => {
    setGpxRun(null);
    setSelectedRunId(RUNS[0].id);
  };

  const toggleFullScreen = () => {
    const doc = document as FullscreenDoc;
    const root = document.documentElement as FullscreenElement;
    const next = !immersive;
    setImmersive(next);
    setProfileOpen(false);
    setBriefingOpen(false);
    try {
      if (next) {
        if (root.requestFullscreen) root.requestFullscreen().catch(() => undefined);
        else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
      } else if (doc.fullscreenElement) {
        doc.exitFullscreen?.().catch(() => undefined);
      } else if (doc.webkitFullscreenElement) {
        doc.webkitExitFullscreen?.();
      }
    } catch {
      /* full screen is not ready on this browser; the layout still goes immersive */
    }
  };

  const openBriefing = () => {
    setProfileOpen(false);
    if (briefingOpen) {
      setBriefingOpen(false);
      return;
    }
    setBriefing(
      buildBriefing({
        name,
        unit,
        now: new Date(),
        food,
        log: readStored<DailyLog>('baseline.log.v1', DEFAULT_LOG),
        gpxRun,
        overrides: calOverrides,
        tasks: readStored<Task[]>('baseline.plan.v1', DEFAULT_TASKS),
        checkins: readStored<string[]>('baseline.checkins.v1', []),
        groceries: readStored<GroceryItem[]>('baseline.groceries.v1', DEFAULT_GROCERIES),
      }),
    );
    setCopied(false);
    setBriefingOpen(true);
  };

  const copyBriefing = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(briefing);
      } else {
        const area = document.createElement('textarea');
        area.value = briefing;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const downloadBriefing = () => {
    const blob = new Blob([briefing], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `baseline-briefing-${toISODate(new Date())}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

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
      'baseline.gpx.v1',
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
    setFood(DEFAULT_FOOD_DAY);
    setGpxRun(null);
    setCalOverrides({});
    const d = new Date();
    setPlannerMonth({ year: d.getFullYear(), month: d.getMonth() });
    setSelectedRunId(RUNS[0].id);
    setPage('today');
    setProfileOpen(false);
  };

  return (
    <div className={`app${immersive ? ' is-immersive' : ''}`}>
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
          <div className="briefing-wrap">
            <button
              type="button"
              className="briefing-btn"
              aria-label="Export morning briefing for an AI"
              aria-expanded={briefingOpen}
              title="Export morning briefing for an AI"
              onClick={openBriefing}
            >
              <FileText size={15} strokeWidth={2.2} />
            </button>
            {briefingOpen && (
              <>
                <button
                  type="button"
                  className="profile-backdrop"
                  aria-label="Close briefing export"
                  onClick={() => setBriefingOpen(false)}
                />
                <div className="briefing-popover" role="dialog" aria-label="Morning briefing export">
                  <div className="briefing-head">
                    <div>
                      <p className="briefing-title">Morning briefing export</p>
                      <p className="briefing-note">
                        All results in one sheet. Copy it into any AI and ask for your morning briefing.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="briefing-close"
                      aria-label="Close briefing export"
                      onClick={() => setBriefingOpen(false)}
                    >
                      <X size={14} />
                    </button>
                  </div>
                  <pre className="briefing-pre" tabIndex={0} aria-label="Briefing text">
                    {briefing}
                  </pre>
                  <div className="briefing-actions">
                    <button type="button" className="briefing-action is-primary" onClick={copyBriefing}>
                      {copied ? <Check size={13} strokeWidth={3} /> : <ClipboardCopy size={13} />}
                      {copied ? 'Copied' : 'Copy for AI'}
                    </button>
                    <button type="button" className="briefing-action" onClick={downloadBriefing}>
                      <Download size={13} />
                      Download .md
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
          <button
            type="button"
            className="fullscreen-btn"
            aria-label={immersive ? 'Exit full screen' : 'Full screen mode'}
            aria-pressed={immersive}
            title={immersive ? 'Exit full screen' : 'Full screen mode'}
            onClick={toggleFullScreen}
          >
            {immersive ? <Minimize2 size={15} strokeWidth={2.2} /> : <Maximize2 size={15} strokeWidth={2.2} />}
          </button>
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
              onClick={() => {
                setBriefingOpen(false);
                setProfileOpen((open) => !open);
              }}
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

      <main className="stage" ref={stageRef}>
        {page === 'today' && <Today key={`today-${resetKey}`} />}
        {page === 'training' && <Training unit={unit} />}
        {page === 'routes' && (
          <Routes
            run={selectedRun}
            runs={runs}
            onSelectRun={setSelectedRunId}
            onImportGpx={importGpx}
            unit={unit}
          />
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
        {immersive && (
          <button type="button" onClick={toggleFullScreen} aria-label="Exit full screen">
            <Minimize2 size={16} strokeWidth={2.2} />
            Exit
          </button>
        )}
      </nav>
    </div>
  );
}
