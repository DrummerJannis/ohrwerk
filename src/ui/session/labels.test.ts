import { describe, expect, it } from 'vitest';
import { harmonyCadenceType } from '@/exercises/harmony/cadence-type';
import { byEarMelody } from '@/exercises/by-ear/melody';
import { harmonyChordDegree } from '@/exercises/harmony/chord-degree';
import { harmonyChromatic } from '@/exercises/harmony/chromatic';
import { harmonyModulation } from '@/exercises/harmony/modulation';
import { harmonyBassline, harmonyDictation } from '@/exercises/harmony/lines';
import { harmonyProgression } from '@/exercises/harmony/progression';
import {
  chordSymbol,
  intervalLabel,
  keyName,
  midiToNote,
  noteLabel,
  pitchClassLabel,
} from '@/theory';
import type { NoteNames } from '@/ui/hooks/useNoteNames';
import { createLabeler, DEFAULT_DEGREE_DISPLAY } from './labels';

const opts = { naming: 'de' as const, octaves: 'helmholtz' as const };
const names: NoteNames = {
  note: (note) => noteLabel(note, opts),
  midi: (midi) => noteLabel(midiToNote(midi), opts),
  pitchClass: (pc) => pitchClassLabel(pc, 'de'),
  interval: (id) => intervalLabel(id, 'long'),
  intervalLong: (id) => intervalLabel(id, 'long'),
  chord: (root, type, bass) => chordSymbol(root, type, 'de', bass === undefined ? {} : { bass }),
  key: (key) => keyName(key, 'de'),
};

const roman = createLabeler(names);
const functions = createLabeler(names, { ...DEFAULT_DEGREE_DISPLAY, harmony: 'functions' });

describe('Harmonik-Beschriftungen', () => {
  it('Akkordstufen als Stufen oder Funktionen', () => {
    const q = harmonyChordDegree.example('hdeg:major:vi');
    expect(roman.choice('harmony.chordDegree', 'vi', q)).toBe('vi');
    expect(functions.choice('harmony.chordDegree', 'vi', q)).toBe('Tp');
    expect(functions.choice('harmony.chordDegree', 'V7', q)).toBe('D⁷');
    const m = harmonyChordDegree.example('hdeg:minor:iv');
    expect(roman.choice('harmony.chordDegree', 'iv', m)).toBe('iv');
    expect(functions.choice('harmony.chordDegree', 'iv', m)).toBe('s');
    expect(functions.choice('harmony.chordDegree', 'VII', m)).toBe('dP');
    expect(roman.item('hdeg:major:vii0')).toBe('vii° in Dur');
    expect(functions.item('hdeg:major:vi')).toBe('Tp (vi) in Dur');
    expect(roman.solution('harmony.chordDegree', q)).toBe('vi in C-Dur: Am');
    expect(roman.prompt('harmony.chordDegree', q)).toContain('Kadenz');
  });

  it('Schlüsse, Folgen und Diktate', () => {
    expect(roman.item('cad:major:deceptive')).toBe('Trugschluss in Dur');
    const c = harmonyCadenceType.example('cad:major:half');
    expect(roman.choice('harmony.cadenceType', 'half', c)).toBe('Halbschluss');
    expect(roman.solution('harmony.cadenceType', c)).toMatch(/^Halbschluss: I – .* – V in C-Dur$/);

    expect(roman.choice('harmony.progression', 'axis')).toBe('I – V – vi – IV');
    expect(functions.choice('harmony.progression', 'axis')).toBe('T – D – Tp – S');
    expect(roman.choice('harmony.progression', 'blues')).toBe('12-Takt-Blues');
    expect(roman.item('prog:andalusian')).toBe('Andalusische Kadenz: i – VII – VI – V');
    const p = harmonyProgression.example('prog:two-five-one');
    expect(roman.solution('harmony.progression', p)).toBe(
      'ii – V – I (Dur) in C-Dur: ii⁷ – V⁷ – Imaj⁷',
    );

    expect(roman.item('hbass:tsd:4')).toBe('Basslinie: 4 Akkorde, Hauptstufen in Dur');
    expect(roman.item('hdict:diatonic:4')).toBe('Akkorddiktat: 4 Akkorde, alle Stufen in Dur');
    const b = harmonyBassline.example('hbass:tsd:3');
    expect(roman.choice('harmony.bassline', '4', b)).toBe('4');
    expect(roman.answer('harmony.bassline', b, ['1', '4', '5'])).toBe('1 – 4 – 5');
    expect(roman.solution('harmony.bassline', b)).toContain('in C-Dur');
    const d = harmonyDictation.example('hdict:diatonic:4');
    expect(roman.answer('harmony.dictation', d, ['I', 'vi', 'V', 'I'])).toBe('I – vi – V – I');
    expect(functions.answer('harmony.dictation', d, ['I', 'vi', 'V', 'I'])).toBe('T – Tp – D – T');
  });

  it('Chromatik und Modulation', () => {
    expect(roman.item('hchrom:major:V7/ii')).toBe('V⁷/ii in Dur');
    expect(functions.item('hchrom:major:V7/ii')).toBe('(D⁷)[Sp] (V⁷/ii) in Dur');
    expect(roman.item('hchrom:minor:bII.1')).toBe('N⁶ in Moll');
    const c = harmonyChromatic.example('hchrom:major:V7/V');
    expect(roman.choice('harmony.chromatic', 'V7/V', c)).toBe('V⁷/V');
    expect(functions.choice('harmony.chromatic', 'V7/V', c)).toBe('DD⁷');
    expect(functions.choice('harmony.chromatic', 'ii', c)).toBe('Sp');
    expect(roman.prompt('harmony.chromatic', c)).toBe(
      `Welcher Akkord erklingt an ${String(c.target + 1)}. Stelle (von ${String(c.tokens.length)})?`,
    );
    expect(roman.solution('harmony.chromatic', c)).toMatch(
      /^V⁷\/V an \d\. Stelle: I – .*V⁷\/V.* in C-Dur$/,
    );

    expect(roman.item('hmod:major:dominant')).toBe('Modulation zur Dominante (V) aus Dur');
    expect(functions.item('hmod:minor:relative')).toBe(
      'Modulation zur Paralleltonart (tP) aus Moll',
    );
    const m = harmonyModulation.example('hmod:major:relative');
    expect(roman.choice('harmony.modulation', 'relative', m)).toBe('Paralleltonart (vi)');
    expect(functions.choice('harmony.modulation', 'mediant', m)).toBe('Dominantparallele (Dp)');
    expect(roman.prompt('harmony.modulation', m)).toBe('Wohin moduliert die Folge?');
    expect(roman.solution('harmony.modulation', m)).toMatch(
      /^Paralleltonart \(vi\): C-Dur → a-Moll\. In C-Dur: I – .* – I, dann in a-Moll: .*V⁷ – i$/,
    );
  });

  it('Melodie nachspielen', () => {
    expect(roman.item('bymel:penta:4')).toBe('Melodie aus 4 Tönen im Fünftonraum');
    const one = byEarMelody.example('bymel:penta:2');
    expect(roman.prompt('byEar.melody', one)).toBe(
      'Spiel den zweiten Ton nach. Der erste ist markiert.',
    );
    const q = byEarMelody.example('bymel:penta:3');
    expect(roman.prompt('byEar.melody', q)).toBe(
      'Spiel die Melodie nach. Der erste Ton ist markiert.',
    );
    expect(roman.solution('byEar.melody', q)).toMatch(/^Stufen \d – \d – \d in C-Dur: c¹ – /);
    expect(roman.answer('byEar.melody', q, [62, 64])).toBe('d¹ – e¹');
  });
});
