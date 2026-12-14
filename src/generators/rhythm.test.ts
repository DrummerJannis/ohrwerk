import { describe, expect, it } from 'vitest';
import {
  barFits,
  cellDef,
  cellIsRest,
  cellStartsWithRest,
  cellTiesOver,
  meterDef,
  RHYTHM_METERS,
  type Rhythm,
} from '@/theory/rhythm';
import { createRng } from './rng';
import { cellCanFollow, generateRhythm, spanAllowed, type RhythmVocab } from './rhythm';

const SIMPLE: RhythmVocab = {
  cells: [
    { id: 'q', weight: 3 },
    { id: 'h', weight: 1 },
    { id: '88', weight: 2 },
    { id: 'qr', weight: 1 },
    { id: 'q.8', weight: 1 },
    { id: 'q~', weight: 1 },
    { id: '88~', weight: 1 },
    { id: '8q8', weight: 1 },
  ],
  focus: ['q~', '88~'],
};

const COMPOUND: RhythmVocab = {
  cells: [
    { id: 'c.q.', weight: 2 },
    { id: 'c.q8', weight: 2 },
    { id: 'c.888', weight: 2 },
    { id: 'c.h.', weight: 1 },
    { id: 'c.8r88', weight: 1 },
    { id: '88', weight: 2 },
    { id: 'q', weight: 2 },
  ],
};

function checkRhythm(rhythm: Rhythm, vocab: RhythmVocab): void {
  const meter = meterDef(rhythm.meter);
  const flat = rhythm.bars.flat();
  for (const bar of rhythm.bars) {
    expect(barFits(meter, bar), `${rhythm.meter}: ${bar.join(' ')}`).toBe(true);
    expect(bar.filter(cellIsRest).length).toBeLessThanOrEqual(vocab.maxRestsPerBar ?? 1);
  }
  flat.forEach((id, i) => {
    expect(vocab.cells.some((c) => c.id === id)).toBe(true);
    const next = flat[i + 1];
    if (cellTiesOver(id)) {
      expect(next, 'Bindebogen ins Leere').toBeDefined();
      expect(cellStartsWithRest(next ?? 'qr')).toBe(false);
    }
    if (next) expect(cellCanFollow(id, next)).toBe(true);
  });
  expect(cellIsRest(flat[0] ?? 'qr')).toBe(false);
  expect(cellIsRest(flat[flat.length - 1] ?? 'qr')).toBe(false);
  if (vocab.focus) expect(flat.some((id) => vocab.focus?.includes(id))).toBe(true);
}

describe('Rhythmus-Generator', () => {
  it('füllt Takte exakt, hält Bögen, Pausen und das Neue ein (300 Seeds, einfache Takte)', () => {
    for (let seed = 0; seed < 300; seed++) {
      const rng = createRng(seed);
      const meter = rng.pick(['2/4', '3/4', '4/4', '5/4']);
      const bars = rng.int(1, 4);
      const rhythm = generateRhythm(rng, { meter, bars, vocab: SIMPLE });
      expect(rhythm.bars).toHaveLength(bars);
      checkRhythm(rhythm, SIMPLE);
    }
  });

  it('zusammengesetzte und ungerade Takte (300 Seeds)', () => {
    const meters = RHYTHM_METERS.filter((m) => m.den === 8).map((m) => m.id);
    for (let seed = 0; seed < 300; seed++) {
      const rng = createRng(1000 + seed);
      const meter = rng.pick(meters);
      const rhythm = generateRhythm(rng, { meter, bars: rng.int(1, 4), vocab: COMPOUND });
      checkRhythm(rhythm, COMPOUND);
    }
  });

  it('ist deterministisch', () => {
    const a = generateRhythm(createRng(7), { meter: '4/4', bars: 4, vocab: SIMPLE });
    const b = generateRhythm(createRng(7), { meter: '4/4', bars: 4, vocab: SIMPLE });
    expect(a).toEqual(b);
  });

  it('Halbe nur auf 1 oder 3, punktierte Halbe nur auf 1 (4/4); 5/4 nicht über die Gruppengrenze', () => {
    const fourFour = meterDef('4/4');
    expect(spanAllowed(fourFour, 0, 2)).toBe(true);
    expect(spanAllowed(fourFour, 1, 2)).toBe(false);
    expect(spanAllowed(fourFour, 2, 2)).toBe(true);
    expect(spanAllowed(fourFour, 0, 3)).toBe(true);
    expect(spanAllowed(fourFour, 1, 3)).toBe(false);
    expect(spanAllowed(fourFour, 0, 4)).toBe(true);
    expect(spanAllowed(meterDef('3/4'), 1, 2)).toBe(true);
    expect(spanAllowed(meterDef('5/4'), 2, 2)).toBe(false);
    expect(spanAllowed(meterDef('5/4'), 3, 2)).toBe(true);
    expect(cellDef('h').span).toBe(2);
  });

  it('wiederholt Motive in vier Takten', () => {
    let repeats = 0;
    for (let seed = 0; seed < 100; seed++) {
      const rhythm = generateRhythm(createRng(seed), { meter: '4/4', bars: 4, vocab: SIMPLE });
      const keys = rhythm.bars.map((b) => b.join(' '));
      if (new Set(keys).size < 4 || keys[0]?.split(' ')[0] === keys[1]?.split(' ')[0]) repeats += 1;
    }
    expect(repeats).toBeGreaterThan(30);
  });

  it('meldet unmögliche Vorgaben', () => {
    expect(() =>
      generateRhythm(createRng(1), {
        meter: '6/8',
        bars: 1,
        vocab: { cells: [{ id: 'q', weight: 1 }] },
      }),
    ).toThrow();
  });
});
