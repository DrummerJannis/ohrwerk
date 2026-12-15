import { describe, expect, it } from 'vitest';
import type { MelodyEvent } from './melody';
import { compareMelodies } from './melody-compare';

const n = (
  pitch: string | null,
  value: MelodyEvent['value'] = 4,
  dots: 0 | 1 = 0,
  tie = false,
) => ({
  pitch,
  value,
  dots,
  tie,
});
const m = (...events: MelodyEvent[]) => ({ events });

describe('Melodien vergleichen', () => {
  const target = m(n('C4'), n('D4'), n('E4'), n('C4', 4), n('G4', 1));

  it('gleich klingend ist richtig, auch mit Haltebogen statt längerem Wert', () => {
    const r = compareMelodies(target, target, 'both');
    expect(r.correct).toBe(true);
    expect(r.score).toBe(1);
    expect(r.pitchRight).toBe(5);
    const tied = m(n('C4'), n('D4'), n('E4'), n('C4'), n('G4', 2, 0, true), n('G4', 2));
    expect(compareMelodies(target, tied, 'both').correct).toBe(true);
    // Enharmonisch gleich klingend zählt als richtig.
    const enharmonic = m(n('C4'), n('D4'), n('Fb4'), n('C4'), n('G4', 1));
    expect(compareMelodies(target, enharmonic, 'both').correct).toBe(true);
  });

  it('ein falscher Ton: nur dieser ist rot, Rhythmus stimmt', () => {
    const given = m(n('C4'), n('D4'), n('F4'), n('C4'), n('G4', 1));
    const r = compareMelodies(target, given, 'both');
    expect(r.correct).toBe(false);
    expect(r.pitchRight).toBe(4);
    expect(r.rhythmRight).toBe(5);
    expect(r.givenMarks).toEqual(['right', 'right', 'wrong', 'right', 'right']);
    expect(r.distance).toBeCloseTo(0.6);
    expect(r.score).toBeCloseTo(1 - 0.6 / 5);
  });

  it('ein fehlender Ton verschiebt nichts: der Rest bleibt richtig', () => {
    const given = m(n('C4'), n('E4'), n('C4'), n('G4', 1));
    const r = compareMelodies(target, given, 'both');
    expect(r.pairs.filter((p) => p.given === null)).toHaveLength(1);
    expect(r.givenMarks).toEqual(['right', 'right', 'right', 'right']);
    expect(r.targetMarks).toEqual(['right', 'wrong', 'right', 'right', 'right']);
    expect(r.distance).toBe(1);
  });

  it('nur Tonhöhe: Notenwerte zählen nicht; nur Rhythmus: Tonhöhen zählen nicht', () => {
    const otherRhythm = m(n('C4', 8), n('D4', 8), n('E4', 2), n('C4'), n('G4', 2));
    expect(compareMelodies(target, otherRhythm, 'pitch').correct).toBe(true);
    expect(compareMelodies(target, otherRhythm, 'both').correct).toBe(false);
    const otherPitch = m(n('B4'), n('B4'), n('B4'), n('B4'), n('B4', 1));
    expect(compareMelodies(target, otherPitch, 'rhythm').correct).toBe(true);
    const r = compareMelodies(target, otherRhythm, 'rhythm');
    expect(r.rhythmRight).toBe(1);
  });

  it('Pause statt Note ist ein Rhythmusfehler', () => {
    const given = m(n('C4'), n(null), n('E4'), n('C4'), n('G4', 1));
    const r = compareMelodies(target, given, 'rhythm');
    expect(r.correct).toBe(false);
    expect(r.rhythmRight).toBe(4);
  });

  it('leere Antwort: alles fehlt, Punktzahl 0', () => {
    const r = compareMelodies(target, m(), 'both');
    expect(r.score).toBe(0);
    expect(r.targetMarks.every((x) => x === 'wrong')).toBe(true);
  });
});
