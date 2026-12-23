import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { newCard } from './srs/srs';
import { canListen, cardListenGroups, nextListen, type ListenGroup } from './listen';

// Kartenschlüssel wie in den Übungen (hier als Text: reine Logik importiert keine Übungen).
const R5 = 'interval:r5:up';
const R8 = 'interval:r8:up';

function group(items: string[], weights: number[]): ListenGroup {
  return {
    exercise: 'interval.identify',
    config: { items, voices: ['piano'], register: 'normal' },
    weights,
  };
}

describe('Nebenbei hören', () => {
  it('kennt nur Übungen, deren Karten einen Klang benennen', () => {
    expect(canListen('interval.identify')).toBe(true);
    expect(canListen('chord.quality')).toBe(true);
    expect(canListen('rhythm.dictation')).toBe(false);
    expect(canListen('theory.keys')).toBe(false);
  });

  it('spielt nie zweimal dieselbe Karte hintereinander', () => {
    const rng = createRng(3);
    const groups = [group([R5, R8], [1, 1])];
    let last = nextListen(groups, rng, null);
    for (let i = 0; i < 50; i++) {
      const next = nextListen(groups, rng, last);
      expect(next?.item).not.toBe(last?.item);
      last = next;
    }
  });

  it('nimmt neue Karten öfter und kommt mit einer einzigen Karte aus', () => {
    const rng = createRng(5);
    const groups = [group([R5, R8, 'interval:r4:up'], [3, 1, 1])];
    const counts = new Map<string, number>();
    for (let i = 0; i < 600; i++) {
      const pick = nextListen(groups, rng, null);
      if (pick) counts.set(pick.item, (counts.get(pick.item) ?? 0) + 1);
    }
    expect(counts.get(R5) ?? 0).toBeGreaterThan(2 * (counts.get(R8) ?? 0));
    const single = [group([R5], [1])];
    expect(nextListen(single, rng, { group: 0, item: R5 })?.item).toBe(R5);
    expect(nextListen([], rng, null)).toBeNull();
  });

  it('gruppiert bekannte Karten nach Übung und lässt Pausiertes weg', () => {
    const now = Date.now();
    const card = (item: string, exercise: Parameters<typeof canListen>[0]) =>
      newCard({ item, exercise, courseId: null, params: null }, now);
    const cards = [
      card(R5, 'interval.identify'),
      { ...card(R8, 'interval.identify'), paused: true },
      card('chord:dur', 'chord.quality'),
      card('rhythm:quarter', 'theory.rhythm'),
    ];
    const groups = cardListenGroups(cards, 'piano');
    expect(groups.map((g) => g.exercise)).toEqual(['chord.quality', 'interval.identify']);
    expect(groups[1]?.config.items).toEqual([R5]);
  });
});
