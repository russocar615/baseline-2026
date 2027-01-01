import { RUNS, type Run } from '../data';
import { clamp, mixHex, smoothPath, type Point } from '../chartUtils';

export type MapMode = '3d' | 'streets';

type Project = (x: number, y: number, z?: number) => [number, number];

type Block = {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  h: number;
  roof: number;
  accent: boolean;
  ix: number;
  iy: number;
};

const STREET_X = [0.9, 8.9, 16.9, 24.9, 32.9, 40.9, 48.9, 56.9, 64.9, 72.9];
const STREET_Y = [0.9, 7.9, 14.9, 21.9, 28.9, 35.9];
const CITY_CORNERS: [number, number][] = [
  [0, 0],
  [74, 0],
  [74, 46],
  [0, 46],
];
const RIVER: [number, number][] = [
  [0, 41],
  [8, 38],
  [18, 40],
  [28, 43],
  [40, 42],
  [52, 38],
  [62, 39],
  [73, 42.5],
];
const PARK: [number, number][] = [
  [8, 7],
  [24, 5],
  [34, 10],
  [35, 19],
  [31, 29],
  [21, 32],
  [11, 28],
  [6, 19],
];
const PARK_PATH: [number, number][] = [
  [9, 22],
  [17, 17],
  [25, 20],
  [30, 14],
];
const TREE_DATA: [number, number, number][] = [
  [10, 11, 2.6],
  [14, 9, 3],
  [19, 8, 2.4],
  [27, 8, 3],
  [31, 11, 2.5],
  [32, 16, 3.2],
  [31, 23, 2.6],
  [28, 27, 3],
  [23, 29, 2.4],
  [18, 27, 2.8],
  [13, 26, 3],
  [10, 22, 2.3],
  [9, 16, 2.8],
  [16, 15, 2.2],
  [12, 19, 2.5],
  [29, 19, 2.9],
  [20, 14, 2.4],
  [25, 12, 2.9],
];
const TREE_COLORS = ['rgba(72, 245, 196, 0.34)', 'rgba(141, 249, 221, 0.28)', 'rgba(130, 127, 118, 0.6)'];
const ROOF_COLORS = ['#2b2836', '#322f3e', '#272431', '#353140'];

function ellipsePoints(cx: number, cy: number, rx: number, ry: number, n = 18): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const angle = (i / n) * Math.PI * 2;
    return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry];
  });
}

const POND = ellipsePoints(24, 19.5, 4.3, 3.0);

const BLOCKS: Block[] = (() => {
  const list: Block[] = [];
  for (let ix = 0; ix < 9; ix += 1) {
    for (let iy = 0; iy < 5; iy += 1) {
      const x0 = 2 + ix * 8;
      const y0 = 2 + iy * 7;
      const x1 = x0 + 5.8;
      const y1 = y0 + 5.2;
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      if (cx > 7.5 && cx < 36.5 && cy > 3.5 && cy < 31.5) continue; // park
      if (cy > 34) continue; // river
      const h = 14 + ((ix * 7 + iy * 11 + ix * iy * 3) % 5) * 6 + ((ix + iy) % 4 === 0 ? 8 : 0);
      list.push({
        x0,
        x1,
        y0,
        y1,
        h,
        roof: (ix * 3 + iy * 5 + ix * iy) % 4,
        accent: (ix * 5 + iy * 3) % 7 === 0,
        ix,
        iy,
      });
    }
  }
  return list.sort((a, b) => a.x0 + a.y0 - (b.x0 + b.y0));
})();

function routeSeed(run: Run): number {
  return run.id.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
}

function segmentColor(run: Run, i: number, total: number): string {
  const seed = routeSeed(run);
  const base = Math.sin(((i + 0.5) / total) * Math.PI);
  const wobble = Math.sin(i * 1.7 + seed * 0.13) * 0.16;
  const t = clamp(0.18 + base * 0.72 + wobble, 0.05, 1);
  return mixHex('#8a877d', '#48f5c4', t);
}

function fmt(p: [number, number]): string {
  return `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
}

export default function RouteMap({ run, allRuns, mode }: { run: Run; allRuns: boolean; mode: MapMode }) {
  const is3d = mode === '3d';
  const project: Project = is3d
    ? (x, y, z = 0) => [392 + (x - y) * 5.15, 122 + (x + y) * 2.62 - z]
    : (x, y) => [46 + x * 9.75, 40 + y * 8.7];

  const toPoints = (points: [number, number][], z = 0) =>
    points.map(([x, y]) => fmt(project(x, y, z))).join(' ');

  const zRoute = is3d ? 30 : 0;
  const selected = run.points.map(([x, y]) => ({ ground: project(x, y, 0), high: project(x, y, zRoute) }));
  const selectedElev = selected.map((p) => fmt(p.high)).join(' ');
  const selectedGround = selected.map((p) => fmt(p.ground)).join(' ');
  const riverD = smoothPath(RIVER.map(([x, y]) => project(x, y, 0) as Point));
  const parkPathD = smoothPath(PARK_PATH.map(([x, y]) => project(x, y, 0) as Point));

  const [sx, sy] = selected[0].high;
  const [ex, ey] = selected[selected.length - 1].high;
  const isLoop = Math.hypot(sx - ex, sy - ey) < 2;
  const finishLabel = isLoop
    ? { x: ex, y: ey + 42, textAnchor: 'middle' as const }
    : { x: ex - 15, y: ey + 23, textAnchor: 'end' as const };

  return (
    <svg
      className="map-svg"
      viewBox="0 0 800 480"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`Stylised ${is3d ? '3D city' : 'street'} map of the ${run.name} route in lime, with the start and finish marked.`}
    >
      <defs>
        <radialGradient id="mapGlowGrad" cx="52%" cy="36%" r="62%">
          <stop offset="0%" stopColor="#333a36" stopOpacity="0.6" />
          <stop offset="55%" stopColor="#272e2a" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#131217" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mapGroundGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1c1a24" />
          <stop offset="100%" stopColor="#16151b" />
        </linearGradient>
        <linearGradient id="mapSideRightGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#31312f" />
          <stop offset="100%" stopColor="#1f1f1e" />
        </linearGradient>
        <linearGradient id="mapSideLeftGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#282827" />
          <stop offset="100%" stopColor="#1a1a19" />
        </linearGradient>
        <linearGradient id="mapParkGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#28332e" />
          <stop offset="100%" stopColor="#202622" />
        </linearGradient>
        <filter id="mapRouteGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id="mapSoftBlur" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      <rect width="800" height="480" fill="#131217" />
      <rect width="800" height="480" fill="url(#mapGlowGrad)" />

      {/* city plane */}
      <polygon
        points={toPoints(CITY_CORNERS)}
        fill="url(#mapGroundGrad)"
        stroke="rgba(240, 237, 248, 0.08)"
        strokeWidth="1"
      />

      {/* streets */}
      {STREET_X.map((x) => {
        const [x1, y1] = project(x, 0.5, 0);
        const [x2, y2] = project(x, 37.2, 0);
        const major = x === 32.9 || x === 40.9;
        return (
          <line
            key={`sx-${x}`}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={major ? 'rgba(240, 237, 248, 0.12)' : 'rgba(240, 237, 248, 0.07)'}
            strokeWidth={major ? 3.4 : 2.2}
            strokeLinecap="round"
          />
        );
      })}
      {STREET_Y.map((y) => {
        const [x1, y1] = project(0.5, y, 0);
        const [x2, y2] = project(73.5, y, 0);
        const major = y === 21.9;
        return (
          <line
            key={`sy-${y}`}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={major ? 'rgba(240, 237, 248, 0.12)' : 'rgba(240, 237, 248, 0.07)'}
            strokeWidth={major ? 3.4 : 2.2}
            strokeLinecap="round"
          />
        );
      })}

      {/* river */}
      <path
        d={riverD}
        fill="none"
        stroke="#232130"
        strokeWidth={is3d ? 33 : 25}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={riverD}
        fill="none"
        stroke="#3b4a44"
        strokeWidth={is3d ? 19 : 14}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={riverD}
        fill="none"
        stroke="rgba(72, 245, 196, 0.22)"
        strokeWidth="1.6"
        strokeDasharray="2 10"
        strokeLinecap="round"
      />

      {/* park, pond, path and trees */}
      <polygon
        points={toPoints(PARK)}
        fill="url(#mapParkGrad)"
        stroke="rgba(72, 245, 196, 0.24)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <polygon points={toPoints(POND)} fill="#2c3a35" stroke="rgba(72, 245, 196, 0.3)" strokeWidth="1" />
      <path
        d={parkPathD}
        fill="none"
        stroke="rgba(240, 237, 248, 0.23)"
        strokeWidth={is3d ? 1.5 : 1.8}
        strokeLinecap="round"
        strokeDasharray="1 5"
      />
      {TREE_DATA.map(([tx, ty, tr], i) => {
        const [px, py] = project(tx, ty, 0);
        return (
          <circle
            key={`tree-${i}`}
            cx={px}
            cy={py - (is3d ? 1.6 : 0)}
            r={tr}
            fill={TREE_COLORS[i % TREE_COLORS.length]}
          />
        );
      })}

      {/* city blocks */}
      {BLOCKS.map((block) => {
        if (!is3d) {
          const [px, py] = project(block.x0, block.y0, 0);
          const [px2, py2] = project(block.x1, block.y1, 0);
          const w = px2 - px;
          const h = py2 - py;
          return (
            <g key={`block-${block.ix}-${block.iy}`}>
              <rect
                x={px}
                y={py}
                width={w}
                height={h}
                rx="2.4"
                fill={ROOF_COLORS[block.roof]}
                stroke="rgba(240, 237, 248, 0.10)"
                strokeWidth="0.8"
              />
              {block.accent && (
                <rect x={px + w * 0.22} y={py + h * 0.22} width={w * 0.56} height={h * 0.56} rx="1.2"         fill="rgba(72, 245, 196, 0.2)" />
              )}
            </g>
          );
        }

        const b0 = project(block.x0, block.y0, 0);
        const b1 = project(block.x1, block.y0, 0);
        const b2 = project(block.x1, block.y1, 0);
        const b3 = project(block.x0, block.y1, 0);
        const t0 = project(block.x0, block.y0, block.h);
        const t1 = project(block.x1, block.y0, block.h);
        const t2 = project(block.x1, block.y1, block.h);
        const t3 = project(block.x0, block.y1, block.h);

        return (
          <g key={`block-${block.ix}-${block.iy}`}>
            <polygon points={`${fmt(b1)} ${fmt(b2)} ${fmt(t2)} ${fmt(t1)}`} fill="url(#mapSideRightGrad)" />
            <polygon points={`${fmt(b2)} ${fmt(b3)} ${fmt(t3)} ${fmt(t2)}`} fill="url(#mapSideLeftGrad)" />
            <polygon
              points={`${fmt(t0)} ${fmt(t1)} ${fmt(t2)} ${fmt(t3)}`}
              fill={ROOF_COLORS[block.roof]}
              stroke={block.accent ? 'rgba(72, 245, 196, 0.45)' : 'rgba(240, 237, 248, 0.11)'}
              strokeWidth="0.8"
              strokeLinejoin="round"
            />
            {block.accent && (
              <polyline
                points={`${fmt(t3)} ${fmt(t0)} ${fmt(t1)}`}
                fill="none"
                stroke="rgba(72, 245, 196, 0.55)"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}

      {/* faint other routes */}
      {allRuns &&
        RUNS.filter((other) => other.id !== run.id).map((other) => {
          const z = is3d ? 22 : 0;
          const [ox, oy] = project(other.points[0][0], other.points[0][1], z);
          return (
            <g key={other.id}>
              {is3d && (
                <polyline
                  points={toPoints(other.points, 0)}
                  fill="none"
                  stroke="#0c0b10"
                  strokeOpacity="0.45"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#mapSoftBlur)"
                  transform="translate(3 4)"
                />
              )}
              <polyline
                points={toPoints(other.points, z)}
                fill="none"
                stroke="rgba(243, 241, 248, 0.34)"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx={ox} cy={oy} r="3.4" fill="#f3f1f8" fillOpacity="0.55" />
            </g>
          );
        })}

      {/* selected route: ground shadow */}
      <polyline
        points={selectedGround}
        fill="none"
        stroke="#0b0a0f"
        strokeOpacity={is3d ? 0.55 : 0.4}
        strokeWidth={is3d ? 10 : 8}
        strokeLinecap="round"
        strokeLinejoin="round"
        filter="url(#mapSoftBlur)"
        transform={is3d ? 'translate(4 6)' : 'translate(2 3)'}
      />

      {/* selected route: light ribbon up to the route */}
      {is3d &&
        run.points.slice(0, -1).map((_, i) => {
          const a = selected[i];
          const b = selected[i + 1];
          const color = segmentColor(run, i, run.points.length - 1);
          return (
            <polygon
              key={`ribbon-${i}`}
              points={`${fmt(a.ground)} ${fmt(b.ground)} ${fmt(b.high)} ${fmt(a.high)}`}
              fill={color}
              fillOpacity="0.11"
              stroke={color}
              strokeOpacity="0.24"
              strokeWidth="0.6"
            />
          );
        })}

      {/* selected route: glow, base, gradient segments */}
      <polyline
        points={selectedElev}
        fill="none"
        stroke="#48f5c4"
        strokeOpacity="0.34"
        strokeWidth="16"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter="url(#mapRouteGlow)"
      />
      <polyline
        points={selectedElev}
        fill="none"
        stroke="#242424"
        strokeOpacity="0.94"
        strokeWidth="8.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {run.points.slice(0, -1).map((_, i) => {
        const a = selected[i].high;
        const b = selected[i + 1].high;
        return (
          <line
            key={`seg-${i}`}
            x1={a[0]}
            y1={a[1]}
            x2={b[0]}
            y2={b[1]}
            stroke={segmentColor(run, i, run.points.length - 1)}
            strokeWidth="5.2"
            strokeLinecap="round"
          />
        );
      })}
      <polyline
        points={selectedElev}
        fill="none"
        stroke="rgba(255, 255, 255, 0.24)"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* start and finish */}
      <circle cx={ex} cy={ey} r={isLoop ? 11 : 8.5} fill="#242424" stroke="#8df9dd" strokeWidth="2.8" />
      <circle cx={ex} cy={ey} r="2.4" fill="#8df9dd" />
      <circle cx={sx} cy={sy} r={isLoop ? 6.2 : 8.5} fill="#242424" stroke="#48f5c4" strokeWidth={isLoop ? 2.4 : 3} />
      <circle cx={sx} cy={sy} r={isLoop ? 2 : 2.8} fill="#48f5c4" />

      <text
        x={sx + 15}
        y={sy - 10}
        fill="#48f5c4"
        stroke="#242424"
        strokeWidth="3"
        paintOrder="stroke"
        strokeLinejoin="round"
        fontSize="10.5"
        fontWeight="700"
        letterSpacing="1.6"
        fontFamily="'Manrope Variable', sans-serif"
      >
        START
      </text>
      <text
        x={finishLabel.x}
        y={finishLabel.y}
        textAnchor={finishLabel.textAnchor}
        fill="#8df9dd"
        stroke="#242424"
        strokeWidth="3"
        paintOrder="stroke"
        strokeLinejoin="round"
        fontSize="10.5"
        fontWeight="700"
        letterSpacing="1.6"
        fontFamily="'Manrope Variable', sans-serif"
      >
        FINISH
      </text>
    </svg>
  );
}
