/**
 * Zeichnet die Klangplatte als Gegenstand: gedrehtes Metall mit Patina, Drehrillen und
 * Lichtkante (das Licht kommt von einer Lampe links oben), darauf Sandkörner mit Schatten.
 *
 * Die Platte selbst ändert sich nur mit Größe und Farbschema und wird einmal in eine
 * Hintergrund-Leinwand gemalt. Pro Bild kommen nur Wellenringe und Körner dazu.
 */
import { createRng } from '@/generators/rng';
import { oklchToRgba } from '@/ui/theme/color';
import type { SandSim } from './plate-sim';
import { WAVE_MS, WAVE_TAIL, waveFront } from './plate-sim';

export interface Lch {
  l: number;
  c: number;
  h: number;
}

export interface PlatePalette {
  dark: boolean;
  plate: Lch;
  edge: Lch;
  sand: Lch;
  accent: Lch;
}

/** Richtung zur Lampe (links oben), Winkel im Bildschirm-Koordinatensystem. */
const LIGHT = (-118 * Math.PI) / 180;
/** Plattenrand relativ zur halben Leinwand. */
export const EDGE = 0.985;

const FALLBACK: Record<'dark' | 'light', Omit<PlatePalette, 'dark'>> = {
  dark: {
    plate: { l: 0.3, c: 0.04, h: 198 },
    edge: { l: 0.42, c: 0.045, h: 196 },
    sand: { l: 0.93, c: 0.035, h: 88 },
    accent: { l: 0.83, c: 0.12, h: 82 },
  },
  light: {
    plate: { l: 0.93, c: 0.02, h: 192 },
    edge: { l: 0.8, c: 0.03, h: 194 },
    sand: { l: 0.36, c: 0.05, h: 205 },
    accent: { l: 0.5, c: 0.1, h: 62 },
  },
};

/** Liest `oklch(L C H)` (L als Zahl oder Prozent). */
export function parseLch(input: string): Lch | null {
  const m = /oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)/.exec(input.trim());
  if (!m) return null;
  const [, l = '0', pct, c = '0', h = '0'] = m;
  return { l: pct ? Number(l) / 100 : Number(l), c: Number(c), h: Number(h) };
}

/** Farben der Platte aus den Design-Tokens (mit Rückfall auf die Werte aus tokens.css). */
export function readPalette(root: Element = document.documentElement): PlatePalette {
  const style = getComputedStyle(root);
  const token = (name: string) => parseLch(style.getPropertyValue(name));
  const plate = token('--plate');
  const dark = plate ? plate.l < 0.6 : root.getAttribute('data-theme') !== 'light';
  const base = FALLBACK[dark ? 'dark' : 'light'];
  return {
    dark,
    plate: plate ?? base.plate,
    edge: token('--plate-edge') ?? base.edge,
    sand: token('--sand') ?? base.sand,
    accent: token('--accent') ?? base.accent,
  };
}

/** Canvas-Farbe aus OKLCH, mit Verschiebung der Helligkeit und Deckkraft. */
export function rgba(color: Lch, dl = 0, alpha = 1, dc = 0, dh = 0): string {
  const c = oklchToRgba(
    Math.min(1, Math.max(0, color.l + dl)),
    Math.max(0, color.c + dc),
    color.h + dh,
  );
  const ch = (v: number) => Math.round(v * 255);
  return `rgba(${String(ch(c.r))},${String(ch(c.g))},${String(ch(c.b))},${String(Math.round(alpha * 1000) / 1000)})`;
}

/** Lampenlicht und Schattenfarbe je Farbschema. */
function lights(p: PlatePalette): { light: Lch; shade: Lch } {
  return p.dark
    ? { light: { l: 0.97, c: 0.03, h: 85 }, shade: { l: 0.12, c: 0.03, h: 210 } }
    : { light: { l: 1, c: 0, h: 0 }, shade: { l: 0.3, c: 0.035, h: 210 } };
}

function canvas2d(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  const el = document.createElement('canvas');
  el.width = size;
  el.height = size;
  const ctx = el.getContext('2d');
  return ctx ? [el, ctx] : null;
}

function disc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(0, r), 0, Math.PI * 2);
}

/** Glanz auf gedrehtem Metall: zwei helle Keile zur Lampe hin und gegenüber. */
function paintSheen(
  ctx: CanvasRenderingContext2D,
  c: number,
  r: number,
  light: Lch,
  shade: Lch,
  strength: number,
): void {
  if (typeof ctx.createConicGradient !== 'function') return;
  const sheet = canvas2d(ctx.canvas.width);
  if (!sheet) return;
  const [el, s] = sheet;
  const bright = s.createConicGradient(LIGHT, c, c);
  bright.addColorStop(0, rgba(light, 0, 0.2 * strength));
  bright.addColorStop(0.045, rgba(light, 0, 0));
  bright.addColorStop(0.455, rgba(light, 0, 0));
  bright.addColorStop(0.5, rgba(light, 0, 0.1 * strength));
  bright.addColorStop(0.545, rgba(light, 0, 0));
  bright.addColorStop(0.955, rgba(light, 0, 0));
  bright.addColorStop(1, rgba(light, 0, 0.2 * strength));
  s.fillStyle = bright;
  disc(s, c, c, r);
  s.fill();
  // Quer zum Licht wirkt gedrehtes Metall dunkler.
  const dim = s.createConicGradient(LIGHT + Math.PI / 2, c, c);
  dim.addColorStop(0, rgba(shade, 0, 0.1 * strength));
  dim.addColorStop(0.09, rgba(shade, 0, 0));
  dim.addColorStop(0.41, rgba(shade, 0, 0));
  dim.addColorStop(0.5, rgba(shade, 0, 0.1 * strength));
  dim.addColorStop(0.59, rgba(shade, 0, 0));
  dim.addColorStop(0.91, rgba(shade, 0, 0));
  dim.addColorStop(1, rgba(shade, 0, 0.1 * strength));
  s.fillStyle = dim;
  disc(s, c, c, r);
  s.fill();
  // Zur Mitte hin laufen die Keile spitz aus.
  s.globalCompositeOperation = 'destination-in';
  const fade = s.createRadialGradient(c, c, 0, c, c, r);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(0.5, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,0.75)');
  s.fillStyle = fade;
  s.fillRect(0, 0, el.width, el.height);
  ctx.drawImage(el, 0, 0);
}

/** Messing-Medaillon in der Mitte (für Platten ohne Abspielknopf). */
function paintBoss(ctx: CanvasRenderingContext2D, c: number, r: number, p: PlatePalette): void {
  const { light, shade } = lights(p);
  const brass = p.dark ? p.accent : { l: 0.7, c: 0.11, h: 78 };
  // Schatten auf der Platte
  ctx.fillStyle = rgba(shade, 0, p.dark ? 0.45 : 0.22);
  disc(ctx, c + r * 0.06, c + r * 0.12, r * 1.04);
  ctx.fill();
  const body = ctx.createRadialGradient(c - r * 0.35, c - r * 0.45, 0, c, c, r * 1.05);
  body.addColorStop(0, rgba(brass, 0.08, 1, -0.02));
  body.addColorStop(0.55, rgba(brass, 0, 1));
  body.addColorStop(1, rgba(brass, -0.16, 1, -0.02, -6));
  ctx.fillStyle = body;
  disc(ctx, c, c, r);
  ctx.fill();
  ctx.save();
  disc(ctx, c, c, r);
  ctx.clip();
  const step = Math.max(1, r / 14);
  for (let rr = step; rr < r; rr += step) {
    ctx.strokeStyle = rgba(rr % (step * 2) < step ? light : shade, 0, 0.07);
    ctx.lineWidth = step * 0.5;
    disc(ctx, c, c, rr);
    ctx.stroke();
  }
  paintSheen(ctx, c, r, light, shade, 1.6);
  ctx.restore();
  ctx.lineWidth = Math.max(1, r * 0.08);
  const rim = ctx.createLinearGradient(c - r, c - r, c + r, c + r);
  rim.addColorStop(0, rgba(light, 0, 0.55));
  rim.addColorStop(1, rgba(shade, 0, 0.45));
  ctx.strokeStyle = rim;
  disc(ctx, c, c, r - ctx.lineWidth / 2);
  ctx.stroke();
}

/**
 * Die Platte ohne Sand: Patina, Drehrillen, Glanz, Lichtkante. Gibt null zurück, wenn kein
 * 2D-Kontext verfügbar ist.
 */
export function paintBase(size: number, p: PlatePalette): HTMLCanvasElement | null {
  const made = canvas2d(size);
  if (!made) return null;
  const [el, ctx] = made;
  const c = size / 2;
  const r = c * EDGE;
  const { light, shade } = lights(p);
  const rng = createRng(0x9a7e);

  ctx.save();
  disc(ctx, c, c, r);
  ctx.clip();

  // Lampenlicht: hell links oben, zum Rand hin dunkler.
  const lx = c + Math.cos(LIGHT) * r * 0.5;
  const ly = c + Math.sin(LIGHT) * r * 0.5;
  const base = ctx.createRadialGradient(lx, ly, 0, lx, ly, r * 1.75);
  base.addColorStop(0, rgba(p.plate, p.dark ? 0.065 : 0.035));
  base.addColorStop(0.5, rgba(p.plate, 0.012));
  base.addColorStop(1, rgba(p.plate, p.dark ? -0.06 : -0.045));
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Patina: weiche Grünspanflecken.
  for (let k = 0; k < 16; k++) {
    const a = rng.next() * Math.PI * 2;
    const d = Math.sqrt(rng.next()) * r * 0.9;
    const x = c + Math.cos(a) * d;
    const y = c + Math.sin(a) * d;
    const rad = r * (0.12 + rng.next() * 0.24);
    const spot = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const tone = { l: p.plate.l + (rng.next() - 0.5) * 0.06, c: p.plate.c + 0.025, h: 172 };
    spot.addColorStop(0, rgba(tone, 0, p.dark ? 0.09 : 0.07));
    spot.addColorStop(1, rgba(tone, 0, 0));
    ctx.fillStyle = spot;
    disc(ctx, x, y, rad);
    ctx.fill();
  }

  // Drehrillen: feine, ungleich helle Ringe wie auf der Drehbank.
  const step = Math.max(1.2, size / 300);
  ctx.lineWidth = step * 0.55;
  for (let rr = step; rr < r; rr += step) {
    const bright = rng.next() < 0.5;
    ctx.strokeStyle = bright
      ? rgba(light, 0, (p.dark ? 0.018 : 0.08) + rng.next() * (p.dark ? 0.03 : 0.1))
      : rgba(shade, 0, (p.dark ? 0.03 : 0.012) + rng.next() * (p.dark ? 0.045 : 0.03));
    disc(ctx, c, c, rr);
    ctx.stroke();
  }

  paintSheen(ctx, c, r, light, shade, p.dark ? 1 : 1.4);

  // Der Rand fällt leicht ab: Schatten innen am Rand.
  const rimShade = ctx.createRadialGradient(c, c, r * 0.82, c, c, r);
  rimShade.addColorStop(0, rgba(shade, 0, 0));
  rimShade.addColorStop(1, rgba(shade, 0, p.dark ? 0.32 : 0.12));
  ctx.fillStyle = rimShade;
  disc(ctx, c, c, r);
  ctx.fill();
  ctx.restore();

  // Lichtkante: oben links fängt der Rand das Licht, unten rechts liegt er im Schatten.
  const bevel = Math.max(1.5, size / 170);
  ctx.lineWidth = bevel;
  const lit =
    typeof ctx.createConicGradient === 'function'
      ? ctx.createConicGradient(LIGHT, c, c)
      : ctx.createLinearGradient(c - r, c - r, c + r, c + r);
  lit.addColorStop(0, rgba(light, 0, p.dark ? 0.55 : 0.9));
  lit.addColorStop(0.25, rgba(light, 0, p.dark ? 0.08 : 0.3));
  lit.addColorStop(0.5, rgba(shade, 0, p.dark ? 0.55 : 0.18));
  lit.addColorStop(0.75, rgba(light, 0, p.dark ? 0.08 : 0.3));
  lit.addColorStop(1, rgba(light, 0, p.dark ? 0.55 : 0.9));
  ctx.strokeStyle = lit;
  disc(ctx, c, c, r - bevel * 1.5);
  ctx.stroke();
  ctx.lineWidth = Math.max(1, size / 360);
  ctx.strokeStyle = rgba(p.edge, p.dark ? 0.02 : -0.04, 0.95);
  disc(ctx, c, c, r - ctx.lineWidth / 2);
  ctx.stroke();

  return el;
}

/** Messing-Medaillon als eigene Ebene: liegt über dem Sand (dort bleibt kein Korn liegen). */
export function paintBossLayer(size: number, p: PlatePalette): HTMLCanvasElement | null {
  const made = canvas2d(size);
  if (!made) return null;
  const [el, ctx] = made;
  const c = size / 2;
  paintBoss(ctx, c, c * EDGE * 0.15, p);
  return el;
}

export interface GrainSprites {
  /** Drei Korntöne (hell, mittel, dunkel), je mit Licht oben links. */
  grains: CanvasImageSource[];
  shadow: CanvasImageSource;
  grainSize: number;
  shadowSize: number;
  /** Korndurchmesser in Leinwand-Pixeln. */
  grain: number;
}

/** Vorgezeichnete Körner und ihr Schatten (schnell per drawImage zu stempeln). */
export function makeSprites(p: PlatePalette, grain: number): GrainSprites | null {
  const { shade } = lights(p);
  const grainSize = Math.ceil(grain * 1.6) + 2;
  const tones: [Lch, number][] = p.dark
    ? [
        [p.sand, 1],
        [{ l: Math.min(0.99, p.sand.l + 0.04), c: p.sand.c * 0.6, h: p.sand.h + 4 }, 0.86],
        [{ l: p.sand.l - 0.1, c: p.sand.c + 0.02, h: p.sand.h - 8 }, 1.12],
      ]
    : [
        [p.sand, 1],
        [{ l: p.sand.l + 0.09, c: p.sand.c * 0.9, h: p.sand.h - 5 }, 0.86],
        [{ l: p.sand.l - 0.07, c: p.sand.c, h: p.sand.h + 5 }, 1.12],
      ];
  const grains: CanvasImageSource[] = [];
  for (const [tone, factor] of tones) {
    const made = canvas2d(grainSize);
    if (!made) return null;
    const [el, ctx] = made;
    const c = grainSize / 2;
    const r = (grain * factor) / 2;
    const g = ctx.createRadialGradient(c - r * 0.35, c - r * 0.4, 0, c, c, r * 1.15);
    g.addColorStop(0, rgba(tone, p.dark ? 0.05 : 0.14));
    g.addColorStop(0.55, rgba(tone));
    g.addColorStop(1, rgba(tone, p.dark ? -0.13 : -0.06));
    ctx.fillStyle = g;
    disc(ctx, c, c, r);
    ctx.fill();
    grains.push(el);
  }
  const shadowSize = Math.ceil(grain * 2.2) + 2;
  const made = canvas2d(shadowSize);
  if (!made) return null;
  const [shadow, sctx] = made;
  const sc = shadowSize / 2;
  const sg = sctx.createRadialGradient(sc, sc, 0, sc, sc, grain * 0.95);
  sg.addColorStop(0, rgba(shade, 0, p.dark ? 0.5 : 0.26));
  sg.addColorStop(1, rgba(shade, 0, 0));
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, shadowSize, shadowSize);
  return { grains, shadow, grainSize, shadowSize, grain };
}

/** Schlüssel eines Farbschemas für die Ablage fertig gemalter Ebenen. */
function paletteKey(p: PlatePalette): string {
  const part = (c: Lch) => `${c.l.toFixed(3)} ${c.c.toFixed(3)} ${c.h.toFixed(1)}`;
  return [p.dark ? 'd' : 'l', part(p.plate), part(p.edge), part(p.sand), part(p.accent)].join('|');
}

/**
 * Kleine Ablage, die das zuletzt Benutzte behält. Jede Frage baut ihre Platte neu auf; Metall,
 * Medaillon und Körner werden trotzdem nur einmal je Größe und Farbschema gemalt.
 */
export function remember<T>(store: Map<string, T>, key: string, make: () => T, limit: number): T {
  const hit = store.get(key);
  if (hit !== undefined) {
    store.delete(key);
    store.set(key, hit);
    return hit;
  }
  const made = make();
  store.set(key, made);
  for (const old of store.keys()) {
    if (store.size <= limit) break;
    store.delete(old);
  }
  return made;
}

const bases = new Map<string, HTMLCanvasElement | null>();
const bossLayers = new Map<string, HTMLCanvasElement | null>();
const spriteSets = new Map<string, GrainSprites | null>();

/** Wie `paintBase`, aus der Ablage (Leinwände sind groß, daher nur wenige). */
export function plateBase(size: number, p: PlatePalette): HTMLCanvasElement | null {
  return remember(bases, `${String(size)}|${paletteKey(p)}`, () => paintBase(size, p), 4);
}

/** Wie `paintBossLayer`, aus der Ablage. */
export function plateBossLayer(size: number, p: PlatePalette): HTMLCanvasElement | null {
  return remember(bossLayers, `${String(size)}|${paletteKey(p)}`, () => paintBossLayer(size, p), 2);
}

/**
 * Tauscht die Körner gegen ImageBitmaps, sobald diese fertig sind: Tausende kleine Stempel pro
 * Bild gehen damit spürbar schneller (in Chromium rund ein Fünftel). Bis dahin und ohne
 * `createImageBitmap` stempeln die Leinwände selbst.
 */
function upgradeSprites(set: GrainSprites): void {
  if (typeof createImageBitmap !== 'function') return;
  set.grains.forEach((sprite, i) => {
    createImageBitmap(sprite).then(
      (bitmap) => {
        set.grains[i] = bitmap;
      },
      () => undefined,
    );
  });
  createImageBitmap(set.shadow).then(
    (bitmap) => {
      set.shadow = bitmap;
    },
    () => undefined,
  );
}

/** Wie `makeSprites`, aus der Ablage. */
export function plateSprites(p: PlatePalette, grain: number): GrainSprites | null {
  return remember(
    spriteSets,
    `${grain.toFixed(3)}|${paletteKey(p)}`,
    () => {
      const set = makeSprites(p, grain);
      if (set) upgradeSprites(set);
      return set;
    },
    8,
  );
}

/** Ein Bild: Platte, Wellenringe, Schatten, Körner. */
export function paintFrame(
  ctx: CanvasRenderingContext2D,
  size: number,
  base: HTMLCanvasElement | null,
  sprites: GrainSprites,
  sim: SandSim,
  p: PlatePalette,
  now: number,
  top: HTMLCanvasElement | null = null,
): void {
  ctx.clearRect(0, 0, size, size);
  if (base) ctx.drawImage(base, 0, 0);
  const c = size / 2;
  const r = c * EDGE;
  const { light, shade } = lights(p);

  // Wellenringe: eine helle und eine dunkle Flanke, die nach außen laufen und verblassen.
  for (const wave of sim.waves) {
    const u = (now - wave.start) / WAVE_MS;
    if (u <= 0 || u >= 1 + WAVE_TAIL) continue;
    const front = waveFront(Math.min(1, u)) * r;
    const fade = Math.min(1, u / 0.06) * (u < 1 ? 1 - u * 0.55 : 0.45 * (1 - (u - 1) / WAVE_TAIL));
    const width = r * 0.11;
    const ring = ctx.createRadialGradient(c, c, Math.max(0, front - width), c, c, front + width);
    ring.addColorStop(0, rgba(light, 0, 0));
    ring.addColorStop(0.42, rgba(light, 0, (p.dark ? 0.26 : 0.6) * fade));
    ring.addColorStop(0.62, rgba(shade, 0, (p.dark ? 0.22 : 0.16) * fade));
    ring.addColorStop(1, rgba(shade, 0, 0));
    ctx.fillStyle = ring;
    disc(ctx, c, c, r);
    ctx.fill();
  }

  const { grains, shadow, grainSize, shadowSize, grain } = sprites;
  const pos = sim.pos;
  const half = shadowSize / 2;
  const offX = grain * 0.28 - half;
  const offY = grain * 0.42 - half;
  for (let i = 0; i < sim.count; i++) {
    const h = ((sim.z[i] ?? 0) + (sim.lift[i] ?? 0)) * r;
    ctx.drawImage(
      shadow,
      c + (pos[i * 2] ?? 0) * r + offX + h * 0.45,
      c + (pos[i * 2 + 1] ?? 0) * r + offY + h * 0.25,
    );
  }
  const gh = grainSize / 2;
  for (let b = 0; b < grains.length; b++) {
    const sprite = grains[b];
    if (!sprite) continue;
    for (let i = b; i < sim.count; i += grains.length) {
      const h = ((sim.z[i] ?? 0) + (sim.lift[i] ?? 0)) * r;
      ctx.drawImage(
        sprite,
        c + (pos[i * 2] ?? 0) * r - gh - h * 0.15,
        c + (pos[i * 2 + 1] ?? 0) * r - gh - h,
      );
    }
  }
  if (top) ctx.drawImage(top, 0, 0);
}
