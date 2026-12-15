import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { chordNotes, chordType } from '@/theory/chords';
import { describeInterval } from '@/theory/intervals';
import { keySignature, relativeKey } from '@/theory/keys';
import { melodyBars, type Melody, type MelodyEvent } from '@/theory/melody';
import { midiOf, parseNote, pitchClassOf, transpose } from '@/theory/pitch';
import { scaleDef } from '@/theory/scales';
import { letterSteps } from '@/theory/spelling';
import type { ExerciseConfig } from '../types';
import {
  inversionItem,
  parseTheoryChordItem,
  pcList,
  SEVENTH_TYPES,
  TENSION_TYPES,
  theoryChord,
  theoryChordItem,
  TRIAD_TYPES,
} from './chord';
import {
  CADENCE_TYPES,
  degreeChord,
  degreeLabel,
  EXT_CODES,
  formsOf,
  parseTheoryFunctionItem,
  theoryFunction,
  theoryFunctionItem,
  voiceChords,
} from './function';
import {
  ALTERED_INTERVALS,
  parseTheoryIntervalItem,
  STANDARD_INTERVALS,
  theoryInterval,
  theoryIntervalItem,
} from './interval';
import { MAJOR_CIRCLE, MINOR_CIRCLE, parseTheoryKeyItem, theoryKey, theoryKeyItem } from './key';
import { parseTheoryScaleItem, THEORY_SCALES, theoryScale, theoryScaleItem } from './scale';
import { maxAccidentals, pitchClassOptions } from './spelled';

const SEEDS = Array.from({ length: 150 }, (_, i) => i + 1);

function config(items: string[]): ExerciseConfig {
  return { items, register: 'normal', voices: ['piano'] };
}

describe('theory.interval', () => {
  it('Größe zählen: nur Stammtöne, Abstand passt zur Zahl', () => {
    for (const n of [2, 3, 4, 5, 6, 7, 8]) {
      const item = theoryIntervalItem('size', String(n));
      for (const seed of SEEDS.slice(0, 40)) {
        const q = theoryInterval.generate(config([item]), createRng(seed));
        expect(letterSteps(q.low, q.high)).toBe(n - 1);
        expect(maxAccidentals([q.low, q.high])).toBe(0);
        expect(midiOf(q.high)).toBeLessThanOrEqual(84);
      }
    }
  });

  it('Benennen: gespellt wie gefragt, Standard-Intervalle ohne Doppelvorzeichen', () => {
    for (const code of STANDARD_INTERVALS) {
      const item = theoryIntervalItem('name', code);
      for (const seed of SEEDS.slice(0, 30)) {
        const q = theoryInterval.generate(config([item]), createRng(seed));
        expect(transpose(q.low, code)).toBe(q.high);
        expect(describeInterval(code).semitones).toBe(midiOf(q.high) - midiOf(q.low));
        expect(maxAccidentals([q.low, q.high])).toBeLessThanOrEqual(1);
      }
    }
    for (const code of ALTERED_INTERVALS) {
      const q = theoryInterval.generate(config([theoryIntervalItem('name', code)]), createRng(7));
      expect(transpose(q.low, code)).toBe(q.high);
    }
  });

  it('Antworten der Lektion stehen sortiert zur Wahl', () => {
    const items = ['3m', '3M', '2M', '4P'].map((c) => theoryIntervalItem('name', c));
    const q = theoryInterval.generate(config(items), createRng(3));
    expect(theoryInterval.choices(config(items), q)).toEqual(['2M', '3m', '3M', '4P']);
  });

  it('Bilden: vier Tonklassen, Schreibweise zählt', () => {
    const item = theoryIntervalItem('build', '3M');
    for (const seed of SEEDS.slice(0, 60)) {
      const q = theoryInterval.generate(config([item]), createRng(seed));
      const solution = theoryInterval.solution(q);
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(solution);
      expect(theoryInterval.evaluate(q, solution).correct).toBe(true);
    }
    const q = theoryInterval.example(item);
    const wrong = q.options.find((o) => o !== theoryInterval.solution(q)) ?? '';
    expect(theoryInterval.evaluate(q, wrong).correct).toBe(false);
  });

  it('Tonklassen-Optionen enthalten die Verwechslung', () => {
    expect(pitchClassOptions('G#', createRng(1))).toEqual(expect.arrayContaining(['G#', 'Ab']));
    expect(pitchClassOptions('C', createRng(1))).toHaveLength(4);
  });

  it('Karten werden streng gelesen', () => {
    expect(parseTheoryIntervalItem('tint:size:9')).toBeNull();
    expect(parseTheoryIntervalItem('tint:name:3x')).toBeNull();
    expect(parseTheoryIntervalItem('tint:build:6A')).toEqual({ kind: 'build', code: '6A' });
  });
});

describe('theory.key', () => {
  it('Vorzeichnung lesen: fünf Nachbarn im Quintenzirkel, die richtige dabei', () => {
    for (const tonic of MAJOR_CIRCLE) {
      const q = theoryKey.generate(config([theoryKeyItem('read', tonic)]), createRng(5));
      expect(q.options).toHaveLength(5);
      expect(q.options).toContain(tonic);
      const signatures = q.options.map((t) => keySignature({ tonic: t, mode: 'major' }));
      expect([...signatures].sort((a, b) => a - b)).toEqual(signatures);
      expect(theoryKey.notation?.(q)?.signature ?? 0).toBe(keySignature(q.key));
    }
  });

  it('Vorzeichen zählen: auch die Gegenrichtung als Ablenker', () => {
    const q = theoryKey.generate(config([theoryKeyItem('count', 'A')]), createRng(2));
    expect(theoryKey.solution(q)).toBe('3');
    expect(q.options).toContain('3');
    expect(q.options).toContain('-3');
  });

  it('Parallelen in beide Richtungen, gleichnamige Tonart als Ablenker', () => {
    for (const seed of SEEDS.slice(0, 30)) {
      const q = theoryKey.generate(config([theoryKeyItem('relative', 'C')]), createRng(seed));
      expect(theoryKey.solution(q)).toBe('A');
      expect(q.options).toEqual(expect.arrayContaining(['A', 'C']));
      expect(q.options.length).toBeGreaterThanOrEqual(4);
    }
    for (const tonic of MINOR_CIRCLE) {
      const q = theoryKey.generate(config([theoryKeyItem('relativeMajor', tonic)]), createRng(9));
      const solution = theoryKey.solution(q);
      expect(solution).toBe(relativeKey({ tonic, mode: 'minor' }).tonic);
      expect(q.options).toContain(solution);
    }
  });

  it('Karten werden streng gelesen', () => {
    expect(parseTheoryKeyItem('tkey:read:A#')).toBeNull();
    expect(parseTheoryKeyItem('tkey:minor:A#')).not.toBeNull();
    expect(parseTheoryKeyItem('tkey:foo:C')).toBeNull();
  });
});

describe('theory.chord', () => {
  it('Akkorde stehen gespellt und ohne Doppelvorzeichen im System', () => {
    for (const type of [...TRIAD_TYPES, ...SEVENTH_TYPES, ...TENSION_TYPES]) {
      for (const seed of SEEDS.slice(0, 20)) {
        const q = theoryChord.generate(config([theoryChordItem('quality', type)]), createRng(seed));
        expect(q.notes).toEqual(chordNotes(q.root, type));
        expect(maxAccidentals(q.notes)).toBeLessThanOrEqual(1);
        expect(midiOf(q.notes[q.notes.length - 1] ?? 'C4')).toBeLessThanOrEqual(86);
        expect(midiOf(q.notes[0] ?? 'C4')).toBeGreaterThanOrEqual(57);
        if ((TRIAD_TYPES as readonly string[]).includes(type))
          expect(q.notes.filter((n) => /^(Fb|Cb|E#|B#)/.test(n))).toEqual([]);
      }
    }
  });

  it('Bilden: vier verschiedene Tonfolgen auf demselben Grundton', () => {
    for (const type of TRIAD_TYPES) {
      const q = theoryChord.generate(config([theoryChordItem('build', type)]), createRng(4));
      expect(q.options).toHaveLength(4);
      expect(q.options).toContain(pcList(q.notes));
      for (const option of q.options) expect(option.split('-')[0]).toBe(pitchClassOf(q.root));
    }
  });

  it('Umkehrungen: der tiefste Ton passt zur Ziffer', () => {
    for (const family of ['triad', 'seventh'] as const) {
      for (const inversion of family === 'triad' ? [0, 1, 2] : [0, 1, 2, 3]) {
        const q = theoryChord.generate(
          config([inversionItem(family, inversion)]),
          createRng(inversion + 1),
        );
        const root = chordNotes(q.root, q.type);
        expect(pitchClassOf(q.notes[0] ?? '')).toBe(pitchClassOf(root[inversion] ?? ''));
        expect(theoryChord.solution(q)).toBe(`${family}:${String(inversion)}`);
      }
    }
  });

  it('Antworten nach Akkordart sortiert, Karten streng gelesen', () => {
    const items = ['m7', 'maj7', 'dom7'].map((t) => theoryChordItem('symbol', t));
    const q = theoryChord.generate(config(items), createRng(1));
    expect(theoryChord.choices(config(items), q)).toEqual(['maj7', 'dom7', 'm7']);
    expect(parseTheoryChordItem('tchord:inv:triad:3')).toBeNull();
    expect(parseTheoryChordItem('tchord:quality:sus2')).toBeNull();
    expect(chordType('7alt').intervals).toContain('9A');
  });
});

describe('theory.function', () => {
  it('Stufenakkorde in Dur und Moll (mit Leitton)', () => {
    const c = { tonic: 'C', mode: 'major' } as const;
    const a = { tonic: 'A', mode: 'minor' } as const;
    expect(degreeChord(c, 5)).toEqual({ root: 'G', type: 'dur' });
    expect(degreeChord(c, 7)).toEqual({ root: 'B', type: 'verm' });
    expect(degreeChord(a, 5)).toEqual({ root: 'E', type: 'dur' });
    expect(degreeChord(a, 7)).toEqual({ root: 'G#', type: 'verm' });
    expect(degreeChord(c, 5, true).type).toBe('dom7');
    expect(degreeLabel(c, 2, 'degree')).toBe('ii');
    expect(degreeLabel(c, 6, 'function')).toBe('Tp');
    expect(degreeLabel(a, 3, 'function')).toBe('tP');
    expect(degreeLabel(a, 5, 'function')).toBe('D');
  });

  it('enge Lage im System, mit kurzen Wegen', () => {
    for (const type of CADENCE_TYPES) {
      for (const seed of SEEDS.slice(0, 40)) {
        const q = theoryFunction.generate(
          config([theoryFunctionItem('cadence', type)]),
          createRng(seed),
        );
        for (const chord of q.chords) {
          const midis = chord.notes.map(midiOf);
          expect(Math.min(...midis)).toBeGreaterThanOrEqual(57);
          expect(Math.max(...midis)).toBeLessThanOrEqual(81);
          expect(Math.max(...midis) - Math.min(...midis)).toBeLessThan(12);
        }
        for (let i = 1; i < q.chords.length; i++) {
          const top = (k: number) => midiOf(q.chords[k]?.notes.at(-1) ?? 'C4');
          expect(Math.abs(top(i) - top(i - 1))).toBeLessThanOrEqual(7);
        }
      }
    }
  });

  it('Schlussformen enden richtig', () => {
    const last = (type: (typeof CADENCE_TYPES)[number], seed: number) => {
      const q = theoryFunction.generate(
        config([theoryFunctionItem('cadence', type)]),
        createRng(seed),
      );
      const n = q.chords.length;
      return [q.chords[n - 2]?.ref, q.chords[n - 1]?.ref].map((r) =>
        r ? `${pitchClassOf(`${r.root}4`)}:${r.type}` : '',
      );
    };
    for (const seed of SEEDS.slice(0, 20)) {
      const q = theoryFunction.generate(
        config([theoryFunctionItem('cadence', 'trug')]),
        createRng(seed),
      );
      const [v, vi] = last('trug', seed);
      expect(v).toBe(`${degreeChord(q.key, 5).root}:dur`);
      expect(vi?.startsWith(degreeChord(q.key, 6).root)).toBe(true);
    }
  });

  it('erweiterte Funktionen: Zielakkord in der Mitte', () => {
    for (const code of EXT_CODES) {
      for (const seed of SEEDS.slice(0, 20)) {
        const q = theoryFunction.generate(
          config([theoryFunctionItem('ext', code)]),
          createRng(seed),
        );
        expect(q.chords).toHaveLength(3);
        const middle = q.chords[1]?.ref;
        if (!middle) throw new Error('kein Akkord');
        if (code === 'sN') {
          expect(q.key.mode).toBe('minor');
          expect(middle.type).toBe('dur');
        }
        if (code === 'DD' || code === 'ZD' || code === 'D7') expect(middle.type).toBe('dom7');
        if (code === 'Dv') expect(middle.type).toBe('verm');
      }
    }
  });

  it('Antworten nur aus dem Tongeschlecht der Frage', () => {
    const items = [
      theoryFunctionItem('degree', 'major:1'),
      theoryFunctionItem('degree', 'major:5'),
      theoryFunctionItem('degree', 'minor:5'),
    ];
    const q = theoryFunction.generate(config([items[0] ?? '']), createRng(1));
    expect(theoryFunction.choices(config(items), q)).toEqual(['1', '5']);
    expect(parseTheoryFunctionItem('tfunc:function:minor:2')).toBeNull();
  });

  it('Stimmführung: Grundstellung zuerst', () => {
    const [first] = voiceChords([{ root: 'C', type: 'dur' }]);
    expect(first?.notes).toEqual(['C4', 'E4', 'G4']);
  });

  it('Periode und Satz: die Wiederholung steht eindeutig an der richtigen Stelle', () => {
    for (const form of ['period', 'sentence'] as const) {
      for (const seed of SEEDS.slice(0, 60)) {
        const q = theoryFunction.generate(
          config([theoryFunctionItem('form', form)]),
          createRng(seed),
        );
        const melody = q.melody;
        if (!melody) throw new Error('Formfrage ohne Melodie');
        expect(melody.pickup).toBe(0);
        expect(melodyBars(melody)).toHaveLength(8);
        expect(formsOf(melody)).toEqual([form]);
        expect(theoryFunction.evaluate(q, form).correct).toBe(true);
        expect(theoryFunction.evaluate(q, form === 'period' ? 'sentence' : 'period').correct).toBe(
          false,
        );
        expect(theoryFunction.notation?.(q)).toBeTruthy();
      }
    }
    const bar = (pitch: string): MelodyEvent[] => [
      { pitch, value: 2, dots: 0, tie: false },
      { pitch, value: 2, dots: 0, tie: false },
    ];
    const melodyOf = (pitches: string[]): Melody => ({
      meter: '4/4',
      pickup: 0,
      events: pitches.flatMap((p) => bar(p)),
    });
    expect(formsOf(melodyOf(['C4', 'D4', 'E4', 'G4', 'C4', 'D4', 'B3', 'C4']))).toEqual(['period']);
    expect(formsOf(melodyOf(['C4', 'D4', 'C4', 'D4', 'E4', 'F4', 'B3', 'C4']))).toEqual([
      'sentence',
    ]);
    expect(parseTheoryFunctionItem('tfunc:form:period')).toEqual({ kind: 'form', code: 'period' });
    expect(parseTheoryFunctionItem('tfunc:form:rondo')).toBeNull();
  });
});

describe('theory.scale', () => {
  it('Leitern stimmen mit der Definition überein, höchstens ein Vorzeichen je Note', () => {
    for (const id of THEORY_SCALES) {
      for (const seed of SEEDS.slice(0, 20)) {
        const q = theoryScale.generate(config([theoryScaleItem(id)]), createRng(seed));
        const tonic = q.notes[0] ?? 'C4';
        expect(q.notes.slice(0, -1).map((n) => midiOf(n) - midiOf(tonic))).toEqual(
          scaleDef(id).intervals.map((iv) => describeInterval(iv).semitones),
        );
        expect(maxAccidentals(q.notes)).toBeLessThanOrEqual(1);
        const altered = new Set(q.notes.filter((n) => parseNote(n).alt !== 0).map(pitchClassOf));
        expect(altered.size).toBeLessThanOrEqual(5);
        // Jeder Buchstabe höchstens einmal (außer Blues mit chromatischem Durchgang).
        if (id !== 'blues') {
          const letters = q.notes.slice(0, -1).map((n) => parseNote(n).letter);
          expect(new Set(letters).size).toBe(letters.length);
        }
      }
    }
    expect(parseTheoryScaleItem('tscale:ganzton')).toBeNull();
  });
});
