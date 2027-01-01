import { useId, type CSSProperties, type ReactNode } from 'react';
import type { MuscleKey } from '../data';
import { mixHex, type BodyLook } from '../bodyLook';

type BodyView = 'front' | 'back';

type Palette = {
  skin: string;
  hi: string;
  sh: string;
  deep: string;
  line: string;
  hair: string;
  hairHi: string;
  brow: string;
};

function paletteFor(look: BodyLook): Palette {
  const skin = look.skin || '#d9a683';
  const hair = look.hair || '#2c211b';
  return {
    skin,
    hi: mixHex(skin, '#fff4e2', 0.34),
    sh: mixHex(skin, '#2a150c', 0.34),
    deep: mixHex(skin, '#1a0c06', 0.62),
    line: mixHex(skin, '#2a150c', 0.7),
    hair,
    hairHi: mixHex(hair, '#fff4e2', 0.22),
    brow: mixHex(hair, '#1a0f09', 0.35),
  };
}

const MINT = '#48f5c4';
const MINT_DEEP = '#1f9e80';

function hotGlow(load: number): CSSProperties | undefined {
  if (load < 0.5) return undefined;
  return {
    filter: `drop-shadow(0 0 ${Math.round(3 + load * 6)}px rgba(72, 245, 196, ${(0.25 + load * 0.4).toFixed(2)}))`,
  };
}

function heat(load: number) {
  const k = Math.max(0, Math.min(1, load));
  return {
    fillOpacity: Number((0.05 + k * 0.64).toFixed(2)),
    strokeOpacity: Number((0.14 + k * 0.56).toFixed(2)),
    style: hotGlow(k),
  };
}

/** Draw a right-side shape and its mirrored copy on the left. */
function Pair({ id, children }: { id: string; children: ReactNode }) {
  return (
    <>
      <g id={id}>{children}</g>
      <use href={`#${id}`} transform="translate(260 0) scale(-1 1)" />
    </>
  );
}

/* ---------------------------------- Legs ---------------------------------- */

function Legs({ p, uid, gradId }: { p: Palette; uid: string; gradId: string }) {
  return (
    <g className="body-legs">
      <g fill={`url(#${gradId})`} stroke={p.line} strokeOpacity="0.5" strokeWidth="0.9" strokeLinejoin="round">
        <Pair id={`${uid}-leg`}>
          <path d="M 131 224 C 143 221 154 229 157 245 C 160 262 155 280 151 294 C 155 308 156 324 153 342 C 151 356 148 368 148 378 L 137 378 C 137 366 134 354 133 342 C 131 328 131 316 133 302 C 131 288 130 270 130 250 L 130 234 Z" />
          <path d="M 137 377 L 148 377 C 149 383 152 387 157 389 C 162 391 164 394 163 397 C 162 400 157 401 152 401 L 143 401 C 139 400 136 397 136 392 Z" />
        </Pair>
      </g>
      <g fill="none" stroke={p.line} strokeOpacity="0.3" strokeWidth="0.8" strokeLinecap="round">
        <Pair id={`${uid}-leglines`}>
          <path d="M 143 248 C 142 266 142 282 143 295" />
          <path d="M 135 318 C 136 336 137 352 138 366" />
          <path d="M 150 394 C 148 397 146 398 143 398" />
          <path d="M 155 393 C 152 395 151 396 150 397" />
          <path d="M 146 379 C 148 384 150 386 154 388" />
        </Pair>
      </g>
      <g fill={p.hi} fillOpacity="0.16" stroke={p.line} strokeOpacity="0.16" strokeWidth="0.6">
        <Pair id={`${uid}-knee`}>
          <ellipse cx="143" cy="299" rx="6" ry="7.2" />
        </Pair>
      </g>
    </g>
  );
}

/* ---------------------------------- Arms ---------------------------------- */

function Arms({
  p,
  uid,
  gradId,
  triceps,
}: {
  p: Palette;
  uid: string;
  gradId: string;
  triceps?: boolean;
}) {
  return (
    <g className="body-arms">
      <g fill={`url(#${gradId})`} stroke={p.line} strokeOpacity="0.5" strokeWidth="0.9" strokeLinejoin="round">
        <Pair id={`${uid}-arm`}>
          <path d="M 103 90 C 95 92 88 98 86 106 C 84 114 85 120 86 128 C 86 140 85 152 83 162 C 80 174 77 186 76 200 C 75 208 74 214 74 220 L 86 222 C 86 214 87 204 89 194 C 91 184 94 174 97 166 C 100 156 103 148 104 138 C 105 128 106 118 106 108 C 106 100 105 94 103 90 Z" />
          <path d="M 74 219 C 71 228 69 238 71 247 C 72 252 77 254 81 252 C 85 250 87 243 86 235 C 89 239 92 236 91 230 C 90 226 88 224 86 221 Z" />
        </Pair>
      </g>
      <g fill="none" stroke={p.line} strokeOpacity="0.34" strokeWidth="0.8" strokeLinecap="round">
        <Pair id={`${uid}-armlines`}>
          <path d="M 88 124 C 92 121 97 117 101 111" />
          <path d="M 83 162 C 87 164 92 164 96 161" />
          <path d={triceps ? 'M 98 130 C 94 142 90 152 87 162' : 'M 104 128 C 100 140 96 152 92 162'} />
          <path d="M 75 236 C 75 242 76 247 78 250 M 79 236 C 79 242 80 247 82 250" />
          <path d="M 89 172 C 86 186 84 200 83 212" />
        </Pair>
      </g>
    </g>
  );
}

/* ---------------------------------- Torso --------------------------------- */

const TORSO_PATH =
  'M 130 72 C 124 72 118 74 112 78 C 102 82 94 88 92 98 C 96 110 100 122 101 134 C 104 148 109 162 110 176 C 109 190 105 202 105 214 C 112 224 121 229 130 229 C 139 229 148 224 155 214 C 155 202 151 190 150 176 C 151 162 156 148 159 134 C 160 122 164 110 168 98 C 166 88 158 82 148 78 C 142 74 136 72 130 72 Z';

function TorsoFront({ p, gradId }: { p: Palette; gradId: string }) {
  return (
    <g className="body-torso">
      <path
        d={TORSO_PATH}
        fill={`url(#${gradId})`}
        stroke={p.line}
        strokeOpacity="0.5"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      {/* soft side shadow and chest light */}
      <path
        d="M 151 96 C 157 112 158 130 154 150 C 151 164 150 176 151 190 C 152 200 154 208 154 214"
        fill="none"
        stroke={p.sh}
        strokeOpacity="0.24"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M 100 104 C 98 116 99 126 102 136"
        fill="none"
        stroke={p.sh}
        strokeOpacity="0.16"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M 114 100 C 120 96 128 96 134 100"
        fill="none"
        stroke={p.hi}
        strokeOpacity="0.4"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* clavicles, sternum, hips and pec line */}
      <g fill="none" stroke={p.line} strokeOpacity="0.42" strokeWidth="0.85" strokeLinecap="round">
        <path d="M 102 92 C 110 89.5 118 90 126 94 M 158 92 C 150 89.5 142 90 134 94" />
        <path d="M 130 102 L 130 138" strokeOpacity="0.26" />
        <path d="M 110 200 C 114 209 121 215 129 219 M 150 200 C 146 209 139 215 131 219" />
        <path d="M 131 134 C 138 140 148 140 155 133 M 129 134 C 122 140 112 140 105 133" strokeOpacity="0.4" />
      </g>
      <circle cx="130" cy="197" r="1.5" fill={p.deep} fillOpacity="0.55" />
    </g>
  );
}

function TorsoBack({ p, gradId }: { p: Palette; gradId: string }) {
  return (
    <g className="body-torso">
      <path
        d={TORSO_PATH}
        fill={`url(#${gradId})`}
        stroke={p.line}
        strokeOpacity="0.5"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <path
        d="M 151 96 C 157 112 158 130 154 150 C 151 164 150 176 151 190 C 152 200 154 208 154 214"
        fill="none"
        stroke={p.sh}
        strokeOpacity="0.24"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* spine groove, shoulder blades and lower back */}
      <g fill="none" stroke={p.line} strokeOpacity="0.4" strokeWidth="0.85" strokeLinecap="round">
        <path d="M 130 86 C 130 110 130 140 130 170 C 130 190 130 206 130 220" strokeOpacity="0.2" strokeWidth="2.4" />
        <path d="M 102 118 C 106 114 112 113 119 116 M 158 118 C 154 114 148 113 141 116" />
        <path d="M 106 132 C 110 138 116 141 122 142 M 154 132 C 150 138 144 141 138 142" />
        <path d="M 110 158 C 108 172 108 188 112 202 M 150 158 C 152 172 152 188 148 202" strokeOpacity="0.3" />
        <path d="M 102 92 C 110 89.5 118 90 126 94 M 158 92 C 150 89.5 142 90 134 94" />
      </g>
    </g>
  );
}

/* ---------------------------------- Shorts -------------------------------- */

function Shorts({ back }: { back?: boolean }) {
  return (
    <g className="body-shorts">
      <path
        d="M 103 206 C 112 202 121 200 130 200 C 139 200 148 202 157 206 C 159 220 160 236 160 250 C 152 254 143 253 136 249 L 130 240 L 124 249 C 117 253 108 254 100 250 C 100 236 101 220 103 206 Z"
        fill="#242424"
        stroke="#121211"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <path
        d="M 105 211 C 113 207.5 122 206.5 130 206.5 C 138 206.5 147 207.5 155 211"
        fill="none"
        stroke="#48f5c4"
        strokeWidth="1.5"
        strokeOpacity="0.85"
        strokeLinecap="round"
      />
      <path
        d="M 156 210 C 158 224 159 238 158 249 M 104 210 C 102 224 101 238 102 249"
        fill="none"
        stroke="#48f5c4"
        strokeWidth="1.1"
        strokeOpacity="0.42"
        strokeLinecap="round"
      />
      {back ? (
        <>
          <path d="M 130 205 C 130 214 130 226 130 238" fill="none" stroke="#48f5c4" strokeOpacity="0.3" strokeWidth="1" />
          <path
            d="M 130 234 C 122 242 111 243 103 239 M 130 234 C 138 242 149 243 157 239"
            fill="none"
            stroke="#0d0d0c"
            strokeOpacity="0.75"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <path
            d="M 126 212 C 125 218 124 223 124 227 M 134 212 C 135 218 136 223 136 227"
            fill="none"
            stroke="#f5f1e8"
            strokeOpacity="0.6"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <circle cx="130" cy="212" r="1.6" fill="#48f5c4" />
        </>
      )}
    </g>
  );
}

/* ----------------------------------- Head --------------------------------- */

function HeadFront({ p, gradId }: { p: Palette; gradId: string }) {
  return (
    <g className="body-head">
      {/* neck */}
      <path
        d="M 120 54 C 121 63 120 71 117 77 C 121 81 126 82 130 82 C 134 82 139 81 143 77 C 140 71 139 63 140 54 Z"
        fill={`url(#${gradId})`}
        stroke={p.line}
        strokeOpacity="0.5"
        strokeWidth="0.9"
      />
      <path
        d="M 120 60 C 124 65 136 65 140 60 C 138 67 134 69 130 69 C 126 69 122 67 120 60 Z"
        fill={p.sh}
        fillOpacity="0.3"
      />
      <path
        d="M 122 62 C 124 67 127 71 129 75 M 138 62 C 136 67 133 71 131 75"
        fill="none"
        stroke={p.line}
        strokeOpacity="0.28"
        strokeWidth="0.8"
        strokeLinecap="round"
      />
      {/* ears */}
      <ellipse
        cx="114"
        cy="38"
        rx="3.2"
        ry="6.4"
        fill={`url(#${gradId})`}
        stroke={p.line}
        strokeOpacity="0.5"
        strokeWidth="0.8"
      />
      <ellipse
        cx="146"
        cy="38"
        rx="3.2"
        ry="6.4"
        fill={`url(#${gradId})`}
        stroke={p.line}
        strokeOpacity="0.5"
        strokeWidth="0.8"
      />
      <path
        d="M 114.4 35 C 112.8 36 112.8 40 114.2 41.2 M 145.6 35 C 147.2 36 147.2 40 145.8 41.2"
        fill="none"
        stroke={p.line}
        strokeOpacity="0.45"
        strokeWidth="0.7"
        strokeLinecap="round"
      />
      {/* face */}
      <path
        d="M 115 30 C 115 19 121 12 130 12 C 139 12 145 19 145 30 C 145 39 144 46 141 52 C 138 57 134 62 130 62 C 126 62 122 57 119 52 C 116 46 115 39 115 30 Z"
        fill={`url(#${gradId})`}
        stroke={p.line}
        strokeOpacity="0.55"
        strokeWidth="0.9"
      />
      {/* cheek and jaw shading */}
      <path
        d="M 117.5 42 C 118.5 48 121 53 124 56 M 142.5 42 C 141.5 48 139 53 136 56"
        fill="none"
        stroke={p.sh}
        strokeOpacity="0.35"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* hair */}
      <path
        d="M 114 31 C 111 20 117 8 130 8 C 143 8 149 20 146 31 C 145 24.5 142 21 138 22 C 134 17 126 17 122 22 C 118 21 115 24.5 114 31 Z"
        fill={p.hair}
      />
      <path d="M 115 29 L 115.5 36 L 117.5 36 L 117 29 Z M 145 29 L 144.5 36 L 142.5 36 L 143 29 Z" fill={p.hair} />
      <path
        d="M 120 14 C 124 10.5 132 9.5 138 12.5"
        fill="none"
        stroke={p.hairHi}
        strokeOpacity="0.35"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* brows */}
      <path d="M 118 31.6 C 121 29.8 125 29.8 128 31" fill="none" stroke={p.brow} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M 142 31.6 C 139 29.8 135 29.8 132 31" fill="none" stroke={p.brow} strokeWidth="1.6" strokeLinecap="round" />
      {/* eyes */}
      <ellipse cx="122.4" cy="35.6" rx="3.1" ry="1.85" fill="#fffdf8" />
      <circle cx="122.6" cy="35.7" r="1.5" fill="#4b3524" />
      <circle cx="122.6" cy="35.7" r="0.7" fill="#17100b" />
      <circle cx="122.1" cy="35.2" r="0.42" fill="#ffffff" />
      <path d="M 119.3 35 C 120.7 33.6 124 33.6 125.4 35.2" fill="none" stroke={p.line} strokeWidth="0.9" strokeLinecap="round" />
      <ellipse cx="137.6" cy="35.6" rx="3.1" ry="1.85" fill="#fffdf8" />
      <circle cx="137.4" cy="35.7" r="1.5" fill="#4b3524" />
      <circle cx="137.4" cy="35.7" r="0.7" fill="#17100b" />
      <circle cx="137.9" cy="35.2" r="0.42" fill="#ffffff" />
      <path d="M 140.7 35 C 139.3 33.6 136 33.6 134.6 35.2" fill="none" stroke={p.line} strokeWidth="0.9" strokeLinecap="round" />
      {/* nose */}
      <path
        d="M 128.5 36.5 C 128 40 127.5 43 127.3 45.2 M 131.5 36.5 C 132 40 132.5 43 132.7 45.2"
        fill="none"
        stroke={p.line}
        strokeOpacity="0.32"
        strokeWidth="0.8"
        strokeLinecap="round"
      />
      <path
        d="M 126.9 45.8 C 125.9 46.6 126.6 47.5 128.4 47.3 M 133.1 45.8 C 134.1 46.6 133.4 47.5 131.6 47.3"
        fill="none"
        stroke={p.line}
        strokeOpacity="0.6"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      <ellipse cx="127.4" cy="46.5" rx="0.65" ry="0.4" fill={p.deep} fillOpacity="0.6" />
      <ellipse cx="132.6" cy="46.5" rx="0.65" ry="0.4" fill={p.deep} fillOpacity="0.6" />
      {/* mouth and chin */}
      <path
        d="M 124.8 51.2 C 127 50.2 128.6 50.6 130 50.6 C 131.4 50.6 133 50.2 135.2 51.2"
        fill="none"
        stroke={p.line}
        strokeOpacity="0.72"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M 126 51.9 C 128 53.4 132 53.4 134 51.9"
        fill="none"
        stroke={p.line}
        strokeOpacity="0.42"
        strokeWidth="0.8"
        strokeLinecap="round"
      />
      <path
        d="M 127 57.2 C 129 58.6 131 58.6 133 57.2"
        fill="none"
        stroke={p.line}
        strokeOpacity="0.28"
        strokeWidth="0.8"
        strokeLinecap="round"
      />
    </g>
  );
}

function HeadBack({ p, gradId }: { p: Palette; gradId: string }) {
  return (
    <g className="body-head">
      <path
        d="M 120 54 C 121 63 120 71 117 77 C 121 81 126 82 130 82 C 134 82 139 81 143 77 C 140 71 139 63 140 54 Z"
        fill={`url(#${gradId})`}
        stroke={p.line}
        strokeOpacity="0.5"
        strokeWidth="0.9"
      />
      <path
        d="M 122 63 C 124 68 127 72 130 76 M 138 63 C 136 68 133 72 130 76"
        fill="none"
        stroke={p.line}
        strokeOpacity="0.26"
        strokeWidth="0.8"
        strokeLinecap="round"
      />
      <ellipse
        cx="114"
        cy="38"
        rx="3.2"
        ry="6.4"
        fill={`url(#${gradId})`}
        stroke={p.line}
        strokeOpacity="0.5"
        strokeWidth="0.8"
      />
      <ellipse
        cx="146"
        cy="38"
        rx="3.2"
        ry="6.4"
        fill={`url(#${gradId})`}
        stroke={p.line}
        strokeOpacity="0.5"
        strokeWidth="0.8"
      />
      {/* short hair on the back of the head, faded at the neckline */}
      <path
        d="M 114 32 C 112 18 119 8 130 8 C 141 8 148 18 146 32 C 145 40 142 46 138 50 C 134 53 126 53 122 50 C 118 46 115 40 114 32 Z"
        fill={p.hair}
      />
      <path
        d="M 117 38 C 121 45 126 49 130 51 C 134 49 139 45 143 38 C 140 45 136 50 130 52 C 124 50 120 45 117 38 Z"
        fill={p.sh}
        fillOpacity="0.3"
      />
      <path
        d="M 120 15 C 124 11 132 10 138 13"
        fill="none"
        stroke={p.hairHi}
        strokeOpacity="0.32"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

    </g>
  );
}

/* ------------------------------ Muscle overlays --------------------------- */

function FrontMuscles({ loads, uid }: { loads: Record<MuscleKey, number>; uid: string }) {
  return (
    <g className="body-muscles" fill={MINT} stroke={MINT_DEEP} strokeWidth="0.9" strokeLinejoin="round">
      {/* Upper body: neck, shoulders, chest, biceps, forearms */}
      <g {...heat(loads.upper)}>
        <Pair id={`${uid}-delt-f`}>
          <path d="M 100 90 C 91 92 85 100 86 114 C 87 122 92 126 98 122 C 104 114 107 102 104 92 Z" />
        </Pair>
        <Pair id={`${uid}-pec-f`}>
          <path d="M 131 106 C 140 100 152 104 159 112 C 161 122 157 133 148 138 C 140 141 134 138 131 130 Z" />
        </Pair>
        <Pair id={`${uid}-bic-f`}>
          <path d="M 88 127 C 86 140 84 151 82 162 L 92 165 C 94 152 98 140 102 130 Z" />
        </Pair>
        <Pair id={`${uid}-fore-f`}>
          <path d="M 79 168 C 76 182 74 198 73 214 L 83 216 C 85 200 87 184 91 170 Z" />
        </Pair>
        <Pair id={`${uid}-scm-f`}>
          <path d="M 132 58 L 135 73 L 131 75 Z" />
        </Pair>
      </g>

      {/* Core: abs, obliques, serratus */}
      <g {...heat(loads.core)}>
        <rect x="131.5" y="142" width="8" height="14" rx="3" />
        <rect x="131.5" y="160" width="8" height="14" rx="3" />
        <rect x="131.5" y="177" width="8" height="14" rx="3" />
        <rect x="120.5" y="142" width="8" height="14" rx="3" />
        <rect x="120.5" y="160" width="8" height="14" rx="3" />
        <rect x="120.5" y="177" width="8" height="14" rx="3" />
        <path d="M 131.5 193 L 139.5 193 L 138.5 205 C 136.5 207.5 133.5 207.5 131.5 205 Z" />
        <path d="M 128.5 193 L 120.5 193 L 121.5 205 C 123.5 207.5 126.5 207.5 128.5 205 Z" />
        <Pair id={`${uid}-obl-f`}>
          <path d="M 111 144 C 107 157 106 173 109 189 L 117 187 C 114 173 115 158 119 147 Z" />
        </Pair>
        <Pair id={`${uid}-ser-f`}>
          <path d="M 105 152 L 111 155 L 110 160 L 104 157 Z" opacity="0.8" />
          <path d="M 104 161 L 110 164 L 109 169 L 103 166 Z" opacity="0.8" />
          <path d="M 103 170 L 109 173 L 108 178 L 102 175 Z" opacity="0.8" />
        </Pair>
      </g>

      {/* Quads: three heads per leg */}
      <g {...heat(loads.quads)}>
        <Pair id={`${uid}-quad-f`}>
          <path d="M 149 245 C 156 259 156 280 150 296 L 144 296 C 146 280 146 260 143 246 Z" />
          <path d="M 137 246 C 135 264 135 282 137 296 L 144 296 C 144 282 144 264 143 246 Z" />
          <path d="M 132 252 C 131 266 131 282 133 294 C 136 298 140 296 141 290 C 140 276 140 262 140 252 Z" />
        </Pair>
      </g>

      {/* Calves: shin muscle on the front */}
      <g {...heat(loads.calves)}>
        <Pair id={`${uid}-calf-f`}>
          <path d="M 138 306 C 136 324 136 346 138 366 L 145 366 C 144 346 144 324 145 306 Z" />
        </Pair>
      </g>
    </g>
  );
}

function BackMuscles({ loads, uid }: { loads: Record<MuscleKey, number>; uid: string }) {
  return (
    <g className="body-muscles" fill={MINT} stroke={MINT_DEEP} strokeWidth="0.9" strokeLinejoin="round">
      {/* Upper back: traps, rear delts, scapula, lats, triceps, forearms */}
      <g {...heat(loads.upper)}>
        <Pair id={`${uid}-trap-b`}>
          <path d="M 131 82 C 141 84 151 90 160 98 C 153 106 143 110 131 110 Z" />
        </Pair>
        <Pair id={`${uid}-delt-b`}>
          <path d="M 100 90 C 91 92 85 100 86 114 C 87 122 92 126 98 122 C 104 114 107 102 104 92 Z" />
        </Pair>
        <Pair id={`${uid}-scap-b`}>
          <path d="M 131 112 C 141 108 152 111 158 119 C 157 130 148 138 136 140 L 131 132 Z" />
        </Pair>
        <Pair id={`${uid}-lat-b`}>
          <path d="M 156 135 C 160 148 160 163 154 177 L 146 173 C 149 160 149 146 146 137 Z" />
        </Pair>
        <Pair id={`${uid}-tri-b`}>
          <path d="M 88 127 C 86 140 84 151 82 162 L 92 165 C 94 152 98 140 102 130 Z" />
        </Pair>
        <Pair id={`${uid}-fore-b`}>
          <path d="M 79 168 C 76 182 74 198 73 214 L 83 216 C 85 200 87 184 91 170 Z" />
        </Pair>
      </g>

      {/* Core: erector spinae and lower back */}
      <g {...heat(loads.core)}>
        <Pair id={`${uid}-erector-b`}>
          <path d="M 131.5 146 C 136 149 139 155 138 162 L 137 202 C 134 202 132 198 131.5 192 Z" />
          <path d="M 108 156 C 105 170 105 186 109 200 L 116 196 C 113 184 113 168 116 156 Z" opacity="0.75" />
        </Pair>
      </g>

      {/* Glutes */}
      <g {...heat(loads.glutes)}>
        <Pair id={`${uid}-glute-b`}>
          <path d="M 131.5 211 C 141 205 153 209 155 221 C 156 233 149 243 139 245 C 134 245 131.5 240 131.5 232 Z" />
          <path d="M 143 202 C 149 203 155 207 157 213 C 152 215 146 214 142 211 Z" opacity="0.85" />
        </Pair>
      </g>

      {/* Hamstrings */}
      <g {...heat(loads.hamstrings)}>
        <Pair id={`${uid}-ham-b`}>
          <path d="M 145 252 C 152 264 153 280 150 296 L 143 296 C 145 280 145 264 143 252 Z" />
          <path d="M 132 252 C 131 266 132 282 134 296 L 141 296 C 142 282 142 266 141 252 Z" />
        </Pair>
      </g>

      {/* Calves: gastrocnemius heads and soleus */}
      <g {...heat(loads.calves)}>
        <Pair id={`${uid}-calf-b`}>
          <path d="M 146 305 C 153 315 153 335 148 352 L 143 350 C 145 335 145 320 142 307 Z" />
          <path d="M 140 307 C 135 317 133 332 136 350 L 143 350 C 142 335 142 320 141 307 Z" />
          <path d="M 139 352 C 137 360 137 367 139 373 L 146 373 C 147 366 147 358 146 352 Z" opacity="0.8" />
        </Pair>
      </g>
    </g>
  );
}

/* --------------------------------- Figure --------------------------------- */

export default function BodyMap({
  loads,
  view,
  periodLabel,
  look,
}: {
  loads: Record<MuscleKey, number>;
  view: BodyView;
  periodLabel: string;
  look: BodyLook;
}) {
  const raw = useId();
  const uid = `bm-${raw.replace(/[^a-zA-Z0-9]/g, '')}`;
  const p = paletteFor(look);
  const gradId = `${uid}-skin`;
  const glowId = `${uid}-glow`;

  return (
    <svg
      className="body-svg"
      viewBox="0 0 260 440"
      role="img"
      aria-label={`Muscle map, ${view} view, showing training load over the ${periodLabel}. Mint areas carried more load.`}
    >
      <defs>
        <linearGradient id={gradId} x1="0.12" y1="0" x2="0.92" y2="1">
          <stop offset="0%" stopColor={p.hi} />
          <stop offset="42%" stopColor={p.skin} />
          <stop offset="100%" stopColor={p.sh} />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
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
        <ellipse cx="130" cy="406" rx="64" ry="11" fill={`url(#${glowId})`} />
        <ellipse cx="130" cy="408" rx="84" ry="14.5" fill="none" stroke="rgba(36, 36, 34, 0.22)" strokeWidth="1.2" />
        <ellipse cx="130" cy="408" rx="56" ry="9" fill="none" stroke="rgba(36, 36, 34, 0.14)" strokeWidth="1" />
      </g>

      <g className="body-figure">
        <Legs p={p} uid={uid} gradId={gradId} />
        <Arms p={p} uid={uid} gradId={gradId} triceps={view === 'back'} />
        {view === 'front' ? (
          <TorsoFront p={p} gradId={gradId} />
        ) : (
          <TorsoBack p={p} gradId={gradId} />
        )}
        {view === 'front' ? <HeadFront p={p} gradId={gradId} /> : <HeadBack p={p} gradId={gradId} />}
        <Shorts back={view === 'back'} />
      </g>

      {view === 'front' ? <FrontMuscles loads={loads} uid={uid} /> : <BackMuscles loads={loads} uid={uid} />}
    </svg>
  );
}
