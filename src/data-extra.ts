import type { MealId, Run, Split } from './data';

/* -------------------------------- Pantry --------------------------------- */

export type PantryItem = { id: string; name: string };

export const DEFAULT_PANTRY: PantryItem[] = [
  { id: 'p-eggs', name: 'Eggs' },
  { id: 'p-chicken', name: 'Chicken breast' },
  { id: 'p-salmon', name: 'Salmon fillets' },
  { id: 'p-yogurt', name: 'Greek yogurt' },
  { id: 'p-oats', name: 'Rolled oats' },
  { id: 'p-rice', name: 'Brown rice' },
  { id: 'p-pasta', name: 'Pasta' },
  { id: 'p-bread', name: 'Sourdough bread' },
  { id: 'p-bananas', name: 'Bananas' },
  { id: 'p-spinach', name: 'Baby spinach' },
  { id: 'p-broccoli', name: 'Broccoli' },
  { id: 'p-sweet-potato', name: 'Sweet potatoes' },
  { id: 'p-peanut-butter', name: 'Peanut butter' },
  { id: 'p-almonds', name: 'Almonds' },
  { id: 'p-tofu', name: 'Tofu' },
  { id: 'p-lentils', name: 'Lentils' },
  { id: 'p-protein', name: 'Protein powder' },
  { id: 'p-milk', name: 'Milk' },
  { id: 'p-cheese', name: 'Cheddar cheese' },
  { id: 'p-tortillas', name: 'Tortillas' },
];

export type PantryRecipe = {
  id: string;
  name: string;
  serving: string;
  meal: MealId;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  sugar: number;
  water: number;
  ingredients: string[]; // pantry keywords, one key can use "a|b" for options
  steps: string;
};

export const PANTRY_RECIPES: PantryRecipe[] = [
  { id: 'r-yogurt-bowl', name: 'Yogurt oat bowl', serving: '1 bowl', meal: 'breakfast', kcal: 390, protein: 24, carbs: 54, fat: 10, sugar: 18, water: 5, ingredients: ['yogurt', 'oats', 'banana'], steps: 'Layer yogurt and oats. Top with sliced banana.' },
  { id: 'r-pb-toast', name: 'Banana peanut butter toast', serving: '2 slices', meal: 'breakfast', kcal: 420, protein: 16, carbs: 54, fat: 18, sugar: 20, water: 3, ingredients: ['bread|sourdough|toast', 'peanut butter', 'banana'], steps: 'Toast the bread. Spread peanut butter and add banana slices.' },
  { id: 'r-omelette', name: 'Spinach cheese omelette', serving: '1 plate', meal: 'breakfast', kcal: 330, protein: 24, carbs: 4, fat: 24, sugar: 2, water: 4, ingredients: ['eggs', 'spinach', 'cheese'], steps: 'Whisk 2 eggs. Fold in spinach and cheese. Cook until set.' },
  { id: 'r-shake', name: 'Banana protein shake', serving: '1 shake', meal: 'snacks', kcal: 270, protein: 29, carbs: 30, fat: 4, sugar: 16, water: 12, ingredients: ['protein powder', 'banana', 'milk'], steps: 'Blend protein powder, banana and milk with ice.' },
  { id: 'r-chicken-rice', name: 'Chicken rice bowl', serving: '1 bowl', meal: 'lunch', kcal: 560, protein: 45, carbs: 66, fat: 10, sugar: 3, water: 5, ingredients: ['chicken', 'rice', 'broccoli'], steps: 'Grill the chicken. Serve over rice with steamed broccoli.' },
  { id: 'r-chicken-wrap', name: 'Chicken spinach wrap', serving: '1 wrap', meal: 'lunch', kcal: 450, protein: 36, carbs: 46, fat: 12, sugar: 4, water: 3, ingredients: ['chicken', 'tortilla|wrap', 'spinach'], steps: 'Slice the chicken. Fill a warm tortilla with chicken and spinach.' },
  { id: 'r-salmon-potato', name: 'Salmon and sweet potato', serving: '1 plate', meal: 'dinner', kcal: 590, protein: 43, carbs: 46, fat: 22, sugar: 15, water: 6, ingredients: ['salmon', 'sweet potato', 'spinach|broccoli'], steps: 'Roast salmon and sweet potato. Add greens on the side.' },
  { id: 'r-tofu-stirfry', name: 'Tofu rice stir-fry', serving: '1 bowl', meal: 'dinner', kcal: 470, protein: 25, carbs: 60, fat: 14, sugar: 7, water: 6, ingredients: ['tofu', 'rice', 'broccoli'], steps: 'Fry tofu cubes. Add broccoli and rice. Stir in soy sauce.' },
  { id: 'r-pesto-pasta', name: 'Chicken pesto pasta', serving: '1 plate', meal: 'dinner', kcal: 650, protein: 48, carbs: 68, fat: 20, sugar: 5, water: 2, ingredients: ['pasta', 'chicken', 'spinach'], steps: 'Boil pasta. Mix with sliced chicken, spinach and pesto.' },
  { id: 'r-lentil-salmon', name: 'Lentil salmon bowl', serving: '1 bowl', meal: 'dinner', kcal: 570, protein: 46, carbs: 46, fat: 22, sugar: 5, water: 8, ingredients: ['salmon', 'lentils', 'spinach'], steps: 'Cook lentils. Top with a seared salmon fillet and spinach.' },
  { id: 'r-almond-oat', name: 'Almond banana oats', serving: '1 bowl', meal: 'breakfast', kcal: 430, protein: 14, carbs: 66, fat: 14, sugar: 16, water: 4, ingredients: ['oats', 'banana', 'almonds'], steps: 'Cook oats. Top with banana and chopped almonds.' },
  { id: 'r-egg-rice', name: 'Egg and broccoli rice bowl', serving: '1 bowl', meal: 'lunch', kcal: 430, protein: 21, carbs: 56, fat: 14, sugar: 3, water: 5, ingredients: ['eggs', 'rice', 'broccoli', 'spinach'], steps: 'Fry 2 eggs. Serve over rice and greens.' },
];

export type MealIdea = PantryRecipe & {
  have: string[];
  missing: string[];
  match: number; // 0..1 share of ingredients you have
};

function normalizePantryName(value: string): string {
  return value.toLowerCase().trim();
}

/** Match each ingredient keyword against the pantry. "a|b" means either one works. */
export function pantryHas(pantry: PantryItem[], key: string): boolean {
  const options = key.split('|').map(normalizePantryName);
  return pantry.some((item) => {
    const name = normalizePantryName(item.name);
    return options.some((opt) => name.includes(opt) || opt.includes(name));
  });
}

/** Meal ideas from what you have in the house, best match first. */
export function generateMealIdeas(pantry: PantryItem[], limit = 6): MealIdea[] {
  return PANTRY_RECIPES.map((recipe) => {
    const have: string[] = [];
    const missing: string[] = [];
    recipe.ingredients.forEach((key) => {
      const label = key.split('|')[0].replace(/\b\w/g, (c) => c.toUpperCase());
      if (pantryHas(pantry, key)) have.push(label);
      else missing.push(label);
    });
    const match = recipe.ingredients.length === 0 ? 0 : have.length / recipe.ingredients.length;
    return { ...recipe, have, missing, match };
  })
    .filter((idea) => idea.have.length > 0)
    .sort((a, b) => b.match - a.match || b.have.length - a.have.length || a.kcal - b.kcal)
    .slice(0, limit);
}

/* ------------------------------- GPX import ------------------------------- */

/**
 * Turn a Garmin Connect GPX track into a Run for the Routes page.
 * The map points keep the true shape of the track. Distance comes from the points.
 * Time is used for the splits when the file has timestamps.
 */
export function parseGpxToRun(text: string): Run | null {
  try {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.querySelector('parsererror')) return null;
    let nodes = Array.from(doc.querySelectorAll('trkpt'));
    if (nodes.length < 2) nodes = Array.from(doc.querySelectorAll('rtept'));
    if (nodes.length < 2) return null;

    type GpxPoint = { lat: number; lon: number; ele: number | null; time: number | null };
    const raw: GpxPoint[] = nodes
      .map((node) => ({
        lat: parseFloat(node.getAttribute('lat') ?? ''),
        lon: parseFloat(node.getAttribute('lon') ?? ''),
        ele: node.querySelector('ele') ? parseFloat(node.querySelector('ele')!.textContent ?? '') : null,
        time: node.querySelector('time') ? Date.parse(node.querySelector('time')!.textContent ?? '') : null,
      }))
      .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon));
    if (raw.length < 2) return null;

    const maxPoints = 160;
    const step = Math.max(1, Math.ceil(raw.length / maxPoints));
    const reduced = raw.filter((_, i) => i % step === 0 || i === raw.length - 1);

    const lats = raw.map((p) => p.lat);
    const lons = raw.map((p) => p.lon);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const midLat = (((minLat + maxLat) / 2) * Math.PI) / 180;
    const cosLat = Math.max(Math.cos(midLat), 0.05);
    const xSpan = Math.max((maxLon - minLon) * cosLat, 1e-6);
    const ySpan = Math.max(maxLat - minLat, 1e-6);
    const k = Math.min(64 / xSpan, 36 / ySpan);
    const points: [number, number][] = reduced.map((p) => [
      5 + (p.lon - minLon) * cosLat * k,
      5 + (maxLat - p.lat) * k,
    ]);

    const R = 6371000;
    const rad = (deg: number) => (deg * Math.PI) / 180;
    const haversine = (a: GpxPoint, b: GpxPoint) => {
      const dLat = rad(b.lat - a.lat);
      const dLon = rad(b.lon - a.lon);
      const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
      return 2 * R * Math.asin(Math.sqrt(h));
    };

    let meters = 0;
    const cum: number[] = [0];
    const hasTime =
      raw[0].time != null &&
      raw[raw.length - 1].time != null &&
      Number.isFinite(raw[0].time) &&
      Number.isFinite(raw[raw.length - 1].time) &&
      raw[raw.length - 1].time! > raw[0].time!;
    const t0 = raw[0].time ?? 0;
    const times: number[] = [];
    raw.forEach((p, i) => {
      if (i > 0) {
        meters += haversine(raw[i - 1], p);
        cum.push(meters);
      }
      times.push(hasTime ? ((p.time ?? t0) - t0) / 1000 : 0);
    });

    const totalMiles = meters / 1609.34;
    if (!(totalMiles > 0.05)) return null;

    const splits: Split[] = [];
    if (hasTime) {
      const totalSec = Math.max(1, times[times.length - 1]);
      const timeAt = (m: number) => {
        let lo = 0;
        let hi = cum.length - 2;
        while (lo < hi) {
          const mid = (lo + hi + 1) >> 1;
          if (cum[mid] <= m) lo = mid;
          else hi = mid - 1;
        }
        const span = cum[lo + 1] - cum[lo] || 1;
        const f = (m - cum[lo]) / span;
        return times[lo] + (times[lo + 1] - times[lo]) * f;
      };
      let prevMile = 0;
      let prevTime = 0;
      for (let mile = 1; mile < totalMiles; mile += 1) {
        const t = timeAt(mile * 1609.34);
        splits.push({ miles: 1, seconds: Math.max(1, Math.round(t - prevTime)) });
        prevMile = mile;
        prevTime = t;
      }
      const rest = totalMiles - prevMile;
      if (rest > 0.02) {
        splits.push({ miles: Math.round(rest * 100) / 100, seconds: Math.max(1, Math.round(totalSec - prevTime)) });
      }
    } else {
      let left = totalMiles;
      while (left > 0.001 && splits.length < 40) {
        const part = Math.min(1, Math.round(left * 100) / 100);
        splits.push({ miles: part, seconds: Math.round(part * 510) });
        left -= part;
      }
    }
    if (splits.length === 0) splits.push({ miles: Math.round(totalMiles * 100) / 100, seconds: Math.round(totalMiles * 510) });

    const eles = raw.map((p) => p.ele).filter((e): e is number => e != null && Number.isFinite(e));
    let gain = 0;
    for (let i = 1; i < eles.length; i += 1) gain += Math.max(0, eles[i] - eles[i - 1]);
    const elevation: number[] = [];
    if (eles.length >= 2) {
      const eStep = Math.max(1, Math.floor(eles.length / 12));
      for (let i = 0; i < eles.length && elevation.length < 12; i += eStep) elevation.push(Math.round(eles[i]));
      if (elevation.length < 2) elevation.push(Math.round(eles[eles.length - 1]));
    } else {
      elevation.push(0, 0);
    }

    const start = hasTime ? new Date(raw[0].time!) : new Date();
    const day = start.toLocaleDateString('en-US', { weekday: 'long' });
    const date = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const time = start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const trkName = doc.querySelector('trk > name, metadata > name')?.textContent?.trim();
    const name = trkName && trkName.length <= 26 ? trkName : 'Last activity';

    return {
      id: 'gpx-import',
      name,
      tag: 'GPX',
      day,
      date,
      time,
      note: 'Track shape, distance and elevation come from your Garmin GPX file.',
      splits,
      points,
      elevation,
      gain: Math.round(gain),
    };
  } catch {
    return null;
  }
}
