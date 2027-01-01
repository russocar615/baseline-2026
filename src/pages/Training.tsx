import { useId, useState } from 'react';
import { Dumbbell, Footprints } from 'lucide-react';
import BodyMap from '../components/BodyMap';
import type { BodyLook } from '../bodyLook';
import { Donut, Ring, Segmented } from '../components/ui';
import { smoothPath, type Point } from '../chartUtils';
import {
  EFFORT_MIX,
  FITNESS_SERIES,
  LOAD_CHECK,
  MUSCLE_LOAD,
  MUSCLE_RECOVERY,
  SESSIONS,
  TRAINING_LOAD,
  formatDistance,
  formatMinutes,
  type MuscleKey,
  type Unit,
} from '../data';
import { fitnessChangePct, loadCheckAverage } from '../highlights';

const MUSCLE_LABELS: Record<MuscleKey, string> = {
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  glutes: 'Glutes',
  calves: 'Calves',
  core: 'Core',
  upper: 'Upper body',
};

/* ------------------------------ Muscle card ------------------------------ */

function MuscleCard({ look }: { look: BodyLook }) {
  const [period, setPeriod] = useState<'7d' | '28d'>('7d');
  const [view, setView] = useState<'front' | 'back'>('front');
  const loads = MUSCLE_LOAD[period];
  const topKey = (Object.keys(loads) as MuscleKey[]).reduce((best, key) => (loads[key] > loads[best] ? key : best));
  const periodLabel = period === '7d' ? 'last 7 days' : 'last 28 days';

  return (
    <section className="card muscle-card" aria-label="Muscle activity">
      <div className="card-head">
        <div>
          <h2>Muscle activity</h2>
          <span className="card-sub">Load by muscle group</span>
        </div>
        <Segmented
          options={[
            { value: '7d', label: '7 days' },
            { value: '28d', label: '28 days' },
          ]}
          value={period}
          onChange={setPeriod}
          label="Muscle activity time range"
          small
        />
      </div>

      <div className="muscle-stage">
        <div className="body-view-toggle">
          <Segmented
            options={[
              { value: 'front', label: 'Front' },
              { value: 'back', label: 'Back' },
            ]}
            value={view}
            onChange={setView}
            label="Body view"
            small
          />
        </div>
        <div className="body-wrap" key={`${view}-${period}`}>
          <BodyMap loads={loads} view={view} periodLabel={periodLabel} look={look} />
        </div>
        <div className="body-caption">
          <span className="body-caption-dot" />
          {view === 'front' ? 'Quads and core drive your runs.' : 'Glutes and hamstrings power the push-off.'}
        </div>
      </div>

      <div className="muscle-foot">
        <div className="heat-legend" aria-label="Colour scale: less load to more load">
          <span>Less</span>
          <div className="heat-bar" />
          <span>More</span>
        </div>
        <p>
          <b>{MUSCLE_LABELS[topKey]}</b>{' '}
          {period === '7d' ? 'carried the heaviest load this week.' : 'led a steady four-week block.'}{' '}
          <span>Estimated from logged workouts.</span>
        </p>
      </div>
    </section>
  );
}

/* ----------------------------- Recovered card ---------------------------- */

function recoveryColors(value: number): { from: string; to: string; label: string } {
  if (value >= 67) return { from: '#48f5c4', to: '#1f9e80', label: 'Fresh' };
  if (value >= 45) return { from: '#242424', to: '#5b5952', label: 'Building' };
  return { from: '#9a968c', to: '#6b6860', label: 'Needs rest' };
}

function RecoveredCard() {
  return (
    <section className="card recovered-card" aria-label="Recovered right now">
      <div className="card-head">
        <h2>Recovered right now</h2>
        <span className="soft-pill">Per muscle group</span>
      </div>
      <div className="recovery-grid">
        {MUSCLE_RECOVERY.map((muscle) => {
          const colors = recoveryColors(muscle.value);
          return (
            <div className="recovery-item" key={muscle.key} title={`${muscle.label}: ${muscle.value}% recovered`}>
              <Ring value={muscle.value} size={58} stroke={6} from={colors.from} to={colors.to} track="rgba(36, 36, 34,0.07)">
                <span className="recovery-num">{muscle.value}</span>
              </Ring>
              <span className="recovery-label">{muscle.label}</span>
            </div>
          );
        })}
      </div>
      <div className="recovery-legend">
        <span>
          <i style={{ background: '#9a968c' }} /> Needs rest
        </span>
        <span>
          <i style={{ background: '#242424' }} /> Building
        </span>
        <span>
          <i style={{ background: '#48f5c4' }} /> Fresh
        </span>
      </div>
    </section>
  );
}

/* ------------------------------- Load check ------------------------------ */

function WeeklyLoadCard() {
  const max = 1.6;
  const avg = loadCheckAverage(LOAD_CHECK);
  const recent = loadCheckAverage(LOAD_CHECK.slice(-7));
  const earlier = loadCheckAverage(LOAD_CHECK.slice(0, 7));
  const multiple = recent / Math.max(0.01, earlier);
  const label = multiple > 1.25 ? 'Steady build' : multiple >= 1 ? 'On track' : 'Easing off';
  const foot =
    multiple > 1.25
      ? 'Higher than usual, still in a safe range. Keep the next two days easy.'
      : multiple >= 1
        ? 'In line with your usual week. Keep the easy days easy.'
        : 'Below your usual week. A good time to add a little volume.';
  return (
    <section className="card load-check-card" aria-label="Weekly load check">
      <div className="card-head">
        <h2>Load check</h2>
        <span className="badge badge-lime">{label}</span>
      </div>
      <div className="load-big">
        <span className="load-number">{multiple.toFixed(1)}×</span>
        <span className="load-caption">your usual week</span>
      </div>
      <div
        className="load-chart"
        role="img"
        aria-label="Training load over the last 14 days is trending above your usual week."
      >
        <div className="load-avg" style={{ bottom: `${(avg / max) * 100}%` }} aria-hidden="true">
          <span>usual week</span>
        </div>
        <div className="load-bars" aria-hidden="true">
          {LOAD_CHECK.map((value, i) => (
            <div className="load-col" key={i}>
              <div
                className={`load-bar${i >= LOAD_CHECK.length - 7 ? ' is-recent' : ''}${
                  i === LOAD_CHECK.length - 1 ? ' is-last' : ''
                }`}
                style={{ height: `${(value / max) * 100}%` }}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="load-axis" aria-hidden="true">
        <span>2 wks ago</span>
        <span>Last week</span>
        <span>Now</span>
      </div>
      <p className="load-foot">{foot}</p>
    </section>
  );
}

/* ----------------------------- Recent sessions --------------------------- */

function RecentSessionsCard({ unit }: { unit: Unit }) {
  return (
    <section className="card sessions-card" aria-label="Recent sessions">
      <div className="card-head">
        <h2>Recent sessions</h2>
        <span className="soft-pill">7 days</span>
      </div>
      <ul className="session-list">
        {SESSIONS.map((session) => (
          <li className="session-row" key={session.title}>
            <span className={`session-icon accent-${session.accent}`}>
              {session.kind === 'run' ? <Footprints size={15} /> : <Dumbbell size={15} />}
            </span>
            <div className="session-copy">
              <span className="session-title">{session.title}</span>
              <span className="session-meta">
                {session.day}, {session.date} · {session.time}
              </span>
            </div>
            <span className="session-value">
              {session.kind === 'run' && session.miles ? formatDistance(session.miles, unit) : formatMinutes(session.duration)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------ Fitness card ----------------------------- */

const FIT_W = 420;
const FIT_H = 190;
const FIT_PT = 12;
const FIT_PB = 8;
const FIT_PX = 6;
const FIT_MIN = 30;
const FIT_MAX = 90;

function FitnessCard() {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const { fitness, fatigue, labels } = FITNESS_SERIES;
  const n = fitness.length;
  const xFor = (i: number) => FIT_PX + (i / (n - 1)) * (FIT_W - FIT_PX * 2);
  const yFor = (value: number) => FIT_PT + (1 - (value - FIT_MIN) / (FIT_MAX - FIT_MIN)) * (FIT_H - FIT_PT - FIT_PB);

  const fitPoints: Point[] = fitness.map((v, i) => [xFor(i), yFor(v)]);
  const fatPoints: Point[] = fatigue.map((v, i) => [xFor(i), yFor(v)]);
  const fitLine = smoothPath(fitPoints);
  const fatLine = smoothPath(fatPoints);
  const fitArea = `${fitLine} L ${xFor(n - 1)} ${FIT_H - FIT_PB} L ${xFor(0)} ${FIT_H - FIT_PB} Z`;
  const latestFitness = fitness[n - 1];
  const latestFatigue = fatigue[n - 1];
  const change = fitnessChangePct();
  const fatigueFalling = latestFatigue < fatigue[n - 2];
  const trendText = fatigueFalling ? 'falling' : 'rising';
  const insight = fatigueFalling
    ? 'Fitness is climbing faster than fatigue — a good window for one more hard session.'
    : 'Fatigue is rising while fitness holds. Keep the next session easy.';

  return (
    <section className="card fitness-card" aria-label="Fitness and fatigue trend">
      <div className="card-head">
        <h2>Fitness &amp; fatigue</h2>
        <span className={`badge ${change >= 0 ? 'badge-lime' : 'badge-peach'}`}>
          {change >= 0 ? '+' : ''}{change}% this month
        </span>
      </div>
      <div className="fitness-stats">
        <span className="fit-stat">
          <i className="legend-swatch is-fitness" />
          Fitness <b>{latestFitness}</b>
          <small>{change >= 0 ? 'rising' : 'easing'}</small>
        </span>
        <span className="fit-stat">
          <i className="legend-swatch is-fatigue" />
          Fatigue <b>{latestFatigue}</b>
          <small>{trendText}</small>
        </span>
      </div>
      <div
        className="fitness-chart"
        role="img"
        aria-label="Line chart from September to December. Fitness rises from 48 to 76. Fatigue peaks in late December, then falls to 51."
      >
        <svg viewBox={`0 0 ${FIT_W} ${FIT_H}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={`fit-area-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#48f5c4" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#48f5c4" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`fit-line-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#1f9e80" />
              <stop offset="100%" stopColor="#48f5c4" />
            </linearGradient>
          </defs>
          {[40, 55, 70, 85].map((tick) => (
            <line
              key={tick}
              x1={FIT_PX}
              x2={FIT_W - FIT_PX}
              y1={yFor(tick)}
              y2={yFor(tick)}
              stroke="rgba(36, 36, 34,0.07)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <path d={fitArea} fill={`url(#fit-area-${uid})`} />
          <path
            d={fatLine}
            fill="none"
            stroke="#242424"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={fitLine}
            fill="none"
            stroke={`url(#fit-line-${uid})`}
            strokeWidth="2.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span
          className="chart-dot is-fatigue"
          style={{ left: `${(xFor(n - 1) / FIT_W) * 100}%`, top: `${(yFor(latestFatigue) / FIT_H) * 100}%` }}
          aria-hidden="true"
        />
        <span
          className="chart-dot is-last"
          style={{ left: `${(xFor(n - 1) / FIT_W) * 100}%`, top: `${(yFor(latestFitness) / FIT_H) * 100}%` }}
          aria-hidden="true"
        />
      </div>
      <div className="chart-axis">
        {labels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <p className="insight-line">
        <span className="insight-dot" />
        {insight}
      </p>
    </section>
  );
}

/* --------------------------- Load + effort card -------------------------- */

function LoadEffortCard() {
  const recent = TRAINING_LOAD.slice(-7).reduce((sum, v) => sum + v, 0) / 7;
  const earlier = TRAINING_LOAD.slice(0, 7).reduce((sum, v) => sum + v, 0) / 7;
  const ramp = recent / Math.max(0.01, earlier);
  return (
    <section className="card duo-card" aria-label="Training load and effort mix">
      <div className="duo-half">
        <div className="card-kicker">Training load</div>
        <div className="ramp-row">
          <span className="ramp-number">{ramp.toFixed(2)}</span>
          <span className={`badge ${ramp <= 1.3 ? 'badge-lime' : 'badge-peach'}`}>{ramp <= 1.3 ? 'Healthy' : 'High'}</span>
        </div>
        <div className="ramp-sub">Ramp rate · {ramp >= 1.05 ? 'build phase' : 'steady phase'}</div>
        <div className="ramp-chart" aria-hidden="true">
          {TRAINING_LOAD.map((value, i) => (
            <div className="ramp-col" key={i}>
              <div
                className={`ramp-bar${i >= TRAINING_LOAD.length - 4 ? ' is-recent' : ''}${
                  i === TRAINING_LOAD.length - 1 ? ' is-last' : ''
                }`}
                style={{ height: `${(value / 1.35) * 100}%` }}
              />
            </div>
          ))}
        </div>
        <p className="ramp-foot">4-week block · {ramp <= 1.3 ? 'no red flags' : 'watch the next session'}</p>
      </div>

      <div className="duo-divider" aria-hidden="true" />

      <div className="duo-half">
        <div className="card-kicker">Effort mix</div>
        <div className="effort-body">
          <Donut segments={EFFORT_MIX} size={94} stroke={13} gap={4}>
            <span className="donut-value">17h</span>
            <span className="donut-sub">this month</span>
          </Donut>
          <div className="effort-legend">
            {EFFORT_MIX.map((item) => (
              <span className="effort-row" key={item.label}>
                <span className="effort-name">
                  <i style={{ background: item.color }} />
                  {item.label}
                </span>
                <b>{item.value}%</b>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------- Page ---------------------------------- */

export default function Training({ unit, look }: { unit: Unit; look: BodyLook }) {
  return (
    <div className="page training-grid">
      <div className="stack col-left">
        <MuscleCard look={look} />
      </div>
      <div className="stack col-center">
        <RecoveredCard />
        <div className="training-bottom">
          <WeeklyLoadCard />
          <RecentSessionsCard unit={unit} />
        </div>
      </div>
      <div className="stack col-right">
        <FitnessCard />
        <LoadEffortCard />
      </div>
    </div>
  );
}
