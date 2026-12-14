import { describe, expect, it } from 'vitest';
import { METERS, clampTempo, groupStarts, metronomeBar } from './metronome-pattern';

describe('Metronom-Muster', () => {
  it('betont die Eins im 4/4', () => {
    const bar = metronomeBar({ tempo: 120, beatsPerBar: 4, subdivision: 1, accent: true });
    expect(bar.duration).toBe(2);
    expect(bar.ticks.map((t) => t.offset)).toEqual([0, 0.5, 1, 1.5]);
    expect(bar.ticks.map((t) => t.kind)).toEqual(['accent', 'beat', 'beat', 'beat']);
    expect(bar.ticks[0]?.voice).toBe('clickAccent');
  });

  it('kann ohne Betonung', () => {
    const bar = metronomeBar({ tempo: 60, beatsPerBar: 3, subdivision: 1, accent: false });
    expect(bar.ticks.every((t) => t.kind === 'beat')).toBe(true);
  });

  it('unterteilt in Triolen und Sechzehntel', () => {
    const triplets = metronomeBar({ tempo: 60, beatsPerBar: 1, subdivision: 3, accent: true });
    expect(triplets.ticks.map((t) => t.offset)).toEqual([0, 1 / 3, 2 / 3]);
    expect(triplets.ticks.map((t) => t.kind)).toEqual(['accent', 'sub', 'sub']);
    const sixteenths = metronomeBar({ tempo: 60, beatsPerBar: 2, subdivision: 4, accent: true });
    expect(sixteenths.ticks).toHaveLength(8);
    expect(sixteenths.ticks[5]?.offset).toBeCloseTo(1.25, 9);
  });

  it('swingt Achtel bis zur Triolen-Position', () => {
    const full = metronomeBar({
      tempo: 60,
      beatsPerBar: 1,
      subdivision: 2,
      accent: false,
      swing: 1,
    });
    expect(full.ticks[1]?.offset).toBeCloseTo(2 / 3, 9);
    const half = metronomeBar({
      tempo: 60,
      beatsPerBar: 1,
      subdivision: 2,
      accent: false,
      swing: 0.5,
    });
    expect(half.ticks[1]?.offset).toBeCloseTo(0.5 + 1 / 12, 9);
    const sw16 = metronomeBar({
      tempo: 60,
      beatsPerBar: 1,
      subdivision: 4,
      accent: false,
      swing: 1,
    });
    expect(sw16.ticks.map((t) => t.offset)).toEqual([
      0,
      expect.closeTo(1 / 3, 9),
      0.5,
      expect.closeTo(0.5 + 1 / 3, 9),
    ]);
  });

  it('betont Gruppen in ungeraden Takten', () => {
    const bar = metronomeBar({
      tempo: 180,
      beatsPerBar: 7,
      subdivision: 1,
      accent: true,
      grouping: [2, 2, 3],
    });
    expect(bar.ticks.map((t) => t.kind)).toEqual([
      'accent',
      'beat',
      'group',
      'beat',
      'group',
      'beat',
      'beat',
    ]);
    expect(() => groupStarts([2, 2], 7)).toThrow();
    expect([...groupStarts(undefined, 4)]).toEqual([]);
    for (const m of METERS) {
      const grouping = 'grouping' in m ? m.grouping : undefined;
      expect(() =>
        metronomeBar({
          tempo: 100,
          beatsPerBar: m.beatsPerBar,
          subdivision: 1,
          accent: true,
          grouping,
        }),
      ).not.toThrow();
    }
  });

  it('wählt Klänge und begrenzt das Tempo', () => {
    expect(
      metronomeBar({ tempo: 90, beatsPerBar: 2, subdivision: 1, accent: true, sound: 'woodblock' })
        .ticks[0]?.voice,
    ).toBe('woodblock');
    expect(
      metronomeBar({ tempo: 90, beatsPerBar: 2, subdivision: 2, accent: true, sound: 'hihat' })
        .ticks[1]?.voice,
    ).toBe('hihat');
    expect(
      metronomeBar({ tempo: 90, beatsPerBar: 2, subdivision: 2, accent: true }).ticks[1]?.voice,
    ).toBe('clickSub');
    expect(clampTempo(10)).toBe(30);
    expect(clampTempo(1000)).toBe(300);
    expect(clampTempo(Number.NaN)).toBe(90);
    expect(clampTempo(99.6)).toBe(100);
  });
});
