import { describe, expect, it } from 'vitest';
import { chordStageText, milestoneFlags, slipsText, songSummary } from './stage';

describe('Liedstand: Begleiten im Takt (D-141)', () => {
  it('nennt die Wackler', () => {
    expect(slipsText(0)).toBe('ohne Wackler');
    expect(slipsText(1)).toBe('1 Wackler');
    expect(slipsText(4)).toBe('4 Wackler');
  });

  it('„Begleitung im Takt“ erst, wenn es in einer Tonart sitzt', () => {
    expect(chordStageText(undefined)).toBeNull();
    expect(chordStageText({ chordsBest: { C: 0 } })).toBe('Begleitung sitzt');
    expect(chordStageText({ chordsBest: { C: 0 }, chordsTimedBest: { C: 3 } })).toBe(
      'Begleitung sitzt',
    );
    expect(chordStageText({ chordsBest: { C: 0 }, chordsTimedBest: { C: 1 } })).toBe(
      'Begleitung im Takt',
    );
    expect(
      songSummary('memorized', {
        foundAt: 1,
        best: { C: 0 },
        resume: null,
        chordsTimedBest: { G: 0 },
      }),
    ).toContain('Begleitung im Takt');
  });

  it('fünfter Meilenstein nur bei Liedern mit Begleitung', () => {
    expect(milestoneFlags('new', undefined, false)).toHaveLength(3);
    expect(milestoneFlags('new', undefined, true)).toEqual([false, false, false, false, false]);
    expect(
      milestoneFlags('new', { chordsBest: { C: 0 }, chordsTimedBest: { G: 1 } }, true),
    ).toEqual([false, false, false, true, true]);
    expect(milestoneFlags('new', { chordsTimedBest: { G: 2 } }, true)[4]).toBe(false);
  });
});
