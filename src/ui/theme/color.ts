/**
 * Farbrechnung für Kontrastprüfungen (WCAG 2.x).
 * OKLCH → sRGB nach Björn Ottosson, relative Luminanz und Kontrast nach WCAG.
 */

export interface Rgba {
  /** gamma-kodiert, 0..1 */
  r: number;
  g: number;
  b: number;
  a: number;
}

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

function linearToGamma(c: number): number {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

function gammaToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function oklchToRgba(l: number, c: number, hDeg: number, alpha = 1): Rgba {
  const h = (hDeg * Math.PI) / 180;
  const a = c * Math.cos(h);
  const b = c * Math.sin(h);

  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;

  const L = l_ ** 3;
  const M = m_ ** 3;
  const S = s_ ** 3;

  const r = 4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S;
  const g = -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S;
  const bl = -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S;

  return {
    r: linearToGamma(clamp01(r)),
    g: linearToGamma(clamp01(g)),
    b: linearToGamma(clamp01(bl)),
    a: alpha,
  };
}

/** Parst `oklch(L C H)` bzw. `oklch(L C H / A)`. L als Zahl (0..1) oder Prozent. */
export function parseOklch(input: string): Rgba {
  const match = /oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+))?\s*\)/.exec(
    input.trim(),
  );
  if (!match) throw new Error(`Keine OKLCH-Farbe: ${input}`);
  const [, lRaw = '0', pct, cRaw = '0', hRaw = '0', aRaw] = match;
  const l = pct ? Number(lRaw) / 100 : Number(lRaw);
  return oklchToRgba(l, Number(cRaw), Number(hRaw), aRaw === undefined ? 1 : Number(aRaw));
}

/** Legt eine (teil-)transparente Farbe über einen deckenden Hintergrund (Browser-Blending im Gamma-Raum). */
export function composite(top: Rgba, bottom: Rgba): Rgba {
  const a = top.a;
  return {
    r: top.r * a + bottom.r * (1 - a),
    g: top.g * a + bottom.g * (1 - a),
    b: top.b * a + bottom.b * (1 - a),
    a: 1,
  };
}

export function relativeLuminance(color: Rgba): number {
  return (
    0.2126 * gammaToLinear(color.r) +
    0.7152 * gammaToLinear(color.g) +
    0.0722 * gammaToLinear(color.b)
  );
}

export function contrastRatio(a: Rgba, b: Rgba): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

export function toHex(color: Rgba): string {
  const h = (x: number) =>
    Math.round(clamp01(x) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${h(color.r)}${h(color.g)}${h(color.b)}`;
}
