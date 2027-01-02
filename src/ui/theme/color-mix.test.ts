import { describe, expect, it } from 'vitest';

/** Alle Quelltexte der App außer Tests, als Text. */
const sources = import.meta.glob<string>(['/src/**/*.{ts,tsx,css}', '!/src/**/*.test.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

/**
 * Farbmischungen nur in Räumen ohne Farbton (D-190). Der Build schreibt die Farben als lab(); beim
 * Umrechnen in einen Raum mit Farbton (oklch, lch, hsl, hwb) verwirft Chrome den Farbton sehr
 * blasser Farben, und die Mischung kippt ins Rot: Der Kopf der Lektion war am Tag rosa statt mint.
 */
// Auch in Tailwind-Klassen, dort stehen Unterstriche für Leerzeichen: bg-[color-mix(in_oklch,…)].
const HUE_MIX = /color-mix\(\s*in[\s_]+(oklch|lch|hsl|hwb)\b/g;

describe('Farbmischungen', () => {
  it('liest die Quelltexte samt Farbtokens', () => {
    expect(Object.keys(sources)).toEqual(
      expect.arrayContaining(['/src/styles/tokens.css', '/src/styles/index.css']),
    );
    expect(sources['/src/styles/tokens.css']).toContain('--veil: color-mix(in oklab');
  });

  it('mischen nie in einem Raum mit Farbton', () => {
    const found: string[] = [];
    for (const [file, text] of Object.entries(sources)) {
      for (const match of text.matchAll(HUE_MIX)) {
        found.push(`${file.replace('/src/', '')}: ${match[0].replace(/[\s_]+/g, ' ')}`);
      }
    }
    expect(found).toEqual([]);
  });
});
