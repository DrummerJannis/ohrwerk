import {
  inversionItem,
  SEVENTH_TYPES,
  TENSION_TYPES,
  theoryChordItem,
  TRIAD_TYPES,
} from '@/exercises/theory/chord';
import {
  CADENCE_TYPES,
  EXT_CODES,
  FORM_TYPES,
  theoryFunctionItem,
} from '@/exercises/theory/function';
import {
  ALTERED_INTERVALS,
  STANDARD_INTERVALS,
  theoryIntervalItem,
} from '@/exercises/theory/interval';
import { MAJOR_CIRCLE, MINOR_CIRCLE, theoryKeyItem } from '@/exercises/theory/key';
import { THEORY_SCALES, theoryScaleItem } from '@/exercises/theory/scale';
import type { ItemKey } from '@/exercises/types';
import type { StageDef, UnitDef } from '@/learning/courses/types';
import { keySignature } from '@/theory/keys';

/**
 * Kurs „Musiklehre“, Einheiten 10–22 (Phase 8): Intervalle, Tonarten, Akkorde, Funktionen und
 * Tonleitern im Notenbild. Jede Frage hat ein Hörbeispiel zum Nachhören.
 */
const FIXED = { register: 'normal', voices: ['piano'] } as const;

const stage = (
  kind: StageDef['kind'],
  title: string,
  items: readonly ItemKey[],
  questions: number,
  answerItems?: readonly ItemKey[],
): StageDef =>
  answerItems ? { kind, title, items, questions, answerItems } : { kind, title, items, questions };

/** Standardablauf zum Schluss: gemischt, Tempo, Meilenstein. */
const finish = (items: readonly ItemKey[], tempo = true): StageDef[] => [
  stage('mix', 'Alles gemischt', items, 12),
  ...(tempo ? [stage('tempo', 'Tempo', items, 12)] : []),
  stage('milestone', 'Meilenstein', items, 14),
];

const size = (ns: readonly number[]) => ns.map((n) => theoryIntervalItem('size', String(n)));
const iname = (codes: readonly string[]) => codes.map((c) => theoryIntervalItem('name', c));
const ibuild = (codes: readonly string[]) => codes.map((c) => theoryIntervalItem('build', c));
const read = (tonics: readonly string[]) => tonics.map((t) => theoryKeyItem('read', t));
const count = (tonics: readonly string[]) => tonics.map((t) => theoryKeyItem('count', t));
const minor = (tonics: readonly string[]) => tonics.map((t) => theoryKeyItem('minor', t));
const rel = (tonics: readonly string[]) => tonics.map((t) => theoryKeyItem('relative', t));
const relMaj = (tonics: readonly string[]) => tonics.map((t) => theoryKeyItem('relativeMajor', t));
const quality = (types: readonly string[]) => types.map((t) => theoryChordItem('quality', t));
const cbuild = (types: readonly string[]) => types.map((t) => theoryChordItem('build', t));
const symbol = (types: readonly string[]) => types.map((t) => theoryChordItem('symbol', t));
const degree = (mode: 'major' | 'minor', ds: readonly number[]) =>
  ds.map((d) => theoryFunctionItem('degree', `${mode}:${String(d)}`));
const func = (mode: 'major' | 'minor', ds: readonly number[]) =>
  ds.map((d) => theoryFunctionItem('function', `${mode}:${String(d)}`));
const cadence = (types: readonly string[]) => types.map((c) => theoryFunctionItem('cadence', c));
const ext = (codes: readonly string[]) => codes.map((c) => theoryFunctionItem('ext', c));
const scales = (ids: readonly string[]) => ids.map((s) => theoryScaleItem(s as never));

const within = (circle: readonly string[], mode: 'major' | 'minor', max: number) =>
  circle.filter((tonic) => Math.abs(keySignature({ tonic, mode })) <= max);

// ── 10 Intervalle bestimmen ───────────────────────────────────────────────────

const SIZES_ALL = size([2, 3, 4, 5, 6, 7, 8]);

const intervalSizeUnit: UnitDef = {
  slug: 'intervalle-zaehlen',
  title: 'Intervalle bestimmen',
  summary: 'Die Größe eines Intervalls aus dem Notenbild zählen: Sekunde bis Oktave.',
  section: 3,
  exercise: 'theory.interval',
  kind: 'custom',
  newItems: SIZES_ALL,
  fixed: FIXED,
  requires: [{ course: 'theory', unit: 'violinschluessel' }],
  stages: [
    stage('intro', 'Sekunde, Terz, Quarte', size([2, 3, 4]), 8),
    stage('practice', 'Quinte bis Oktave', size([5, 6, 7, 8]), 10),
    stage('practice', 'Linie oder Zwischenraum?', size([3, 5, 7, 2, 4, 6]), 10),
    ...finish(SIZES_ALL),
  ],
  booklet: {
    intro: [
      'Ein Intervall ist der Abstand zwischen zwei Tönen. Seine Größe zählst du in Stammtönen, und zwar beide Töne mit: Von c bis e sind es c, d, e, also drei Stammtöne – eine Terz. Von c bis g sind es fünf – eine Quinte.',
      'Die Namen kommen aus dem Lateinischen: Prime (1), Sekunde (2), Terz (3), Quarte (4), Quinte (5), Sexte (6), Septime (7), Oktave (8). Vorzeichen ändern an der Größe nichts: c–e und c–es sind beide Terzen.',
      'Im Notenbild geht es noch schneller: Stehen beide Noten auf Linien (oder beide in Zwischenräumen), ist das Intervall ungerade – Terz, Quinte, Septime. Steht eine auf der Linie und eine im Zwischenraum, ist es gerade – Sekunde, Quarte, Sexte, Oktave.',
    ],
    examples: [
      { item: theoryIntervalItem('size', '3'), note: 'Linie zu Linie: Terz' },
      { item: theoryIntervalItem('size', '5'), note: 'Quinte: fünf Stammtöne' },
      { item: theoryIntervalItem('size', '8'), note: 'Oktave: gleicher Buchstabe' },
    ],
    tip: 'Immer beide Noten mitzählen. Terz = von einer Linie zur nächsten (oder von Zwischenraum zu Zwischenraum), Quinte = zur übernächsten.',
    confusion:
      'Sexte und Septime sehen ähnlich aus. Zähl von oben: Die Septime ist eins unter der Oktave, die Sexte zwei.',
  },
};

// ── 11 Rein, groß, klein ───────────────────────────────────────────────────────

const NAMES_STANDARD = iname(STANDARD_INTERVALS);
const BUILD_STANDARD = ibuild(['2M', '3m', '3M', '4P', '5P', '6m', '6M', '7m']);

const intervalNameUnit: UnitDef = {
  slug: 'intervalle-benennen',
  title: 'Rein, groß, klein',
  summary: 'Intervalle genau benennen und über einem Ton bilden.',
  section: 3,
  exercise: 'theory.interval',
  kind: 'custom',
  newItems: [...NAMES_STANDARD, ...BUILD_STANDARD],
  fixed: FIXED,
  stages: [
    stage('intro', 'Große oder kleine Terz', iname(['3m', '3M']), 8),
    stage('practice', 'Sekunden und Terzen', iname(['2m', '2M', '3m', '3M']), 10),
    stage('practice', 'Rein: Quarte, Quinte, Oktave', iname(['4P', '4A', '5d', '5P', '8P']), 10),
    stage('practice', 'Sexten und Septimen', iname(['6m', '6M', '7m', '7M']), 10),
    stage('practice', 'Intervalle bilden', BUILD_STANDARD, 10),
    stage('mix', 'Alles gemischt', NAMES_STANDARD, 12),
    stage('milestone', 'Meilenstein', [...NAMES_STANDARD, ...BUILD_STANDARD], 14),
  ],
  booklet: {
    intro: [
      'Die Größe allein reicht nicht: c–e und c–es sind beide Terzen, klingen aber verschieden. Deshalb zählst du zusätzlich die Halbtöne. Die große Terz hat 4 Halbtöne, die kleine 3.',
      'Sekunde, Terz, Sexte und Septime gibt es groß und klein. Prime, Quarte, Quinte und Oktave heißen rein: Sie haben nur eine „normale“ Form. Der Trick: Die Durtonleiter des unteren Tons enthält alle großen und reinen Intervalle. Liegt der obere Ton in dieser Leiter, ist das Intervall groß oder rein. Einen Halbton tiefer wird ein großes Intervall klein, ein reines vermindert.',
      'Eine Ausnahme unter den Stammtönen: f–h ist keine reine Quarte, sondern eine übermäßige (6 Halbtöne, der Tritonus). Umgekehrt ist h–f eine verminderte Quinte.',
    ],
    examples: [
      { item: theoryIntervalItem('name', '3M'), note: 'große Terz: 4 Halbtöne' },
      { item: theoryIntervalItem('name', '3m'), note: 'kleine Terz: 3 Halbtöne' },
      { item: theoryIntervalItem('name', '5P'), note: 'reine Quinte: 7 Halbtöne' },
      { item: theoryIntervalItem('name', '4A'), note: 'übermäßige Quarte (Tritonus)' },
    ],
    tip: 'Halbtöne zählen: k2 = 1, gr2 = 2, k3 = 3, gr3 = 4, r4 = 5, r5 = 7, k6 = 8, gr6 = 9, k7 = 10, gr7 = 11, r8 = 12.',
    confusion:
      'Vorzeichen zählen mit: c–es ist eine kleine Terz, cis–e auch. Beim Bilden zählt die Schreibweise: Die große Terz über e ist gis, nicht as.',
  },
};

// ── 12 Quintenzirkel ──────────────────────────────────────────────────────────

const MAJOR_ALL = within(MAJOR_CIRCLE, 'major', 7);
const MAJOR_4 = within(MAJOR_CIRCLE, 'major', 4);
const CIRCLE_ALL = [...read(MAJOR_ALL), ...count(MAJOR_ALL)];

const circleUnit: UnitDef = {
  slug: 'quintenzirkel',
  title: 'Quintenzirkel',
  summary: 'Dur-Tonarten an ihren Vorzeichen erkennen und die Vorzeichen jeder Tonart kennen.',
  section: 3,
  exercise: 'theory.key',
  kind: 'custom',
  newItems: CIRCLE_ALL,
  fixed: FIXED,
  requires: [{ course: 'theory', unit: 'durtonleiter' }],
  stages: [
    stage('intro', 'C, G und D', read(['C', 'G', 'D']), 8),
    stage('practice', 'F und B', read(['C', 'F', 'Bb', 'G']), 10),
    stage('practice', 'Bis vier Vorzeichen', read(MAJOR_4), 10),
    stage('practice', 'Vorzeichen zählen', count(MAJOR_4), 10),
    stage('practice', 'Bis sieben Vorzeichen', read(MAJOR_ALL), 12),
    ...finish(CIRCLE_ALL),
  ],
  booklet: {
    intro: [
      'Jede Dur-Tonleiter braucht ihre eigenen Vorzeichen, damit der Bauplan Ganz-Ganz-Halb-Ganz-Ganz-Ganz-Halb stimmt. Damit man sie nicht vor jede Note schreiben muss, stehen sie vorn als Vorzeichnung.',
      'Im Quintenzirkel liegen die Tonarten im Quintabstand: Von C aus kommt mit jeder Quinte nach oben ein Kreuz dazu (G, D, A, E, H, Fis, Cis), mit jeder Quinte nach unten ein B (F, B, Es, As, Des, Ges, Ces).',
      'Die Kreuze kommen immer in derselben Reihenfolge: fis, cis, gis, dis, ais, eis, his. Die Bs umgekehrt: b, es, as, des, ges, ces, fes.',
    ],
    examples: [
      { item: theoryKeyItem('read', 'G'), note: 'G-Dur: 1 Kreuz (fis)' },
      { item: theoryKeyItem('read', 'F'), note: 'F-Dur: 1 B (b)' },
      { item: theoryKeyItem('read', 'D'), note: 'D-Dur: 2 Kreuze (fis, cis)' },
    ],
    tip: 'Kreuz-Tonarten: „Geh Du Alter Esel, Hole Fische“ (G, D, A, E, H, Fis). B-Tonarten: „Frische Brötchen Essen Asse Des Gesangs“ (F, B, Es, As, Des, Ges). Bei Kreuzen liegt der Grundton einen Halbton über dem letzten Kreuz, bei Bs ist es das vorletzte B. Nur F-Dur mit einem B musst du dir einfach merken.',
    confusion:
      'A-Dur (3 Kreuze) und Es-Dur (3 Bs) haben gleich viele Vorzeichen. Schau zuerst, ob Kreuze oder Bs vorn stehen.',
  },
};

// ── 13 Moll und Paralleltonarten ─────────────────────────────────────────────

const MINOR_4 = within(MINOR_CIRCLE, 'minor', 4);
const RELATIVE_ALL = [...rel(MAJOR_4), ...relMaj(MINOR_4)];
const MINOR_UNIT_ALL = [...minor(MINOR_4), ...RELATIVE_ALL];

const relativeUnit: UnitDef = {
  slug: 'moll-parallelen',
  title: 'Moll und Paralleltonarten',
  summary: 'Moll-Tonarten an den Vorzeichen erkennen; a-Moll zu C-Dur und alle anderen Paare.',
  section: 3,
  exercise: 'theory.key',
  kind: 'custom',
  newItems: MINOR_UNIT_ALL,
  fixed: FIXED,
  stages: [
    stage('intro', 'a-Moll, e-Moll, d-Moll', minor(['A', 'E', 'D']), 8),
    stage('practice', 'Parallele zu Dur', rel(['C', 'G', 'F', 'D', 'Bb']), 10),
    stage('practice', 'Parallele zu Moll', relMaj(['A', 'E', 'D', 'B', 'G']), 10),
    stage('practice', 'Moll bis vier Vorzeichen', minor(MINOR_4), 10),
    stage('practice', 'Alle Parallelen', RELATIVE_ALL, 12),
    ...finish(MINOR_UNIT_ALL, false),
  ],
  booklet: {
    intro: [
      'Jede Dur-Tonart hat eine Moll-Tonart mit genau denselben Vorzeichen: ihre Paralleltonart. C-Dur und a-Moll haben beide keine Vorzeichen, G-Dur und e-Moll beide ein Kreuz.',
      'Den Grundton der parallelen Molltonart findest du eine kleine Terz unter dem Dur-Grundton (C → a). Umgekehrt liegt die parallele Dur-Tonart eine kleine Terz über dem Moll-Grundton (a → C).',
      'Nicht verwechseln mit der gleichnamigen Tonart: C-Dur und c-Moll haben denselben Grundton, aber verschiedene Vorzeichen (c-Moll hat drei Bs).',
    ],
    examples: [
      { item: theoryKeyItem('relative', 'C'), note: 'C-Dur ↔ a-Moll' },
      { item: theoryKeyItem('relative', 'G'), note: 'G-Dur ↔ e-Moll' },
      { item: theoryKeyItem('minor', 'D'), note: 'd-Moll: 1 B wie F-Dur' },
    ],
    tip: 'Moll-Vorzeichnung lesen: erst die Dur-Tonart bestimmen, dann eine kleine Terz (drei Halbtöne) nach unten.',
    confusion:
      'Parallel heißt gleiche Vorzeichen, nicht gleicher Grundton. Die Moll-Parallele liegt drei Halbtöne tiefer und heißt mit Buchstaben zwei Schritte tiefer: C → a, F → d, B → g.',
  },
};

// ── 14 Dreiklänge bauen ───────────────────────────────────────────────────────

const TRIADS_ALL = [...quality(TRIAD_TYPES), ...cbuild(TRIAD_TYPES)];

const triadUnit: UnitDef = {
  slug: 'dreiklaenge-bauen',
  title: 'Dreiklänge bauen',
  summary: 'Dur, Moll, vermindert und übermäßig aus Noten bilden und bestimmen.',
  section: 3,
  exercise: 'theory.chord',
  kind: 'custom',
  newItems: TRIADS_ALL,
  fixed: FIXED,
  stages: [
    stage('intro', 'Dur oder Moll', quality(['dur', 'moll']), 8),
    stage('practice', 'Vermindert und übermäßig', quality(TRIAD_TYPES), 10),
    stage('practice', 'Dur und Moll bilden', cbuild(['dur', 'moll']), 10),
    stage('practice', 'Alle bilden', cbuild(TRIAD_TYPES), 10),
    ...finish(TRIADS_ALL),
  ],
  booklet: {
    intro: [
      'Ein Dreiklang besteht aus zwei übereinandergeschichteten Terzen: Grundton, Terz und Quinte. Im Notenbild stehen die drei Noten dann alle auf Linien oder alle in Zwischenräumen – wie ein Schneemann.',
      'Welche Terzen es sind, entscheidet die Art: Dur = große + kleine Terz (c–e–g). Moll = kleine + große Terz (c–es–g). Vermindert = zwei kleine Terzen (c–es–ges). Übermäßig = zwei große Terzen (c–e–gis).',
      'Beim Bilden schreibst du immer drei Buchstaben im Terzabstand (c–e–g, d–f–a …) und passt dann die Vorzeichen an. So bleibt die Schreibweise richtig: Der Dur-Dreiklang auf e ist e–gis–h, nicht e–as–h.',
    ],
    examples: [
      { item: theoryChordItem('quality', 'dur'), note: 'Dur: groß + klein' },
      { item: theoryChordItem('quality', 'moll'), note: 'Moll: klein + groß' },
      { item: theoryChordItem('quality', 'verm'), note: 'vermindert: klein + klein' },
      { item: theoryChordItem('quality', 'uebm'), note: 'übermäßig: groß + groß' },
    ],
    tip: 'Dur und Moll haben beide eine reine Quinte außen. Vermindert ist außen enger (verminderte Quinte), übermäßig weiter (übermäßige Quinte).',
    confusion:
      'Dur und Moll unterscheiden sich nur in der mittleren Note: Liegt sie einen Halbton tiefer, wird aus Dur Moll.',
  },
};

// ── 15 Stufen und Funktionen ─────────────────────────────────────────────────

const DEGREES_MAJOR = degree('major', [1, 2, 3, 4, 5, 6, 7]);
const FUNC_MAJOR = func('major', [1, 2, 3, 4, 5, 6]);
const FUNC_MINOR = func('minor', [1, 3, 4, 5, 6]);
const FUNCTIONS_ALL = [...DEGREES_MAJOR, ...FUNC_MAJOR, ...FUNC_MINOR];

const functionUnit: UnitDef = {
  slug: 'stufen-funktionen',
  title: 'Stufen und Funktionen',
  summary:
    'Akkorde einer Tonart als Stufen (I–vii°) und Funktionen (T, S, D und Parallelen) benennen.',
  section: 3,
  exercise: 'theory.function',
  kind: 'custom',
  newItems: FUNCTIONS_ALL,
  fixed: FIXED,
  requires: [{ course: 'theory', unit: 'dreiklaenge-bauen' }],
  stages: [
    stage('intro', 'I, IV und V', degree('major', [1, 4, 5]), 8),
    stage('practice', 'Alle Stufen in Dur', DEGREES_MAJOR, 10),
    stage('practice', 'T, S und D', func('major', [1, 4, 5]), 10),
    stage('practice', 'Die Parallelen', FUNC_MAJOR, 10),
    stage('practice', 'In Moll', FUNC_MINOR, 10),
    ...finish(FUNCTIONS_ALL, false),
  ],
  booklet: {
    intro: [
      'Auf jedem Ton einer Tonleiter lässt sich ein Dreiklang aus leitereigenen Tönen bauen. Die Stufentheorie nummeriert sie mit römischen Zahlen: groß für Dur (I, IV, V), klein für Moll (ii, iii, vi), mit ° für vermindert (vii°).',
      'Die Funktionstheorie fragt, was ein Akkord tut: Die Tonika (T) ist das Zuhause, die Subdominante (S) führt weg, die Dominante (D) drängt zurück zur Tonika. Die Moll-Akkorde eine kleine Terz darunter sind ihre Parallelen: Tp (vi), Sp (ii), Dp (iii).',
      'In Moll schreibt man die Moll-Funktionen klein (t, s). Die Dominante ist meist trotzdem Dur (D), weil der Leitton zur Tonika zieht. Die Dur-Parallelen heißen tP (III) und sP (VI).',
    ],
    examples: [
      { item: theoryFunctionItem('degree', 'major:5'), note: 'V: Dominante' },
      { item: theoryFunctionItem('function', 'major:6'), note: 'Tp: Tonikaparallele (vi)' },
      { item: theoryFunctionItem('function', 'minor:5'), note: 'In Moll: D mit Leitton' },
    ],
    tip: 'In Dur sind I, IV und V Dur-Akkorde, ii, iii und vi Moll, vii° vermindert. Merk dir: „Drei Dur, drei Moll, einer vermindert.“',
    confusion:
      'iii (Dp) und vi (Tp) klingen beide wie Moll-Ersatz. Zähl im Notenbild den Abstand zum Grundton der Tonart: vi liegt eine Sexte über der Tonika.',
  },
};

// ── 16 Übermäßig und vermindert ──────────────────────────────────────────────

const PAIRS_A = iname(['2A', '3m', '6A', '7m']);
const PAIRS_B = iname(['5A', '6m', '7d', '6M']);
const PAIRS_C = iname(['1A', '2m', '4d', '3M', '3d', '2M', '8d', '7M']);
const BUILD_ALTERED = ibuild(['2A', '4A', '5d', '5A', '7d']);
const ALTERED_ALL = [...iname(['4A', '5d']), ...PAIRS_A, ...PAIRS_B, ...PAIRS_C, ...BUILD_ALTERED];

const alteredUnit: UnitDef = {
  slug: 'uebermaessig-vermindert',
  title: 'Übermäßig und vermindert',
  summary: 'Alle Intervallqualitäten und gleich klingende Intervalle mit verschiedenen Namen.',
  section: 4,
  exercise: 'theory.interval',
  kind: 'custom',
  newItems: [...iname(ALTERED_INTERVALS), ...BUILD_ALTERED],
  fixed: FIXED,
  requires: [{ course: 'theory', unit: 'intervalle-benennen' }],
  stages: [
    stage('intro', 'Tritonus: üb4 oder v5?', iname(['4A', '5d']), 8),
    stage('practice', 'Übermäßige Sekunde und Sexte', PAIRS_A, 10),
    stage('practice', 'Übermäßige Quinte, verminderte Septime', PAIRS_B, 10),
    stage('practice', 'Seltene Fälle', PAIRS_C, 12),
    stage('practice', 'Bilden', BUILD_ALTERED, 10),
    ...finish(ALTERED_ALL, false),
  ],
  booklet: {
    intro: [
      'Ein großes oder reines Intervall, das um einen Halbton erweitert wird, heißt übermäßig. Ein kleines oder reines, das um einen Halbton verkleinert wird, heißt vermindert. Die Intervallzahl bleibt dabei gleich: c–gis ist eine übermäßige Quinte, weil es von c bis g fünf Stammtöne sind.',
      'Darum können zwei Intervalle gleich klingen und trotzdem verschieden heißen: c–gis (übermäßige Quinte) und c–as (kleine Sexte) haben beide 8 Halbtöne. Man nennt das enharmonische Verwechslung. Welcher Name stimmt, entscheidet allein die Schreibweise.',
      'Die übermäßige Sekunde kommt in harmonischem Moll vor (f–gis in a-Moll), die verminderte Septime im verminderten Septakkord (gis–f).',
    ],
    examples: [
      { item: theoryIntervalItem('name', '4A'), note: 'f–h: übermäßige Quarte' },
      { item: theoryIntervalItem('name', '5d'), note: 'h–f: verminderte Quinte' },
      { item: theoryIntervalItem('name', '2A'), note: 'übermäßige Sekunde: klingt wie k3' },
      { item: theoryIntervalItem('name', '7d'), note: 'verminderte Septime: klingt wie gr6' },
    ],
    tip: 'Erst die Stammtöne zählen (Intervallzahl), dann die Halbtöne vergleichen: einer mehr als groß/rein = übermäßig, einer weniger als klein/rein = vermindert.',
    confusion:
      'Klang verrät den Namen nicht: kleine Terz und übermäßige Sekunde klingen gleich. Im Notenbild liegt die Terz Linie–Linie, die Sekunde Linie–Zwischenraum.',
  },
};

// ── 17 Umkehrungen und Generalbass ───────────────────────────────────────────

const INV_TRIAD = [0, 1, 2].map((i) => inversionItem('triad', i));
const INV_SEVENTH = [0, 1, 2, 3].map((i) => inversionItem('seventh', i));

const inversionUnit: UnitDef = {
  slug: 'umkehrungen-generalbass',
  title: 'Umkehrungen und Generalbass',
  summary: 'Sext- und Quartsextakkord, Ziffern 6, 6/4, 7, 6/5, 4/3 und 2.',
  section: 4,
  exercise: 'theory.chord',
  kind: 'custom',
  newItems: [...INV_TRIAD, ...INV_SEVENTH],
  fixed: FIXED,
  requires: [{ course: 'theory', unit: 'dreiklaenge-bauen' }],
  stages: [
    stage('intro', 'Grundstellung, Sext- und Quartsextakkord', INV_TRIAD, 8),
    stage('practice', 'Septakkord und seine Umkehrungen', INV_SEVENTH, 10),
    ...finish([...INV_TRIAD, ...INV_SEVENTH]),
  ],
  booklet: {
    intro: [
      'Ein Akkord muss nicht mit dem Grundton unten stehen. Liegt die Terz im Bass, heißt der Dreiklang Sextakkord (Ziffer 6), liegt die Quinte im Bass, Quartsextakkord (6/4). Die Ziffern zählen die Intervalle über dem Basston.',
      'Beim Septakkord gibt es drei Umkehrungen: Terz im Bass = Quintsextakkord (6/5), Quinte im Bass = Terzquartakkord (4/3), Septime im Bass = Sekundakkord (2).',
      'So findest du den Grundton: Schieb die Töne gedanklich zusammen, bis sie im Terzabstand stehen (alle auf Linien oder alle in Zwischenräumen). Der unterste ist dann der Grundton.',
    ],
    examples: [
      { item: inversionItem('triad', 1), note: 'Sextakkord: Terz im Bass' },
      { item: inversionItem('triad', 2), note: 'Quartsextakkord: Quinte im Bass' },
      { item: inversionItem('seventh', 3), note: 'Sekundakkord: Septime im Bass' },
    ],
    tip: 'Beim Septakkord: Wo steht die Sekunde (zwei Noten direkt nebeneinander)? Die obere davon ist der Grundton. Beim Dreiklang ist es die obere Note der Quarte.',
    confusion:
      'Quartsextakkord (6/4) und Terzquartakkord (4/3) heißen ähnlich: Der erste hat drei Töne, der zweite vier mit der Septime.',
  },
};

// ── 18 Septakkorde und Akkordsymbole ─────────────────────────────────────────

const SEVENTHS_ALL = [
  ...symbol(SEVENTH_TYPES),
  ...quality(SEVENTH_TYPES),
  ...cbuild(SEVENTH_TYPES),
];

const seventhUnit: UnitDef = {
  slug: 'septakkorde-symbole',
  title: 'Septakkorde und Akkordsymbole',
  summary: 'Cmaj7, C7, Cm7, Cø und C°7 lesen, benennen und bilden.',
  section: 4,
  exercise: 'theory.chord',
  kind: 'custom',
  newItems: SEVENTHS_ALL,
  fixed: FIXED,
  stages: [
    stage('intro', 'maj7, 7 und m7', symbol(['maj7', 'dom7', 'm7']), 8),
    stage('practice', 'Halbvermindert und vermindert', symbol(SEVENTH_TYPES), 10),
    stage('practice', 'Die Namen', quality(SEVENTH_TYPES), 10),
    stage('practice', 'Bilden', cbuild(SEVENTH_TYPES), 10),
    ...finish(SEVENTHS_ALL, false),
  ],
  booklet: {
    intro: [
      'Ein Septakkord ist ein Dreiklang mit einer weiteren Terz obendrauf: Grundton, Terz, Quinte, Septime. Die fünf wichtigsten: Cmaj7 (Dur + große Septime, c–e–g–h), C7 (Dur + kleine Septime, c–e–g–b, der Dominantseptakkord), Cm7 (Moll + kleine Septime).',
      'Cø oder Cm7♭5 ist halbvermindert: verminderter Dreiklang + kleine Septime (c–es–ges–b). C°7 ist vermindert: nur kleine Terzen (c–es–ges–heses, klingt wie c–es–ges–a).',
      'In Akkordsymbolen steht „maj7“ immer für die große Septime, die einfache „7“ für die kleine. Ein „m“ meint den Moll-Dreiklang darunter.',
    ],
    examples: [
      { item: theoryChordItem('symbol', 'maj7'), note: 'maj7: große Septime' },
      { item: theoryChordItem('symbol', 'dom7'), note: '7: Dominantseptakkord' },
      { item: theoryChordItem('symbol', 'm7b5'), note: 'ø: halbvermindert' },
    ],
    tip: 'Von oben gedacht: Die große Septime liegt einen Halbton unter der Oktave, die kleine einen Ganzton.',
    confusion:
      'Cmaj7 und C7 unterscheiden sich nur in der obersten Note (h oder b). Cø und C°7 nur in der Septime (b oder heses).',
  },
};

// ── 19 Kadenzen und Schlüsse ─────────────────────────────────────────────────

const CADENCES_ALL = cadence(CADENCE_TYPES);

const cadenceUnit: UnitDef = {
  slug: 'kadenzen-schluesse',
  title: 'Kadenzen und Schlüsse',
  summary: 'Ganz-, Halb-, Plagal- und Trugschluss im Notenbild erkennen.',
  section: 4,
  exercise: 'theory.function',
  kind: 'custom',
  newItems: CADENCES_ALL,
  fixed: FIXED,
  requires: [{ course: 'theory', unit: 'stufen-funktionen' }],
  stages: [
    stage('intro', 'Ganz- und Halbschluss', cadence(['ganz', 'halb']), 8),
    stage('practice', 'Plagal- und Trugschluss', CADENCES_ALL, 10),
    ...finish(CADENCES_ALL, false),
  ],
  booklet: {
    intro: [
      'Am Ende einer Phrase stehen typische Akkordpaare, die Schlüsse. Der Ganzschluss (V–I) ist das klare „Punkt“: Die Dominante löst sich in die Tonika auf.',
      'Der Halbschluss endet auf der Dominante (z. B. IV–V oder I–V): ein Komma, die Musik muss weitergehen. Der Plagalschluss (IV–I) ist der weiche „Amen“-Schluss.',
      'Beim Trugschluss (V–vi) erwartet man nach der Dominante die Tonika, hört aber die Tonikaparallele: Die Musik täuscht einen Schluss vor und geht weiter.',
    ],
    examples: [
      { item: theoryFunctionItem('cadence', 'ganz'), note: 'Ganzschluss: V–I' },
      { item: theoryFunctionItem('cadence', 'halb'), note: 'Halbschluss: endet auf V' },
      { item: theoryFunctionItem('cadence', 'trug'), note: 'Trugschluss: V–vi' },
    ],
    tip: 'Schau auf den letzten Akkord: Tonika → Ganz- oder Plagalschluss (welcher kommt davor?). Dominante → Halbschluss. Moll-Akkord auf der 6. Stufe → Trugschluss.',
    confusion:
      'Ganz- und Plagalschluss enden beide auf der Tonika. Der vorletzte Akkord entscheidet: V (mit Leitton) oder IV.',
  },
};

// ── 20 Modi und Skalen ───────────────────────────────────────────────────────

const SCALES_ALL = scales(THEORY_SCALES);
const BASIC = scales(['dur', 'moll', 'mollHarmonisch', 'mollMelodisch']);
const MODES = scales(['dorisch', 'phrygisch', 'lydisch', 'mixolydisch', 'lokrisch']);
const PENTA = scales(['pentaDur', 'pentaMoll', 'blues']);

const scaleUnit: UnitDef = {
  slug: 'modi-skalen',
  title: 'Modi und Skalen',
  summary: 'Kirchentonarten, Pentatonik und Blues im Notenbild erkennen.',
  section: 4,
  exercise: 'theory.scale',
  kind: 'custom',
  newItems: SCALES_ALL,
  fixed: FIXED,
  requires: [{ course: 'theory', unit: 'durtonleiter' }],
  stages: [
    stage('intro', 'Dur und die drei Moll', BASIC, 8),
    stage('practice', 'Kirchentonarten', MODES, 10, [...scales(['dur', 'moll']), ...MODES]),
    stage('practice', 'Pentatonik und Blues', PENTA, 10),
    ...finish(SCALES_ALL, false),
  ],
  booklet: {
    intro: [
      'Ob eine Leiter Dur, Moll oder eine Kirchentonart ist, verrät das Muster der Ganz- (G) und Halbtonschritte. Dur: G–G–H–G–G–G–H. Natürliches Moll: G–H–G–G–H–G–G. Harmonisches Moll hat zwischen 6. und 7. Stufe einen Eineinhalbton-Schritt, melodisches Moll aufwärts eine große Sexte und Septime.',
      'Die Kirchentonarten verändern Dur oder Moll an einer Stelle: Dorisch ist Moll mit großer Sexte, Phrygisch Moll mit kleiner Sekunde, Lydisch Dur mit übermäßiger Quarte, Mixolydisch Dur mit kleiner Septime. Lokrisch hat kleine Sekunde und verminderte Quinte.',
      'Die Pentatonik hat nur fünf Töne und keine Halbtonschritte. Die Blues-Tonleiter ist die Moll-Pentatonik mit zusätzlicher verminderter Quinte (Blue Note).',
    ],
    examples: [
      { item: theoryScaleItem('dorisch'), note: 'Dorisch: Moll mit großer Sexte' },
      { item: theoryScaleItem('lydisch'), note: 'Lydisch: Dur mit ♯4' },
      { item: theoryScaleItem('blues'), note: 'Blues: Pentatonik + Blue Note' },
    ],
    tip: 'Erst die Terz prüfen (Dur oder Moll?), dann die eine Abweichung suchen: Sekunde, Quarte, Sexte oder Septime.',
    confusion:
      'Dorisch und natürliches Moll unterscheiden sich nur in der Sexte; Mixolydisch und Dur nur in der Septime.',
  },
};

// ── 21 Jazz-Symbole und Optionstöne ──────────────────────────────────────────

const TENSIONS_ALL = symbol(TENSION_TYPES);

const tensionUnit: UnitDef = {
  slug: 'jazz-symbole',
  title: 'Jazz-Symbole und Optionstöne',
  summary: '9, 11, 13, ♭9, ♯9, ♯11, ♭13 und alt in Akkordsymbolen lesen.',
  section: 5,
  exercise: 'theory.chord',
  kind: 'custom',
  newItems: TENSIONS_ALL,
  fixed: FIXED,
  requires: [{ course: 'theory', unit: 'septakkorde-symbole' }],
  stages: [
    stage('intro', 'Septnonakkorde', symbol(['9', 'maj9', 'm9']), 8),
    stage('practice', 'Alterierte None', symbol(['9', '7b9', '7s9']), 10),
    stage('practice', '♯11, ♭13 und 13', symbol(['7s11', '7b13', '13']), 10),
    stage('practice', 'Alle mit alt', TENSIONS_ALL, 12),
    ...finish(TENSIONS_ALL, false),
  ],
  booklet: {
    intro: [
      'Über die Septime hinaus kann man weitere Terzen schichten: None (9), Undezime (11) und Tredezime (13). Sie sind dieselben Töne wie Sekunde, Quarte und Sexte, nur eine Oktave höher – im Jazz heißen sie Optionstöne oder Tensions.',
      'Auf Dominantseptakkorden werden sie gern verändert: ♭9 und ♯9 (kleine oder übermäßige None), ♯11 (übermäßige Undezime) und ♭13 (kleine Tredezime). „alt“ heißt: alterierte Dominante mit ♭9/♯9 und ♭5/♯5 bzw. ♭13.',
      'Die Zahl im Symbol sagt, welche Spannung dazukommt; die Septime ist bei 9, 11 und 13 immer mitgemeint. „maj9“ heißt große Septime plus None, „add9“ (hier nicht) nur None ohne Septime.',
    ],
    examples: [
      { item: theoryChordItem('symbol', '9'), note: 'C9: Dominantseptakkord + None' },
      { item: theoryChordItem('symbol', '7s9'), note: 'C7♯9: der „Hendrix-Akkord“' },
      { item: theoryChordItem('symbol', '13'), note: 'C13: mit Tredezime (a)' },
    ],
    tip: 'Rechne die Optionstöne in kleine Intervalle um: 9 = Sekunde, 11 = Quarte, 13 = Sexte über dem Grundton.',
    confusion:
      'C7♯9 und C7♭9 unterscheiden sich in einem Ton: dis oder des über dem Grundton. ♯9 klingt wie eine kleine Terz, die zusätzlich zur großen erklingt (dis = es).',
  },
};

// ── 22 Erweiterte Funktionstheorie ───────────────────────────────────────────

const EXT_ALL = ext(EXT_CODES);
const FORMS = FORM_TYPES.map((f) => theoryFunctionItem('form', f));

const extUnit: UnitDef = {
  slug: 'erweiterte-funktionen',
  title: 'Erweiterte Funktionstheorie',
  summary: 'Doppeldominante, Zwischendominanten, Neapolitaner und verkürzter Dominantseptakkord.',
  section: 5,
  exercise: 'theory.function',
  kind: 'custom',
  newItems: [...EXT_ALL, ...FORMS],
  fixed: FIXED,
  requires: [{ course: 'theory', unit: 'kadenzen-schluesse' }],
  stages: [
    stage('intro', 'D⁷ und Doppeldominante', ext(['D7', 'DD']), 8),
    stage('practice', 'Zwischendominanten', ext(['D7', 'DD', 'ZD']), 10),
    stage('practice', 'Neapolitaner und Đ⁷', ext(['sN', 'Dv', 'D7']), 10),
    stage('mix', 'Alles gemischt', EXT_ALL, 12),
    // Nach D-083 angehängt, damit die Nummern der Lektionen 1–4 gleich bleiben.
    stage('practice', 'Periode und Satz', FORMS, 8),
    stage('milestone', 'Meilenstein', [...EXT_ALL, ...FORMS], 14),
  ],
  booklet: {
    intro: [
      'Jeder Dur- oder Moll-Akkord kann für einen Moment selbst wie eine Tonika wirken, wenn seine eigene Dominante davor steht. Diese Zwischendominanten schreibt man in Klammern: (D). In C-Dur ist A7 die (D) zu d-Moll (Sp).',
      'Die wichtigste ist die Doppeldominante DD: die Dominante der Dominante, in C-Dur D-Dur bzw. D7 vor G. Sie bringt ein Kreuz in die Tonart (fis), das zur Dominante führt.',
      'Der Neapolitaner sN ist ein Dur-Akkord auf der tiefalterierten 2. Stufe (in a-Moll B-Dur), meist mit der Terz im Bass. Der verkürzte Dominantseptakkord Đ⁷ ist der verminderte Dreiklang auf dem Leitton: ein D⁷ ohne Grundton.',
      'Zum Schluss geht es um die Form achttaktiger Melodien. Eine Periode hat zwei Hälften: Der Vordersatz (Takt 1–4) endet offen auf der Dominante, der Nachsatz (Takt 5–8) beginnt wie der Vordersatz und schließt auf der Tonika. Bei einer Periode wiederholen also Takt 5–6 die Takte 1–2.',
      'Ein Satz stellt ein kurzes Motiv auf (Takt 1–2) und wiederholt es sofort (Takt 3–4). Danach folgt eine viertaktige Fortspinnung bis zum Schluss: Der Satz treibt nach vorn, die Periode wirkt wie Frage und Antwort.',
    ],
    examples: [
      { item: theoryFunctionItem('ext', 'DD'), note: 'DD: D-Dur vor G-Dur in C' },
      {
        item: theoryFunctionItem('ext', 'ZD'),
        note: '(D): Zwischendominante, sie zielt nicht auf die Tonika',
      },
      { item: theoryFunctionItem('ext', 'sN'), note: 'sN: Dur-Akkord auf ♭II' },
      { item: theoryFunctionItem('form', 'period'), note: 'Periode: Takt 5–6 = Takt 1–2' },
      { item: theoryFunctionItem('form', 'sentence'), note: 'Satz: Takt 3–4 = Takt 1–2' },
    ],
    tip: 'Ein Akkord mit fremdem Kreuz oder Auflösungszeichen? Prüf, ob er eine Quinte über dem nächsten Akkord liegt: Dann ist er eine (D) oder DD.',
    confusion:
      'DD und (D) sind beide Zwischendominanten: Sie zielen nicht auf die Tonika. Die DD zielt auf die Dominante (V), jede andere Zwischendominante auf einen anderen Akkord.',
  },
};

/** In Kursreihenfolge (KURSE.md 3.4, Einheiten 10–22). */
export const THEORY_NOTATION_UNITS: readonly UnitDef[] = [
  intervalSizeUnit,
  intervalNameUnit,
  circleUnit,
  relativeUnit,
  triadUnit,
  functionUnit,
  alteredUnit,
  inversionUnit,
  seventhUnit,
  cadenceUnit,
  scaleUnit,
  tensionUnit,
  extUnit,
];
