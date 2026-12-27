import {
  inversionItem,
  TENSION_TYPES,
  theoryChord,
  theoryChordItem,
  TRIAD_TYPES,
} from '@/exercises/theory/chord';
import { FUNCTION_DEGREES, theoryFunctionItem } from '@/exercises/theory/function';
import {
  ALTERED_INTERVALS,
  STANDARD_INTERVALS,
  theoryIntervalItem,
} from '@/exercises/theory/interval';
import { MAJOR_CIRCLE, MINOR_CIRCLE, theoryKeyItem } from '@/exercises/theory/key';
import { theoryRhythm, theoryRhythmItem } from '@/exercises/theory/rhythm';
import type { ItemKey } from '@/exercises/types';
import type { StageDef, UnitDef } from '@/learning/courses/types';
import { keySignature } from '@/theory/keys';
import { FINAL_PASS, MASTER_PASS } from './mastery';

/**
 * Kurs „Musiklehre“, Abschnitt 6 „Meisterschaft“: alle Tonarten bis sieben Vorzeichen, jedes
 * Intervall in beide Richtungen, Optionsakkorde bauen, Funktionen in Moll, alle Notenwerte im
 * Tempo und zum Schluss die ganze Akkordlehre.
 */
const FIXED = { register: 'normal', voices: ['piano'] } as const;

const stage = (
  kind: StageDef['kind'],
  title: string,
  items: readonly ItemKey[],
  questions: number,
): StageDef => ({ kind, title, items, questions });

/** Gemischt, Tempo, Meilenstein – mit mehr Fragen als in den Abschnitten davor. */
const finish = (items: readonly ItemKey[]): StageDef[] => [
  stage('mix', 'Alles gemischt', items, 14),
  stage('tempo', 'Tempo', items, 14),
  stage('milestone', 'Meilenstein', items, 16),
];

const signatureSize = (tonic: string, mode: 'major' | 'minor') =>
  Math.abs(keySignature({ tonic, mode }));

// ── Alle Tonarten ────────────────────────────────────────────────────────────

const MINOR_FAR = MINOR_CIRCLE.filter((t) => signatureSize(t, 'minor') > 4);
const MAJOR_FAR = MAJOR_CIRCLE.filter((t) => signatureSize(t, 'major') > 4);
const KEYS_NEW: ItemKey[] = [
  ...MINOR_FAR.map((t) => theoryKeyItem('minor', t)),
  ...MAJOR_FAR.map((t) => theoryKeyItem('relative', t)),
  ...MINOR_FAR.map((t) => theoryKeyItem('relativeMajor', t)),
];
const KEYS_ALL: ItemKey[] = [
  ...MAJOR_CIRCLE.flatMap((t) => [theoryKeyItem('read', t), theoryKeyItem('relative', t)]),
  ...MINOR_CIRCLE.flatMap((t) => [theoryKeyItem('minor', t), theoryKeyItem('relativeMajor', t)]),
];

const keysUnit: UnitDef = {
  slug: 'alle-tonarten',
  title: 'Alle Tonarten',
  summary: 'Moll-Tonarten und Parallelen bis sieben Kreuze oder Bs.',
  section: 6,
  exercise: 'theory.key',
  kind: 'custom',
  newItems: KEYS_NEW,
  fixed: FIXED,
  passAt: MASTER_PASS,
  stages: [
    stage(
      'intro',
      'Moll mit vielen Vorzeichen',
      MINOR_FAR.map((t) => theoryKeyItem('minor', t)),
      10,
    ),
    stage(
      'practice',
      'Parallelen weit draußen',
      [
        ...MAJOR_FAR.map((t) => theoryKeyItem('relative', t)),
        ...MINOR_FAR.map((t) => theoryKeyItem('relativeMajor', t)),
      ],
      12,
    ),
    stage('practice', 'Neu gemischt', KEYS_NEW, 12),
    ...finish(KEYS_ALL),
  ],
  booklet: {
    intro: [
      'Jetzt kommen die Moll-Tonarten mit fünf, sechs und sieben Vorzeichen dazu: gis-, dis- und ais-Moll mit Kreuzen, b-, es- und as-Moll mit Bs. Damit kennst du alle 30 Tonarten.',
      'Jede Moll-Tonart teilt ihre Vorzeichen mit einer Dur-Tonart, ihrer Parallele. Die Moll-Tonart liegt eine kleine Terz unter ihrer Dur-Parallele: dis-Moll zu Fis-Dur, es-Moll zu Ges-Dur.',
    ],
    examples: [
      { item: theoryKeyItem('minor', 'G#'), note: 'Moll mit fünf Kreuzen' },
      { item: theoryKeyItem('minor', 'Eb'), note: 'Moll mit sechs Bs' },
      { item: theoryKeyItem('relative', 'C#'), note: 'Cis-Dur und ihre Moll-Parallele' },
    ],
    tip: 'Rechne über Dur: Finde die Dur-Tonart mit diesen Vorzeichen und geh eine kleine Terz hinunter. Sieben Kreuze sind Cis-Dur, also ais-Moll.',
    confusion:
      'dis-Moll und es-Moll klingen gleich (enharmonisch), haben aber sechs Kreuze oder sechs Bs. In der Prüfung zählt die Schreibweise.',
  },
};

// ── Intervalle komplett ──────────────────────────────────────────────────────

const ALL_INTERVAL_NAMES = [...STANDARD_INTERVALS, ...ALTERED_INTERVALS];
const BUILD_NEW = ['2m', '7M', '8P', '1A', '3d', '4d', '6A', '8d'].map((c) =>
  theoryIntervalItem('build', c),
);
const INTERVALS_ALL: ItemKey[] = [
  ...ALL_INTERVAL_NAMES.map((c) => theoryIntervalItem('name', c)),
  ...ALL_INTERVAL_NAMES.map((c) => theoryIntervalItem('build', c)),
];

const intervalsUnit: UnitDef = {
  slug: 'intervalle-komplett',
  title: 'Jedes Intervall bauen',
  summary: 'Alle Intervalle von der übermäßigen Prime bis zur verminderten Oktave bauen.',
  section: 6,
  exercise: 'theory.interval',
  kind: 'custom',
  newItems: BUILD_NEW,
  fixed: FIXED,
  passAt: MASTER_PASS,
  stages: [
    stage('intro', 'Kleine Sekunde, große Septime, Oktave', BUILD_NEW.slice(0, 3), 9),
    stage('intro', 'Die seltenen Intervalle', BUILD_NEW.slice(3), 10),
    stage('practice', 'Benennen und bauen', [...BUILD_NEW, ...INTERVALS_ALL.slice(0, 16)], 12),
    ...finish(INTERVALS_ALL),
  ],
  booklet: {
    intro: [
      'Bisher hast du die seltenen Intervalle vor allem benannt. Jetzt baust du sie auch: von einem Ton aus die übermäßige Prime, die verminderte Terz oder die verminderte Oktave aufschreiben.',
      'Dazu kommen kleine Sekunde, große Septime und reine Oktave zum Bauen. Danach kennst du jedes Intervall in beide Richtungen: hören, lesen, benennen, bauen.',
    ],
    examples: [
      {
        item: theoryIntervalItem('build', '1A'),
        note: 'übermäßige Prime: gleicher Buchstabe, ein Halbton',
      },
      { item: theoryIntervalItem('build', '3d'), note: 'verminderte Terz: zwei Halbtöne' },
      { item: theoryIntervalItem('build', '8d'), note: 'verminderte Oktave: elf Halbtöne' },
    ],
    tip: 'Erst den Notennamen nach der Zahl setzen (Terz = drei Stammtöne), dann die Vorzeichen nach der Größe anpassen. So entsteht nie ein falscher Buchstabe.',
    confusion:
      'Übermäßige Prime und kleine Sekunde klingen gleich (ein Halbton). Die Prime bleibt auf demselben Buchstaben (c – cis), die Sekunde geht zum nächsten (c – des).',
  },
};

// ── Optionsakkorde ───────────────────────────────────────────────────────────

const TRIAD_SYMBOLS = TRIAD_TYPES.map((t) => theoryChordItem('symbol', t));
const TENSION_QUALITY = TENSION_TYPES.map((t) => theoryChordItem('quality', t));
const TENSION_BUILD = TENSION_TYPES.map((t) => theoryChordItem('build', t));
const CHORDS_NEW = [...TRIAD_SYMBOLS, ...TENSION_QUALITY, ...TENSION_BUILD];

const tensionsUnit: UnitDef = {
  slug: 'optionsakkorde',
  title: 'Optionsakkorde lesen und bauen',
  summary: '9, 11, 13 und alterierte Akkorde im Notenbild erkennen und selbst bauen.',
  section: 6,
  exercise: 'theory.chord',
  kind: 'custom',
  newItems: CHORDS_NEW,
  fixed: FIXED,
  passAt: MASTER_PASS,
  stages: [
    stage('intro', 'Dreiklangssymbole', TRIAD_SYMBOLS, 8),
    stage('intro', 'Optionsakkorde erkennen', TENSION_QUALITY, 12),
    stage('practice', 'Optionsakkorde bauen', TENSION_BUILD, 12),
    ...finish(CHORDS_NEW),
  ],
  booklet: {
    intro: [
      'Du kennst die Symbole für Septnonakkorde und alterierte Dominanten schon. Jetzt liest du sie im Notenbild (welcher Akkord steht da?) und baust sie selbst, Ton für Ton.',
      'Dazu kommen die Symbole der vier Dreiklänge: C, Cm, C° (oder Cdim) und C+ (oder Caug). Sie stehen in jedem Lead Sheet.',
    ],
    examples: [
      { item: theoryChordItem('quality', 'm9'), note: 'Mollseptakkord mit None' },
      { item: theoryChordItem('build', '7s11'), note: 'Dominante mit ♯11' },
      { item: theoryChordItem('symbol', 'uebm'), note: 'C+: übermäßig' },
    ],
    tip: 'Bau von unten in Terzen: Grundton, Terz, Quinte, Septime – dann die Optionstöne als None (2), Undezime (4) oder Tredezime (6) eine Oktave höher.',
    confusion:
      'Ein 13er-Akkord enthält meist keine 11, denn die Undezime reibt sich mit der großen Terz. Deshalb besteht C13 hier aus Grundton, Terz, Quinte, Septime, None und Tredezime – ohne 11.',
  },
};

// ── Funktionen in Moll ───────────────────────────────────────────────────────

const DEGREES_MINOR = FUNCTION_DEGREES.minor.map((d) =>
  theoryFunctionItem('degree', `minor:${String(d)}`),
);
const FUNCTIONS_MINOR = FUNCTION_DEGREES.minor.map((d) =>
  theoryFunctionItem('function', `minor:${String(d)}`),
);
const SEVENTH_FUNCTIONS = [
  theoryFunctionItem('function', 'major:7'),
  theoryFunctionItem('function', 'minor:7'),
];
const FUNCTIONS_NEW = [...DEGREES_MINOR, ...SEVENTH_FUNCTIONS];
const FUNCTIONS_ALL: ItemKey[] = (['degree', 'function'] as const).flatMap((kind) =>
  (['major', 'minor'] as const).flatMap((mode) =>
    FUNCTION_DEGREES[mode].map((d) => theoryFunctionItem(kind, `${mode}:${String(d)}`)),
  ),
);

const minorFunctionsUnit: UnitDef = {
  slug: 'funktionen-moll',
  title: 'Stufen und Funktionen in Moll',
  summary: 'Die Stufen in Moll und die 7. Stufe als verkürzte Dominante.',
  section: 6,
  exercise: 'theory.function',
  kind: 'custom',
  newItems: FUNCTIONS_NEW,
  fixed: FIXED,
  passAt: MASTER_PASS,
  stages: [
    stage(
      'intro',
      'Die 7. Stufe: Đ⁷ oder D?',
      (['major', 'minor'] as const).flatMap((mode) =>
        [5, 7].map((d) => theoryFunctionItem('function', `${mode}:${String(d)}`)),
      ),
      8,
    ),
    stage('practice', 'Moll: Stufe und Funktion', [...DEGREES_MINOR, ...FUNCTIONS_MINOR], 12),
    ...finish(FUNCTIONS_ALL),
  ],
  booklet: {
    intro: [
      'In Moll heißen die Stufen i, ii°, III, iv, V, VI und vii°: Tonika und Subdominante sind Moll, die Dominante ist mit dem Leitton Dur. In a-Moll also a-Moll, h vermindert, C-Dur, d-Moll, E-Dur, F-Dur und gis vermindert. Die ii° fragt diese Einheit nicht ab.',
      'Der verminderte Dreiklang auf der 7. Stufe ist in Dur und Moll dieselbe Funktion: ein Dominantseptakkord ohne Grundton, der verkürzte Dominantseptakkord Đ⁷. In C-Dur ist h–d–f das G⁷ ohne g.',
    ],
    examples: [
      { item: theoryFunctionItem('degree', 'minor:3'), note: 'III in Moll: Dur-Akkord' },
      { item: theoryFunctionItem('degree', 'minor:5'), note: 'V in Moll: mit Leitton' },
      { item: theoryFunctionItem('function', 'major:7'), note: 'Đ⁷: Dominante ohne Grundton' },
    ],
    tip: 'Kleinbuchstaben stehen für Moll-Akkorde (t, s), Großbuchstaben für Dur (D). Bei tP und sP zeigt das große P, dass die Parallele ein Dur-Akkord ist.',
    confusion:
      'III in Moll (in a-Moll C-Dur) ist die Durparallele der Tonika (tP), nicht die Dominantparallele wie iii in Dur.',
  },
};

// ── Notenwerte im Tempo ──────────────────────────────────────────────────────

const RHYTHM_NEW = [theoryRhythmItem('ratio', 'h', '16')];
const RHYTHM_ALL = theoryRhythm.allItems();
const RATIOS = RHYTHM_ALL.filter((i) => i.startsWith('trhy:ratio:'));

const rhythmUnit: UnitDef = {
  slug: 'notenwerte-komplett',
  title: 'Notenwerte und Takt im Tempo',
  summary: 'Alle Notenwerte, Pausen, Verhältnisse und Taktarten – schnell und sicher.',
  section: 6,
  exercise: 'theory.rhythm',
  kind: 'custom',
  newItems: RHYTHM_NEW,
  fixed: FIXED,
  passAt: MASTER_PASS,
  stages: [stage('practice', 'Alle Verhältnisse', RATIOS, 12), ...finish(RHYTHM_ALL)],
  booklet: {
    intro: [
      'Zum Schluss der Rhythmuslehre: alle Notenwerte, Pausen, Verhältnisse, Taktarten und fehlenden Werte gemischt, und das im Tempo. Rhythmuslesen muss so schnell gehen wie Lesen.',
      'Neu ist nur ein Verhältnis: Eine Halbe dauert so lang wie acht Sechzehntel.',
    ],
    examples: [{ item: theoryRhythmItem('ratio', 'h', '16'), note: 'Halbe = 8 Sechzehntel' }],
    tip: 'Rechne alles in Sechzehnteln: Ganze 16, Halbe 8, Viertel 4, Achtel 2. Punktiert heißt: die Hälfte dazu.',
    confusion:
      'Eine punktierte Viertel ist drei Achtel lang, nicht vier. Der Punkt verlängert um die Hälfte des Werts, nicht um einen ganzen.',
  },
};

// ── Meisterrunde: die ganze Akkordlehre ──────────────────────────────────────

const meisterrunde: UnitDef = {
  slug: 'meisterrunde',
  title: 'Meisterrunde',
  summary: 'Die ganze Akkordlehre: jeder Akkord, jedes Symbol, jede Umkehrung, bestanden ab 95 %.',
  section: 6,
  exercise: 'theory.chord',
  kind: 'custom',
  newItems: [],
  fixed: FIXED,
  passAt: FINAL_PASS,
  stages: [
    stage(
      'practice',
      'Umkehrungen und Generalbass',
      [0, 1, 2]
        .map((i) => inversionItem('triad', i))
        .concat([0, 1, 2, 3].map((i) => inversionItem('seventh', i))),
      12,
    ),
    stage('mix', 'Alles gemischt', theoryChord.allItems(), 16),
    stage('tempo', 'Tempo', theoryChord.allItems(), 16),
    stage('milestone', 'Meilenstein', theoryChord.allItems(), 20),
  ],
  booklet: {
    intro: [
      'Die letzte Einheit des Kurses: alle Akkorde vom Dreiklang bis zur alterierten Dominante, als Notenbild, als Symbol und zum Bauen, dazu alle Umkehrungen mit Generalbass. Bestanden ist sie erst bei 95 %.',
      'Wer das kann, liest jedes Lead Sheet und jeden Choralsatz. Halte das Wissen frisch: ein paar Fragen am Tag im Üben-Bereich reichen.',
    ],
    examples: [
      { item: theoryChordItem('build', '7alt') },
      { item: inversionItem('seventh', 3), note: 'Sekundakkord (2)' },
    ],
    tip: 'Erst den Grundton finden (bei Umkehrungen: Terzen schichten, bis es passt), dann Terz und Septime prüfen. Alles andere sind Optionstöne.',
    confusion:
      'Ein Sextakkord (6) ist eine Umkehrung des Dreiklangs, C⁶ dagegen ein Dur-Akkord mit hinzugefügter Sexte. Die Ziffer bedeutet je nach Schreibweise etwas anderes.',
  },
};

/** Abschnitt 6 in Kursreihenfolge. */
export const THEORY_MASTERY_UNITS: readonly UnitDef[] = [
  keysUnit,
  intervalsUnit,
  tensionsUnit,
  minorFunctionsUnit,
  rhythmUnit,
  meisterrunde,
];
