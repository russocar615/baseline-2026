import { Fragment, type CSSProperties } from 'react';
import { heatColor } from '../chartUtils';
import type { MuscleKey } from '../data';

type BodyView = 'front' | 'back';

const INK = 'rgba(36, 36, 34, 0.5)';
const INK_SOFT = 'rgba(36, 36, 34, 0.28)';

function hotGlow(load: number): CSSProperties | undefined {
  if (load < 0.55) return undefined;
  return {
    filter: `drop-shadow(0 0 ${Math.round(4 + load * 7)}px rgba(72, 245, 196, ${(0.25 + load * 0.4).toFixed(2)}))`,
  };
}

/* ------------------------------ Front muscles ----------------------------- */

function FrontMuscles({ loads }: { loads: Record<MuscleKey, number> }) {
  const upper = heatColor(loads.upper);
  const core = heatColor(loads.core);
  const quads = heatColor(loads.quads);
  const calves = heatColor(loads.calves);
  return (
    <g className="body-muscles">
      {/* Upper body: neck, shoulders, chest, biceps, forearms */}
      <g fill={upper} stroke={INK} strokeWidth="0.8" style={hotGlow(loads.upper)}>
        {/* sternocleidomastoid */}
        <path d="M 121 60 L 128 80 L 122 81 Z" opacity="0.85" />
        <path d="M 139 60 L 132 80 L 138 81 Z" opacity="0.85" />
        {/* deltoids */}
        <path d="M 86 93 C 77 98 74 108 77 119 C 83 117 89 110 93 101 Z" />
        <path d="M 174 93 C 183 98 186 108 183 119 C 177 117 171 110 167 101 Z" />
        {/* pectorals */}
        <path d="M 129 107 C 119 101 103 104 97 113 C 95 121 100 131 110 135 C 119 137 126 132 129 125 Z" />
        <path d="M 131 107 C 141 101 157 104 163 113 C 165 121 160 131 150 135 C 141 137 134 132 131 125 Z" />
        {/* biceps */}
        <path d="M 84 128 C 78 142 73 154 70 168 L 79 171 C 84 157 89 143 92 131 Z" opacity="0.92" />
        <path d="M 176 128 C 182 142 187 154 190 168 L 181 171 C 176 157 171 143 168 131 Z" opacity="0.92" />
        {/* forearms */}
        <path d="M 68 175 C 66 188 67 202 70 214 L 79 213 C 81 200 81 187 79 175 Z" opacity="0.85" />
        <path d="M 192 175 C 194 188 193 202 190 214 L 181 213 C 179 200 179 187 181 175 Z" opacity="0.85" />
      </g>

      {/* Core: abs, obliques, serratus */}
      <g fill={core} stroke={INK} strokeWidth="0.8" style={hotGlow(loads.core)}>
        {[142, 158, 174].map((y) => (
          <Fragment key={y}>
            <rect x="118.5" y={y} width="10" height="13.5" rx="3.2" />
            <rect x="131.5" y={y} width="10" height="13.5" rx="3.2" />
          </Fragment>
        ))}
        <path d="M 118 191 L 128 191 L 127 214 C 123 215 119 213 117 210 Z" />
        <path d="M 142 191 L 132 191 L 133 214 C 137 215 141 213 143 210 Z" />
        {/* obliques */}
        <path d="M 110 146 C 107 158 106 172 108 186 L 114 184 C 113 171 114 158 116 147 Z" opacity="0.85" />
        <path d="M 150 146 C 153 158 154 172 152 186 L 146 184 C 147 171 146 158 144 147 Z" opacity="0.85" />
        {/* serratus hints */}
        {[150, 158, 166].map((y) => (
          <Fragment key={y}>
            <path d={`M 103 ${y} L 109 ${y + 4} L 107 ${y + 9} L 101 ${y + 5} Z`} opacity="0.6" />
            <path d={`M 157 ${y} L 151 ${y + 4} L 153 ${y + 9} L 159 ${y + 5} Z`} opacity="0.6" />
          </Fragment>
        ))}
      </g>

      {/* Quads: three heads per leg */}
      <g fill={quads} stroke={INK} strokeWidth="0.8" style={hotGlow(loads.quads)}>
        {/* left leg */}
        <path d="M 112 247 C 108 260 107 276 109 291 L 116 292 C 114 278 114 262 117 248 Z" />
        <path d="M 119 247 C 117 262 117 279 118 295 L 125 295 C 125 279 124 262 124 248 Z" />
        <path d="M 126 253 C 125 267 125 281 125 292 L 132 288 C 133 277 133 264 131 254 Z" opacity="0.9" />
        {/* right leg */}
        <path d="M 148 247 C 152 260 153 276 151 291 L 144 292 C 146 278 146 262 143 248 Z" />
        <path d="M 141 247 C 143 262 143 279 142 295 L 135 295 C 135 279 136 262 136 248 Z" />
        <path d="M 134 253 C 135 267 135 281 135 292 L 128 288 C 127 277 127 264 129 254 Z" opacity="0.9" />
      </g>

      {/* Calves (front view shows the shin / tibialis) */}
      <g fill={calves} stroke={INK} strokeWidth="0.8" style={hotGlow(loads.calves)}>
        <path d="M 111 320 C 108 334 107 350 108 366 L 115 366 C 114 350 115 334 117 322 Z" />
        <path d="M 149 320 C 152 334 153 350 152 366 L 145 366 C 146 350 145 334 143 322 Z" />
      </g>
    </g>
  );
}

/* ------------------------------- Back muscles ----------------------------- */

function BackMuscles({ loads }: { loads: Record<MuscleKey, number> }) {
  const upper = heatColor(loads.upper);
  const core = heatColor(loads.core);
  const glutes = heatColor(loads.glutes);
  const hamstrings = heatColor(loads.hamstrings);
  const calves = heatColor(loads.calves);
  return (
    <g className="body-muscles">
      {/* Upper back: traps, rhomboids, lats, delts, triceps, forearms */}
      <g fill={upper} stroke={INK} strokeWidth="0.8" style={hotGlow(loads.upper)}>
        {/* trapezius */}
        <path d="M 130 84 C 122 86 112 90 104 98 C 111 106 121 110 130 110 C 139 110 149 106 156 98 C 148 90 138 86 130 84 Z" />
        <path d="M 128 110 L 132 110 L 134 146 L 130 152 L 126 146 Z" opacity="0.85" />
        {/* deltoids */}
        <path d="M 86 93 C 77 98 74 108 77 119 C 83 117 89 110 93 101 Z" />
        <path d="M 174 93 C 183 98 186 108 183 119 C 177 117 171 110 167 101 Z" />
        {/* scapula / infraspinatus */}
        <path d="M 128 112 C 118 108 104 111 98 119 C 99 130 108 138 121 140 L 128 132 Z" />
        <path d="M 132 112 C 142 108 156 111 162 119 C 161 130 152 138 139 140 L 132 132 Z" />
        {/* lats */}
        <path d="M 104 136 C 101 148 101 162 105 174 L 115 170 C 112 158 112 146 114 138 Z" opacity="0.9" />
        <path d="M 156 136 C 159 148 159 162 155 174 L 145 170 C 148 158 148 146 146 138 Z" opacity="0.9" />
        {/* triceps */}
        <path d="M 84 128 C 78 142 73 156 70 170 L 79 173 C 84 158 89 143 92 131 Z" opacity="0.92" />
        <path d="M 176 128 C 182 142 187 156 190 170 L 181 173 C 176 158 171 143 168 131 Z" opacity="0.92" />
        {/* forearms */}
        <path d="M 68 175 C 66 188 67 202 70 214 L 79 213 C 81 200 81 187 79 175 Z" opacity="0.85" />
        <path d="M 192 175 C 194 188 193 202 190 214 L 181 213 C 179 200 179 187 181 175 Z" opacity="0.85" />
      </g>

      {/* Core: erector spinae and lower back */}
      <g fill={core} stroke={INK} strokeWidth="0.8" style={hotGlow(loads.core)}>
        <path d="M 117 146 C 121 148 124 152 125 158 L 124 198 C 120 198 116 196 114 192 C 112 178 113 160 117 146 Z" />
        <path d="M 143 146 C 139 148 136 152 135 158 L 136 198 C 140 198 144 196 146 192 C 148 178 147 160 143 146 Z" />
        <path d="M 107 158 C 105 170 105 184 109 196 L 115 192 C 112 182 112 168 114 158 Z" opacity="0.7" />
        <path d="M 153 158 C 155 170 155 184 151 196 L 145 192 C 148 182 148 168 146 158 Z" opacity="0.7" />
      </g>

      {/* Glutes: medius and maximus */}
      <g fill={glutes} stroke={INK} strokeWidth="0.8" style={hotGlow(loads.glutes)}>
        <ellipse cx="114" cy="207" rx="9" ry="5.5" transform="rotate(-12 114 207)" opacity="0.85" />
        <ellipse cx="146" cy="207" rx="9" ry="5.5" transform="rotate(12 146 207)" opacity="0.85" />
        <path d="M 129 216 C 121 211 108 213 105 221 C 104 232 111 241 121 242 C 126 242 129 238 129 232 Z" />
        <path d="M 131 216 C 139 211 152 213 155 221 C 156 232 149 241 139 242 C 134 242 131 238 131 232 Z" />
      </g>

      {/* Hamstrings: two columns per leg */}
      <g fill={hamstrings} stroke={INK} strokeWidth="0.8" style={hotGlow(loads.hamstrings)}>
        <path d="M 112 248 C 109 262 108 278 110 293 L 117 293 C 116 278 116 262 118 249 Z" />
        <path d="M 119 249 C 118 263 119 279 120 294 L 127 292 C 128 278 127 262 125 249 Z" />
        <path d="M 148 248 C 151 262 152 278 150 293 L 143 293 C 144 278 144 262 142 249 Z" />
        <path d="M 141 249 C 142 263 141 279 140 294 L 133 292 C 132 278 133 262 135 249 Z" />
      </g>

      {/* Calves: gastrocnemius heads and soleus */}
      <g fill={calves} stroke={INK} strokeWidth="0.8" style={hotGlow(loads.calves)}>
        <path d="M 112 318 C 107 330 106 346 109 360 L 116 358 C 113 346 114 332 118 320 Z" />
        <path d="M 118 320 C 116 332 116 348 118 362 L 125 356 C 126 344 124 330 121 320 Z" opacity="0.88" />
        <path d="M 148 318 C 153 330 154 346 151 360 L 144 358 C 147 346 146 332 142 320 Z" />
        <path d="M 142 320 C 144 332 144 348 142 362 L 135 356 C 134 344 136 330 139 320 Z" opacity="0.88" />
      </g>
    </g>
  );
}

/* ---------------------------------- Figure -------------------------------- */

function BodyFigure() {
  return (
    <g className="body-figure">
      {/* arms */}
      <g fill="url(#bodyGrad)" stroke={INK} strokeWidth="1">
        <path d="M 87 96 C 78 106 72 124 68 144 C 65 158 64 178 66 196 C 67 206 68 214 70 222 C 72 228 78 228 80 222 C 81 214 80 204 79 196 C 77 180 78 162 81 148 C 84 136 89 124 94 114 Z" />
        <path d="M 173 96 C 182 106 188 124 192 144 C 195 158 196 178 194 196 C 193 206 192 214 190 222 C 188 228 182 228 180 222 C 179 214 180 204 181 196 C 183 180 182 162 179 148 C 176 136 171 124 166 114 Z" />
        {/* hands + finger hints */}
        <path d="M 68 226 C 64 234 65 242 70 246 C 74 248 79 246 81 241 C 83 235 82 228 79 224 Z" />
        <path d="M 192 226 C 196 234 195 242 190 246 C 186 248 181 246 179 241 C 177 235 178 228 181 224 Z" />
        <path d="M 70 236 L 71 245 M 74 236 L 75 246 M 78 235 L 78 243" fill="none" stroke={INK_SOFT} strokeWidth="0.9" strokeLinecap="round" />
        <path d="M 190 236 L 189 245 M 186 236 L 185 246 M 182 235 L 182 243" fill="none" stroke={INK_SOFT} strokeWidth="0.9" strokeLinecap="round" />
      </g>

      {/* legs */}
      <g fill="url(#bodyGrad)" stroke={INK} strokeWidth="1">
        <path d="M 108 232 C 104 248 104 268 106 288 C 107 300 108 310 108 320 C 105 334 104 352 106 368 C 106 378 104 386 104 392 L 114 394 C 118 384 119 368 119 356 C 119 342 118 330 119 316 C 121 300 124 284 128 262 L 130 240 Z" />
        <path d="M 152 232 C 156 248 156 268 154 288 C 153 300 152 310 152 320 C 155 334 156 352 154 368 C 154 378 156 386 156 392 L 146 394 C 142 384 141 368 141 356 C 141 342 142 330 141 316 C 139 300 136 284 132 262 L 130 240 Z" />
        {/* feet + toe hints */}
        <path d="M 104 392 C 96 394 90 397 89 401 C 89 404 96 405 104 404 C 110 403 114 401 114 394 Z" />
        <path d="M 156 392 C 164 394 170 397 171 401 C 171 404 164 405 156 404 C 150 403 146 401 146 394 Z" />
        <path d="M 92 399 L 100 398 M 93 402 L 102 401 M 168 399 L 160 398 M 167 402 L 158 401" fill="none" stroke={INK_SOFT} strokeWidth="0.9" strokeLinecap="round" />
        {/* knee caps and shin line */}
        <ellipse cx="113.5" cy="303" rx="7" ry="8" fill="rgba(36,36,34,0.08)" stroke={INK_SOFT} strokeWidth="0.9" />
        <ellipse cx="146.5" cy="303" rx="7" ry="8" fill="rgba(36,36,34,0.08)" stroke={INK_SOFT} strokeWidth="0.9" />
        <path d="M 113 316 L 112 384 M 147 316 L 148 384" fill="none" stroke={INK_SOFT} strokeWidth="0.8" strokeLinecap="round" />
      </g>

      {/* torso */}
      <path
        d="M 86 96 C 92 86 108 80 130 80 C 152 80 168 86 174 96 C 173 108 166 120 160 130 C 157 142 153 156 150 172 C 152 186 156 204 156 224 C 152 236 140 242 130 242 C 120 242 108 236 104 224 C 104 204 108 186 110 172 C 107 156 103 142 100 130 C 94 120 87 108 86 96 Z"
        fill="url(#bodyGrad)"
        stroke={INK}
        strokeWidth="1"
      />
      {/* torso linework: clavicles, sternum, navel, hips */}
      <g fill="none" stroke={INK_SOFT} strokeWidth="0.9" strokeLinecap="round">
        <path d="M 96 100 C 106 97 116 98 127 103" />
        <path d="M 164 100 C 154 97 144 98 133 103" />
        <path d="M 130 106 L 130 126" opacity="0.6" />
        <circle cx="130" cy="203" r="1.6" fill={INK_SOFT} stroke="none" />
        <path d="M 108 218 C 116 226 122 230 130 232 C 138 230 144 226 152 218" opacity="0.55" />
        <path d="M 111 126 C 114 136 116 144 115 152 M 149 126 C 146 136 144 144 145 152" opacity="0.45" />
      </g>

      {/* neck and head */}
      <g fill="url(#bodyGrad)" stroke={INK} strokeWidth="1">
        <path d="M 118 56 C 118 66 116 76 112 82 C 119 86 124 86 130 84 C 136 86 141 86 148 82 C 144 76 142 66 142 56 Z" />
        <ellipse cx="110.3" cy="40" rx="3" ry="6.5" />
        <ellipse cx="149.7" cy="40" rx="3" ry="6.5" />
        <path d="M 111 32 C 110 20 119 13 130 13 C 141 13 150 20 149 32 C 149 44 144 55 136 61 C 132 64 128 64 124 61 C 116 55 111 44 111 32 Z" />
      </g>
      {/* face details */}
      <g fill="none" stroke={INK} strokeWidth="1.1" strokeLinecap="round">
        <path d="M 117 32 C 120 30 123 30 126 31" />
        <path d="M 143 32 C 140 30 137 30 134 31" />
        <circle cx="121.5" cy="37" r="1.3" fill={INK} stroke="none" />
        <circle cx="138.5" cy="37" r="1.3" fill={INK} stroke="none" />
        <path d="M 130 38 L 129 45 L 132 45" strokeWidth="0.9" />
        <path d="M 124 51 C 127 53 133 53 136 51" />
        <path d="M 119 44 C 118 48 119 51 121 53 M 141 44 C 142 48 141 51 139 53" stroke={INK_SOFT} strokeWidth="0.8" />
        <path d="M 121 58 C 122 66 124 74 126 80 M 139 58 C 138 66 136 74 134 80" stroke={INK_SOFT} strokeWidth="0.8" />
      </g>
    </g>
  );
}

function BackFigure() {
  return (
    <g className="body-figure">
      {/* arms */}
      <g fill="url(#bodyGrad)" stroke={INK} strokeWidth="1">
        <path d="M 87 96 C 78 106 72 124 68 144 C 65 158 64 178 66 196 C 67 206 68 214 70 222 C 72 228 78 228 80 222 C 81 214 80 204 79 196 C 77 180 78 162 81 148 C 84 136 89 124 94 114 Z" />
        <path d="M 173 96 C 182 106 188 124 192 144 C 195 158 196 178 194 196 C 193 206 192 214 190 222 C 188 228 182 228 180 222 C 179 214 180 204 181 196 C 183 180 182 162 179 148 C 176 136 171 124 166 114 Z" />
        <path d="M 68 226 C 64 234 65 242 70 246 C 74 248 79 246 81 241 C 83 235 82 228 79 224 Z" />
        <path d="M 192 226 C 196 234 195 242 190 246 C 186 248 181 246 179 241 C 177 235 178 228 181 224 Z" />
        <path d="M 70 236 L 71 245 M 74 236 L 75 246 M 78 235 L 78 243" fill="none" stroke={INK_SOFT} strokeWidth="0.9" strokeLinecap="round" />
        <path d="M 190 236 L 189 245 M 186 236 L 185 246 M 182 235 L 182 243" fill="none" stroke={INK_SOFT} strokeWidth="0.9" strokeLinecap="round" />
      </g>

      {/* legs */}
      <g fill="url(#bodyGrad)" stroke={INK} strokeWidth="1">
        <path d="M 108 232 C 104 248 104 268 106 288 C 107 300 108 310 108 320 C 105 334 104 352 106 368 C 106 378 104 386 104 392 L 114 394 C 118 384 119 368 119 356 C 119 342 118 330 119 316 C 121 300 124 284 128 262 L 130 240 Z" />
        <path d="M 152 232 C 156 248 156 268 154 288 C 153 300 152 310 152 320 C 155 334 156 352 154 368 C 154 378 156 386 156 392 L 146 394 C 142 384 141 368 141 356 C 141 342 142 330 141 316 C 139 300 136 284 132 262 L 130 240 Z" />
        <path d="M 104 392 C 98 395 92 399 92 402 C 93 405 100 405 105 403 C 111 401 114 399 114 394 Z" />
        <path d="M 156 392 C 162 395 168 399 168 402 C 167 405 160 405 155 403 C 149 401 146 399 146 394 Z" />
        <ellipse cx="113.5" cy="303" rx="7" ry="8" fill="rgba(36,36,34,0.08)" stroke={INK_SOFT} strokeWidth="0.9" />
        <ellipse cx="146.5" cy="303" rx="7" ry="8" fill="rgba(36,36,34,0.08)" stroke={INK_SOFT} strokeWidth="0.9" />
        {/* Achilles lines */}
        <path d="M 112 370 L 111 392 M 148 370 L 149 392" fill="none" stroke={INK_SOFT} strokeWidth="0.8" strokeLinecap="round" />
      </g>

      {/* torso */}
      <path
        d="M 86 96 C 92 86 108 80 130 80 C 152 80 168 86 174 96 C 173 108 166 120 160 130 C 157 142 153 156 150 172 C 152 186 156 204 156 224 C 152 236 140 242 130 242 C 120 242 108 236 104 224 C 104 204 108 186 110 172 C 107 156 103 142 100 130 C 94 120 87 108 86 96 Z"
        fill="url(#bodyGrad)"
        stroke={INK}
        strokeWidth="1"
      />
      {/* back linework: spine, shoulder blades, waist */}
      <g fill="none" stroke={INK_SOFT} strokeWidth="0.9" strokeLinecap="round">
        <path d="M 130 88 L 130 228" strokeDasharray="2 4" opacity="0.7" />
        <path d="M 100 118 C 106 114 114 114 121 118 M 160 118 C 154 114 146 114 139 118" />
        <path d="M 104 128 C 108 134 114 138 120 139 M 156 128 C 152 134 146 138 140 139" opacity="0.6" />
        <path d="M 107 158 C 104 172 104 188 108 202 M 153 158 C 156 172 156 188 152 202" opacity="0.55" />
        <path d="M 118 226 C 124 232 136 232 142 226" opacity="0.55" />
      </g>

      {/* neck and head (back view) */}
      <g fill="url(#bodyGrad)" stroke={INK} strokeWidth="1">
        <path d="M 118 56 C 118 66 116 76 112 82 C 119 86 124 86 130 84 C 136 86 141 86 148 82 C 144 76 142 66 142 56 Z" />
        <ellipse cx="110.3" cy="40" rx="3" ry="6.5" />
        <ellipse cx="149.7" cy="40" rx="3" ry="6.5" />
        <path d="M 111 32 C 110 20 119 13 130 13 C 141 13 150 20 149 32 C 149 46 143 58 130 63 C 117 58 111 46 111 32 Z" />
      </g>
      {/* back of head: hairline and neck lines */}
      <g fill="none" stroke={INK_SOFT} strokeWidth="0.9" strokeLinecap="round">
        <path d="M 115 30 C 118 22 124 18 130 18 C 136 18 142 22 145 30" />
        <path d="M 116 46 C 121 52 126 55 130 56 C 134 55 139 52 144 46" opacity="0.6" />
        <path d="M 122 62 L 126 80 M 138 62 L 134 80" />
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
      aria-label={`Detailed muscle map, ${view} view, showing training load over the ${periodLabel}. Mint areas carried more load.`}
    >
      <defs>
        <linearGradient id="bodyGrad" gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="400">
          <stop offset="0%" stopColor="#e2ded3" />
          <stop offset="50%" stopColor="#c9c5ba" />
          <stop offset="100%" stopColor="#b0aca1" />
        </linearGradient>
        <radialGradient id="pedestalGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#48f5c4" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#48f5c4" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g className="body-particles" fill="#48f5c4" aria-hidden="true">
        <circle className="spark s1" cx="42" cy="150" r="1.7" />
        <circle className="spark s2" cx="214" cy="122" r="1.4" />
        <circle className="spark s3" cx="52" cy="268" r="1.2" />
        <circle className="spark s4" cx="216" cy="252" r="1.8" />
        <circle className="spark s5" cx="74" cy="348" r="1.3" />
        <circle className="spark s6" cx="194" cy="356" r="1.5" />
      </g>

      <g className="pedestal" aria-hidden="true">
        <ellipse cx="130" cy="408" rx="90" ry="17" fill="rgba(36, 36, 34, 0.06)" />
        <ellipse cx="130" cy="406" rx="64" ry="11" fill="url(#pedestalGlow)" />
        <ellipse cx="130" cy="408" rx="84" ry="14.5" fill="none" stroke="rgba(36, 36, 34, 0.22)" strokeWidth="1.2" />
        <ellipse cx="130" cy="408" rx="56" ry="9" fill="none" stroke="rgba(36, 36, 34, 0.14)" strokeWidth="1" />
      </g>

      {view === 'front' ? <BodyFigure /> : <BackFigure />}
      {view === 'front' ? <FrontMuscles loads={loads} /> : <BackMuscles loads={loads} />}
    </svg>
  );
}
