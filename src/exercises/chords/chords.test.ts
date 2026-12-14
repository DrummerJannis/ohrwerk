import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { midiOf } from '@/theory/pitch';
import type { ExerciseConfig } from '../types';
import { chordItem, chordItems, chordSimilarity, parseChordItem } from './items';
import { chordInversion, inversionItem, inversionItems, parseInversionItem } from './inversion';
import { chordOuterVoice, outerItem, outerItems, parseOuterItem } from './outer-voice';
import { chordPlay, chordPlayItem, parseChordPlayItem } from './play';
import { chordQuality } from './quality';

const pc = (midi: number) => ((midi % 12) + 12) % 12;

function config(items: string[], params: ExerciseConfig['params'] = {}): ExerciseConfig {
  return { items, voices: ['piano'], register: 'normal', params };
}

describe('Akkord-Karten', () => {
  it('lesen und schreiben', () => {
    expect(parseChordItem(chordItem('m7b5'))).toBe('m7b5');
    expect(parseChordItem('chord:xyz')).toBeNull();
    expect(parseChordItem('chordplay:dur')).toBeNull();
    expect(parseInversionItem(inversionItem(4, 3))).toEqual({ size: 4, inversion: 3 });
    expect(parseInversionItem('inversion:3:3')).toBeNull();
    expect(parseOuterItem(outerItem('top', 5))).toEqual({ position: 'top', degree: 5 });
    expect(parseOuterItem('outer:top:7')).toBeNull();
    expect(parseChordPlayItem(chordPlayItem('dom7'))).toBe('dom7');
    expect(parseChordPlayItem('chordplay:9')).toBeNull();
  });

  it('Ähnlichkeit nach gemeinsamen Tönen', () => {
    expect(chordSimilarity('dur', 'moll')).toBeCloseTo(0.5);
    expect(chordSimilarity('maj7', 'dom7')).toBeCloseTo(0.6);
    expect(chordSimilarity('dim7', 'm7b5')).toBeCloseTo(0.6);
    expect(chordSimilarity('dur', 'dur')).toBe(1);
  });
});

describe('chord.quality', () => {
  it('Beispiel in enger Lage auf c¹', () => {
    expect(chordQuality.example(chordItem('maj7')).pitches).toEqual([60, 64, 67, 71]);
  });

  it('Antworten in fester Reihenfolge', () => {
    const c = config(chordItems(['dom7', 'dur', 'maj7', 'moll']));
    const q = chordQuality.generate(c, createRng(1));
    expect(chordQuality.choices(c, q)).toEqual(['dur', 'moll', 'maj7', 'dom7']);
  });

  it('falsche Antwort: Verwechslung und hörbare Alternative', () => {
    const q = chordQuality.example(chordItem('dur'));
    expect(chordQuality.evaluate(q, 'moll')).toEqual({
      correct: false,
      score: 0,
      confusion: { expected: 'chord:dur', given: 'chord:moll' },
    });
    const yours = chordQuality.answerPlayback(q, 'moll');
    expect(yours?.notes.map((n) => n.pitch)).toEqual([60, 63, 67]);
  });

  it('nutzt die gewünschten Lagen, wo sie passen', () => {
    const rng = createRng(5);
    const c = config(chordItems(['dom7', 'dur']), { voicings: ['rootless'] });
    for (let i = 0; i < 40; i++) {
      const q = chordQuality.generate(c, rng);
      expect(q.kind).toBe(q.type === 'dom7' ? 'rootless' : 'close');
      if (q.kind === 'rootless') expect(q.pitches.length).toBe(5);
    }
  });

  it('mischt Umkehrungen nur auf Wunsch', () => {
    const rng = createRng(8);
    const forms = new Set<number>();
    for (let i = 0; i < 60; i++) {
      forms.add(chordQuality.generate(config([chordItem('dur')]), rng).form);
    }
    expect([...forms]).toEqual([0]);
    for (let i = 0; i < 60; i++) {
      forms.add(chordQuality.generate(config([chordItem('dur')], { inversions: true }), rng).form);
    }
    expect([...forms].sort()).toEqual([0, 1, 2]);
  });
});

describe('chord.inversion', () => {
  it('Beispiel Sextakkord: Terz im Bass', () => {
    expect(chordInversion.example(inversionItem(3, 1)).notes).toEqual(['E4', 'G4', 'C5']);
  });

  it('der richtige Akkordton liegt im Bass', () => {
    const rng = createRng(3);
    const c = config([...inversionItems(3), ...inversionItems(4)], { types: ['m7b5', 'moll'] });
    for (let i = 0; i < 80; i++) {
      const q = chordInversion.generate(c, rng);
      const bassOffset = pc((q.pitches[0] ?? 0) - midiOf(q.root));
      const expected = q.size === 3 ? [0, 3, 7][q.inversion] : [0, 3, 6, 10][q.inversion];
      expect(bassOffset).toBe(expected);
      expect(chordInversion.choices(c, q)).toEqual(inversionItems(q.size));
    }
  });
});

describe('chord.outerVoice', () => {
  it('Bass und Oberstimme sind die verlangten Akkordtöne', () => {
    const rng = createRng(11);
    const c = config([...outerItems('bass'), ...outerItems('top')], { types: ['dur', 'moll'] });
    const offset = (type: string, degree: 1 | 3 | 5) =>
      degree === 1 ? 0 : degree === 5 ? 7 : type === 'dur' ? 4 : 3;
    for (let i = 0; i < 100; i++) {
      const q = chordOuterVoice.generate(c, rng);
      const root = midiOf(q.root);
      expect(q.pitches.length).toBe(4);
      expect(pc((q.pitches[0] ?? 0) - root)).toBe(offset(q.type, q.bass));
      expect(pc((q.pitches[3] ?? 0) - root)).toBe(offset(q.type, q.top));
      // Der Bass liegt klar unter den Oberstimmen.
      expect((q.pitches[1] ?? 0) - (q.pitches[0] ?? 0)).toBeGreaterThanOrEqual(3);
      expect(chordOuterVoice.choices(c, q)).toEqual(outerItems(q.position));
    }
  });
});

describe('chord.play', () => {
  const q = chordPlay.example(chordPlayItem('dur'));

  it('richtig mit genau den Akkordtönen, Oktave egal, Grundton zählt mit', () => {
    expect(chordPlay.evaluate(q, [64, 67]).correct).toBe(true);
    expect(chordPlay.evaluate(q, [60, 64, 67]).correct).toBe(true);
    expect(chordPlay.evaluate(q, [76, 55]).correct).toBe(true);
  });

  it('falsch mit Teilpunkten und erkannter Verwechslung', () => {
    const minor = chordPlay.evaluate(q, [63, 67]);
    expect(minor.correct).toBe(false);
    expect(minor.score).toBeCloseTo(0.5);
    expect(minor.confusion).toEqual({ expected: 'chordplay:dur', given: 'chordplay:moll' });
    expect(chordPlay.evaluate(q, [64]).score).toBeCloseTo(2 / 3);
    expect(chordPlay.evaluate(q, 'quatsch' as unknown as number[]).correct).toBe(false);
  });

  it('spielt die gegriffenen Töne mit dem Grundton', () => {
    expect(chordPlay.answerPlayback(q, [67, 63])?.notes.map((n) => n.pitch)).toEqual([60, 63, 67]);
  });
});
