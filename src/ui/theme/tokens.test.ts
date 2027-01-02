import { describe, expect, it } from 'vitest';
import css from '../../styles/tokens.css?raw';
import { THEME_COLORS } from './appearance';
import { composite, contrastRatio, parseOklch, toHex, type Rgba } from './color';

/** Liest die Token-Blöcke für dunkel und hell aus der CSS-Datei. */
function readThemes(): Record<'dark' | 'light', Record<string, Rgba>> {
  const block = (selector: RegExp): Record<string, Rgba> => {
    const m = selector.exec(css);
    if (!m?.[1]) throw new Error('Token-Block nicht gefunden');
    const vars: Record<string, Rgba> = {};
    for (const [, name, value] of m[1].matchAll(/--([\w-]+):\s*(oklch\([^)]*\))/g)) {
      if (name && value) vars[name] = parseOklch(value);
    }
    return vars;
  };
  return {
    dark: block(/:root\[data-theme='dark'\]\s*\{([^}]*)\}/),
    light: block(/:root\[data-theme='light'\]\s*\{([^}]*)\}/),
  };
}

const themes = readThemes();

/** [Vordergrund, Hintergrund, Mindestkontrast]. Hintergrund mit „a+b“ = a über b gelegt. */
const PAIRS: [string, string, number][] = [
  // Fließtext und Überschriften
  ['fg', 'canvas', 4.5],
  ['fg', 'surface', 4.5],
  ['fg', 'surface-2', 4.5],
  ['fg', 'surface-3', 4.5],
  ['muted', 'canvas', 4.5],
  ['muted', 'surface', 4.5],
  ['muted', 'surface-2', 4.5],
  // Tieferer Grund unter Blättern
  ['muted', 'floor+canvas', 4.5],
  ['accent', 'floor+canvas', 4.5],
  // Seitenleiste, Tab-Leiste aus Glas (mit Linse unter dem gewählten Tab), Klangfiguren-Platte
  ['fg', 'rail', 4.5],
  ['muted', 'rail', 4.5],
  ['accent', 'rail', 4.5],
  ['fg', 'glass+canvas', 4.5],
  ['muted', 'glass+canvas', 4.5],
  ['accent', 'lens+glass+canvas', 4.5],
  ['fg', 'glass+surface', 4.5],
  ['accent', 'lens+glass+surface', 4.5],
  ['fg', 'plate', 4.5],
  ['muted', 'plate', 4.5],
  ['sand', 'plate', 3],
  ['sand', 'surface', 3],
  // Akzent als Text (Links, aktive Navigation) und Text auf Akzentflächen
  ['accent', 'canvas', 4.5],
  ['accent', 'surface', 4.5],
  ['accent', 'accent-soft+surface', 4.5],
  ['accent', 'accent-soft+canvas', 4.5],
  ['accent-fg', 'accent', 4.5],
  ['accent-fg', 'accent-hover', 4.5],
  // Zweite Knöpfe und gedrückte Zeilen: Füllung über Fläche und Grund
  ['fg', 'fill+surface', 4.5],
  ['fg', 'fill+canvas', 4.5],
  ['fg', 'fill-hover+surface', 4.5],
  ['danger', 'fill+surface', 4.5],
  ['accent', 'fill+surface', 4.5],
  // Rückmeldungen (Text auf Fläche und auf getönter Fläche)
  ['success', 'surface', 4.5],
  ['success', 'success-soft+surface', 4.5],
  ['danger', 'surface', 4.5],
  ['danger', 'danger-soft+surface', 4.5],
  ['warning', 'surface', 4.5],
  ['warning', 'warning-soft+surface', 4.5],
  // Rückmeldeblatt: Lob, Lösung, Hinweise und die Serien-Plakette darauf
  ['success', 'sheet-right+surface', 4.5],
  ['fg', 'sheet-right+surface', 4.5],
  ['danger', 'sheet-wrong+surface', 4.5],
  ['fg', 'sheet-wrong+surface', 4.5],
  ['muted', 'sheet-wrong+surface', 4.5],
  ['fg', 'surface-2+sheet-wrong+surface', 4.5],
  ['accent', 'sheet-right+surface', 4.5],
  ['accent', 'sheet-wrong+surface', 4.5],
  ['fg', 'fill+sheet-wrong+surface', 4.5],
  ['fg', 'fill+sheet-right+surface', 4.5],
  // Nicht-Text: Rahmen von Bedienelementen und Fokusring (WCAG 1.4.11)
  ['border-strong', 'canvas', 3],
  ['border-strong', 'surface', 3],
  ['accent', 'surface-2', 3],
];

describe.each(['dark', 'light'] as const)('Design-Tokens (%s)', (theme) => {
  const t = themes[theme];
  const get = (name: string): Rgba => {
    if (name.includes('+')) {
      // „a+b+c“: a über (b über c).
      const [top = '', ...rest] = name.split('+');
      return composite(get(top), get(rest.join('+')));
    }
    const c = t[name];
    if (!c) throw new Error(`Token fehlt: ${name}`);
    return c;
  };

  it.each(PAIRS)('%s auf %s erreicht mindestens %s:1', (fg, bg, min) => {
    expect(contrastRatio(get(fg), get(bg))).toBeGreaterThanOrEqual(min);
  });

  it('Statusleiste und Browserleiste tragen die Farbe des Grunds', () => {
    expect(THEME_COLORS[theme]).toBe(toHex(get('canvas')));
  });
});
