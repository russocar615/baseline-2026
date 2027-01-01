import { useId } from 'react';

/**
 * A small vessel that fills with mint as you get closer to a goal.
 * One shared look: tall glass (water), shaker (protein), bowl (calories),
 * jar (sugars), bread loaf (carbs) and mug (caffeine).
 */
export type GaugeKind = 'glass' | 'shaker' | 'bowl' | 'jar' | 'loaf' | 'mug';

type Vessel = {
  body: string;
  top: number;
  bottom: number;
  cx: number;
  rx: number;
};

const VESSELS: Record<GaugeKind, Vessel> = {
  glass: {
    body: 'M 9 8 H 35 L 31.6 48 Q 31 51 28 51 H 16 Q 13 51 12.4 48 Z',
    top: 11,
    bottom: 49.4,
    cx: 22,
    rx: 10.6,
  },
  shaker: {
    body: 'M 12 15 H 32 L 30.6 48 Q 30 51 27 51 H 17 Q 14 51 13.4 48 Z',
    top: 17,
    bottom: 49.4,
    cx: 22,
    rx: 9.2,
  },
  bowl: {
    body: 'M 6 26 H 38 C 38 40 30 49 22 49 C 14 49 6 40 6 26 Z',
    top: 28,
    bottom: 48,
    cx: 22,
    rx: 13.5,
  },
  jar: {
    body: 'M 10 14 H 34 V 46 Q 34 50 30 50 H 14 Q 10 50 10 46 Z',
    top: 16,
    bottom: 48.4,
    cx: 22,
    rx: 11.4,
  },
  loaf: {
    body: 'M 9 22 C 9 13 15 9 22 9 C 29 9 35 13 35 22 V 48 Q 35 51 32 51 H 12 Q 9 51 9 48 Z',
    top: 15,
    bottom: 49.4,
    cx: 22,
    rx: 10.6,
  },
  mug: {
    body: 'M 9 16 H 33 L 31.4 46 Q 31 50 26 50 H 16 Q 11 50 10.6 46 Z',
    top: 18,
    bottom: 48.4,
    cx: 21,
    rx: 10.2,
  },
};

function pctToFill(pct: number): number {
  if (!Number.isFinite(pct)) return 0;
  return Math.max(0, Math.min(1, pct));
}

export default function FillGauge({
  kind,
  pct,
  over = false,
  className = '',
}: {
  kind: GaugeKind;
  pct: number;
  over?: boolean;
  className?: string;
}) {
  const raw = useId();
  const uid = `fg-${raw.replace(/[^a-zA-Z0-9]/g, '')}`;
  const v = VESSELS[kind];
  const fill = pctToFill(pct);
  const surface = v.bottom - (v.bottom - v.top) * fill;
  const top = over ? '#55554f' : '#9ffce0';
  const mid = over ? '#2f2f2c' : '#48f5c4';
  const bottom = over ? '#171716' : '#1f9e80';
  const clip = `${uid}-clip`;
  const grad = `${uid}-grad`;

  return (
    <svg
      className={`fill-gauge kind-${kind}${over ? ' is-over' : ''}${className ? ` ${className}` : ''}`}
      viewBox="0 0 44 56"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={clip}>
          <path d={v.body} />
        </clipPath>
        <linearGradient id={grad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={top} />
          <stop offset="55%" stopColor={mid} />
          <stop offset="100%" stopColor={bottom} />
        </linearGradient>
      </defs>

      <path className="gauge-shell" d={v.body} />

      {fill > 0.005 && (
        <g clipPath={`url(#${clip})`}>
          <rect x="2" y={surface} width="40" height={Math.max(0, 53 - surface)} fill={`url(#${grad})`} />
          <ellipse
            cx={v.cx}
            cy={surface}
            rx={v.rx}
            ry="1.7"
            fill={over ? 'rgba(255, 253, 247, 0.3)' : 'rgba(255, 255, 255, 0.65)'}
          />
          <circle cx={v.cx - 5} cy={Math.min(46, surface + 7)} r="1.1" fill="rgba(255, 255, 255, 0.45)" />
          <circle cx={v.cx + 4} cy={Math.min(47, surface + 13)} r="0.9" fill="rgba(255, 255, 255, 0.32)" />
        </g>
      )}

      <path className="gauge-outline" d={v.body} />

      {kind === 'glass' && <path className="gauge-shine" d="M 14 15 L 16.5 45" />}
      {kind === 'shaker' && (
        <>
          <path className="gauge-shine" d="M 15.5 19 L 18 44" />
          <rect className="gauge-cap-accent" x="11" y="6" width="22" height="8.5" rx="4" />
          <rect className="gauge-cap-light" x="18" y="2.2" width="8" height="4.6" rx="2.3" />
        </>
      )}
      {kind === 'jar' && (
        <>
          <path className="gauge-shine" d="M 14 18 L 15.5 44" />
          <rect className="gauge-cap-dark" x="8" y="7" width="28" height="7.5" rx="3" />
          <path className="gauge-stripe" d="M 12 10.8 H 32" />
        </>
      )}
      {kind === 'loaf' && <path className="gauge-shine" d="M 13.5 20 C 15 14 19 11.5 23.5 11" />}
      {kind === 'bowl' && <path className="gauge-outline" d="M 8 26 H 36" />}
      {kind === 'mug' && (
        <>
          <path className="gauge-shine" d="M 14.5 20 L 16 44" />
          <path className="gauge-outline" d="M 33 21 C 40.5 21.5 40.5 36 32 37" />
        </>
      )}
    </svg>
  );
}
