import { describe, expect, it } from 'vitest';
import { musicalLength } from '@/audio/plan';
import { soundTrait } from '@/content/sound-traits';
import { exerciseLogic } from '@/exercises/registry';
import { createRng } from '@/generators/rng';
import {
  categoryFromSlug,
  CATEGORY_SLUGS,
  LEXICON_CATEGORIES,
  lexiconView,
  viewItems,
  type LexiconView,
} from './lexicon';

const VIEWS: [string, LexiconView][] = LEXICON_CATEGORIES.flatMap((category) =>
  (['up', 'down', 'harmonic'] as const).flatMap((direction) =>
    (['major', 'minor'] as const).map((mode): [string, LexiconView] => [
      `${category}/${direction}/${mode}`,
      lexiconView(category, direction, mode),
    ]),
  ),
);

describe('Klanglexikon', () => {
  it('zeigt in jeder Ansicht Klänge, ohne doppelte Einträge', () => {
    for (const [name, view] of VIEWS) {
      const items = viewItems(view);
      expect(items.length, name).toBeGreaterThan(1);
      expect(new Set(items).size, name).toBe(items.length);
    }
  });

  it('ordnet die Arten wie erwartet', () => {
    const intervals = lexiconView('intervals', 'up', 'major');
    expect(intervals.groups.map((g) => g.key)).toEqual(['simple', 'compound']);
    expect(intervals.groups[0]?.items).toHaveLength(12);
    expect(intervals.groups[0]?.items[0]).toBe('interval:k2:up');
    expect(lexiconView('chords', 'up', 'major').groups.map((g) => g.key)).toEqual([
      'triad',
      'seventh',
      'extended',
    ]);
    const degrees = lexiconView('degrees', 'up', 'minor');
    expect(degrees.groups.map((g) => g.items.length)).toEqual([7, 5]);
    expect(degrees.groups[0]?.items).toContain('degree:minor:b3');
    expect(viewItems(lexiconView('cadences', 'up', 'minor'))).toHaveLength(4);
  });

  it('spielt jeden Klang und vergleicht ihn auf demselben Grundton', () => {
    const rng = createRng(42);
    for (const [name, view] of VIEWS) {
      const logic = exerciseLogic(view.exercise);
      const items = viewItems(view);
      const config = { items, voices: ['piano' as const], register: 'normal' as const };
      items.forEach((item, i) => {
        const q = logic.generate(config, rng, { target: item });
        expect(q.item, `${name} ${item}`).toBe(item);
        const playback = logic.playback(q);
        expect(musicalLength(playback.main), `${name} ${item}`).toBeGreaterThan(0);
        const other = items[(i + 1) % items.length] ?? item;
        const second = logic.answerPlayback(
          q,
          logic.solution(logic.generate(config, rng, { target: other })),
        );
        expect(second && musicalLength(second), `${name} ${item} → ${other}`).toBeGreaterThan(0);
      });
    }
  });

  it('hat für fast jeden Klang ein Hörmerkmal', () => {
    for (const [name, view] of VIEWS) {
      const items = viewItems(view);
      const described = items.filter((item) => soundTrait(item) !== null);
      expect(described.length / items.length, name).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('liest die Art aus der Adresse', () => {
    for (const category of LEXICON_CATEGORIES) {
      expect(categoryFromSlug(CATEGORY_SLUGS[category])).toBe(category);
    }
    expect(categoryFromSlug(null)).toBe('intervals');
    expect(categoryFromSlug('unsinn')).toBe('intervals');
  });
});
