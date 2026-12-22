import { describe, expect, it } from 'vitest';
import { onsetTimes, plateWaves } from './plate-waves';

describe('plateWaves', () => {
  it('zeigt bei Rhythmus, Melodiediktat und Tontechnik keine Einsätze', () => {
    for (const id of ['rhythm.dictation', 'rhythm.tempo', 'melody.dictation', 'eng.eq']) {
      expect(plateWaves(id)).toBe('none');
    }
  });

  it('zeigt bei Akkorden, Tonleiter-Arten, Harmonik und Mehrstimmigem nur den Anschlag', () => {
    for (const id of [
      'chord.quality',
      'scale.identify',
      'harmony.progression',
      'poly.count',
      'byEar.chords',
    ]) {
      expect(plateWaves(id)).toBe('start');
    }
  });

  it('zeigt sonst jeden Einsatz', () => {
    for (const id of ['interval.identify', 'pitch.compare', 'degree.single', 'scale.wrongNote']) {
      expect(plateWaves(id)).toBe('notes');
    }
  });
});

describe('onsetTimes', () => {
  it('fasst gleichzeitige und gestrummte Töne zu einem Einsatz zusammen', () => {
    expect(onsetTimes([{ time: 1 }, { time: 1 }, { time: 1 }])).toEqual([1]);
    expect(onsetTimes([0, 0.025, 0.05, 0.075].map((time) => ({ time })))).toEqual([0]);
  });

  it('trennt Arpeggio-Töne und sortiert', () => {
    expect(onsetTimes([0.64, 0, 0.32].map((time) => ({ time })))).toEqual([0, 0.32, 0.64]);
  });
});
