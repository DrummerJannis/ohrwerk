import { describe, expect, it } from 'vitest';
import {
  melodyBars,
  melodyScore,
  melodySound,
  melodyTicks,
  splitDuration,
  type Melody,
  type MelodyEvent,
} from './melody';

const n = (pitch: string | null, value: MelodyEvent['value'], dots: 0 | 1 = 0, tie = false) => ({
  pitch,
  value,
  dots,
  tie,
});

describe('Melodien als Daten', () => {
  it('Klang: Haltebögen verbinden gleiche Töne, Pausen werden zusammengefasst', () => {
    const melody: Melody = {
      meter: '4/4',
      pickup: 0,
      events: [
        n('C4', 4, 0, true),
        n('C4', 8),
        n(null, 8),
        n(null, 4),
        n('D4', 4, 0, true),
        n('E4', 4),
      ],
    };
    const sound = melodySound(melody);
    expect(sound.map((s) => [s.midi, s.at, s.ticks])).toEqual([
      [60, 0, 1260],
      [null, 1260, 1260],
      [62, 2520, 840],
      // Bogen zu einem anderen Ton: neu angeschlagen.
      [64, 3360, 840],
    ]);
    expect(melodyTicks(melody)).toBe(4200);
  });

  it('Dauern zerlegen: größte darstellbare Werte zuerst', () => {
    expect(splitDuration(840 * 3)).toEqual([{ value: 2, dots: 1 }]);
    expect(splitDuration(840 * 5)).toEqual([
      { value: 1, dots: 0 },
      { value: 4, dots: 0 },
    ]);
    expect(splitDuration(210 * 3)).toEqual([{ value: 8, dots: 1 }]);
  });

  it('Takte: über den Taktstrich gebunden, Auftakt als kurzer erster Takt', () => {
    const melody: Melody = {
      meter: '3/4',
      pickup: 840,
      events: [n('G4', 4), n('C5', 2, 1), n('D5', 2), n('E5', 2), n('C5', 4)],
    };
    const bars = melodyBars(melody);
    expect(bars.map((b) => b.map((e) => [e.pitch, e.value, e.dots, e.tie]))).toEqual([
      [['G4', 4, 0, false]],
      [['C5', 2, 1, false]],
      [
        ['D5', 2, 0, false],
        ['E5', 4, 0, true],
      ],
      [
        ['E5', 4, 0, false],
        ['C5', 4, 0, false],
      ],
    ]);
    expect(bars[2]?.[1]?.source).toBe(3);
  });

  it('Notenbild: Balken je Zählzeit, Vorzeichnung, Markierung je Ereignis', () => {
    const melody: Melody = {
      meter: '4/4',
      pickup: 0,
      events: [n('F#4', 8), n('G4', 8), n('A4', 8), n('B4', 8), n('C5', 2)],
    };
    const score = melodyScore(melody, { clef: 'treble', signature: 1, marks: [null, 'wrong'] });
    expect(score.signature).toBe(1);
    expect(score.time).toBe('4/4');
    const notes = score.bars[0]?.notes ?? [];
    expect(notes.map((x) => x.beam)).toEqual([1, 1, 2, 2, null]);
    expect(notes[1]?.mark).toBe('wrong');
    expect(notes[0]?.names).toEqual(['F#4']);
    const rhythm = melodyScore(melody, { clef: 'rhythm' });
    expect(rhythm.bars[0]?.notes[0]?.pitches).toEqual([]);
  });

  it('6/8: Balken je drei Achtel', () => {
    const melody: Melody = {
      meter: '6/8',
      pickup: 0,
      events: [n('C4', 8), n('D4', 8), n('E4', 8), n('F4', 8), n('G4', 8), n('A4', 8)],
    };
    const notes = melodyScore(melody, { clef: 'treble' }).bars[0]?.notes ?? [];
    expect(notes.map((x) => x.beam)).toEqual([1, 1, 1, 2, 2, 2]);
  });
});
