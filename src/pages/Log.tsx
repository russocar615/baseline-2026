import { Coffee, Droplet, Drumstick, Minus, MoonStar, Plus, RotateCcw, ThermometerSun, Zap } from 'lucide-react';
import { Ring } from '../components/ui';
import { smoothPath, type Point } from '../chartUtils';
import { useLocalStorage } from '../hooks';
import {
  BEDTIME_HOUR,
  CAFFEINE_GOAL,
  DEFAULT_FOOD_DAY,
  DEFAULT_LOG,
  PROTEIN_GOAL,
  WATER_GOAL,
  caffeineAtBedtime,
  caffeineLevelAt,
  caffeineTotal,
  dailyGoalsDone,
  dayTotals,
  type DailyLog,
  type Drink,
  type FoodDay,
} from '../data';

/* ------------------------------ Illustrations ----------------------------- */

function WaterGlass({ pct }: { pct: number }) {
  const fill = Math.max(0, Math.min(1, pct));
  const surface = 86 - fill * 74;
  const glass = 'M11 8 H53 L47.5 82 Q47 87 42 87 H22 Q17 87 16.5 82 Z';
  return (
    <svg viewBox="0 0 64 92" aria-hidden="true">
      <defs>
        <clipPath id="water-glass-clip">
          <path d={glass} />
        </clipPath>
        <linearGradient id="water-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8DF9DD" />
          <stop offset="100%" stopColor="#8A877D" />
        </linearGradient>
      </defs>
      <path d={glass} fill="rgba(36, 36, 34, 0.035)" stroke="rgba(36, 36, 34, 0.32)" strokeWidth="2" strokeLinejoin="round" />
      {fill > 0.01 && (
        <g clipPath="url(#water-glass-clip)">
          <rect x="6" y={surface} width="52" height={Math.max(0, 90 - surface)} fill="url(#water-fill)" />
          <ellipse cx="32" cy={surface} rx="19" ry="2.6" fill="rgba(236, 232, 248, 0.55)" />
          <circle cx="24" cy={surface + 14} r="1.6" fill="rgba(255,255,255,0.45)" />
          <circle cx="38" cy={surface + 24} r="1.2" fill="rgba(255,255,255,0.35)" />
          <circle cx="30" cy={surface + 34} r="1.4" fill="rgba(255,255,255,0.3)" />
        </g>
      )}
      <path d="M17 15 L20 74" stroke="rgba(255,255,255,0.22)" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function ProteinShaker({ pct }: { pct: number }) {
  const fill = Math.max(0, Math.min(1, pct));
  const surface = 84 - fill * 60;
  const cup = 'M15 24 H49 L46.5 82 Q46 87 41 87 H23 Q18 87 17.5 82 Z';
  return (
    <svg viewBox="0 0 64 92" aria-hidden="true">
      <defs>
        <clipPath id="shaker-clip">
          <path d={cup} />
        </clipPath>
        <linearGradient id="shaker-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8DF9DD" />
          <stop offset="100%" stopColor="#1F9E80" />
        </linearGradient>
      </defs>
      <path d={cup} fill="rgba(36, 36, 34, 0.035)" stroke="rgba(36, 36, 34, 0.32)" strokeWidth="2" strokeLinejoin="round" />
      {fill > 0.01 && (
        <g clipPath="url(#shaker-clip)">
          <rect x="10" y={surface} width="44" height={Math.max(0, 92 - surface)} fill="url(#shaker-fill)" />
          <ellipse cx="32" cy={surface} rx="16" ry="2.4" fill="rgba(36, 36, 34, 0.55)" />
        </g>
      )}
      <rect x="12" y="9" width="40" height="11" rx="5" fill="#48F5C4" />
      <rect x="26" y="3" width="12" height="8" rx="4" fill="#F5F1E8" />
      <path d="M17 18 H47" stroke="rgba(10,19,16,0.35)" strokeWidth="2" strokeLinecap="round" />
      <path d="M20 30 L22 74" stroke="rgba(255,255,255,0.2)" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------ Caffeine chart ---------------------------- */

const CAF_W = 600;
const CAF_H = 100;
const CAF_START = 5;
const CAF_END = 24;
const CAF_STEPS = 76;

function CaffeineChart({ drinks }: { drinks: Drink[] }) {
  const now = new Date();
  const nowHour = Math.min(CAF_END, Math.max(CAF_START, now.getHours() + now.getMinutes() / 60));
  const times = Array.from({ length: CAF_STEPS + 1 }, (_, i) => CAF_START + ((CAF_END - CAF_START) * i) / CAF_STEPS);
  const levels = times.map((t) => caffeineLevelAt(drinks, t));
  const maxY = Math.max(CAFFEINE_GOAL, ...levels) * 1.08;

  const xPx = (t: number) => 6 + ((t - CAF_START) / (CAF_END - CAF_START)) * (CAF_W - 12);
  const yPx = (v: number) => 6 + (1 - v / maxY) * (CAF_H - 14);
  const pts: Point[] = times.map((t, i) => [xPx(t), yPx(levels[i])]);
  const line = smoothPath(pts);
  const area = `${line} L ${xPx(CAF_END).toFixed(2)} ${CAF_H} L ${xPx(CAF_START).toFixed(2)} ${CAF_H} Z`;

  const bedLevel = caffeineAtBedtime(drinks);
  const bedX = (xPx(BEDTIME_HOUR) / CAF_W) * 100;
  const bedY = (yPx(bedLevel) / CAF_H) * 100;
  const nowX = (xPx(nowHour) / CAF_W) * 100;
  const showNow = Math.abs(nowHour - BEDTIME_HOUR) > 2.5;

  return (
    <div
      className="caf-chart"
      role="img"
      aria-label={`Caffeine curve for today. About ${Math.round(bedLevel)} milligrams are left at bedtime.`}
    >
      <svg viewBox={`0 0 ${CAF_W} ${CAF_H}`} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="caf-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#242424" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#242424" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="caf-line" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1F9E80" />
            <stop offset="55%" stopColor="#242424" />
            <stop offset="100%" stopColor="#48F5C4" />
          </linearGradient>
        </defs>
        <line
          x1="6"
          x2={CAF_W - 6}
          y1={yPx(maxY * 0.5)}
          y2={yPx(maxY * 0.5)}
          stroke="rgba(36, 36, 34, 0.07)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <line
          x1="6"
          x2={CAF_W - 6}
          y1={yPx(0)}
          y2={yPx(0)}
          stroke="rgba(36, 36, 34, 0.09)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <path d={area} fill="url(#caf-area)" />
        <path
          d={line}
          fill="none"
          stroke="url(#caf-line)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <line
          x1={xPx(BEDTIME_HOUR)}
          x2={xPx(BEDTIME_HOUR)}
          y1="4"
          y2={CAF_H}
          stroke="rgba(72, 245, 196, 0.5)"
          strokeWidth="1.2"
          strokeDasharray="4 4"
          vectorEffect="non-scaling-stroke"
        />
        {showNow && (
          <line
            x1={xPx(nowHour)}
            x2={xPx(nowHour)}
            y1="4"
            y2={CAF_H}
            stroke="rgba(36, 36, 34, 0.22)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      <span className="caf-dot" style={{ left: `${bedX}%`, top: `${bedY}%` }} aria-hidden="true" />
      {showNow && (
        <span className="caf-tag is-now" style={{ left: `${Math.min(94, Math.max(6, nowX))}%` }}>
          Now
        </span>
      )}
      <span className="caf-tag is-bed" style={{ left: `${Math.min(92, Math.max(6, bedX))}%` }}>
        Bedtime
      </span>
    </div>
  );
}

/* ------------------------------ Log section ------------------------------- */

export default function LogSection() {
  const [log, setLog] = useLocalStorage<DailyLog>('baseline.log.v1', DEFAULT_LOG);
  const [food] = useLocalStorage<FoodDay>('baseline.food.v1', DEFAULT_FOOD_DAY);
  const foodTotals = dayTotals(food);

  // Food log totals count here too, so logging a food updates these cards.
  const totalWater = Math.round(log.water + foodTotals.water);
  const totalProtein = Math.round(log.protein + foodTotals.protein);
  const goals = dailyGoalsDone(log, foodTotals.water, foodTotals.protein);
  const waterPct = Math.round((totalWater / WATER_GOAL) * 100);
  const proteinPct = Math.round((totalProtein / PROTEIN_GOAL) * 100);
  const totalMg = caffeineTotal(log.drinks);
  const atBed = Math.round(caffeineAtBedtime(log.drinks));
  const sleepOk = atBed <= 50;
  const overGoal = totalMg > CAFFEINE_GOAL;

  const energyScore = 3 + (goals.count >= 2 ? 1 : 0) + (goals.count === 3 ? 1 : 0);
  const energyLabel = energyScore >= 5 ? 'High' : energyScore === 4 ? 'Strong' : 'Good';

  const updateWater = (delta: number) => {
    setLog((prev) => ({ ...prev, water: Math.max(0, Math.min(240, prev.water + delta)) }));
  };
  const updateProtein = (delta: number) => {
    setLog((prev) => ({ ...prev, protein: Math.max(0, Math.min(400, prev.protein + delta)) }));
  };
  const addDrink = (label: string, mg: number) => {
    const d = new Date();
    const hour = Math.min(23.9, Math.max(5, d.getHours() + d.getMinutes() / 60));
    setLog((prev) => ({
      ...prev,
      drinks: [...prev.drinks, { id: `drink-${Date.now()}-${prev.drinks.length}`, label, mg, hour }],
    }));
  };
  const clearDrinks = () => {
    setLog((prev) => ({ ...prev, drinks: [] }));
  };

  return (
    <div className="log-grid">
      <div className="log-row log-row-1">
        <section className="card log-card water-card" aria-label="Water">
          <div className="card-head">
            <div className="heading-with-icon">
              <span className="icon-chip accent-mint">
                <Droplet size={14} />
              </span>
              <h2>Water</h2>
            </div>
            <span className={`badge ${goals.water ? 'badge-mint' : 'soft-pill'}`}>
              {goals.water ? 'Goal met' : `${waterPct}% of goal`}
            </span>
          </div>
          <div className="log-body">
            <div className="log-figure">
              <WaterGlass pct={totalWater / WATER_GOAL} />
            </div>
            <div className="log-metric">
              <div className="log-big">
                {totalWater}
                <small>oz</small>
              </div>
              <div className="log-goal-copy">of {WATER_GOAL} oz today (food + quick add)</div>
              <div className="log-meter" aria-hidden="true">
                <div className="log-meter-fill is-mint" style={{ width: `${Math.min(100, waterPct)}%` }} />
              </div>
            </div>
          </div>
          <div className="log-controls">
            <button
              type="button"
              className="log-step"
              onClick={() => updateWater(-8)}
              disabled={log.water <= 0}
              aria-label="Remove 8 ounces of water"
            >
              <Minus size={13} />
            </button>
            <button
              type="button"
              className="log-step is-primary"
              onClick={() => updateWater(8)}
              aria-label="Add 8 ounces of water"
            >
              <Plus size={13} /> 8 oz
            </button>
            <button type="button" className="log-step" onClick={() => updateWater(16)} aria-label="Add 16 ounces of water">
              + 16 oz
            </button>
          </div>
        </section>

        <section className="card log-card protein-card" aria-label="Protein">
          <div className="card-head">
            <div className="heading-with-icon">
              <span className="icon-chip accent-gold">
                <Drumstick size={14} />
              </span>
              <h2>Protein</h2>
            </div>
            <span className={`badge ${goals.protein ? 'badge-lime' : 'soft-pill'}`}>
              {goals.protein ? 'Goal met' : `${proteinPct}% of goal`}
            </span>
          </div>
          <div className="log-body">
            <div className="log-figure">
              <ProteinShaker pct={totalProtein / PROTEIN_GOAL} />
            </div>
            <div className="log-metric">
              <div className="log-big">
                {totalProtein}
                <small>g</small>
              </div>
              <div className="log-goal-copy">of {PROTEIN_GOAL} g today (food + quick add)</div>
              <div className="log-meter" aria-hidden="true">
                <div className="log-meter-fill is-gold" style={{ width: `${Math.min(100, proteinPct)}%` }} />
              </div>
            </div>
          </div>
          <div className="log-controls">
            <button
              type="button"
              className="log-step"
              onClick={() => updateProtein(-10)}
              disabled={log.protein <= 0}
              aria-label="Remove 10 grams of protein"
            >
              <Minus size={13} />
            </button>
            {[10, 20, 30, 40].map((grams) => (
              <button
                type="button"
                className="log-step"
                key={grams}
                onClick={() => updateProtein(grams)}
                aria-label={`Add ${grams} grams of protein`}
              >
                +{grams} g
              </button>
            ))}
          </div>
        </section>

        <section className="card log-card caffeine-card" aria-label="Caffeine">
          <div className="card-head">
            <div className="heading-with-icon">
              <span className="icon-chip accent-peach">
                <Coffee size={14} />
              </span>
              <h2>Caffeine</h2>
            </div>
            <span className={`badge ${sleepOk ? 'badge-mint' : 'badge-peach'}`}>
              {sleepOk ? 'Sleep-friendly' : 'May affect sleep'}
            </span>
          </div>
          <div className="caf-top">
            <div>
              <div className="caf-big">
                {atBed}
                <small> mg</small>
              </div>
              <div className="caf-caption">left at bedtime</div>
            </div>
            <div className="caf-today">
              <span>{totalMg} mg today</span>
              <div className="log-meter" aria-hidden="true">
                <div
                  className={`log-meter-fill ${overGoal ? 'is-peach' : 'is-gold'}`}
                  style={{ width: `${Math.min(100, (totalMg / CAFFEINE_GOAL) * 100)}%` }}
                />
              </div>
              <span className="caf-goal-note">
                {overGoal
                  ? `${totalMg - CAFFEINE_GOAL} mg over your ${CAFFEINE_GOAL} mg daily goal`
                  : `Daily goal: under ${CAFFEINE_GOAL} mg`}
              </span>
            </div>
          </div>
          <CaffeineChart drinks={log.drinks} />
          <div className="chart-axis" aria-hidden="true">
            <span>6 AM</span>
            <span>12 PM</span>
            <span>6 PM</span>
            <span>12 AM</span>
          </div>
          <div className="log-controls">
            <button
              type="button"
              className="log-step"
              onClick={() => addDrink('Coffee', 95)}
              aria-label="Add a coffee, 95 milligrams of caffeine"
            >
              <Plus size={12} /> Coffee · 95
            </button>
            <button
              type="button"
              className="log-step"
              onClick={() => addDrink('Espresso', 60)}
              aria-label="Add an espresso, 60 milligrams of caffeine"
            >
              <Plus size={12} /> Espresso · 60
            </button>
            <button
              type="button"
              className="log-step"
              onClick={() => addDrink('Latte', 75)}
              aria-label="Add a latte, 75 milligrams of caffeine"
            >
              <Plus size={12} /> Latte · 75
            </button>
            <button
              type="button"
              className="log-step"
              onClick={() => addDrink('Green tea', 40)}
              aria-label="Add a green tea, 40 milligrams of caffeine"
            >
              <Plus size={12} /> Tea · 40
            </button>
            {log.drinks.length > 0 && (
              <button type="button" className="log-reset" onClick={clearDrinks}>
                <RotateCcw size={11} /> Clear
              </button>
            )}
          </div>
        </section>
      </div>

      <div className="log-row log-row-2">
        <section className="card log-card sleep-log-card" aria-label="Sleep">
          <div className="card-head">
            <div className="heading-with-icon">
              <span className="icon-chip accent-lilac">
                <MoonStar size={14} />
              </span>
              <h2>Sleep</h2>
            </div>
            <span className="badge badge-lilac">96% of need</span>
          </div>
          <div className="log-body">
            <Ring value={96} size={116} stroke={9} from="#48F5C4" to="#1F9E80" glow>
              <span className="sleep-ring-time">7h 40m</span>
              <span className="sleep-ring-sub">last night</span>
            </Ring>
            <div className="sleep-facts">
              <div className="sleep-fact">
                <span>Bedtime</span>
                <b>10:45 PM</b>
              </div>
              <div className="sleep-fact">
                <span>Wake-up</span>
                <b>8:00 AM</b>
              </div>
              <p className="sleep-log-note">20 min under your 8-hour goal. An earlier wind-down would close the gap.</p>
            </div>
          </div>
        </section>

        <section className="card log-card temp-card" aria-label="Outdoor temperature">
          <div className="card-head">
            <div className="heading-with-icon">
              <span className="icon-chip accent-gold">
                <ThermometerSun size={14} />
              </span>
              <h2>Temperature</h2>
            </div>
            <span className="soft-pill">Outdoor</span>
          </div>
          <div className="log-body">
            <div>
              <div className="temp-big">85°</div>
              <span className="temp-feels">Feels like 88°</span>
            </div>
            <div className="temp-scene" aria-hidden="true">
              <span className="temp-sun" />
              <span className="temp-horizon" />
            </div>
          </div>
          <div className="temp-facts">
            <span>
              Humidity <b>42%</b>
            </span>
            <span>
              Wind <b>6 mph</b>
            </span>
            <span>
              Best run <b>after 6 PM</b>
            </span>
          </div>
        </section>

        <section className="card log-card energy-card" aria-label="Energy">
          <div className="card-head">
            <div className="heading-with-icon">
              <span className="icon-chip accent-lime">
                <Zap size={14} />
              </span>
              <h2>Energy</h2>
            </div>
            <span className="soft-pill">{goals.count} of 3 goals</span>
          </div>
          <div className="energy-body">
            <Ring value={energyScore * 20} size={92} stroke={8} from="#48F5C4" to="#1F9E80" glow>
              <span className="energy-ring-num">
                {energyScore}
                <small>/5</small>
              </span>
            </Ring>
            <div className="energy-status">{energyLabel}</div>
            <p className="energy-copy">
              {energyScore === 3
                ? 'Steady energy. Water and protein will lift it.'
                : 'Sleep and food are on track. Keep the streak going.'}
            </p>
            <div className="energy-scale" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((n) => (
                <span className={`energy-seg${n <= energyScore ? ' is-on' : ''}`} key={n} />
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
