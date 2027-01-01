import { useId, type ReactNode } from 'react';

export type Option<T extends string> = { value: T; label: string };

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  small = false,
}: {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  small?: boolean;
}) {
  return (
    <div className={`segmented${small ? ' segmented-sm' : ''}`} role="group" aria-label={label}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          className={value === opt.value ? 'is-active' : ''}
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function Ring({
  value,
  size = 64,
  stroke = 7,
  from = '#D9F26B',
  to = from,
  track = 'rgba(244, 241, 230, 0.09)',
  children,
  glow = false,
  className = '',
}: {
  value: number;
  size?: number;
  stroke?: number;
  from?: string;
  to?: string;
  track?: string;
  children?: ReactNode;
  glow?: boolean;
  className?: string;
}) {
  const rawId = useId();
  const gid = `ring-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, value));
  const dash = (circumference * pct) / 100;

  return (
    <div className={`ring ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={from} />
            <stop offset="100%" stopColor={to} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gid})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={glow ? { filter: `drop-shadow(0 0 7px ${from}66)` } : undefined}
        />
      </svg>
      <div className="ring-content">{children}</div>
    </div>
  );
}

export function Donut({
  segments,
  size = 104,
  stroke = 14,
  gap = 5,
  children,
}: {
  segments: { label: string; value: number; color: string }[];
  size?: number;
  stroke?: number;
  gap?: number;
  children?: ReactNode;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="ring donut" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(244, 241, 230, 0.07)" strokeWidth={stroke} />
        {segments.map((seg) => {
          const fraction = seg.value / 100;
          const dash = Math.max(fraction * circumference - gap, 0.5);
          const circle = (
            <circle
              key={seg.label}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={-offset * circumference}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          );
          offset += fraction;
          return circle;
        })}
      </svg>
      <div className="ring-content">{children}</div>
    </div>
  );
}
