import { describe, expect, it } from 'vitest';
import { tokenBassSemitones, tokenChord, progressionTemplate } from '@/generators/progression';
import { createRng } from '@/generators/rng';
import { chordPitchClasses } from '@/theory/chords';
import { chromaOf, midiOf } from '@/theory/pitch';
import { keyOf } from '../degrees/context';
import { degreeSemitones } from '../degrees/items';
import type { ExerciseConfig } from '../types';
import { cadencePhrase, harmonyCadenceType } from './cadence-type';
import { harmonyChordDegree, sortChordTokens } from './chord-degree';
import {
  cadenceTypeItem,
  chordDegreeItem,
  lineItem,
  parseCadenceTypeItem,
  parseChordDegreeItem,
  parseLineItem,
  parseProgressionItem,
  progressionItem,
} from './items';
import { harmonyBassline, harmonyDictation, harmonyTopline, lineChoices } from './lines';
import { harmonyProgression } from './progression';

const config = (items: string[]): ExerciseConfig => ({
  items,
  voices: ['piano'],
  register: 'normal',
});

const mod12 = (n: number) => ((n % 12) + 12) % 12;

describe('Harmonik-Karten', () => {
  it('liest und schreibt Karten', () => {
    expect(parseChordDegreeItem(chordDegreeItem('major', 'vi'))).toEqual({
      mode: 'major',
      token: 'vi',
    });
    expect(parseChordDegreeItem('hdeg:major:i')).toBeNull();
    expect(parseChordDegreeItem('hdeg:minor:VII')).not.toBeNull();
    expect(parseCadenceTypeItem(cadenceTypeItem('minor', 'deceptive'))).toEqual({
      mode: 'minor',
      type: 'deceptive',
    });
    expect(parseCadenceTypeItem('cad:major:final')).toBeNull();
    expect(parseProgressionItem(progressionItem('andalusian'))).toBe('andalusian');
    expect(parseProgressionItem('prog:nope')).toBeNull();
    expect(parseLineItem(lineItem('hbass', 'tsd', 4), 'hbass')).toEqual({ set: 'tsd', length: 4 });
    expect(parseLineItem('hbass:tsd:4', 'htop')).toBeNull();
    expect(parseLineItem('hbass:tsd:9', 'hbass')).toBeNull();
    expect(parseLineItem('hbass:xyz:4', 'hbass')).toBeNull();
  });
});

describe('harmony.chordDegree', () => {
  it('spielt den Akkord der Stufe und löst zur Tonika auf', () => {
    const items = ['I', 'ii', 'IV', 'V', 'vi', 'V7'].map((t) => chordDegreeItem('major', t));
    const minor = ['i', 'iv', 'V', 'VI', 'VII'].map((t) => chordDegreeItem('minor', t));
    for (let seed = 0; seed < 300; seed++) {
      const q = harmonyChordDegree.generate(config([...items, ...minor]), createRng(seed));
      const key = keyOf(q);
      const chord = tokenChord(key, q.token);
      const pcs = chordPitchClasses(chord.root, chord.type).map(chromaOf);
      for (const p of q.chord.pitches) expect(pcs).toContain(mod12(p));
      expect(mod12(q.chord.pitches[0] ?? 0)).toBe(chromaOf(chord.root));
      expect(q.cadence?.length).toBeGreaterThanOrEqual(4);
      if (q.token === 'I' || q.token === 'i') {
        expect(q.resolution).toBeNull();
      } else {
        const last = q.resolution?.at(-1);
        expect(mod12(last?.pitches[0] ?? 0)).toBe(mod12(midiOf(q.tonic)));
      }
      const pb = harmonyChordDegree.playback(q);
      expect(pb.afterAnswer === undefined).toBe(q.resolution === null);
    }
  });

  it('bietet nur Stufen desselben Tongeschlechts an, sortiert', () => {
    const cfg = config([
      chordDegreeItem('major', 'V'),
      chordDegreeItem('major', 'I'),
      chordDegreeItem('major', 'IV'),
      chordDegreeItem('minor', 'i'),
    ]);
    const q = harmonyChordDegree.generate(cfg, createRng(1), { target: 'hdeg:major:V' });
    expect(harmonyChordDegree.choices(cfg, q)).toEqual(['I', 'IV', 'V']);
    // Nur eine Moll-Karte: Rückfall auf die leitereigenen Stufen.
    const m = harmonyChordDegree.generate(cfg, createRng(1), { target: 'hdeg:minor:i' });
    expect(harmonyChordDegree.choices(cfg, m)).toEqual(['i', 'ii0', 'III', 'iv', 'V', 'VI', 'VII']);
    const v7 = harmonyChordDegree.generate(
      config(['hdeg:minor:V7', 'hdeg:major:V7']),
      createRng(1),
      {
        target: 'hdeg:minor:V7',
      },
    );
    expect(harmonyChordDegree.choices(config(['hdeg:minor:V7']), v7)).toContain('V7');
    expect(sortChordTokens('major', ['V7', 'vi', 'I'])).toEqual(['I', 'vi', 'V7']);
  });

  it('Ähnlichkeit nach gemeinsamen Tönen', () => {
    const sim = (a: string, b: string) =>
      harmonyChordDegree.similarity(chordDegreeItem('major', a), chordDegreeItem('major', b));
    expect(sim('I', 'vi')).toBeCloseTo(2 / 3);
    expect(sim('I', 'IV')).toBeCloseTo(1 / 3);
    expect(sim('V', 'V7')).toBeCloseTo(3 / 4);
    expect(sim('ii', 'V')).toBeCloseTo(1 / 3);
  });
});

describe('harmony.cadenceType', () => {
  it('Phrasen enden mit der richtigen Schlusswendung', () => {
    for (let seed = 0; seed < 200; seed++) {
      const rng = createRng(seed);
      const major = {
        authentic: cadencePhrase(rng, 'major', 'authentic'),
        half: cadencePhrase(rng, 'major', 'half'),
        plagal: cadencePhrase(rng, 'major', 'plagal'),
        deceptive: cadencePhrase(rng, 'major', 'deceptive'),
      };
      expect(major.authentic.slice(-2).join(' ')).toMatch(/^V7? I$/);
      expect(major.half.at(-1)).toBe('V');
      expect(major.plagal.slice(-2)).toEqual(['IV', 'I']);
      expect(major.deceptive.slice(-2).join(' ')).toMatch(/^V7? vi$/);
      const minor = cadencePhrase(rng, 'minor', 'deceptive');
      expect(minor.slice(-2).join(' ')).toMatch(/^V7? VI$/);
      for (const phrase of Object.values(major)) {
        expect(phrase).toHaveLength(4);
        expect(phrase[0]).toBe('I');
        phrase.forEach((t, i) => {
          if (i > 0) expect(t).not.toBe(phrase[i - 1]);
        });
      }
    }
  });

  it('setzt vier Akkorde, der letzte lang', () => {
    const cfg = config(['cad:major:authentic', 'cad:major:half', 'cad:minor:plagal']);
    for (let seed = 0; seed < 100; seed++) {
      const q = harmonyCadenceType.generate(cfg, createRng(seed));
      expect(q.chords).toHaveLength(4);
      expect(q.chords.at(-1)?.beats).toBe(3);
      const key = keyOf(q);
      q.tokens.forEach((t, i) => {
        const chord = tokenChord(key, t);
        const pcs = chordPitchClasses(chord.root, chord.type).map(chromaOf);
        for (const p of q.chords[i]?.pitches ?? []) expect(pcs).toContain(mod12(p));
      });
      const choices = harmonyCadenceType.choices(cfg, q);
      if (q.mode === 'major') expect(choices).toEqual(['authentic', 'half']);
      else expect(choices).toEqual(['authentic', 'half', 'plagal', 'deceptive']);
    }
  });
});

describe('harmony.progression', () => {
  it('spielt die Vorlage in der Tonart', () => {
    const ids = ['axis', 'andalusian', 'blues', 'two-five-one'] as const;
    const cfg = config(ids.map(progressionItem));
    for (let seed = 0; seed < 100; seed++) {
      const q = harmonyProgression.generate(cfg, createRng(seed));
      const template = progressionTemplate(q.template);
      expect(q.mode).toBe(template.mode);
      expect(q.chords).toHaveLength(template.tokens.length);
      const key = keyOf(q);
      template.tokens.forEach((t, i) => {
        expect(mod12(q.chords[i]?.pitches[0] ?? 0)).toBe(chromaOf(tokenChord(key, t).root));
      });
      expect(harmonyProgression.playback(q).tempo).toBe(template.tempo);
    }
    expect(harmonyProgression.choices(cfg, harmonyProgression.example('prog:axis'))).toEqual([
      'axis',
      'andalusian',
      'blues',
      'two-five-one',
    ]);
  });

  it('spielt eine Antwort im anderen Tongeschlecht', () => {
    const q = harmonyProgression.example('prog:axis');
    const music = harmonyProgression.answerPlayback(q, 'andalusian');
    expect(music?.notes.length).toBeGreaterThan(8);
    expect(harmonyProgression.answerPlayback(q, 'nope' as never)).toBeNull();
  });

  it('ähnliche Vorlagen sind ähnlicher', () => {
    const sim = (a: string, b: string) => harmonyProgression.similarity(`prog:${a}`, `prog:${b}`);
    expect(sim('axis', 'fifties')).toBeGreaterThan(sim('axis', 'blues'));
    expect(sim('blues', 'blues-quick')).toBeGreaterThan(0.8);
    expect(sim('axis', 'andalusian')).toBeLessThan(0.2);
  });
});

describe('Basslinie, Oberstimme, Akkorddiktat', () => {
  it('Basslinie folgt den Basstönen der Akkorde', () => {
    const cfg = config([lineItem('hbass', 'tsd', 4), lineItem('hbass', 'inv', 5)]);
    for (let seed = 0; seed < 200; seed++) {
      const q = harmonyBassline.generate(cfg, createRng(seed));
      expect(q.degrees).toHaveLength(q.tokens.length);
      q.tokens.forEach((t, i) => {
        expect(degreeSemitones(q.degrees[i] ?? '1')).toBe(tokenBassSemitones(q.mode, t));
        expect(q.pitches[i]).toBe(q.chords[i]?.pitches[0]);
      });
      expect(harmonyBassline.solution(q)).toEqual(q.degrees);
      for (const d of q.degrees) expect(harmonyBassline.choices(cfg, q)).toContain(d);
    }
    expect(lineChoices('tsd', 'bass')).toEqual(['1', '4', '5']);
    expect(lineChoices('inv', 'bass')).toEqual(['1', '3', '4', '5', '6', '7']);
    expect(lineChoices('tsd-minor', 'top')).toEqual(['1', '2', 'b3', '4', '5', 'b6', '7']);
  });

  it('Oberstimme ist der höchste Akkordton', () => {
    const cfg = config([lineItem('htop', 'tsd', 4), lineItem('htop', 'diatonic', 5)]);
    for (let seed = 0; seed < 200; seed++) {
      const q = harmonyTopline.generate(cfg, createRng(seed));
      q.chords.forEach((c, i) => {
        expect(q.pitches[i]).toBe(Math.max(...c.pitches));
      });
      for (const d of q.degrees) expect(harmonyTopline.choices(cfg, q)).toContain(d);
    }
  });

  it('Diktat bewertet Akkord für Akkord', () => {
    const cfg = config([lineItem('hdict', 'diatonic', 4)]);
    const q = harmonyDictation.generate(cfg, createRng(3));
    expect(q.tokens[0]).toBe('I');
    expect(q.tokens.at(-1)).toBe('I');
    expect(harmonyDictation.solution(q)).toEqual(q.tokens);
    expect(harmonyDictation.choices(cfg, q)).toEqual(['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii0']);
    const wrong = [...q.tokens];
    wrong[1] = wrong[1] === 'ii' ? 'iii' : 'ii';
    expect(harmonyDictation.evaluate(q, wrong)).toEqual({ correct: false, score: 0.75 });
    expect(harmonyDictation.evaluate(q, q.tokens)).toEqual({ correct: true, score: 1 });
    expect(harmonyDictation.answerPlayback(q, wrong)?.notes.length).toBeGreaterThan(10);
    expect(
      harmonyBassline.answerPlayback(harmonyBassline.example('hbass:tsd:3'), ['1', '5'])?.notes,
    ).toHaveLength(2);
  });
});
