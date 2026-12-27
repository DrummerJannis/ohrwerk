import { describe, expect, it } from 'vitest';
import { harmonyCadenceType } from '@/exercises/harmony/cadence-type';
import { byEarMelody } from '@/exercises/by-ear/melody';
import { createRng } from '@/generators/rng';
import { melodyDictation, type MelodyDictationQuestion } from '@/exercises/melody/dictation';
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
import { theoryChord, type TheoryChordQuestion } from '@/exercises/theory/chord';
import { theoryFunction } from '@/exercises/theory/function';
import { theoryInterval, type TheoryIntervalQuestion } from '@/exercises/theory/interval';
import { theoryKey } from '@/exercises/theory/key';
import { theoryRhythm } from '@/exercises/theory/rhythm';
import { theoryScale, type TheoryScaleQuestion } from '@/exercises/theory/scale';
import { theoryStaff } from '@/exercises/theory/staff';
import { chordSingTones } from '@/exercises/sing/chord-tones';
import { intervalSing, singInterval } from '@/exercises/sing/interval';
import { singMatch } from '@/exercises/sing/match';
import { singScaleTriad, type ScaleTriadQuestion } from '@/exercises/sing/scale-triad';
import { singLowerVoice, singSightReading } from '@/exercises/sing/sight-reading';
import { polyCount } from '@/exercises/poly/count';
import { polyMiddleVoice } from '@/exercises/poly/middle-voice';
import { polyMotion } from '@/exercises/poly/motion';
import { polyWhichVoice } from '@/exercises/poly/which-voice';
import { engCompression } from '@/exercises/eng/compression';
import { engDistortion } from '@/exercises/eng/distortion';
import { engEq } from '@/exercises/eng/eq';
import { engLevel } from '@/exercises/eng/level';
import { engPan } from '@/exercises/eng/pan';
import { engReverb } from '@/exercises/eng/reverb';
import { formatHz } from './labels-eng';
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

  it('neue Stücke in Dur und Moll (D-172)', () => {
    expect(roman.item('bymel:lead:4')).toBe('Neues Stück: Melodie und Grundtöne (4 Takte)');
    expect(roman.item('bymel:leadminor:4')).toBe(
      'Neues Stück in Moll: Melodie und Grundtöne (4 Takte)',
    );
    const major = byEarMelody.example('bymel:lead:4');
    expect(roman.prompt('byEar.melody', major)).toBe(
      'Neues Stück: Spiel die Melodie rechts und die Grundtöne links.',
    );
    expect(roman.solution('byEar.melody', major)).toMatch(/\(I – .* – V – I in C-Dur\)$/);
    const minor = byEarMelody.example('bymel:leadminor:4');
    expect(roman.prompt('byEar.melody', minor)).toBe(
      'Neues Stück in Moll: Spiel die Melodie rechts und die Grundtöne links.',
    );
    expect(roman.solution('byEar.melody', minor)).toMatch(/\(i – .* – V – i in a-Moll\)$/);
  });

  it('Töne in der Schreibweise der Tonart: gis in a-Moll, dis in E-Dur, des in As-Dur (D-172)', () => {
    const config = (item: string) => ({
      items: [item],
      voices: ['piano' as const],
      register: 'normal' as const,
      params: { keys: 4 },
    });
    // Je Tonart: Ton (Tonhöhenklasse) → so heißt er, so darf er nicht heißen.
    const cases = [
      { item: 'bymel:leadminor:4', key: 'a-Moll', chroma: 8, name: 'gis', wrong: 'as' },
      { item: 'bymel:leadminor:4', key: 'cis-Moll', chroma: 0, name: 'his', wrong: 'c' },
      { item: 'bymel:lead:4', key: 'E-Dur', chroma: 3, name: 'dis', wrong: 'es' },
      { item: 'bymel:lead:4', key: 'As-Dur', chroma: 1, name: 'des', wrong: 'cis' },
    ];
    for (const c of cases) {
      let found = false;
      for (let seed = 1; seed <= 400 && !found; seed++) {
        const q = byEarMelody.generate(config(c.item), createRng(seed));
        if (!roman.solution('byEar.melody', q).includes(`in ${c.key})`)) continue;
        if (!q.notes.some((n) => n % 12 === c.chroma)) continue;
        found = true;
        const text = roman.solution('byEar.melody', q);
        const words = text.split(/[ –().:,]+/).map((w) => w.replace(/[¹²³⁴]/g, ''));
        expect(words, text).toContain(c.name);
        expect(words, text).not.toContain(c.wrong);
        // Die eigene Antwort genauso: Wer richtig spielt, liest dieselben Namen.
        const answer = roman.answer('byEar.melody', q, byEarMelody.solution(q));
        expect(answer.split(/[ –·:]+/).map((w) => w.replace(/[¹²³⁴]/g, ''))).toContain(c.name);
      }
      expect(found, c.key).toBe(true);
    }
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
    expect(meterCount('7/8')).toBe('1 2\u00a0· 3 4\u00a0· 5 6 7');
    expect(roman.item('rmeter:5/8')).toBe('Taktart 5/8 (3+2) hören');
    const m = rhythmMeter.example('rmeter:6/8');
    expect(roman.solution('rhythm.meter', m)).toBe('6/8\u00a0· gezählt: 1 2 3\u00a0· 4 5 6');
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

  it('Musiklehre mit Notenbild: Intervalle, Tonarten, Akkorde, Funktionen, Leitern', () => {
    const base = theoryInterval.example('tint:name:2m');
    const second: TheoryIntervalQuestion = { ...base, low: 'D3', high: 'Eb3' };
    expect(roman.solution('theory.interval', second)).toBe('kleine Sekunde: d bis es, 1 Halbton');
    const tritone: TheoryIntervalQuestion = { ...base, code: '4A', low: 'F4', high: 'B4' };
    expect(roman.solution('theory.interval', tritone)).toBe(
      'übermäßige Quarte: f¹ bis h¹, 6 Halbtöne',
    );
    expect(roman.choice('theory.interval', '5d', second)).toBe('verminderte Quinte');
    expect(roman.item('tint:size:3')).toBe('Terz im Notenbild zählen');
    const size: TheoryIntervalQuestion = {
      ...base,
      kind: 'size',
      code: '3',
      low: 'F4',
      high: 'A4',
    };
    expect(roman.solution('theory.interval', size)).toBe('Terz: f¹ bis a¹ – 3 Stammtöne gezählt');
    const build: TheoryIntervalQuestion = {
      ...base,
      kind: 'build',
      code: '6M',
      low: 'F4',
      high: 'D5',
      options: ['D##', 'D#', 'Db', 'D'],
    };
    expect(roman.prompt('theory.interval', build)).toBe(
      'Welcher Ton liegt eine große Sexte über f¹?',
    );
    expect(roman.choice('theory.interval', 'D##', build)).toBe('Disis');
    expect(roman.solution('theory.interval', build)).toBe('D: eine große Sexte über f¹');

    const read = theoryKey.example('tkey:read:D');
    expect(roman.solution('theory.key', read)).toBe('D-Dur: 2 Kreuze (Fis, Cis)');
    expect(roman.solution('theory.key', theoryKey.example('tkey:read:C'))).toBe(
      'C-Dur: keine Vorzeichen',
    );
    const count = theoryKey.example('tkey:count:Eb');
    expect(roman.prompt('theory.key', count)).toBe('Wie viele Vorzeichen hat Es-Dur?');
    expect(roman.solution('theory.key', count)).toBe('Es-Dur: 3 B (B, Es, As)');
    expect(roman.solution('theory.key', theoryKey.example('tkey:relativeMajor:G'))).toBe(
      'B-Dur ist die Parallele zu g-Moll: gleiche Vorzeichen, Grundton eine kleine Terz höher',
    );
    expect(roman.item('tkey:relative:A')).toBe('Parallele zu A-Dur');

    const chord = theoryChord.example('tchord:build:dom7');
    const d7: TheoryChordQuestion = {
      ...chord,
      root: 'D4',
      notes: ['D4', 'F#4', 'A4', 'C5'],
      options: ['D-F#-A-C', 'D-F-A-C', 'D-F#-A-C#', 'D-F-Ab-C'],
    };
    expect(roman.prompt('theory.chord', d7)).toBe('Welche Töne hat D7?');
    // Geschützte Leerzeichen halten die Tonfolge im Antwortknopf zusammen.
    expect(roman.choice('theory.chord', 'D-F#-A-C', d7)).toBe(
      'D\u00a0–\u00a0Fis\u00a0–\u00a0A\u00a0–\u00a0C',
    );
    expect(roman.solution('theory.chord', d7)).toBe('D7: d¹ – fis¹ – a¹ – c² (Dominantseptakkord)');
    const inv = theoryChord.example('tchord:inv:triad:1');
    expect(roman.choice('theory.chord', 'triad:2', inv)).toBe('Quartsextakkord (6/4)');
    expect(roman.solution('theory.chord', inv)).toMatch(/^Sextakkord \(6\): \S+ im Bass \(/);

    const fn = theoryFunction.example('tfunc:function:minor:6');
    expect(roman.prompt('theory.function', fn)).toBe(
      'Welche Funktion hat dieser Akkord in g-Moll?',
    );
    expect(roman.solution('theory.function', fn)).toBe('sP: Es auf der 6. Stufe von g-Moll');
    expect(roman.item('tfunc:degree:major:5')).toBe('V in Dur');
    const cadence = theoryFunction.example('tfunc:cadence:trug');
    expect(roman.solution('theory.function', cadence)).toMatch(/^Trugschluss \(V–vi\): /);
    expect(roman.choice('theory.function', 'plagal', cadence)).toBe('Plagalschluss (IV–I)');
    const form = {
      ...theoryFunction.example('tfunc:form:sentence'),
      key: { tonic: 'D', mode: 'major' },
    } as const;
    expect(roman.prompt('theory.function', form)).toBe(
      'Periode oder Satz? Such die Wiederholung. (D-Dur)',
    );
    expect(roman.choice('theory.function', 'period', form)).toBe('Periode');
    expect(roman.solution('theory.function', form)).toMatch(/^Satz: Takt 3–4/);
    expect(roman.item('tfunc:form:period')).toBe('Periode erkennen');

    const scale: TheoryScaleQuestion = {
      ...theoryScale.example('tscale:lokrisch'),
      notes: ['D4', 'Eb4', 'F4', 'G4', 'Ab4', 'Bb4', 'C5', 'D5'],
    };
    expect(roman.solution('theory.scale', scale)).toBe('lokrisch auf D: H–G–G–H–G–G–G');
    expect(roman.choice('theory.scale', 'mollHarmonisch', scale)).toBe('harmonisches Moll');
    expect(roman.item('tscale:blues')).toBe('Blues-Tonleiter im Notenbild');
  });
  it('Melodiediktat: Auftrag, Lösung Takt für Takt und Ergebnis', () => {
    const q: MelodyDictationQuestion = {
      ...melodyDictation.example('mdict:three'),
      key: { tonic: 'C', mode: 'major' },
      meter: '3/4',
      bars: 2,
      starts: ['E4'],
      voices: [
        {
          clef: 'treble',
          melody: {
            meter: '3/4',
            pickup: 0,
            events: [
              { pitch: 'E4', value: 4, dots: 0, tie: false },
              { pitch: 'D4', value: 4, dots: 0, tie: false },
              { pitch: 'C4', value: 4, dots: 0, tie: false },
              { pitch: 'D4', value: 2, dots: 0, tie: false },
              { pitch: null, value: 4, dots: 0, tie: false },
            ],
          },
        },
      ],
    };
    expect(roman.item('mdict:three')).toBe('Melodiediktat: drei Töne');
    expect(roman.prompt('melody.dictation', q)).toBe(
      'Schreib die Töne auf (C-Dur, 3/4, 2 Takte). Anfangston: e¹.',
    );
    expect(roman.solution('melody.dictation', q)).toBe('C-Dur, 3/4: e¹ d¹ c¹ | d¹ Pause');
    expect(roman.answer('melody.dictation', q, { voices: [[]] })).toBe('Nichts aufgeschrieben');
    expect(roman.answer('melody.dictation', q, melodyDictation.solution(q))).toBe(
      'Tonhöhen 4 von 4 richtig',
    );
    const rhythm = { ...q, mode: 'rhythm' as const };
    expect(roman.solution('melody.dictation', rhythm)).toBe(
      '3/4: Viertel Viertel Viertel | Halbe Viertel Pause',
    );
  });

  it('Singen: Karten, Aufträge, Lösung und Ergebnis', () => {
    expect(roman.item('smatch:1')).toBe('Einen Ton nachsingen');
    expect(roman.item('smatch:3')).toBe('3 Töne nachsingen');
    expect(roman.item('sint:g3:up')).toBe('große Terz aufwärts singen');
    expect(roman.item('isng:r5:down')).toBe('Zielton: reine Quinte abwärts');
    expect(roman.item('sst:scale:minor:down')).toBe('Molltonleiter abwärts');
    expect(roman.item('sst:degree:major:5')).toBe('Stufe 5 in Dur');
    expect(roman.item('cst:dom7:seventh')).toBe('Septime im Dominantseptakkord');
    expect(roman.item('ssr:exam')).toBe('Vom Blatt: acht Takte');
    expect(roman.item('slv:2')).toBe('Unterstimme, 2 Takte');

    const match = { ...singMatch.example('smatch:3'), notes: [60, 62, 64] };
    expect(roman.prompt('sing.match', match)).toBe('Hör zu und sing die 3 Töne nach.');
    expect(roman.solution('sing.match', match)).toBe('c¹ – d¹ – e¹');
    expect(roman.answer('sing.match', match, singMatch.solution(match))).toBe(
      '3 von 3 Tönen getroffen',
    );
    expect(roman.answer('sing.match', match, { notes: [], tolerance: 50, octave: true })).toBe(
      'Nichts gesungen',
    );

    const iv = singInterval.example('sint:k6:down');
    expect(roman.prompt('sing.interval', iv)).toBe(
      'Sing den Ton, den du hörst, und dann eine kleine Sexte abwärts.',
    );
    const target = intervalSing.example('isng:r4:up');
    expect(roman.prompt('interval.sing', target)).toBe(
      'Sing den Ton, der eine reine Quarte über dem gehörten Ton liegt.',
    );

    const degree: ScaleTriadQuestion = {
      ...singScaleTriad.example('sst:degree:major:3'),
      key: { tonic: 'G', mode: 'major' },
      tonic: 'G3',
    };
    expect(roman.prompt('sing.scaleTriad', degree)).toBe(
      'Hör die Kadenz in G-Dur und sing die Stufe 3.',
    );
    expect(roman.prompt('sing.scaleTriad', singScaleTriad.example('sst:triad:minor:up'))).toBe(
      'Sing ab diesem Ton den Molldreiklang aufwärts: 1 – 3 – 5 – 8.',
    );
    expect(roman.prompt('chord.singTones', chordSingTones.example('cst:dur:third'))).toBe(
      'Sing die Terz des Durakkords.',
    );
    const sight = singSightReading.example('ssr:steps');
    expect(roman.prompt('sing.sightReading', sight)).toMatch(/^Sing die Melodie vom Blatt \(/);
    expect(roman.solution('sing.sightReading', sight)).toContain(' | ');
    expect(roman.prompt('sing.lowerVoice', singLowerVoice.example('slv:2'))).toMatch(
      /^Sing die Unterstimme/,
    );
  });
});

describe('Beschriftungen mehrstimmiges Hören', () => {
  it('benennt alle Karten, Antworten, Fragen und Lösungen', () => {
    for (const logic of [polyCount, polyMotion, polyWhichVoice, polyMiddleVoice]) {
      for (const item of logic.allItems()) {
        expect(roman.item(item)).not.toBe(item);
        const q = logic.example(item);
        expect(roman.prompt(logic.id, q)).not.toBe('');
        expect(roman.solution(logic.id, q)).not.toBe('');
      }
    }
    expect(roman.item('count:4')).toBe('4 Töne');
    expect(roman.choice('poly.count', 'count:3')).toBe('3 Töne');
    expect(roman.item('motion:contrary')).toBe('Gegenbewegung');
    expect(roman.choice('poly.motion', 'motion:oblique')).toBe('Seitwärts');
    expect(roman.item('voice:t')).toBe('Tenor bewegt sich');
    expect(roman.choice('poly.whichVoice', 'voice:s')).toBe('Sopran');
    expect(roman.choice('poly.middleVoice', 'middle:same')).toBe('Bleibt liegen');
  });

  it('zeigt die Töne in der Lösung', () => {
    expect(roman.solution('poly.count', polyCount.example('count:3'))).toBe('3 Töne: c¹ e¹ g¹');
    expect(roman.solution('poly.motion', polyMotion.example('motion:contrary'))).toBe(
      'Gegenbewegung: unten c¹ → h, oben e¹ → g¹',
    );
    const seq = polyMotion.example('motionseq:2');
    expect(roman.prompt('poly.motion', seq)).toMatch(/jede Bewegung/);
    expect(roman.solution('poly.motion', seq)).toBe(
      'Gegenläufig – Parallel (unten c¹ → h → c¹, oben e¹ → g¹ → a¹)',
    );
    expect(roman.answer('poly.motion', seq, ['motion:contrary', 'motion:oblique'])).toBe(
      'Gegenläufig – Seitwärts',
    );
    expect(roman.solution('poly.whichVoice', polyWhichVoice.example('voice:a'))).toBe(
      'Alt: c¹ → d¹',
    );
    const outer = { ...polyWhichVoice.example('voice:s'), inner: 't' as const };
    expect(roman.prompt('poly.whichVoice', outer)).toBe(
      'Welche Außenstimme bewegt sich: Sopran oder Bass?',
    );
    expect(roman.solution('poly.middleVoice', polyMiddleVoice.example('middle:down'))).toBe(
      'Hinunter: e¹ → d¹',
    );
  });
});

describe('Beschriftungen tontechnisches Hören', () => {
  const all = [engLevel, engPan, engEq, engReverb, engCompression, engDistortion];

  it('benennt alle Karten, Antworten, Fragen und Lösungen', () => {
    for (const logic of all) {
      for (const item of logic.allItems()) {
        expect(roman.item(item), item).not.toBe(item);
        const q = logic.example(item);
        expect(roman.prompt(logic.id, q)).not.toBe('');
        expect(roman.solution(logic.id, q)).not.toBe('');
        const config = { items: [item], voices: ['piano'] as const, register: 'normal' as const };
        for (const choice of logic.choices(config, q)) {
          expect(roman.choice(logic.id, choice, q), choice).not.toBe(choice);
        }
      }
    }
  });

  it('Frequenzen lesbar', () => {
    expect(formatHz(63)).toBe('63 Hz');
    expect(formatHz(1000)).toBe('1 kHz');
    expect(formatHz(1250)).toBe('1,25 kHz');
    expect(formatHz(12500)).toBe('12,5 kHz');
  });

  it('Karten, Antworten und Lösungen', () => {
    expect(roman.item('eq:oct:1000:up')).toBe('Oktavband 1 kHz angehoben');
    expect(roman.item('eq:third:315:down')).toBe('Terzband 315 Hz abgesenkt');
    expect(roman.choice('eng.eq', 'eq:third:1250:up')).toBe('1,25 kHz');
    expect(roman.solution('eng.eq', engEq.example('eq:oct:4000:down'))).toBe(
      'B: Oktavband 4 kHz um 12 dB abgesenkt',
    );
    expect(roman.prompt('eng.eq', engEq.example('eq:oct:4000:down'))).toBe(
      'Welches Band ist auf B abgesenkt?',
    );

    expect(roman.item('level:2')).toBe('2 dB Pegelunterschied');
    expect(roman.choice('eng.level', 'quieter')).toBe('Leiser');
    expect(roman.solution('eng.level', engLevel.example('level:3'))).toBe(
      'B ist 3 dB lauter als A',
    );
    expect(roman.answer('eng.level', engLevel.example('level:3'), 'quieter')).toBe('Leiser');

    expect(roman.item('pan:hl')).toBe('B steht halb links');
    expect(roman.choice('eng.pan', 'pan:hr')).toBe('Halb rechts');
    expect(roman.solution('eng.pan', engPan.example('pan:c'))).toBe('B steht in der Mitte');

    expect(roman.item('reverb:length')).toBe('Kurzer oder langer Hall');
    expect(roman.choice('eng.reverb', 'a')).toBe('A');
    expect(roman.solution('eng.reverb', engReverb.example('reverb:amount'))).toBe(
      'Mehr Hall auf B (45 % gegen 12 %)',
    );
    expect(roman.solution('eng.reverb', engReverb.example('reverb:length'))).toBe(
      'Längerer Hall auf B (3,2 s gegen 0,7 s)',
    );

    expect(roman.solution('eng.compression', engCompression.example('comp:medium'))).toBe(
      'B ist komprimiert (4:1 ab -28 dB)',
    );
    expect(roman.item('dist:light')).toBe('Leichte Verzerrung');
    expect(roman.item('fx:reverb')).toBe('Effekt erkennen: Hall');
    expect(roman.choice('eng.distortion', 'fx:compression')).toBe('Kompression');
    expect(roman.solution('eng.distortion', engDistortion.example('fx:eq'))).toBe(
      'Auf B: EQ, 1 kHz um 10 dB angehoben',
    );
    expect(roman.solution('eng.distortion', engDistortion.example('fx:pan'))).toBe(
      'Auf B: Panorama, rechts',
    );
    expect(roman.prompt('eng.distortion', engDistortion.example('fx:level'))).toBe(
      'Was wurde auf B verändert? A ist unbearbeitet.',
    );
  });
});
