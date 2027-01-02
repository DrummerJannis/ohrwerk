import interCss from '@fontsource-variable/inter/opsz.css?raw';
import { describe, expect, it } from 'vitest';
import { INTER_SKIPPED_SUBSETS, isSkippedInterFile } from './fallback-font';

interface Face {
  subset: string;
  ranges: [number, number][];
}

/** Die Teile von Inter in der Reihenfolge der CSS-Datei, je mit ihren Zeichenbereichen. */
function faces(): Face[] {
  const pattern = /inter-([a-z-]+?)-opsz-normal\.woff2\)[^;]*;\s*unicode-range:\s*([^;]+);/g;
  return [...interCss.matchAll(pattern)].map((match) => ({
    subset: match[1] ?? '',
    ranges: (match[2] ?? '').split(',').map((part): [number, number] => {
      const [from = '', to] = part.trim().replace(/^U\+/i, '').split('-');
      return [
        parseInt(from.replace(/\?/g, '0'), 16),
        parseInt((to ?? from).replace(/\?/g, 'F'), 16),
      ];
    }),
  }));
}

/**
 * Der Teil, den der Browser für ein Zeichen lädt: Überschneiden sich die Bereiche, gilt die zuletzt
 * erklärte Regel zuerst (CSS Fonts). So holt Chrome Đ aus dem vietnamesischen Teil, nicht aus
 * „Latein erweitert“. Zeichen ohne Teil (etwa ♭) kommen aus der Systemschrift.
 */
function subsetFor(all: Face[], codePoint: number): string | undefined {
  for (let i = all.length - 1; i >= 0; i--) {
    const face = all[i];
    if (face?.ranges.some(([from, to]) => codePoint >= from && codePoint <= to)) return face.subset;
  }
  return undefined;
}

/** Alle Quelltexte der App außer Tests, als Text. */
const sources = import.meta.glob<string>(['/src/**/*.{ts,tsx,css}', '!/src/**/*.test.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Welche Teile von Inter die Zeichen der App brauchen, mit Beispielen. Kommentare zählen nicht. */
function neededSubsets(): Map<string, Set<string>> {
  const all = faces();
  // Jedes Zeichen nur einmal nachschlagen: Die Quelltexte sind lang, die Zeichen wiederholen sich.
  // Ohne Merker brauchte die Prüfung auf GitHub mehr als fünf Sekunden.
  const known = new Map<number, string | undefined>();
  const lookup = (codePoint: number) => {
    if (!known.has(codePoint)) known.set(codePoint, subsetFor(all, codePoint));
    return known.get(codePoint);
  };
  const needed = new Map<string, Set<string>>();
  for (const [file, text] of Object.entries(sources)) {
    for (const line of text.split('\n')) {
      if (/^\s*(\/\/|\/\*|\*|\{\/\*)/.test(line)) continue;
      for (const char of line) {
        const subset = lookup(char.codePointAt(0) ?? 0);
        if (!subset) continue;
        const examples = needed.get(subset) ?? new Set<string>();
        if (examples.size < 6) examples.add(`${char} (${file.replace('/src/', '')})`);
        needed.set(subset, examples);
      }
    }
  }
  return needed;
}

describe('Ersatzschrift Inter offline', () => {
  it('liest die Teile des Schriftpakets', () => {
    const subsets = faces().map((face) => face.subset);
    expect(subsets).toEqual(expect.arrayContaining(['latin', 'extra', 'greek', 'vietnamese']));
    for (const skipped of INTER_SKIPPED_SUBSETS) expect(subsets).toContain(skipped);
  });

  it('wählt den Teil wie der Browser', () => {
    const all = faces();
    expect(subsetFor(all, 'a'.codePointAt(0) ?? 0)).toBe('latin');
    expect(subsetFor(all, ' '.codePointAt(0) ?? 0)).toBe('latin');
    expect(subsetFor(all, '⁷'.codePointAt(0) ?? 0)).toBe('extra');
    expect(subsetFor(all, '→'.codePointAt(0) ?? 0)).toBe('extra');
    expect(subsetFor(all, 'Δ'.codePointAt(0) ?? 0)).toBe('greek');
    expect(subsetFor(all, 'Đ'.codePointAt(0) ?? 0)).toBe('vietnamese');
    expect(subsetFor(all, 'ř'.codePointAt(0) ?? 0)).toBe('latin-ext');
    expect(subsetFor(all, '♭'.codePointAt(0) ?? 0)).toBeUndefined();
  });

  it('kein Zeichen der App braucht einen Teil, der nicht vorab gespeichert ist', () => {
    const needed = neededSubsets();
    expect(needed.has('latin')).toBe(true);
    const missing = INTER_SKIPPED_SUBSETS.filter((subset) => needed.has(subset)).map(
      (subset) => `${subset}: ${[...(needed.get(subset) ?? [])].join(', ')}`,
    );
    expect(
      missing,
      'Diese Zeichen brauchen einen Teil von Inter, der nicht vorab gespeichert ist. Ohne Netz ' +
        'fehlt er. Den Teil aus INTER_SKIPPED_SUBSETS nehmen (fallback-font.ts).',
    ).toEqual([]);
  });

  it('erkennt die Dateien der ausgelassenen Teile', () => {
    expect(isSkippedInterFile('inter-latin-ext-opsz-normal-DUTXybXM.woff2')).toBe(true);
    expect(isSkippedInterFile('inter-cyrillic-opsz-normal-D2VyQGsV.woff2')).toBe(true);
    expect(isSkippedInterFile('inter-greek-ext-opsz-normal-DAGfLy4q.woff2')).toBe(true);
    expect(isSkippedInterFile('inter-latin-opsz-normal-Cr0aBNqV.woff2')).toBe(false);
    expect(isSkippedInterFile('inter-extra-opsz-normal-BmVD1Mih.woff2')).toBe(false);
    expect(isSkippedInterFile('inter-greek-opsz-normal-DmIEPsSR.woff2')).toBe(false);
    expect(isSkippedInterFile('inter-vietnamese-opsz-normal-CCr3bY_a.woff2')).toBe(false);
  });
});
