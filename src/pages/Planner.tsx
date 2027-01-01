import { useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Leaf, Plus, X } from 'lucide-react';
import { Ring } from '../components/ui';
import { useLocalStorage } from '../hooks';
import { smoothPath, type Point } from '../chartUtils';
import {
  DEFAULT_TASKS,
  KM_PER_MILE,
  RUNS,
  formatDistance,
  formatDuration,
  formatPace,
  monthSummary,
  planPace,
  toISODate,
  type Run,
  type Task,
  type Unit,
} from '../data';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TASK_TONES: Task['tone'][] = ['lime', 'peach', 'gold', 'lilac'];

/* ------------------------------- Mini route ------------------------------ */

const MAP_W = 300;
const MAP_H = 108;
const tx = (x: number) => 12 + x * 3.95;
const ty = (y: number) => 6 + y * 2.62;

const MAP_PARK: [number, number][] = [
  [9, 8],
  [25, 6],
  [35, 12],
  [37, 22],
  [31, 31],
  [18, 33],
  [8, 25],
];
const MAP_RIVER: [number, number][] = [
  [0, 30],
  [14, 27],
  [28, 31],
  [44, 28],
  [58, 31],
  [70, 29],
];
const FALLBACK_ROUTE: [number, number][] = [
  [14, 26],
  [24, 30],
  [36, 26],
  [44, 18],
  [54, 12],
  [62, 18],
  [56, 26],
  [46, 31],
  [34, 33],
  [20, 32],
  [14, 26],
];

function MiniRoute({ run }: { run?: Run }) {
  const points = run?.points ?? FALLBACK_ROUTE;
  const pts = points.map(([x, y]) => [tx(x), ty(y)] as Point);
  const line = smoothPath(pts);
  const start = pts[0];
  const end = pts[pts.length - 1];
  const river = smoothPath(MAP_RIVER.map(([x, y]) => [tx(x), ty(y)] as Point));
  const park = MAP_PARK.map(([x, y]) => `${tx(x).toFixed(1)},${ty(y).toFixed(1)}`).join(' ');

  return (
    <div className="plan-session-map">
      <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="plan-sess-route" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#a9a5bb" />
            <stop offset="55%" stopColor="#c9b8ff" />
            <stop offset="100%" stopColor="#b3adc6" />
          </linearGradient>
        </defs>
        <rect width={MAP_W} height={MAP_H} fill="#17161c" />
        <g stroke="rgba(240, 237, 248,0.06)" strokeWidth="1">
          {[1, 2, 3, 4].map((i) => (
            <line key={`h${i}`} x1="0" x2={MAP_W} y1={i * 22} y2={i * 22} />
          ))}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <line key={`v${i}`} x1={38 + i * 34} x2={38 + i * 34} y1="0" y2={MAP_H} />
          ))}
        </g>
        <polygon points={park} fill="rgba(169, 165, 187,0.1)" stroke="rgba(169, 165, 187,0.18)" strokeWidth="1" />
        <path d={river} fill="none" stroke="rgba(169, 165, 187,0.2)" strokeWidth="5" strokeLinecap="round" />
        <path
          d={line}
          fill="none"
          stroke="url(#plan-sess-route)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ filter: 'drop-shadow(0 0 5px rgba(201, 184, 255,0.55))' }}
        />
        <circle cx={start[0]} cy={start[1]} r="4.2" fill="#17161c" stroke="#c9b8ff" strokeWidth="2.4" />
        <circle cx={end[0]} cy={end[1]} r="3.4" fill="#b3adc6" stroke="#17161c" strokeWidth="1.6" />
      </svg>
      <span className="plan-session-map-tag">{run ? `${run.name} · ${run.date}` : 'Stylised route · demo'}</span>
    </div>
  );
}

/* ----------------------------- Session card ------------------------------ */

function SessionCard({
  entry,
  todayISO,
  overrides,
  setOverrides,
  unit,
}: {
  entry: ReturnType<typeof monthSummary>['entries'][number];
  todayISO: string;
  overrides: Record<string, boolean>;
  setOverrides: Dispatch<SetStateAction<Record<string, boolean>>>;
  unit: Unit;
}) {
  const [tasks, setTasks] = useLocalStorage<Task[]>('baseline.plan.v1', DEFAULT_TASKS);
  const [newTask, setNewTask] = useState('');
  const dateObj = new Date(`${entry.date}T12:00:00`);
  const dayLabel = dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const isToday = entry.date === todayISO;
  const runDateLabel = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const run = entry.kind === 'run' ? RUNS.find((item) => item.date === runDateLabel) : undefined;
  const doneCount = tasks.filter((task) => task.done).length;
  const miles = entry.miles ?? 0;

  const toggleDone = () => setOverrides({ ...overrides, [entry.date]: !entry.done });
  const toggleTask = (id: string) => {
    setTasks(tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)));
  };
  const removeTask = (id: string) => setTasks(tasks.filter((task) => task.id !== id));
  const addTask = (event: FormEvent) => {
    event.preventDefault();
    const title = newTask.trim();
    if (!title) return;
    setTasks([
      ...tasks,
      {
        id: `task-${Date.now()}`,
        title,
        detail: 'Added from planner',
        done: false,
        tone: TASK_TONES[tasks.length % TASK_TONES.length],
      },
    ]);
    setNewTask('');
  };

  const kindLabel = entry.kind === 'run' ? 'Run' : entry.kind === 'strength' ? 'Strength' : 'Rest';
  const badgeClass = entry.kind === 'run' ? 'badge-lime' : entry.kind === 'strength' ? 'badge-lilac' : 'badge-mint';
  const plannedText =
    entry.kind === 'run'
      ? `Planned: ${entry.title.toLowerCase()} · ${formatDistance(miles, unit)}`
      : entry.kind === 'strength'
        ? `Planned: ${entry.title.toLowerCase()}`
        : 'Planned: rest and reset';

  return (
    <section
      className={`card plan-session-card${entry.kind === 'run' ? ' has-map' : ''}`}
      aria-label={`Plan for ${dayLabel}`}
    >
      <div className="card-head">
        <div>
          <div className="card-kicker">
            {isToday ? 'Today' : 'Selected day'}
            <span className="dot-sep" />
            {dayLabel}
          </div>
          <h2 className="plan-session-title">{entry.title}</h2>
        </div>
        <span className={`badge ${badgeClass}`}>{kindLabel}</span>
      </div>

      {entry.kind === 'run' && (
        <div className="plan-session-stats">
          <div className="plan-session-stat">
            <span>Distance</span>
            <b>{formatDistance(miles, unit)}</b>
          </div>
          <div className="plan-session-stat">
            <span>Est. time</span>
            <b>{formatDuration(miles * planPace(entry.title))}</b>
          </div>
          <div className="plan-session-stat">
            <span>Est. pace</span>
            <b>{formatPace(planPace(entry.title), unit)}</b>
          </div>
        </div>
      )}

      {entry.kind === 'strength' && (
        <div className="plan-session-stats is-two">
          <div className="plan-session-stat">
            <span>Session</span>
            <b>45 min</b>
          </div>
          <div className="plan-session-stat">
            <span>Focus</span>
            <b>{entry.title.includes('Leg') ? 'Lower body' : 'Upper body'}</b>
          </div>
        </div>
      )}

      {entry.kind === 'rest' && (
        <div className="plan-session-rest">
          <span className="plan-session-rest-icon">
            <Leaf size={15} />
          </span>
          <span>
            {entry.title === 'Mobility'
              ? 'Easy mobility today. Ten minutes of stretching keeps the legs fresh.'
              : 'Recovery day. Walk, stretch and get to bed on time.'}
          </span>
        </div>
      )}

      {entry.kind === 'run' && <MiniRoute run={run} />}

      <div className="plan-session-todos">
        <div className="plan-session-todos-head">
          <span>To-dos</span>
          <span>
            {doneCount} of {tasks.length} done
          </span>
        </div>
        <ul className="plan-session-todo-list">
          {tasks.map((task) => (
            <li className={`plan-session-todo${task.done ? ' is-done' : ''}`} key={task.id}>
              <button
                type="button"
                className={`plan-sess-check tone-${task.tone}`}
                aria-pressed={task.done}
                aria-label={`${task.done ? 'Mark as not done' : 'Mark as done'}: ${task.title}`}
                onClick={() => toggleTask(task.id)}
              >
                {task.done && <Check size={11} strokeWidth={3} />}
              </button>
              <span className="plan-session-todo-title">{task.title}</span>
              <button
                type="button"
                className="plan-session-todo-remove"
                aria-label={`Remove ${task.title}`}
                onClick={() => removeTask(task.id)}
              >
                <X size={12} />
              </button>
            </li>
          ))}
          {tasks.length === 0 && <li className="plan-session-todo-empty">No to-dos for this day yet.</li>}
        </ul>
        <form className="plan-session-todo-add" onSubmit={addTask}>
          <Plus size={12} aria-hidden="true" />
          <input
            type="text"
            value={newTask}
            onChange={(event) => setNewTask(event.target.value)}
            placeholder="Add a to-do…"
            aria-label="Add a to-do"
            autoComplete="off"
          />
          {newTask.trim() && <button type="submit">Add</button>}
        </form>
      </div>

      <div className="plan-session-foot">
        <span className="plan-session-planned">{plannedText}</span>
        {entry.kind !== 'rest' && (
          <button
            type="button"
            className={`plan-session-done-btn${entry.done ? ' is-done' : ''}`}
            aria-pressed={entry.done}
            onClick={toggleDone}
          >
            <Check size={13} strokeWidth={3} />
            {entry.done ? 'Completed' : 'Mark done'}
          </button>
        )}
      </div>
    </section>
  );
}

/* --------------------------------- Page ---------------------------------- */

type PlannerProps = {
  year: number;
  month: number;
  todayISO: string;
  overrides: Record<string, boolean>;
  setOverrides: Dispatch<SetStateAction<Record<string, boolean>>>;
  onMonthChange: (year: number, month: number) => void;
  unit: Unit;
};

export default function Planner({
  year,
  month,
  todayISO,
  overrides,
  setOverrides,
  onMonthChange,
  unit,
}: PlannerProps) {
  const now = new Date();
  const summary = monthSummary(year, month, overrides, todayISO);
  const monthName = new Date(year, month, 1).toLocaleDateString('en-US', { month: 'long' });
  const todayInView = now.getFullYear() === year && now.getMonth() === month;
  const [selectedDate, setSelectedDate] = useState(todayInView ? todayISO : toISODate(new Date(year, month, 1, 12)));
  const selected = summary.entries.find((entry) => entry.date === selectedDate) ?? summary.entries[0];

  const firstOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((firstOffset + daysInMonth) / 7) * 7;
  const byDate = new Map(summary.entries.map((entry) => [entry.date, entry] as const));
  const cells = Array.from({ length: totalCells }, (_, i) => {
    const date = new Date(year, month, 1 - firstOffset + i, 12);
    const iso = toISODate(date);
    return { date, iso, inMonth: date.getMonth() === month };
  });

  const shiftMonth = (delta: number) => {
    const next = new Date(year, month + delta, 1);
    onMonthChange(next.getFullYear(), next.getMonth());
  };
  const goToday = () => onMonthChange(now.getFullYear(), now.getMonth());

  const conv = (miles: number) => (unit === 'km' ? miles * KM_PER_MILE : miles);
  const distPct = summary.totalMiles > 0 ? Math.round((summary.doneMiles / summary.totalMiles) * 100) : 0;

  return (
    <div className="page planner-grid">
      <section className="card calendar-card" aria-label={`${monthName} ${year} plan calendar`}>
        <div className="cal-head">
          <div>
            <div className="card-kicker">
              <CalendarDays size={12} />
              Training calendar
            </div>
            <h2 className="cal-month" aria-live="polite">
              {monthName} <em>{year}</em>
            </h2>
          </div>
          <div className="cal-nav">
            <button type="button" className="cal-nav-btn" aria-label="Previous month" onClick={() => shiftMonth(-1)}>
              <ChevronLeft size={16} />
            </button>
            {!todayInView && (
              <button type="button" className="cal-today-btn" onClick={goToday}>
                Today
              </button>
            )}
            <button type="button" className="cal-nav-btn" aria-label="Next month" onClick={() => shiftMonth(1)}>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="cal-weekdays" aria-hidden="true">
          {WEEKDAYS.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>

        <div className="cal-grid">
          {cells.map((cell) => {
            if (!cell.inMonth) {
              return (
                <div className="cal-cell is-out" key={cell.iso} aria-hidden="true">
                  <span className="cal-day">{cell.date.getDate()}</span>
                </div>
              );
            }
            const entry = byDate.get(cell.iso);
            const isToday = cell.iso === todayISO;
            const isSelected = cell.iso === selectedDate;
            const done = Boolean(entry?.done && entry.kind !== 'rest');
            const label = cell.date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
            const classes = [
              'cal-cell',
              done ? 'is-done' : '',
              isToday ? 'is-today' : '',
              isSelected ? 'is-selected' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <button
                type="button"
                key={cell.iso}
                className={classes}
                aria-pressed={isSelected}
                aria-label={`${label}${entry ? `: ${entry.title}${done ? ', done' : ''}` : ''}`}
                onClick={() => setSelectedDate(cell.iso)}
              >
                <span className="cal-day">
                  {cell.date.getDate()}
                  {isToday && <span className="cal-today-tag">Today</span>}
                </span>
                {done && (
                  <span className="cal-check" aria-hidden="true">
                    <Check size={10} strokeWidth={3} />
                  </span>
                )}
                {entry && (
                  <span className={`cal-entry kind-${entry.kind} accent-${entry.accent}${done ? ' is-done' : ''}`}>
                    <i className="cal-entry-dot" aria-hidden="true" />
                    <span className="cal-entry-title">{entry.title}</span>
                  </span>
                )}
                {entry?.miles != null && <span className="cal-miles">{formatDistance(entry.miles, unit)}</span>}
              </button>
            );
          })}
        </div>
      </section>

      <div className="stack planner-side">
        <section className="card planner-distance-card" aria-label={`${monthName} distance`}>
          <div>
            <div className="card-kicker">{monthName} distance</div>
            <div className="dist-big">
              <b>{conv(summary.doneMiles).toFixed(1)}</b>
              <span>
                of {conv(summary.totalMiles).toFixed(1)} {unit}
              </span>
            </div>
            <p className="dist-sub">
              {summary.remainingMiles > 0.05
                ? `${formatDistance(summary.remainingMiles, unit)} still planned`
                : 'Every planned mile is in the bank.'}
            </p>
          </div>
          <Ring value={distPct} size={74} stroke={7} from="#c9b8ff" to="#a9a5bb" glow>
            <span className="dist-ring-num">
              {distPct}
              <small>%</small>
            </span>
          </Ring>
        </section>

        <SessionCard
          entry={selected}
          todayISO={todayISO}
          overrides={overrides}
          setOverrides={setOverrides}
          unit={unit}
        />
      </div>
    </div>
  );
}
