import { Fragment, type CSSProperties } from 'react';
import { heatColor } from '../chartUtils';
import type { MuscleKey } from '../data';

type BodyView = 'front' | 'back';

function hotGlow(load: number): CSSProperties | undefined {
  if (load < 0.55) return undefined;
  return {
    filter: `drop-shadow(0 0 ${Math.round(4 + load * 7)}px rgba(201, 184, 255, ${(0.2 + load * 0.35).toFixed(2)}))`,
  };
}

function FrontMuscles({ loads }: { loads: Record<MuscleKey, number> }) {
  return (
    <g className="body-muscles">
      <g fill={heatColor(loads.upper)} style={hotGlow(loads.upper)}>
        <circle cx="88.5" cy="102" r="9.5" />
        <circle cx="171.5" cy="102" r="9.5" />
        <path d="M 130 109 C 121 104 104 107 100 117 C 99 128 108 137 119 137 C 125 137 129 132 130 126 Z" />
        <path d="M 130 109 C 139 104 156 107 160 117 C 161 128 152 137 141 137 C 135 137 131 132 130 126 Z" />
      </g>

      <g fill={heatColor(loads.core)} style={hotGlow(loads.core)}>
        {[146, 162.5, 179].map((y) => (
          <Fragment key={y}>
            <rect x="118" y={y} width="10.5" height="14" rx="3.2" />
            <rect x="131.5" y={y} width="10.5" height="14" rx="3.2" />
          </Fragment>
        ))}
        <rect x="112" y="158" width="4" height="38" rx="2" opacity="0.7" />
        <rect x="144" y="158" width="4" height="38" rx="2" opacity="0.7" />
      </g>

      <g fill="none" stroke={heatColor(loads.quads)} strokeLinecap="round" style={hotGlow(loads.quads)}>
        <path d="M 117 249 C 117 265 115 282 114.5 294" strokeWidth="20.5" />
        <path d="M 143 249 C 143 265 145 282 145.5 294" strokeWidth="20.5" />
      </g>

      <g fill="none" stroke={heatColor(loads.calves)} strokeLinecap="round" style={hotGlow(loads.calves)}>
        <path d="M 113.5 323 C 112.5 339 112 357 111 372" strokeWidth="12" />
        <path d="M 146.5 323 C 147.5 339 148 357 149 372" strokeWidth="12" />
      </g>
    </g>
  );
}

function BackMuscles({ loads }: { loads: Record<MuscleKey, number> }) {
  return (
    <g className="body-muscles">
      <g fill={heatColor(loads.upper)} style={hotGlow(loads.upper)}>
        <circle cx="88.5" cy="102" r="9.5" />
        <circle cx="171.5" cy="102" r="9.5" />
        <path d="M 129 100 C 117 94 100 97 92 107 C 94 120 105 130 122 133 L 129 127 Z" />
        <path d="M 131 100 C 143 94 160 97 168 107 C 166 120 155 130 138 133 L 131 127 Z" />
      </g>

      <g fill={heatColor(loads.core)} style={hotGlow(loads.core)}>
        <rect x="118.5" y="144" width="23" height="56" rx="10" />
        <rect x="111.5" y="150" width="4" height="44" rx="2" opacity="0.65" />
        <rect x="144.5" y="150" width="4" height="44" rx="2" opacity="0.65" />
      </g>

      <g fill={heatColor(loads.glutes)} style={hotGlow(loads.glutes)}>
        <ellipse cx="118" cy="217" rx="11.5" ry="17" transform="rotate(7 118 217)" />
        <ellipse cx="142" cy="217" rx="11.5" ry="17" transform="rotate(-7 142 217)" />
      </g>

      <g fill="none" stroke={heatColor(loads.hamstrings)} strokeLinecap="round" style={hotGlow(loads.hamstrings)}>
        <path d="M 117.5 244 C 117 260 116 278 115.5 294" strokeWidth="19.5" />
        <path d="M 142.5 244 C 143 260 144 278 144.5 294" strokeWidth="19.5" />
      </g>

      <g fill="none" stroke={heatColor(loads.calves)} strokeLinecap="round" style={hotGlow(loads.calves)}>
        <path d="M 113.5 323 C 112.5 339 112 357 111 372" strokeWidth="12" />
        <path d="M 146.5 323 C 147.5 339 148 357 149 372" strokeWidth="12" />
      </g>
    </g>
  );
}

export default function BodyMap({
  loads,
  view,
  periodLabel,
}: {
  loads: Record<MuscleKey, number>;
  view: BodyView;
  periodLabel: string;
}) {
  return (
    <svg
      className="body-svg"
      viewBox="0 0 260 440"
      role="img"
      aria-label={`Stylised muscle map, ${view} view, showing training load over the ${periodLabel}. Brighter areas carried more load.`}
    >
      <defs>
        <linearGradient id="bodyGrad" gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="400">
          <stop offset="0%" stopColor="#56516a" />
          <stop offset="52%" stopColor="#34313f" />
          <stop offset="100%" stopColor="#1E3B31" />
        </linearGradient>
        <radialGradient id="pedestalGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#c9b8ff" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#c9b8ff" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g className="body-particles" fill="#c9b8ff" aria-hidden="true">
        <circle className="spark s1" cx="42" cy="150" r="1.7" />
        <circle className="spark s2" cx="214" cy="122" r="1.4" />
        <circle className="spark s3" cx="52" cy="268" r="1.2" />
        <circle className="spark s4" cx="216" cy="252" r="1.8" />
        <circle className="spark s5" cx="74" cy="348" r="1.3" />
        <circle className="spark s6" cx="194" cy="356" r="1.5" />
      </g>

      <g className="pedestal" aria-hidden="true">
        <ellipse cx="130" cy="408" rx="90" ry="17" fill="rgba(201, 184, 255,0.04)" />
        <ellipse cx="130" cy="406" rx="64" ry="11" fill="url(#pedestalGlow)" />
        <ellipse cx="130" cy="408" rx="84" ry="14.5" fill="none" stroke="rgba(201, 184, 255,0.34)" strokeWidth="1.2" />
        <ellipse cx="130" cy="408" rx="56" ry="9" fill="none" stroke="rgba(201, 184, 255,0.2)" strokeWidth="1" />
      </g>

      <g className="body-figure">
        {/* arms */}
        <g fill="none" stroke="url(#bodyGrad)" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 86 100 L 66 154 L 70 214" strokeWidth="19.5" />
          <path d="M 174 100 L 194 154 L 190 214" strokeWidth="19.5" />
        </g>
        <circle cx="70.5" cy="222" r="8.5" fill="url(#bodyGrad)" />
        <circle cx="189.5" cy="222" r="8.5" fill="url(#bodyGrad)" />

        {/* legs */}
        <g fill="none" stroke="url(#bodyGrad)" strokeLinecap="round">
          <path d="M 117 236 C 117 258 114 282 114 304" strokeWidth="29" />
          <path d="M 143 236 C 143 258 146 282 146 304" strokeWidth="29" />
          <path d="M 114 312 C 112 335 112 362 110 384" strokeWidth="19" />
          <path d="M 146 312 C 148 335 148 362 150 384" strokeWidth="19" />
          <path d="M 110 388 L 98 392" strokeWidth="11" />
          <path d="M 150 388 L 162 392" strokeWidth="11" />
        </g>

        {/* torso, neck, head */}
        <path
          d="M 84 98 C 90 86 108 82 130 82 C 152 82 170 86 176 98 C 174 112 164 124 156 134 C 154 148 150 162 148 178 C 151 194 156 212 153 232 C 143 240 117 240 107 232 C 104 212 109 194 112 178 C 110 162 106 148 104 134 C 96 124 86 112 84 98 Z"
          fill="url(#bodyGrad)"
        />
        <rect x="119" y="57" width="22" height="27" rx="9" fill="url(#bodyGrad)" />
        <ellipse cx="110.5" cy="41" rx="3.2" ry="6.5" fill="#46425a" />
        <ellipse cx="149.5" cy="41" rx="3.2" ry="6.5" fill="#46425a" />
        <ellipse cx="130" cy="39" rx="19.5" ry="23.5" fill="url(#bodyGrad)" />
      </g>

      {view === 'front' ? <FrontMuscles loads={loads} /> : <BackMuscles loads={loads} />}
    </svg>
  );
}
