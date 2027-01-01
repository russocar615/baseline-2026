import { useId, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { ArrowUp, Check, Footprints, MoonStar, Plus, Sparkles, X } from 'lucide-react';
import {
  CHECK_IN_CHIPS,
  DEFAULT_TASKS,
  EFFECT_BARS,
  HRV_BAND,
  HRV_RANGES,
  SLEEP_TODAY,
  SLEEP_WEEK,
  STEPS,
  VITALS,
  formatHoursMinutes,
  type HrvRange,
  type Task,
  type Vital,
} from '../data';
import type { GarminData } from '../garmin';
import { computeReadiness, defaultReadiness, type ReadinessInfo } from '../highlights';
import { smoothPath, type Point } from '../chartUtils';
import { Ring, Segmented } from '../components/ui';
import { useLocalStorage } from '../hooks';

const TODAY_SHORT = new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

/* --------------------------------- Vitals -------------------------------- */

function vitalsFor(garmin: GarminData | null): Vital[] {
  if (!garmin) return VITALS;
  return VITALS.map((vital) => {
    if (vital.id === 'hrv' && garmin.hrv !== undefined) {
      return {
        ...vital,
        value: String(Math.round(garmin.hrv)),
        pct: Math.max(4, Math.min(96, Math.round((garmin.hrv / 100) * 100))),
        status: garmin.hrv >= HRV_BAND.low ? 'In range' : 'Below typical',
      };
    }
    if (vital.id === 'rhr' && garmin.restingHr !== undefined) {
      return {
        ...vital,
        value: String(Math.round(garmin.restingHr)),
        pct: Math.max(4, Math.min(96, Math.round(((90 - garmin.restingHr) / 60) * 100))),
        status: garmin.restingHr <= 55 ? 'In range' : 'Above usual',
      };
    }
    if (vital.id === 'breathing' && garmin.breathing !== undefined) {
      return { ...vital, value: garmin.breathing.toFixed(1), pct: Math.max(4, Math.min(96, Math.round((garmin.breathing / 22) * 100))) };
    }
    if (vital.id === 'oxygen' && garmin.oxygen !== undefined) {
      return {
        ...vital,
        value: garmin.oxygen.toFixed(1),
        pct: Math.max(4, Math.min(96, Math.round(garmin.oxygen))),
        status: garmin.oxygen >= 95 ? 'In range' : 'Low',
      };
    }
    if (vital.id === 'vo2' && garmin.vo2 !== undefined) {
      return { ...vital, value: garmin.vo2.toFixed(1), pct: Math.max(4, Math.min(96, Math.round((garmin.vo2 / 70) * 100))) };
    }
    return vital;
  });
}

function VitalsCard({ garmin }: { garmin: GarminData | null }) {
  const vitals = vitalsFor(garmin);
  const watch = vitals.filter((vital) => !/in range|above/i.test(vital.status)).length;
  return (
    <section className="card vitals-card" aria-label="Vitals">
      <div className="card-head">
        <h2>Vitals</h2>
        <span className={`badge ${watch === 0 ? 'badge-mint' : 'badge-peach'}`}>
          <span className="badge-dot" />
          {watch === 0 ? 'All in range' : `${watch} to watch`}
        </span>
      </div>
      <div className="vitals-list">
        {vitals.map((vital) => (
          <div className={`vital accent-${vital.accent}`} key={vital.id}>
            <div className="vital-top">
              <span className="vital-label">{vital.label}</span>
              <span className="vital-status">
                <i />
                {vital.status}
              </span>
            </div>
            <div className="vital-value">
              {vital.value}
              <span className="vital-unit">{vital.unit}</span>
            </div>
            <div className="vital-track" aria-hidden="true">
              <div className="vital-fill" style={{ width: `${vital.pct}%` }} />
              <div className="vital-marker" style={{ left: `${vital.pct}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function StepsCard({ garmin }: { garmin: GarminData | null }) {
  const today = garmin?.steps ?? STEPS.today;
  const goal = garmin?.stepsGoal ?? STEPS.goal;
  const week = STEPS.week.map((day) => (day.today ? { ...day, value: today } : day));
  const pct = Math.round((today / Math.max(1, goal)) * 100);
  const max = Math.max(...week.map((d) => d.value));
  return (
    <section className="card steps-card" aria-label="Steps today">
      <div className="steps-top">
        <div>
          <div className="card-kicker">
            <Footprints size={13} />
            Steps today
          </div>
          <div className="steps-number">{today.toLocaleString('en-US')}</div>
          <div className="steps-sub">
            <span className="steps-pct">{pct}%</span> of {goal.toLocaleString('en-US')} goal
          </div>
        </div>
        <Ring value={pct} size={78} stroke={7} from="#48f5c4" to="#1f9e80" glow>
          <span className="steps-ring-num">
            {pct}
            <small>%</small>
          </span>
        </Ring>
      </div>
      <div className="steps-week" aria-hidden="true">
        {week.map((day, i) => (
          <div className="step-day" key={`${day.day}-${i}`}>
            <div className="step-bar-track">
              <div
                className={`step-bar${day.today ? ' is-today' : ''}`}
                style={{ height: `${Math.max(12, (day.value / max) * 100)}%` }}
              />
            </div>
            <span className={day.today ? 'is-today' : ''}>{day.day}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------- Check-in ------------------------------- */

function replyFor(text: string): string {
  const t = text.toLowerCase();
  if (/(sore|ache|pain|legs|tight)/.test(t)) {
    return 'Noted. I eased tomorrow’s intervals and added a 15-minute mobility block.';
  }
  if (/(sleep|slept|tired|exhaust|woke|nap)/.test(t)) {
    return 'Noted. Lights-out stays at 10:45 and tomorrow morning stays easy.';
  }
  if (/(water|hydrat|drank|thirsty)/.test(t)) {
    return 'Logged. Hydration is on track — keep a bottle close today.';
  }
  if (/(stress|anxious|overwhelm|busy|pressure)/.test(t)) {
    return 'Heard. I kept the plan light and added a 10-minute reset tonight.';
  }
  if (/(shoe|shoes|gear)/.test(t)) {
    return 'Added to your list. I’ll nudge you before the weekend long run.';
  }
  return 'Logged. I folded that into today’s plan and will watch your recovery.';
}

function CheckInCard() {
  const [text, setText] = useState('');
  const [feedback, setFeedback] = useState('');
  const [entries, setEntries] = useLocalStorage<string[]>('baseline.checkins.v1', []);
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setFeedback('Add a quick note first — even three words help.');
      inputRef.current?.focus();
      return;
    }
    setEntries([trimmed, ...entries].slice(0, 30));
    setFeedback(replyFor(trimmed));
    setText('');
  };

  const useChip = (chip: string) => {
    setText(chip);
    setFeedback('');
    inputRef.current?.focus();
  };

  return (
    <section className="card checkin-card" aria-label="Daily check-in">
      <div className="checkin-head">
        <div>
          <div className="card-kicker">
            <Sparkles size={13} />
            Daily check-in
            <span className="dot-sep" />
            {TODAY_SHORT}
          </div>
          <h2 className="checkin-question">How’s your day going?</h2>
        </div>
        {entries.length > 0 && (
          <span className="badge badge-lime" title={entries.slice(0, 5).join(' · ')}>
            {entries.length} logged
          </span>
        )}
      </div>
      <form className="checkin-form" onSubmit={submit}>
        <input
          ref={inputRef}
          type="text"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            if (feedback) setFeedback('');
          }}
          placeholder="Type or paste anything — I’ll sort it into your plan."
          aria-label="Daily check-in note"
          autoComplete="off"
        />
        <button type="submit" className="send-btn" aria-label="Save check-in">
          <ArrowUp size={18} strokeWidth={2.4} />
        </button>
      </form>
      {!feedback && (
        <div className="checkin-chips" aria-label="Quick prompts">
          {CHECK_IN_CHIPS.map((chip) => (
            <button type="button" className="chip" key={chip} onClick={() => useChip(chip)}>
              <Plus size={11} strokeWidth={2.4} />
              {chip}
            </button>
          ))}
        </div>
      )}
      <p className="checkin-feedback" aria-live="polite">
        {feedback}
      </p>
    </section>
  );
}

/* ---------------------------------- Plan --------------------------------- */

const TASK_TONES: Task['tone'][] = ['lime', 'peach', 'gold', 'lilac'];

function PlanCard() {
  const [tasks, setTasks] = useLocalStorage<Task[]>('baseline.plan.v1', DEFAULT_TASKS);
  const [newTask, setNewTask] = useState('');
  const doneCount = tasks.filter((task) => task.done).length;
  const pct = tasks.length === 0 ? 0 : Math.round((doneCount / tasks.length) * 100);

  const toggle = (id: string) => {
    setTasks(tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)));
  };

  const remove = (id: string) => {
    setTasks(tasks.filter((task) => task.id !== id));
  };

  const add = (event: FormEvent) => {
    event.preventDefault();
    const title = newTask.trim();
    if (!title) return;
    setTasks([
      ...tasks,
      {
        id: `task-${Date.now()}`,
        title,
        detail: 'Added today',
        done: false,
        tone: TASK_TONES[tasks.length % TASK_TONES.length],
      },
    ]);
    setNewTask('');
  };

  return (
    <section className="card plan-card" aria-label="Today’s plan">
      <div className="card-head">
        <h2>Today’s plan</h2>
        <span className="plan-count">
          {doneCount} of {tasks.length} done
        </span>
      </div>
      <div className="plan-progress" aria-hidden="true">
        <div className="plan-progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <ul className="task-list">
        {tasks.map((task) => (
          <li className={`task${task.done ? ' is-done' : ''}`} key={task.id}>
            <button
              type="button"
              className={`task-check tone-${task.tone}`}
              aria-pressed={task.done}
              aria-label={`${task.done ? 'Mark as not done' : 'Mark as done'}: ${task.title}`}
              onClick={() => toggle(task.id)}
            >
              {task.done && <Check size={13} strokeWidth={3} />}
            </button>
            <div className="task-copy">
              <span className="task-title">{task.title}</span>
              <span className="task-detail">{task.detail}</span>
            </div>
            <button
              type="button"
              className="task-remove"
              aria-label={`Remove ${task.title}`}
              onClick={() => remove(task.id)}
            >
              <X size={13} />
            </button>
          </li>
        ))}
        {tasks.length === 0 && <li className="task-empty">Nothing on the list yet. Add one small thing.</li>}
      </ul>
      <form className="task-add" onSubmit={add}>
        <Plus size={14} aria-hidden="true" />
        <input
          type="text"
          value={newTask}
          onChange={(event) => setNewTask(event.target.value)}
          placeholder="Add a task…"
          aria-label="Add a new task"
          autoComplete="off"
        />
        {newTask.trim() && (
          <button type="submit" className="task-add-btn">
            Add
          </button>
        )}
      </form>
    </section>
  );
}

/* ------------------------------ Effect chart ----------------------------- */

function EffectCard() {
  const maxValue = 0.9;
  return (
    <section className="card effect-card" aria-label="Effect on recovery">
      <div className="card-head">
        <h2>Effect on recovery</h2>
        <span className="soft-pill">14 days</span>
      </div>
      <div
        className="effect-chart"
        role="img"
        aria-label="Fourteen day bar chart. Most days show a positive effect on recovery. The strongest day is today, up about 8 percent."
      >
        <div className="effect-baseline" aria-hidden="true" />
        {EFFECT_BARS.map((bar, i) => {
          const positive = bar.value >= 0;
          const height = (Math.abs(bar.value) / maxValue) * 46;
          const isLast = i === EFFECT_BARS.length - 1;
          return (
            <div
              className="effect-col"
              key={`${bar.day}-${i}`}
              title={`${bar.day}: ${positive ? '+' : '−'}${Math.round(Math.abs(bar.value) * 10)}% recovery`}
            >
              <div
                className={`effect-bar ${positive ? 'is-pos' : 'is-neg'}${isLast ? ' is-last' : ''}`}
                style={positive ? { bottom: '50%', height: `${height}%` } : { top: '50%', height: `${height}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="effect-days" aria-hidden="true">
        {EFFECT_BARS.map((bar, i) => (
          <span className={i === EFFECT_BARS.length - 1 ? 'is-today' : ''} key={`${bar.day}-${i}`}>
            {bar.day}
          </span>
        ))}
      </div>
      <p className="insight-line">
        <span className="insight-dot" />
        Long sleep + easy miles lift recovery by about 8%.
      </p>
    </section>
  );
}

/* --------------------------------- HRV ----------------------------------- */

const HRV_W = 600;
const HRV_H = 140;
const HRV_PT = 12;
const HRV_PB = 10;
const HRV_PX = 8;
const HRV_MIN = 50;
const HRV_MAX = 96;

function HrvCard({ garmin }: { garmin: GarminData | null }) {
  const [range, setRange] = useState<HrvRange>('1M');
  const [hover, setHover] = useState<number | null>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const series = HRV_RANGES[range];
  const labels = series.labels;
  const values =
    garmin?.hrv !== undefined
      ? [...series.values.slice(0, -1), Math.round(garmin.hrv * 10) / 10]
      : series.values;
  const n = values.length;

  const yFor = (value: number) =>
    HRV_PT + (1 - (value - HRV_MIN) / (HRV_MAX - HRV_MIN)) * (HRV_H - HRV_PT - HRV_PB);
  const xs = values.map((_, i) => HRV_PX + (i / (n - 1)) * (HRV_W - HRV_PX * 2));
  const ys = values.map(yFor);
  const points: Point[] = xs.map((x, i) => [x, ys[i]]);
  const line = smoothPath(points);
  const area = `${line} L ${xs[n - 1].toFixed(2)} ${HRV_H - HRV_PB} L ${xs[0].toFixed(2)} ${HRV_H - HRV_PB} Z`;
  const bandTop = yFor(HRV_BAND.high);
  const bandBottom = yFor(HRV_BAND.low);
  const latest = values[n - 1];
  const average = values.reduce((sum, v) => sum + v, 0) / n;

  const xPct = (i: number) => (xs[i] / HRV_W) * 100;
  const yPct = (i: number) => (ys[i] / HRV_H) * 100;

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    const index = Math.round(Math.min(1, Math.max(0, ratio)) * (n - 1));
    setHover(index);
  };

  const activeIndex = hover ?? n - 1;

  return (
    <section className="card hrv-card" aria-label="Heart rate variability trend">
      <div className="hrv-head">
        <div>
          <div className="card-kicker">Heart rate variability</div>
          <div className="hrv-value">
            <span className="hrv-number">{latest}</span>
            <small>ms</small>
            <span className={`badge ${latest >= HRV_BAND.low ? 'badge-lime' : 'badge-peach'}`}>
              {latest >= HRV_BAND.low ? 'Optimal' : 'Below typical'}
            </span>
            <span className="hrv-typical">Typical {HRV_BAND.low}–{HRV_BAND.high} ms</span>
          </div>
        </div>
        <div className="hrv-controls">
          <Segmented
            options={[
              { value: '1M', label: '1M' },
              { value: '3M', label: '3M' },
              { value: '6M', label: '6M' },
              { value: '1Y', label: '1Y' },
            ]}
            value={range}
            onChange={(next) => {
              setRange(next);
              setHover(null);
            }}
            label="HRV time range"
            small
          />
        </div>
      </div>

      <div
        className="hrv-chart"
        onPointerMove={handleMove}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label={`HRV over ${range}: latest ${latest} ms, average ${average.toFixed(1)} ms.`}
      >
        <svg viewBox={`0 0 ${HRV_W} ${HRV_H}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={`hrv-area-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#48f5c4" stopOpacity="0.26" />
              <stop offset="70%" stopColor="#48f5c4" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#48f5c4" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`hrv-line-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#1f9e80" />
              <stop offset="55%" stopColor="#48f5c4" />
              <stop offset="100%" stopColor="#48f5c4" />
            </linearGradient>
          </defs>
          {[60, 75, 90].map((tick) => (
            <line
              key={tick}
              x1={HRV_PX}
              x2={HRV_W - HRV_PX}
              y1={yFor(tick)}
              y2={yFor(tick)}
              stroke="rgba(36, 36, 34,0.07)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <rect
            x={HRV_PX}
            y={bandTop}
            width={HRV_W - HRV_PX * 2}
            height={bandBottom - bandTop}
            fill="rgba(72, 245, 196,0.055)"
          />
          <path d={area} fill={`url(#hrv-area-${uid})`} />
          <path
            d={line}
            fill="none"
            stroke={`url(#hrv-line-${uid})`}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <span className="chart-dot is-last" style={{ left: `${xPct(n - 1)}%`, top: `${yPct(n - 1)}%` }} aria-hidden="true" />
        {hover !== null && hover !== n - 1 && (
          <>
            <span className="chart-cross" style={{ left: `${xPct(hover)}%` }} aria-hidden="true" />
            <span className="chart-dot" style={{ left: `${xPct(hover)}%`, top: `${yPct(hover)}%` }} aria-hidden="true" />
          </>
        )}
        {hover !== null && (
          <div
            className="chart-tip"
            style={{ left: `${Math.min(88, Math.max(12, xPct(hover)))}%`, top: `${Math.min(70, Math.max(4, yPct(hover)))}%` }}
          >
            <b>{values[activeIndex].toFixed(1)} ms</b>
            <span>{activeIndex === n - 1 ? 'Today' : `${n - 1 - activeIndex} reading${n - 1 - activeIndex === 1 ? '' : 's'} ago`}</span>
          </div>
        )}
      </div>

      <div className="chart-axis">
        {labels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------- Readiness ------------------------------- */

function ReadinessCard({ info, synced }: { info: ReadinessInfo; synced: boolean }) {
  const pillars = [
    { label: 'HRV', value: info.hrv, accent: 'lime' },
    { label: 'Sleep', value: info.sleepPct, accent: 'lilac' },
    { label: 'Deep', value: info.deepPct, accent: 'gold' },
    { label: 'Steps', value: info.stepsPct, accent: 'mint' },
  ];
  return (
    <section className="card readiness-card" aria-label="Readiness">
      <div className="card-head">
        <h2>Readiness</h2>
        <span className="soft-pill">{synced ? 'Garmin · today' : 'Today'}</span>
      </div>
      <div className="readiness-main">
        <Ring value={info.score} size={156} stroke={11} from="#48f5c4" to="#1f9e80" track="rgba(36, 36, 36,0.10)" glow>
          <span className="readiness-score">{info.score}</span>
          <span className="readiness-of">of 100</span>
        </Ring>
        <div className="readiness-copy">
          <div className="card-kicker">Your signal</div>
          <div className="readiness-status">{info.label}</div>
          <p>{info.copy}</p>
        </div>
      </div>
      <div className="pillars">
        {pillars.map((pillar) => (
          <div className={`pillar accent-${pillar.accent}`} key={pillar.label}>
            <span className="pillar-value">{pillar.value}</span>
            <span className="pillar-label">{pillar.label}</span>
            <div className="pillar-track" aria-hidden="true">
              <div className="pillar-fill" style={{ width: `${Math.min(100, pillar.value)}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* --------------------------------- Sleep --------------------------------- */

const SLEEP_MAX = 510; // 8.5 hours

function SleepCard({ garmin }: { garmin: GarminData | null }) {
  const deep = garmin?.deepMinutes ?? SLEEP_TODAY.deep;
  const rem = garmin?.remMinutes ?? SLEEP_TODAY.rem;
  const total = garmin?.sleepMinutes ?? deep + rem + SLEEP_TODAY.light;
  const light = Math.max(0, total - deep - rem);
  const todayMinutes = total;
  const pct = Math.round((total / 480) * 100);
  const weekTotals = SLEEP_WEEK.map((night) => night.deep + night.rem + night.light);
  const average = weekTotals.reduce((sum, v) => sum + v, 0) / weekTotals.length;
  const diff = Math.round(total - average);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return (
    <section className="card sleep-card" aria-label="Sleep">
      <div className="card-head">
        <div className="heading-with-icon">
          <span className="icon-chip accent-lilac">
            <MoonStar size={14} />
          </span>
          <h2>Sleep</h2>
        </div>
        <span className={`badge ${pct >= 90 ? 'badge-lilac' : 'badge-peach'}`}>{pct}% of need</span>
      </div>
      <div className="sleep-main">
        <div className="sleep-big">
          {h}<span>h</span> {String(m).padStart(2, '0')}<span>m</span>
        </div>
        <p className="sleep-sub">
          {diff === 0 ? 'Right on your 7-day average.' : `${Math.abs(diff)} min ${diff > 0 ? 'more' : 'less'} than your 7-day average.`}
        </p>
      </div>
      <div className="sleep-chart">
        <div className="sleep-goal" style={{ bottom: `${(480 / SLEEP_MAX) * 100}%` }} aria-hidden="true">
          <span>8h goal</span>
        </div>
        {SLEEP_WEEK.map((night, i) => {
          const total = night.deep + night.rem + night.light;
          return (
            <div className={`sleep-col${night.today ? ' is-today' : ''}`} key={`${night.day}-${i}`}>
              <div
                className="sleep-stack"
                style={{ height: `${(total / SLEEP_MAX) * 100}%` }}
                title={`${formatHoursMinutes(total)} total`}
              >
                <span className="sleep-seg is-light" style={{ height: `${(night.light / total) * 100}%` }} />
                <span className="sleep-seg is-deep" style={{ height: `${(night.deep / total) * 100}%` }} />
                <span className="sleep-seg is-rem" style={{ height: `${(night.rem / total) * 100}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="sleep-days" aria-hidden="true">
        {SLEEP_WEEK.map((night, i) => (
          <span className={night.today ? 'is-today' : ''} key={`${night.day}-${i}`}>
            {night.day}
          </span>
        ))}
      </div>
      <div className="sleep-legend">
        <span className="legend-item">
          <i className="legend-swatch is-deep" />
          Deep <b>{formatHoursMinutes(deep)}</b>
        </span>
        <span className="legend-item">
          <i className="legend-swatch is-rem" />
          REM <b>{formatHoursMinutes(rem)}</b>
        </span>
        <span className="legend-item">
          <i className="legend-swatch is-light" />
          Light <b>{formatHoursMinutes(light)}</b>
        </span>
      </div>
      <span className="sr-only">Total sleep today: {formatHoursMinutes(todayMinutes)}.</span>
    </section>
  );
}

/* --------------------------------- Page ---------------------------------- */

export default function Today({ garmin }: { garmin?: GarminData | null }) {
  const data = garmin ?? null;
  const base = defaultReadiness();
  const sleepTotal = data?.sleepMinutes ?? SLEEP_TODAY.deep + SLEEP_TODAY.rem + SLEEP_TODAY.light;
  const deep = data?.deepMinutes ?? SLEEP_TODAY.deep;
  const computed = computeReadiness({
    hrv: data?.hrv ?? 77,
    sleepMinutes: sleepTotal,
    deepMinutes: deep,
    steps: data?.steps ?? STEPS.today,
    stepsGoal: data?.stepsGoal ?? STEPS.goal,
  });
  const readinessScore = data?.readiness !== undefined ? Math.round(data.readiness) : computed.score;
  const readiness: ReadinessInfo =
    data?.readiness !== undefined
      ? {
          ...computed,
          score: readinessScore,
          label:
            readinessScore >= 85
              ? 'Primed to push'
              : readinessScore >= 70
                ? 'Ready to train'
                : readinessScore >= 50
                  ? 'Keep it steady'
                  : 'Rest and reset',
          copy:
            readinessScore >= 85
              ? 'HRV and sleep are strong. A harder session fits today.'
              : readinessScore >= 70
                ? 'A solid base today. Train well and keep the easy miles easy.'
                : readinessScore >= 50
                  ? 'Some signals are low today. Keep the effort light.'
                  : 'Recovery is low. Pick rest or easy movement today.',
        }
      : data
        ? computed
        : base;
  return (
    <div className="page today-grid">
      <div className="stack col-left">
        <VitalsCard garmin={data} />
        <StepsCard garmin={data} />
      </div>
      <div className="stack col-center">
        <CheckInCard />
        <div className="center-mid">
          <PlanCard />
          <EffectCard />
        </div>
        <HrvCard garmin={data} />
      </div>
      <div className="stack col-right">
        <ReadinessCard info={readiness} synced={Boolean(data)} />
        <SleepCard garmin={data} />
      </div>
    </div>
  );
}
