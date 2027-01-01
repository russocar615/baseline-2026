/**
 * How the body map figure looks. Skin and hair colors can be picked by hand,
 * or read from a photo of you (the photo also becomes your avatar).
 */
export type BodyLook = {
  skin: string;
  hair: string;
  photo?: string;
};

export const DEFAULT_BODY_LOOK: BodyLook = { skin: '#d9a683', hair: '#2c211b' };

export const SKIN_TONES: { name: string; value: string }[] = [
  { name: 'Light', value: '#f0c8a6' },
  { name: 'Fair', value: '#e3b48e' },
  { name: 'Tan', value: '#d29a6e' },
  { name: 'Olive', value: '#b9805a' },
  { name: 'Brown', value: '#8f5c3e' },
  { name: 'Deep', value: '#5e3b28' },
];

export const HAIR_COLORS: { name: string; value: string }[] = [
  { name: 'Light blond', value: '#b98f56' },
  { name: 'Brown', value: '#5a3a24' },
  { name: 'Dark brown', value: '#2f2118' },
  { name: 'Black', value: '#1d1714' },
  { name: 'Auburn', value: '#7a4326' },
  { name: 'Grey', value: '#8b8780' },
];

function clamp255(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  if (!Number.isFinite(n)) return [128, 128, 128];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => clamp255(v).toString(16).padStart(2, '0')).join('')}`;
}

/** Mix two hex colors. t = 0 gives a, t = 1 gives b. */
export function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const k = Math.max(0, Math.min(1, t));
  return rgbToHex(r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k);
}

type Sample = { r: number; g: number; b: number; n: number };

function addSample(sample: Sample, r: number, g: number, b: number) {
  sample.r += r;
  sample.g += g;
  sample.b += b;
  sample.n += 1;
}

function avgColor(sample: Sample): [number, number, number] | null {
  if (sample.n === 0) return null;
  return [sample.r / sample.n, sample.g / sample.n, sample.b / sample.n];
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not open that photo. Try a JPG or PNG.'));
    image.src = src;
  });
}

/**
 * Read a photo and build a look from it.
 * Skin comes from the average skin-like color. Hair comes from the dark tones
 * in the top part of the photo. The photo is also cropped for your avatar.
 */
export async function lookFromPhoto(file: File): Promise<BodyLook> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read that photo.'));
    reader.readAsDataURL(file);
  });
  const img = await loadImage(dataUrl);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h) throw new Error('That photo is empty.');

  const canvas = document.createElement('canvas');
  const size = 96;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Could not read that photo in this browser.');
  ctx.drawImage(img, 0, 0, w, h, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  const skin: Sample = { r: 0, g: 0, b: 0, n: 0 };
  const hair: Sample = { r: 0, g: 0, b: 0, n: 0 };

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a < 128) continue;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const skinLike = r > 78 && g > 36 && b > 18 && r > g + 6 && g >= b - 4 && r - b > 12 && lum > 60 && lum < 236;
      if (skinLike) addSample(skin, r, g, b);
      // Hair: dark tones in the top 42% of the photo.
      const darkHair = y < size * 0.42 && lum < 98 && !(skinLike && lum > 80);
      if (darkHair) addSample(hair, r, g, b);
    }
  }

  const skinAvg = avgColor(skin);
  const hairAvg = avgColor(hair);

  let skinHex = DEFAULT_BODY_LOOK.skin;
  if (skinAvg) {
    const [r, g, b] = skinAvg;
    // Keep the tone in a believable skin range.
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const clampedLum = Math.max(62, Math.min(226, lum));
    const scale = lum > 0 ? clampedLum / lum : 1;
    skinHex = rgbToHex(r * scale, g * scale, b * scale);
  }

  let hairHex = DEFAULT_BODY_LOOK.hair;
  if (hairAvg) {
    const [r, g, b] = hairAvg;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const cappedLum = Math.min(lum, 105);
    const scale = lum > 0 ? cappedLum / lum : 1;
    hairHex = rgbToHex(r * scale, g * scale, b * scale);
  }

  // Square avatar crop, a bit above the middle so a face stays in frame.
  const side = Math.min(w, h);
  const sx = Math.round((w - side) / 2);
  const sy = Math.round(Math.max(0, (h - side) * 0.12));
  const out = document.createElement('canvas');
  out.width = 144;
  out.height = 144;
  const octx = out.getContext('2d');
  let photo = '';
  if (octx) {
    octx.drawImage(img, sx, sy, side, side, 0, 0, 144, 144);
    photo = out.toDataURL('image/jpeg', 0.82);
  }

  return { skin: skinHex, hair: hairHex, ...(photo ? { photo } : {}) };
}
