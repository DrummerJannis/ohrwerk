import { describe, expect, it } from 'vitest';
import { harmonyCadenceType } from '@/exercises/harmony/cadence-type';
import { byEarMelody } from '@/exercises/by-ear/melody';
import { harmonyChordDegree } from '@/exercises/harmony/chord-degree';
import { harmonyChromatic } from '@/exercises/harmony/chromatic';
import { harmonyModulation } from '@/exercises/harmony/modulation';
import { harmonyBassline, harmonyDictation } from '@/exercises/harmony/lines';
import { harmonyProgression } from '@/exercises/harmony/progression';
import { rhythmDictation } from '@/exercises/rhythm/dictation';
import { rhythmMeter } from '@/exercises/rhythm/meter';
import { rhythmPolyrhythm } from '@/exercises/rhythm/polyrhythm';
import { rhythmSwing } from '@/exercises/rhythm/swing';
import { rhythmTempo } from '@/exercises/rhythm/tempo';
import { rhythmTempoMemory } from '@/exercises/rhythm/tempo-memory';
import { theoryRhythm } from '@/exercises/theory/rhythm';
import { theoryStaff } from '@/exercises/theory/staff';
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
import { meterCount, meterLabel } from './labels-rhythm';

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

  it('Rhythmus, Notenwerte und Notenlesen', () => {
    expect(roman.item('rdict:triplet')).toBe('Rhythmusdiktat: Achteltriolen');
    expect(roman.item('trhy:value:q.')).toBe('Notenwert: Punktierte Viertel');
    expect(roman.item('trhy:rest:8')).toBe('Pause: Achtelpause');
    expect(roman.item('trhy:ratio:h:8')).toBe('Achtel in einer Halben');
    expect(roman.item('trhy:meter:6/8')).toBe('Taktart 6/8');
    expect(roman.item('trhy:missing:16')).toBe('Fehlender Wert: Sechzehntel');
    expect(roman.item('staff:name:treble:60')).toBe('c¹ im Violinschlüssel');
    expect(roman.item('staff:octave:bass:36')).toBe('C im Bassschlüssel, mit Oktave');

    const d = rhythmDictation.example('rdict:eighth');
    expect(roman.prompt('rhythm.dictation', d)).toMatch(
      /^Hör zu und bau den Rhythmus aus Bausteinen nach \((2\/4|3\/4|4\/4), 2 Takte\)\.$/,
    );
    expect(roman.choice('rhythm.dictation', 't8r88', d)).toBe(
      'Triole: Achtelpause, Achtel, Achtel',
    );
    expect(roman.choice('rhythm.dictation', '88~', d)).toBe('Achtel, Achtel (gebunden)');
    expect(roman.choice('rhythm.dictation', '8t16', d)).toBe(
      'Achtel, Triole: Sechzehntel, Sechzehntel, Sechzehntel',
    );
    expect(roman.answer('rhythm.dictation', d, ['q'])).toBe('');

    const ratio = theoryRhythm.example('trhy:ratio:q.:8');
    expect(roman.prompt('theory.rhythm', ratio)).toBe(
      'Wie viele Achtel passen in eine punktierte Viertel?',
    );
    expect(roman.solution('theory.rhythm', ratio)).toBe(
      '3 Achtel passen in eine punktierte Viertel.',
    );
    const rest = theoryRhythm.example('trhy:rest:h');
    expect(roman.choice('theory.rhythm', 'h', rest)).toBe('Halbe Pause');
    const meter = theoryRhythm.example('trhy:meter:6/8');
    expect(roman.solution('theory.rhythm', meter)).toBe('6/8: zwei Gruppen aus je drei Achteln');

    const staff = theoryStaff.example('staff:name:treble:71');
    expect(roman.prompt('theory.staff', staff)).toBe('Wie heißt diese Note?');
    expect(roman.choice('theory.staff', '11', staff)).toBe('H');
    expect(roman.solution('theory.staff', staff)).toBe('h¹');
    const octave = theoryStaff.example('staff:octave:treble:84');
    expect(roman.choice('theory.staff', '72', octave)).toBe('c²');
    expect(roman.answer('theory.staff', octave, '72')).toBe('c²');
  });

  it('Taktart, Tempo, Unterteilung, Swing und Polyrhythmen', () => {
    expect(meterLabel('7/8:322')).toBe('7/8 (3+2+2)');
    expect(meterLabel('6/8')).toBe('6/8');
    expect(meterLabel('9/8:2223')).toBe('9/8 (2+2+2+3)');
    expect(meterCount('3/4')).toBe('1 2 3');
    expect(meterCount('7/8')).toBe('1 2 · 3 4 · 5 6 7');
    expect(roman.item('rmeter:5/8')).toBe('Taktart 5/8 (3+2) hören');
    const m = rhythmMeter.example('rmeter:6/8');
    expect(roman.solution('rhythm.meter', m)).toBe('6/8 · gezählt: 1 2 3 · 4 5 6');
    expect(roman.answer('rhythm.meter', m, '3/4')).toBe('3/4');
    expect(roman.prompt('rhythm.meter', m)).toBe('Welche Taktart hörst du?');

    const tq = rhythmTempo.example('rtempo:moderate');
    expect(roman.choice('rhythm.tempo', '96', tq)).toBe('96 BPM');
    expect(roman.solution('rhythm.tempo', tq)).toMatch(/^\d+ BPM \((Andante|Moderato)\)$/);
    expect(roman.item('rtempo:veryFast')).toBe('Tempo sehr schnell (152–192)');

    const mq = rhythmTempoMemory.example('rtmem:slow');
    const sec = 60 / mq.tempo;
    const steady = Array.from({ length: 8 }, (_, k) => 0.5 + k * sec * 1.05);
    const answer = { taps: steady, hands: steady.map(() => 0), input: 'keyboard', latencyMs: 0 };
    expect(roman.answer('rhythm.tempoMemory', mq, answer)).toBe(
      `Getappt: ${String(Math.round(mq.tempo / 1.05))} BPM (\u22125 %)`,
    );

    expect(roman.item('rsub:5')).toBe('Unterteilung: Quintolen (5)');
    expect(roman.choice('rhythm.subdivision', '3')).toBe('Triolen (3)');
    const sw = rhythmSwing.example('rswing:triplet');
    expect(roman.choice('rhythm.swing', 'hard', sw)).toBe('harter Swing');
    expect(roman.solution('rhythm.swing', sw)).toBe(
      'Triolen-Swing: erste Achtel doppelt so lang (2:1)',
    );

    const poly = rhythmPolyrhythm.example('rpoly:4:3');
    expect(roman.solution('rhythm.polyrhythm', poly)).toBe(
      '4:3: oben 4, unten 3 Schläge je Durchgang',
    );
    expect(roman.item('rpoly:7:4')).toBe('Polyrhythmus 7:4');
    const tapPoly = { ...poly, input: 'tap' as const };
    expect(roman.prompt('rhythm.polyrhythm', tapPoly)).toBe(
      'Tappe 4:3: links die 3 tiefen Schläge, rechts die 4 hohen, auf der Eins beide.',
    );
    const perfect = rhythmPolyrhythm.solution(tapPoly);
    expect(roman.answer('rhythm.polyrhythm', tapPoly, perfect)).toBe(
      'Links 10 von 10, rechts 13 von 13 getroffen',
    );
  });
});
