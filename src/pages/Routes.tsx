import { useRef, useState, type ChangeEvent } from 'react';
import { Upload } from 'lucide-react';
import RouteMap, { type MapMode } from '../components/RouteMap';
import { Segmented } from '../components/ui';
import { smoothPath, type Point } from '../chartUtils';
import {
  formatDistance,
  formatDuration,
  formatPace,
  formatPaceValue,
  formatSplitDistance,
  runStats,
  type Run,
  type Unit,
} from '../data';

/* ------------------------------- Thumbnail ------------------------------- */

const THUMB_PARK = [
  [8, 7],
  [24, 5],
  [34, 10],
  [35, 19],
  [31, 29],
  [21, 32],
  [11, 28],
  [6, 19],
] as [number, number][];
const THUMB_RIVER: [number, number][] = [
  [0, 41],
  [8, 38],
  [18, 40],
  [28, 43],
  [40, 42],
  [52, 38],
  [62, 39],
  [73, 42.5],
];

function RouteThumb({ run, active }: { run: Run; active: boolean }) {
  const tx = (x: number) => 8 + x * 1.4;
  const ty = (y: number) => 8 + y * 1.08;
  const parkPts = THUMB_PARK.map(([x, y]) => `${tx(x).toFixed(1)},${ty(y).toFixed(1)}`).join(' ');
  const riverD = smoothPath(THUMB_RIVER.map(([x, y]) => [tx(x), ty(y)] as Point));
  const routePts = run.points.map(([x, y]) => `${tx(x).toFixed(1)},${ty(y).toFixed(1)}`).join(' ');
  const [startX, startY] = run.points[0];

  return (
    <svg className="pick-thumb" viewBox="0 0 120 64" aria-hidden="true">
      <rect width="120" height="64" rx="10" fill="rgba(20, 18, 28, 0.9)" />
      <g stroke="rgba(240, 237, 248, 0.06)" strokeWidth="1">
        <line x1="0" y1="22" x2="120" y2="22" />
        <line x1="0" y1="43" x2="120" y2="43" />
        <line x1="40" y1="0" x2="40" y2="64" />
        <line x1="80" y1="0" x2="80" y2="64" />
      </g>
      <polygon points={parkPts} fill="rgba(169, 165, 187, 0.10)" />
      <path d={riverD} fill="none" stroke="rgba(169, 165, 187, 0.22)" strokeWidth="4" strokeLinecap="round" />
      <polyline
        points={routePts}
        fill="none"
        stroke={active ? '#C9B8FF' : 'rgba(243, 241, 248, 0.55)'}
        strokeWidth={active ? 2.2 : 1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={active ? { filter: 'drop-shadow(0 0 4px rgba(201, 184, 255, 0.65))' } : undefined}
      />
      <circle cx={tx(startX)} cy={ty(startY)} r={active ? 2.5 : 2} fill={active ? '#C9B8FF' : 'rgba(243, 241, 248, 0.75)'} />
    </svg>
  );
}

/* -------------------------------- Run card ------------------------------- */

function RunCard({ run, unit }: { run: Run; unit: Unit }) {
  const stats = runStats(run);
  const paceSpan = Math.max(0.001, stats.slowestSplitPace - stats.fastestSplitPace);

  return (
    <section className="card run-card" aria-label={`${run.name} summary`}>
      <div className="card-head">
        <div>
          <div className="card-kicker">
            {run.id === 'gpx-import' ? 'Last activity · Garmin GPX' : `${run.day.slice(0, 3)}, ${run.date} · ${run.time}`}
          </div>
          <h2 className="run-name">{run.name}</h2>
        </div>
        <span className="badge badge-lime">{run.tag}</span>
      </div>

      <div className="run-stats">
        <div className="run-stat">
          <span className="run-stat-label">Distance</span>
          <span className="run-stat-value">{formatDistance(stats.totalMiles, unit)}</span>
        </div>
        <div className="run-stat">
          <span className="run-stat-label">Time</span>
          <span className="run-stat-value">{formatDuration(stats.totalSeconds)}</span>
        </div>
        <div className="run-stat">
          <span className="run-stat-label">Avg pace</span>
          <span className="run-stat-value">{formatPace(stats.avgPace, unit)}</span>
        </div>
      </div>

      <div className="splits-head">
        <span>Splits</span>
        <span>Faster →</span>
      </div>
      <div className={`splits${run.splits.length > 6 ? ' is-dense' : ''}`}>
        {run.splits.map((split, i) => {
          const pace = split.seconds / split.miles;
          const norm = (stats.slowestSplitPace - pace) / paceSpan;
          const width = 34 + Math.min(1, Math.max(0, norm)) * 62;
          const isFastest = pace <= stats.fastestSplitPace + 0.01;
          return (
            <div className="split-row" key={i} title={`${formatPace(pace, unit)} for this split`}>
              <span className="split-label">{formatSplitDistance(split.miles, unit)}</span>
              <div className="split-track">
                <div className={`split-bar${isFastest ? ' is-fastest' : ''}`} style={{ width: `${width}%` }} />
              </div>
              <span className="split-time">{formatDuration(split.seconds)}</span>
            </div>
          );
        })}
      </div>

      <p className="run-note">{run.note}</p>
      <div className="run-foot">
        <span>
          Fastest {unit === 'mi' ? 'mile' : 'km'} <b>{formatPaceValue(stats.fastestFullPace, unit)}</b>
        </span>
        <span>{run.splits.length} splits</span>
      </div>
    </section>
  );
}

/* ------------------------------- Pick a run ------------------------------ */

function PickRunCard({
  runs,
  selectedId,
  onSelect,
  onImportGpx,
  unit,
}: {
  runs: Run[];
  selectedId: string;
  onSelect: (id: string) => void;
  onImportGpx: (text: string) => boolean;
  unit: Unit;
}) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const ok = onImportGpx(text);
      setMsg(
        ok
          ? { ok: true, text: `Map updated from ${file.name}. This is your true track.` }
          : { ok: false, text: `Could not read ${file.name}. Pick a GPX file from Garmin Connect.` },
      );
    } catch {
      setMsg({ ok: false, text: 'Could not open that file. Pick a GPX file from Garmin Connect.' });
    }
  };

  return (
    <section className="card pick-card" aria-label="Pick a run">
      <div className="card-head">
        <h2>Pick a run</h2>
        <div className="pick-head-right">
          <span className="soft-pill">{runs[0]?.id === 'gpx-import' ? 'Last activity' : 'Last 10 days'}</span>
          <label className="gpx-import" title="Load a GPX file from Garmin Connect">
            <Upload size={11} strokeWidth={2.4} />
            Import GPX
            <input ref={fileRef} type="file" accept=".gpx,application/gpx+xml,application/xml" onChange={handleFile} />
          </label>
        </div>
      </div>
      <div className="pick-grid">
        {runs.map((run) => {
          const active = run.id === selectedId;
          const stats = runStats(run);
          return (
            <button
              type="button"
              key={run.id}
              className={`pick-item${active ? ' is-active' : ''}`}
              aria-pressed={active}
              onClick={() => onSelect(run.id)}
              title={`${run.name} · ${run.day}, ${run.date}`}
            >
              <RouteThumb run={run} active={active} />
              <span className="pick-meta">
                <b>{formatDistance(stats.totalMiles, unit)}</b>
                <span>{run.date}</span>
              </span>
            </button>
          );
        })}
      </div>
      {msg ? (
        <p className={`gpx-hint${msg.ok ? '' : ' is-error'}`} role="status">
          {msg.text}
        </p>
      ) : (
        <p className="gpx-hint">
          Use the last activity. To show the true track, open it in Garmin Connect, pick Export to GPX, then import
          the file here.
        </p>
      )}
    </section>
  );
}

/* ------------------------------- Elevation ------------------------------- */

const ELEV_W = 800;
const ELEV_H = 64;

function ElevationCard({ run, unit }: { run: Run; unit: Unit }) {
  const stats = runStats(run);
  const min = Math.min(...run.elevation);
  const max = Math.max(...run.elevation);
  const span = Math.max(1, max - min);
  const n = run.elevation.length;
  const pts: Point[] = run.elevation.map((value, i) => [
    4 + (i / (n - 1)) * (ELEV_W - 8),
    6 + (1 - (value - min) / span) * (ELEV_H - 12),
  ]);
  const line = smoothPath(pts);
  const area = `${line} L ${ELEV_W - 4} ${ELEV_H} L 4 ${ELEV_H} Z`;

  return (
    <section className="card elevation-card" aria-label="Elevation profile">
      <div className="card-head">
        <h2>Elevation</h2>
        <span className="badge badge-gold">+{run.gain} m gain</span>
      </div>
      <div className="elev-chart" aria-hidden="true">
        <svg viewBox={`0 0 ${ELEV_W} ${ELEV_H}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id="elevFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D6CFEB" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#D6CFEB" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="elevLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#A9A5BB" />
              <stop offset="55%" stopColor="#D6CFEB" />
              <stop offset="100%" stopColor="#C9B8FF" />
            </linearGradient>
          </defs>
          <line x1="4" x2={ELEV_W - 4} y1={ELEV_H * 0.35} y2={ELEV_H * 0.35} stroke="rgba(243,241,248,0.06)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <line x1="4" x2={ELEV_W - 4} y1={ELEV_H * 0.7} y2={ELEV_H * 0.7} stroke="rgba(243,241,248,0.06)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <path d={area} fill="url(#elevFill)" />
          <path
            d={line}
            fill="none"
            stroke="url(#elevLine)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
      <div className="chart-axis">
        <span>0</span>
        <span>{formatDistance(stats.totalMiles / 2, unit)}</span>
        <span>{formatDistance(stats.totalMiles, unit)}</span>
      </div>
    </section>
  );
}

/* --------------------------------- Page ---------------------------------- */

export default function Routes({
  run,
  runs,
  onSelectRun,
  onImportGpx,
  unit,
}: {
  run: Run;
  runs: Run[];
  onSelectRun: (id: string) => void;
  onImportGpx: (text: string) => boolean;
  unit: Unit;
}) {
  const [allRuns, setAllRuns] = useState(false);
  const [mapMode, setMapMode] = useState<MapMode>('3d');
  const stats = runStats(run);
  const isGpx = run.id === 'gpx-import';

  return (
    <div className="page routes-grid">
      <div className="stack map-stack">
        <section className="card map-card" aria-label={`Route map for ${run.name}`}>
          <div className="map-stage">
            <RouteMap run={run} allRuns={allRuns} mode={mapMode} />
          </div>
          <div className="map-top">
            <div className="map-chip">
              <span className="map-chip-kicker">{isGpx ? 'Last activity · true track' : 'Route map'}</span>
              <span className="map-chip-title">
                {run.name} <em>· {formatDistance(stats.totalMiles, unit)}</em>
              </span>
            </div>
            <div className="map-controls">
              <Segmented
                options={[
                  { value: 'this', label: 'This run' },
                  { value: 'all', label: 'All runs' },
                ]}
                value={allRuns ? 'all' : 'this'}
                onChange={(value) => setAllRuns(value === 'all')}
                label="Show this run or all runs"
                small
              />
              <Segmented
                options={[
                  { value: '3d', label: '3D' },
                  { value: 'streets', label: 'Streets' },
                ]}
                value={mapMode}
                onChange={(value) => setMapMode(value as MapMode)}
                label="Map style"
                small
              />
            </div>
          </div>
          <div className="map-bottom">
            <div className="map-legend" aria-label="Route colour scale from slower to faster">
              <span>Slower</span>
              <div className="route-gradient" />
              <span>Faster</span>
            </div>
            <span className="map-credit">
              {isGpx ? 'Track from your GPX file' : 'Stylised city map · demo data'}
            </span>
          </div>
        </section>
        <ElevationCard run={run} unit={unit} />
      </div>

      <div className="stack run-side">
        <RunCard run={run} unit={unit} />
        <PickRunCard
          runs={runs}
          selectedId={run.id}
          onSelect={onSelectRun}
          onImportGpx={onImportGpx}
          unit={unit}
        />
      </div>
    </div>
  );
}
