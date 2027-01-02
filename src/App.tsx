import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Activity, CalendarDays, Check, ClipboardCopy, Cloud, Download, FileText, LogIn, Map as MapIcon, Maximize2, Minimize2, RotateCcw, Salad, SunMedium, Upload, X } from 'lucide-react';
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
  DEFAULT_PANTRY,
  DEFAULT_TASKS,
  PROTEIN_GOAL,
  RUNS,
  SLEEP_TODAY,
  STEPS,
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
  type PantryItem,
  type Run,
  type Task,
  type Unit,
} from './data';
import { buildBriefing } from './briefing';
import { useCloudAccount } from './cloud';
import {
  EMPTY_GARMIN_SETTINGS,
  garminSyncedLabel,
  syncGarmin,
  type GarminData,
  type GarminSettings,
} from './garmin';
import { computeReadiness, defaultReadiness, fitnessChangePct, foodHighlights, topMuscle, MUSCLE_NAME } from './highlights';
import { MUSCLE_LOAD } from './data';
import { useLocalStorage } from './hooks';
import { DEFAULT_BODY_LOOK, HAIR_COLORS, SKIN_TONES, lookFromPhoto, type BodyLook } from './bodyLook';

const NAV_ITEMS = [
  { id: 'today' as PageId, label: 'Today', icon: SunMedium },
  { id: 'training' as PageId, label: 'Training', icon: Activity },
  { id: 'routes' as PageId, label: 'Routes', icon: MapIcon },
  { id: 'planner' as PageId, label: 'Planner', icon: CalendarDays },
  { id: 'food' as PageId, label: 'Food', icon: Salad },
];

const PAGES: PageId[] = ['today', 'training', 'routes', 'planner', 'food'];

const SYNC_DEFAULTS: Record<string, unknown> = {
  'baseline.unit.v1': 'mi',
  'baseline.name.v1': 'Alex',
  'baseline.body.v1': DEFAULT_BODY_LOOK,
  'baseline.gpx.v1': null,
  'baseline.food.v1': DEFAULT_FOOD_DAY,
  'baseline.calendar.v1': {},
  'baseline.garmin.cfg.v1': EMPTY_GARMIN_SETTINGS,
  'baseline.garmin.v1': null,
  'baseline.log.v1': DEFAULT_LOG,
  'baseline.groceries.v1': DEFAULT_GROCERIES,
  'baseline.pantry.v1': DEFAULT_PANTRY,
  'baseline.plan.v1': DEFAULT_TASKS,
};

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
  const [look, setLook] = useLocalStorage<BodyLook>('baseline.body.v1', DEFAULT_BODY_LOOK);
  const [lookMsg, setLookMsg] = useState('');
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
  const [garminCfg, setGarminCfg] = useLocalStorage<GarminSettings>('baseline.garmin.cfg.v1', EMPTY_GARMIN_SETTINGS);
  const [garmin, setGarmin] = useLocalStorage<GarminData | null>('baseline.garmin.v1', null);
  const [garminMsg, setGarminMsg] = useState('');
  const [garminBusy, setGarminBusy] = useState(false);
  const cloud = useCloudAccount();
  const [cloudEmail, setCloudEmail] = useState('');
  const [cloudPassword, setCloudPassword] = useState('');
  const [cloudMode, setCloudMode] = useState<'signin' | 'signup'>('signin');
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudNotice, setCloudNotice] = useState<{ text: string; error?: boolean } | null>(null);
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
  const foodHl = foodHighlights(foodTotals);
  const computedReadiness = garmin
    ? computeReadiness({
        hrv: garmin.hrv ?? 77,
        sleepMinutes: garmin.sleepMinutes ?? SLEEP_TODAY.deep + SLEEP_TODAY.rem + SLEEP_TODAY.light,
        deepMinutes: garmin.deepMinutes ?? SLEEP_TODAY.deep,
        steps: garmin.steps ?? STEPS.today,
        stepsGoal: garmin.stepsGoal ?? STEPS.goal,
      })
    : defaultReadiness();
  const readiness = garmin?.readiness !== undefined ? { ...computedReadiness, score: Math.round(garmin.readiness) } : computedReadiness;
  const readinessLabel =
    readiness.score >= 85
      ? 'primed to push'
      : readiness.score >= 70
        ? 'ready to train'
        : readiness.score >= 50
          ? 'keep it steady'
          : 'rest and reset';
  const fitnessDelta = fitnessChangePct();
  const topMuscleKey = topMuscle(MUSCLE_LOAD['7d']);

  const heroTitle =
    page === 'today' ? (
      <>
        {greeting}
        {cleanName ? `, ${cleanName}` : ''}. <em>Readiness {readiness.score}: {readinessLabel}.</em>
      </>
    ) : page === 'training' ? (
      <>
        Fitness is {fitnessDelta >= 0 ? 'up' : 'down'} {Math.abs(fitnessDelta)}%.{' '}
        <em>{MUSCLE_NAME[topMuscleKey]} worked hardest.</em>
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
    ) : (
      <>
        {foodHl.main} <em>{foodHl.accent}</em>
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
        groceries: readStored<GroceryItem[]>('baseline.groceries.v1', DEFAULT_GROCERIES),
        pantry: readStored<PantryItem[]>('baseline.pantry.v1', DEFAULT_PANTRY),
        garmin,
      }),
    );
    setCopied(false);
    setBriefingOpen(true);
  };

  const saveGarmin = async (event: FormEvent) => {
    event.preventDefault();
    setGarminBusy(true);
    setGarminMsg(garminCfg.url.trim() ? 'Pulling data from your Garmin endpoint…' : 'Add a Garmin endpoint URL first.');
    if (!garminCfg.url.trim()) {
      setGarminBusy(false);
      return;
    }
    try {
      const data = await syncGarmin(garminCfg);
      setGarmin(data);
      setGarminMsg(`Garmin synced. ${garminSyncedLabel(data)}.`);
    } catch (error) {
      setGarminMsg(error instanceof Error ? error.message : 'Garmin sync failed. Check the URL and key.');
    } finally {
      setGarminBusy(false);
    }
  };

  const clearGarmin = () => {
    setGarmin(null);
    setGarminMsg('Garmin data cleared. The dashboard uses sample values again.');
  };

  const submitCloud = async (event: FormEvent) => {
    event.preventDefault();
    const email = cloudEmail.trim();
    if (!email) {
      setCloudNotice({ text: 'Add your email address first.', error: true });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setCloudNotice({ text: 'That email address does not look right.', error: true });
      return;
    }
    if (cloudPassword.length < 6) {
      setCloudNotice({ text: 'Use a password with at least 6 characters.', error: true });
      return;
    }
    setCloudBusy(true);
    setCloudNotice(null);
    try {
      if (cloudMode === 'signup') await cloud.signUp(email, cloudPassword);
      else await cloud.signIn(email, cloudPassword);
      setCloudPassword('');
    } catch (error) {
      setCloudNotice({ text: error instanceof Error ? error.message : 'Could not sign in. Try again.', error: true });
    } finally {
      setCloudBusy(false);
    }
  };

  const forgotCloud = async () => {
    const email = cloudEmail.trim();
    if (!email) {
      setCloudNotice({ text: 'Type your email first, then choose Forgot password.', error: true });
      return;
    }
    setCloudBusy(true);
    setCloudNotice(null);
    try {
      await cloud.resetPassword(email);
      setCloudNotice({ text: 'Password reset email sent. Check your inbox.' });
    } catch (error) {
      setCloudNotice({
        text: error instanceof Error ? error.message : 'Could not send the reset email. Try again.',
        error: true,
      });
    } finally {
      setCloudBusy(false);
    }
  };

  const signOutCloud = async () => {
    setCloudBusy(true);
    setCloudNotice(null);
    try {
      await cloud.signOutUser();
      setCloudPassword('');
      setCloudNotice({ text: 'Signed out. Your data stays on this device.' });
    } catch (error) {
      setCloudNotice({ text: error instanceof Error ? error.message : 'Could not sign out. Try again.', error: true });
    } finally {
      setCloudBusy(false);
    }
  };

  const onLookPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.type && !file.type.startsWith('image/')) {
      setLookMsg('Choose an image file, such as a JPG or PNG.');
      return;
    }
    setLookMsg('Reading your photo…');
    try {
      const next = await lookFromPhoto(file);
      setLook(next);
      setLookMsg('Matched skin and hair color to your photo.');
    } catch (error) {
      setLookMsg(error instanceof Error ? error.message : 'Could not read that photo.');
    }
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
      'baseline.pantry.v1',
      'baseline.garmin.v1',
      'baseline.garmin.cfg.v1',
      'baseline.body.v1',
    ].forEach((key) => {
      try {
        window.localStorage.removeItem(key);
      } catch {
        /* ignore storage errors */
      }
    });
    void cloud.resetAll(SYNC_DEFAULTS).catch(() => undefined);
    setResetKey((key) => key + 1);
    setName('Alex');
    setUnit('mi');
    setFood(DEFAULT_FOOD_DAY);
    setGpxRun(null);
    setGarmin(null);
    setGarminCfg(EMPTY_GARMIN_SETTINGS);
    setGarminMsg('');
    setLook(DEFAULT_BODY_LOOK);
    setLookMsg('');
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
          <span className={`status-pill${garmin ? ' is-synced' : ''}`}>
            <i className="status-dot" />
            {year} · {garmin ? 'Garmin synced' : 'Sample data'}
          </span>
          <button
            type="button"
            className={`cloud-btn${cloud.user ? ' is-on' : ''}${cloud.status === 'error' ? ' is-error' : ''}`}
            aria-label={cloud.user ? `Account and sync: ${cloud.user.email}` : 'Sign in to sync across devices'}
            title={cloud.user ? `Signed in as ${cloud.user.email}` : 'Sign in to sync across devices'}
            onClick={() => {
              setBriefingOpen(false);
              setProfileOpen(true);
            }}
          >
            {cloud.user ? <Cloud size={14} strokeWidth={2.2} /> : <LogIn size={14} strokeWidth={2.2} />}
            <span className="cloud-btn-label">
              {cloud.user
                ? cloud.status === 'error'
                  ? 'Sync issue'
                  : cloud.status === 'syncing'
                    ? 'Syncing'
                    : 'Synced'
                : 'Sign in'}
            </span>
          </button>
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
              <span className={`avatar${look.photo ? ' has-photo' : ''}`}>
                {look.photo ? <img src={look.photo} alt="" /> : initials}
              </span>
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
                  <div className="cloud-panel">
                    <p className="profile-title cloud-title">
                      <Cloud size={13} strokeWidth={2.4} />
                      Cloud sync
                    </p>
                    {!cloud.configured ? (
                      <p className="profile-note cloud-note">
                        Sign-in is not set up yet. Add your Firebase web config as the <code>VITE_FIREBASE_CONFIG</code>{' '}
                        repo secret, then rebuild. The README has the steps.
                      </p>
                    ) : !cloud.ready ? (
                      <p className="profile-note cloud-note">Checking your sign-in…</p>
                    ) : cloud.user ? (
                      <>
                        <div className="cloud-account">
                          <span className="cloud-avatar" aria-hidden="true">
                            <Check size={12} strokeWidth={3} />
                          </span>
                          <span className="cloud-email" title={cloud.user.email}>
                            {cloud.user.email}
                          </span>
                        </div>
                        <p className={`cloud-msg${cloud.status === 'error' ? ' is-error' : ''}`} role="status">
                          {cloud.status === 'syncing'
                            ? cloud.message || 'Syncing your data…'
                            : cloud.status === 'error'
                              ? cloud.message || 'Cloud sync failed. Check your connection.'
                              : cloud.message || 'Signed in. Your data syncs to all devices.'}
                        </p>
                        <div className="cloud-actions">
                          <button type="button" className="cloud-signout" onClick={signOutCloud} disabled={cloudBusy}>
                            {cloudBusy ? 'Signing out…' : 'Sign out'}
                          </button>
                          {cloud.status === 'error' && (
                            <button type="button" className="cloud-link" onClick={() => window.location.reload()}>
                              Try again
                            </button>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="profile-note cloud-note">
                          Sign in to save your dashboard and use the same data on other devices.
                        </p>
                        <form className="cloud-form" onSubmit={submitCloud}>
                          <label className="profile-field">
                            Email
                            <input
                              type="email"
                              value={cloudEmail}
                              onChange={(event) => {
                                setCloudEmail(event.target.value);
                                if (cloudNotice) setCloudNotice(null);
                              }}
                              placeholder="you@example.com"
                              autoComplete="email"
                              spellCheck={false}
                            />
                          </label>
                          <label className="profile-field">
                            Password
                            <input
                              type="password"
                              value={cloudPassword}
                              onChange={(event) => {
                                setCloudPassword(event.target.value);
                                if (cloudNotice) setCloudNotice(null);
                              }}
                              placeholder={cloudMode === 'signup' ? 'At least 6 characters' : 'Your password'}
                              autoComplete={cloudMode === 'signup' ? 'new-password' : 'current-password'}
                            />
                          </label>
                          <div className="cloud-actions">
                            <button type="submit" className="cloud-submit" disabled={cloudBusy}>
                              {cloudBusy ? 'Working…' : cloudMode === 'signup' ? 'Create account' : 'Sign in'}
                            </button>
                            <button
                              type="button"
                              className="cloud-link"
                              onClick={() => {
                                setCloudMode(cloudMode === 'signup' ? 'signin' : 'signup');
                                setCloudNotice(null);
                              }}
                            >
                              {cloudMode === 'signup' ? 'I have an account' : 'Create account'}
                            </button>
                          </div>
                          {cloudMode === 'signin' && (
                            <button type="button" className="cloud-forgot" onClick={forgotCloud} disabled={cloudBusy}>
                              Forgot password?
                            </button>
                          )}
                        </form>
                      </>
                    )}
                    {cloudNotice && (
                      <p className={`cloud-msg${cloudNotice.error ? ' is-error' : ''}`} role="status">
                        {cloudNotice.text}
                      </p>
                    )}
                  </div>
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
                  <div className="look-form">
                    <p className="profile-title">Your look</p>
                    <label className="look-upload">
                      <Upload size={12} /> {look.photo ? 'Change photo' : 'Upload photo'}
                      <input type="file" accept="image/*" onChange={onLookPhoto} aria-label="Upload your photo for the body map" />
                    </label>
                    {lookMsg && (
                      <p className="garmin-msg" role="status">
                        {lookMsg}
                      </p>
                    )}
                    <div className="look-row">
                      <span className="look-row-label">Skin</span>
                      <div className="look-swatches" role="group" aria-label="Skin tone">
                        {SKIN_TONES.map((tone) => (
                          <button
                            type="button"
                            key={tone.value}
                            className={`look-swatch${look.skin.toLowerCase() === tone.value ? ' is-active' : ''}`}
                            style={{ background: tone.value }}
                            aria-label={`${tone.name} skin`}
                            aria-pressed={look.skin.toLowerCase() === tone.value}
                            onClick={() => setLook({ ...look, skin: tone.value })}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="look-row">
                      <span className="look-row-label">Hair</span>
                      <div className="look-swatches" role="group" aria-label="Hair color">
                        {HAIR_COLORS.map((tone) => (
                          <button
                            type="button"
                            key={tone.value}
                            className={`look-swatch${look.hair.toLowerCase() === tone.value ? ' is-active' : ''}`}
                            style={{ background: tone.value }}
                            aria-label={`${tone.name} hair`}
                            aria-pressed={look.hair.toLowerCase() === tone.value}
                            onClick={() => setLook({ ...look, hair: tone.value })}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="profile-note">The body map uses these colors. A photo sets the skin and hair color from your image.</p>
                  </div>
                  <form className="garmin-form" onSubmit={saveGarmin}>
                    <p className="profile-title garmin-title">Garmin API</p>
                    <label className="profile-field">
                      Garmin API URL
                      <input
                        type="url"
                        value={garminCfg.url}
                        onChange={(event) => setGarminCfg({ ...garminCfg, url: event.target.value })}
                        placeholder="https://baseline-garmin-bridge.your-name.workers.dev"
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </label>
                    <label className="profile-field garmin-token">
                      Bridge password
                      <input
                        type="password"
                        value={garminCfg.token}
                        onChange={(event) => setGarminCfg({ ...garminCfg, token: event.target.value })}
                        placeholder="The BRIDGE_TOKEN you set in the worker"
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </label>
                    <div className="garmin-actions">
                      <button type="submit" className="garmin-sync-btn" disabled={garminBusy}>
                        {garminBusy ? 'Syncing…' : garmin ? 'Sync again' : 'Save and sync'}
                      </button>
                      {garmin && (
                        <button type="button" className="garmin-clear-btn" onClick={clearGarmin}>
                          Clear
                        </button>
                      )}
                    </div>
                    {garminMsg && (
                      <p className="garmin-msg" role="status">
                        {garminMsg}
                      </p>
                    )}
                    {garmin && (
                      <p className="garmin-note">
                        Using Garmin values for HRV, resting heart rate, steps, sleep and readiness where the reply includes them.
                      </p>
                    )}
                    <p className="profile-note garmin-note">
                      Use the Cloudflare Worker in <code>garmin-worker/</code>. Paste its URL and the bridge password you set for it. The worker holds your Garmin key. Do not paste your Garmin key here: this page runs in your browser. The URL and password stay in this browser when you are signed out. When you sign in, they sync with your account.
                    </p>
                  </form>
                  <p className="profile-note">
                    {cloud.user
                      ? 'Your data is saved to your account and synced across devices.'
                      : 'Saved only in this browser. Sign in to use the same data on other devices.'}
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
        {page === 'today' && <Today key={`today-${resetKey}`} garmin={garmin} />}
        {page === 'training' && <Training unit={unit} look={look} />}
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
