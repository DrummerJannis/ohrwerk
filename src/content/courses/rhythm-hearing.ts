import { meterItem } from '@/exercises/rhythm/meter';
import { polyItem } from '@/exercises/rhythm/polyrhythm';
import { subdivisionItem } from '@/exercises/rhythm/subdivision';
import { swingItem } from '@/exercises/rhythm/swing';
import { tempoItem } from '@/exercises/rhythm/tempo';
import { tempoMemoryItem } from '@/exercises/rhythm/tempo-memory';
import type { ItemKey, ParamValue } from '@/exercises/types';
import type { LessonKind, StageDef, UnitDef } from '@/learning/courses/types';

/**
 * Kurs „Rhythmus“, Hör-Einheiten (KURSE.md 3.10): Taktarten, Tempo, Tempo-Gedächtnis, Swing,
 * Unterteilung und Polyrhythmen. Die Einheiten werden in `rhythm.ts` an ihrer Stelle eingereiht.
 */
const FIXED = { register: 'normal', voices: ['piano'] } as const;

/** Eine Lektion; Kennenlernen beginnt mit einer Hörphase (Beispiele mit Namen). */
function stage(
  kind: LessonKind,
  title: string,
  items: readonly ItemKey[],
  questions: number,
  params?: Readonly<Record<string, ParamValue>>,
): StageDef {
  const base: StageDef = { kind, title, items, questions };
  return {
    ...base,
    ...(params ? { params } : {}),
    ...(kind === 'intro' ? { hearing: true } : {}),
  };
}

const FLAT = { accent: 'off' } as const;
const m = meterItem;

/** Einheit 5: 2/4, 3/4 oder 4/4? */
export const meterSimpleUnit: UnitDef = {
  slug: 'taktart-zwei-drei-vier',
  title: '2/4, 3/4 oder 4/4?',
  summary: 'Die Taktart hören: Wo ist die Eins, und wie viele Schläge bis zur nächsten?',
  section: 2,
  exercise: 'rhythm.meter',
  kind: 'custom',
  newItems: [m('2/4'), m('3/4'), m('4/4')],
  related: [],
  fixed: FIXED,
  stages: [
    stage('intro', 'Drei oder vier?', [m('3/4'), m('4/4')], 5),
    stage('practice', 'Zwei, drei oder vier', [m('2/4'), m('3/4'), m('4/4')], 6),
    stage('vary', 'Ohne Betonung', [m('3/4'), m('4/4')], 5, FLAT),
    stage('mix', 'Alles gemischt', [m('2/4'), m('3/4'), m('4/4')], 6),
    stage('milestone', 'Meilenstein', [m('2/4'), m('3/4'), m('4/4')], 6),
  ],
  booklet: {
    intro: [
      'Die Taktart sagt, wie sich die Schläge gruppieren: im 2/4-Takt zu zweit (Marsch, Polka), im 3/4-Takt zu dritt (Walzer, Menuett), im 4/4-Takt zu viert (Pop, Rock, Choral). Die erste Zählzeit jedes Takts, die Eins, ist die schwerste.',
      'Du hörst eine kurze Melodie mit Bass, ohne Einzähler. Mit Betonung klingt die Eins lauter und mit Bassdrum. In der Lektion „Ohne Betonung“ sind alle Töne gleich laut: Dann zeigt der Bass den Takt, weil er auf jeder Eins wechselt.',
      'Nach der Antwort kannst du die Lösung mit Klicks hören und „Deine Antwort“ mit den Klicks deiner Taktart: Passt sie nicht, laufen Klick und Musik sichtbar auseinander.',
    ],
    examples: [
      { item: m('3/4'), note: 'Eins, zwei, drei: Walzer' },
      { item: m('4/4'), note: 'Eins, zwei, drei, vier' },
      { item: m('2/4'), note: 'Eins, zwei: Marsch' },
    ],
    tip: 'Finde zuerst den Puls und klopfe mit. Dann zähle von einem Basswechsel zum nächsten: So viele Schläge hat der Takt.',
    confusion:
      '2/4 oder 4/4? Im 4/4 ist die Drei etwas schwerer als Zwei und Vier, aber leichter als die Eins. Wechselt der Bass alle zwei Schläge, ist es 2/4, alle vier Schläge 4/4.',
  },
};

/** Einheit 13: 6/8 oder 3/4? */
export const meterCompoundUnit: UnitDef = {
  slug: 'sechs-achtel-drei-viertel',
  title: '6/8 oder 3/4?',
  summary: 'Zusammengesetzte Taktart: zweimal drei Achtel oder dreimal zwei?',
  section: 3,
  exercise: 'rhythm.meter',
  kind: 'custom',
  newItems: [m('6/8')],
  related: [m('3/4')],
  fixed: FIXED,
  stages: [
    stage('intro', 'Zwei große Schläge', [m('6/8'), m('3/4')], 5),
    stage('practice', 'Üben', [m('6/8'), m('3/4')], 6),
    stage('vary', 'Ohne Betonung', [m('6/8'), m('3/4')], 5, FLAT),
    stage('mix', 'Mit Bekanntem', [m('6/8'), m('3/4'), m('2/4'), m('4/4')], 6),
    stage('milestone', 'Meilenstein', [m('6/8'), m('3/4'), m('4/4')], 6),
  ],
  booklet: {
    intro: [
      '6/8 und 3/4 haben beide sechs Achtel im Takt, aber anders gruppiert. Im 6/8-Takt sind es zwei Gruppen zu drei Achteln, also zwei große, wiegende Schläge (punktierte Viertel). Im 3/4-Takt sind es drei Viertel mit je zwei Achteln.',
      'Typisch für 6/8: Viertel und Achtel im Wechsel („lang-kurz“), Barcarolen, irische Jigs, viele Balladen. Typisch für 3/4: drei gleich schwere Schläge mit Achtelpaaren.',
    ],
    examples: [
      { item: m('6/8'), note: 'Eins-zwei-drei, vier-fünf-sechs' },
      { item: m('3/4'), note: 'Eins-und, zwei-und, drei-und' },
    ],
    tip: 'Klopf den Puls mit dem Fuß. Schwingt er zweimal pro Takt, ist es 6/8; dreimal, dann 3/4.',
    confusion:
      'Gleich schnelle Achtel machen beide Taktarten zum Verwechseln ähnlich. Achte auf Dreiergruppen „lang-kurz“ (6/8) gegen Paare (3/4).',
  },
};

const z = tempoItem;
const COARSE = { precision: 'coarse' } as const;
const FINE = { precision: 'fine' } as const;

/** Einheit 14: Tempo schätzen. */
export const tempoUnit: UnitDef = {
  slug: 'tempo-schaetzen',
  title: 'Tempo schätzen',
  summary: 'Schläge pro Minute schätzen, erst auf ±10 %, dann auf ±5 % genau.',
  section: 3,
  exercise: 'rhythm.tempo',
  kind: 'custom',
  newItems: [z('slow'), z('moderate'), z('fast'), z('veryFast')],
  related: [],
  fixed: FIXED,
  stages: [
    stage('intro', 'Langsam und schnell', [z('slow'), z('fast')], 5, COARSE),
    stage(
      'practice',
      'Alle Bereiche',
      [z('slow'), z('moderate'), z('fast'), z('veryFast')],
      6,
      COARSE,
    ),
    stage('vary', 'Feiner', [z('moderate'), z('fast')], 6, FINE),
    stage('mix', 'Alles fein', [z('slow'), z('moderate'), z('fast'), z('veryFast')], 6, FINE),
    stage(
      'milestone',
      'Meilenstein',
      [z('slow'), z('moderate'), z('fast'), z('veryFast')],
      6,
      FINE,
    ),
  ],
  booklet: {
    intro: [
      'Tempo misst man in Schlägen (Vierteln) pro Minute, kurz BPM. 60 BPM ist ein Schlag pro Sekunde, 120 BPM zwei pro Sekunde, wie ein flotter Marsch.',
      'Du hörst einen Groove mit Bass und wählst das Tempo. Erst liegen die Antworten etwa 20 % auseinander (also ±10 % genau), dann etwa 10 % (±5 %). Unter der Lösung steht die italienische Bezeichnung, wie auf dem Metronom: Adagio, Andante, Moderato, Allegro, Presto.',
    ],
    examples: [
      { item: z('slow'), note: '60–76 BPM: Adagio' },
      { item: z('moderate'), note: '80–108 BPM: Andante' },
      { item: z('fast'), note: '112–144 BPM: Allegro' },
    ],
    tip: 'Merk dir zwei Anker: 60 (Sekundenzeiger) und 120 (doppelt so schnell). Alles andere schätzt du von dort aus.',
    confusion:
      'Hi-Hat in Sechzehnteln klingt schneller, als es ist: Zähle die Bassdrum und Snare, nicht die Hi-Hat.',
  },
};

const s = swingItem;

/** Einheit 15: Swing oder gerade? */
export const swingUnit: UnitDef = {
  slug: 'swing-oder-gerade',
  title: 'Swing oder gerade?',
  summary: 'Gerade Achtel, Triolen-Swing und wie viel Swing es ist.',
  section: 3,
  exercise: 'rhythm.swing',
  kind: 'custom',
  newItems: [s('straight'), s('triplet'), s('light'), s('hard')],
  related: [],
  fixed: FIXED,
  stages: [
    stage('intro', 'Gerade oder Swing', [s('straight'), s('triplet')], 5),
    stage('practice', 'Üben', [s('straight'), s('triplet')], 6),
    stage('vary', 'Wie viel Swing?', [s('light'), s('triplet'), s('hard')], 6),
    stage('mix', 'Alle vier', [s('straight'), s('light'), s('triplet'), s('hard')], 6),
    stage('milestone', 'Meilenstein', [s('straight'), s('light'), s('triplet'), s('hard')], 6),
  ],
  booklet: {
    intro: [
      'Gerade Achtel teilen den Schlag in zwei gleiche Hälften (Pop, Rock, Klassik). Im Swing ist die erste Achtel länger, die zweite kürzer: „daa-ba, daa-ba“ (Jazz, Blues, Shuffle).',
      'Der Swing-Anteil sagt, wie viel vom Schlag die erste Achtel bekommt: gerade 50 %, leichter Swing etwa 58 %, Triolen-Swing zwei Drittel (wie Viertel und Achtel einer Triole), harter Swing drei Viertel (fast punktiert).',
    ],
    examples: [
      { item: s('straight'), note: '1:1' },
      { item: s('triplet'), note: '2:1, wie eine Triole' },
      { item: s('hard'), note: '3:1, fast punktiert' },
    ],
    tip: 'Hör auf das Becken: Klingt es wie „tick-tick-tick-tick“ oder wie „ding-dinge-ding-dinge“?',
    confusion:
      'Leichter Swing liegt nah an gerade. Achte darauf, ob die zweite Achtel ein wenig „zu spät“ kommt: Dann ist es Swing.',
  },
};

/** Einheit 17: 9/8 und 12/8. */
export const meterNineTwelveUnit: UnitDef = {
  slug: 'neun-zwoelf-achtel',
  title: '9/8 und 12/8',
  summary: 'Zusammengesetzte Taktarten mit drei und vier großen Schlägen.',
  section: 4,
  exercise: 'rhythm.meter',
  kind: 'custom',
  newItems: [m('9/8'), m('12/8')],
  related: [m('6/8')],
  fixed: FIXED,
  stages: [
    stage('intro', 'Drei und vier Gruppen', [m('6/8'), m('9/8'), m('12/8')], 5),
    stage('practice', 'Üben', [m('6/8'), m('9/8'), m('12/8')], 6),
    stage('vary', 'Ohne Betonung', [m('6/8'), m('9/8'), m('12/8')], 5, FLAT),
    stage('mix', 'Mit Bekanntem', [m('6/8'), m('9/8'), m('12/8'), m('3/4'), m('4/4')], 6),
    stage('milestone', 'Meilenstein', [m('6/8'), m('9/8'), m('12/8'), m('3/4')], 6),
  ],
  booklet: {
    intro: [
      'Wie 6/8 bestehen 9/8 und 12/8 aus Dreiergruppen von Achteln: drei Gruppen im 9/8-Takt, vier im 12/8-Takt. Den großen Schlag (punktierte Viertel) zählt man mit.',
      '12/8 ist der Takt vieler Blues- und Soul-Balladen („Slow Blues“), 9/8 hört man in Gigues und manchen Volkstänzen.',
    ],
    examples: [
      { item: m('9/8'), note: 'Drei große Schläge mit je drei Achteln' },
      { item: m('12/8'), note: 'Vier große Schläge mit je drei Achteln' },
    ],
    tip: 'Zähle die großen Schläge bis zum nächsten Basswechsel: 2 = 6/8, 3 = 9/8, 4 = 12/8.',
    confusion:
      '12/8 oder 4/4 mit Triolen? Beides klingt ähnlich; hier ist es 12/8, wenn die Dreiergruppen durchgehend den Takt füllen.',
  },
};

/** Einheit 18: 5/4 und 5/8. */
export const meterFiveUnit: UnitDef = {
  slug: 'fuenf-viertel-fuenf-achtel',
  title: '5/4 und 5/8',
  summary: 'Ungerade Takte: fünf Viertel und fünf schnelle Achtel in zwei Gruppen.',
  section: 4,
  exercise: 'rhythm.meter',
  kind: 'custom',
  newItems: [m('5/4'), m('5/8'), m('5/8:23')],
  related: [m('4/4'), m('3/4')],
  fixed: FIXED,
  stages: [
    stage('intro', 'Fünf Viertel', [m('5/4'), m('4/4'), m('3/4')], 5),
    stage('practice', 'Fünf Achtel: 3+2 oder 2+3', [m('5/8'), m('5/8:23')], 6),
    stage('vary', 'Alle Fünfer', [m('5/4'), m('5/8'), m('5/8:23')], 6),
    stage('mix', 'Mit Bekanntem', [m('5/4'), m('5/8'), m('5/8:23'), m('4/4'), m('6/8')], 6),
    stage('milestone', 'Meilenstein', [m('5/4'), m('5/8'), m('5/8:23'), m('4/4')], 6),
  ],
  booklet: {
    intro: [
      'Ungerade Takte lassen sich nicht in gleiche Hälften teilen. Der 5/4-Takt klingt meist als 3+2 Viertel (wie in vielen Jazz- und Filmthemen).',
      'Der 5/8-Takt ist schnell: fünf Achtel als Gruppe zu drei und zu zwei. Ob 3+2 oder 2+3, hörst du daran, ob die lange Gruppe vorne oder hinten steht.',
    ],
    examples: [
      { item: m('5/4'), note: 'Eins-zwei-drei, vier-fünf' },
      { item: m('5/8'), note: '3+2: lang, kurz' },
      { item: m('5/8:23'), note: '2+3: kurz, lang' },
    ],
    tip: 'Sprich die Gruppen mit: „Ki-ta-ka ta-ka“ für 3+2, „ta-ka ki-ta-ka“ für 2+3.',
    confusion:
      '5/4 oder 4/4 mit einem Extraschlag? Hör auf den Bass: Wechselt er regelmäßig nach fünf Schlägen, ist es 5/4.',
  },
};

/** Einheit 19: 7/8, 9/8 und 11/8 mit Gruppierungen. */
export const meterOddUnit: UnitDef = {
  slug: 'sieben-neun-elf-achtel',
  title: '7/8, 9/8, 11/8',
  summary: 'Gruppierungen wie 2+2+3 hören: auf dem Balkan und im Progressive Rock zu Hause.',
  section: 4,
  exercise: 'rhythm.meter',
  kind: 'custom',
  newItems: [m('7/8'), m('7/8:322'), m('7/8:232'), m('9/8:2223'), m('11/8')],
  related: [m('9/8'), m('5/8')],
  fixed: FIXED,
  stages: [
    stage('intro', 'Sieben Achtel', [m('7/8'), m('7/8:322')], 5),
    stage('practice', 'Alle Siebener', [m('7/8'), m('7/8:322'), m('7/8:232')], 6),
    stage('vary', 'Neun und elf', [m('9/8:2223'), m('9/8'), m('11/8')], 6),
    stage(
      'mix',
      'Alles gemischt',
      [m('7/8'), m('7/8:322'), m('7/8:232'), m('9/8:2223'), m('11/8'), m('5/8')],
      6,
    ),
    stage(
      'milestone',
      'Meilenstein',
      [m('7/8'), m('7/8:322'), m('7/8:232'), m('9/8:2223'), m('11/8')],
      6,
    ),
  ],
  booklet: {
    intro: [
      'Ungerade Achteltakte bestehen aus Zweier- und Dreiergruppen. 7/8 gibt es als 2+2+3, 3+2+2 oder 2+3+2. Der 9/8-Takt kann auch 2+2+2+3 sein (der „Aksak“-Rhythmus vieler Balkantänze), anders als das wiegende 3+3+3.',
      '11/8 hört man oft als 2+2+3+2+2. Gefragt ist immer, wo die langen Gruppen stehen.',
    ],
    examples: [
      { item: m('7/8'), note: '2+2+3' },
      { item: m('7/8:322'), note: '3+2+2' },
      { item: m('9/8:2223'), note: '2+2+2+3' },
    ],
    tip: 'Zähl in Silben: „ta-ka“ für zwei Achtel, „ta-ki-ta“ für drei. 2+2+3 wird zu „ta-ka ta-ka ta-ki-ta“.',
    confusion:
      'Die Gruppen 2+2+3 und 3+2+2 klingen gleich lang. Hör, ob der Takt mit der langen Gruppe beginnt oder endet.',
  },
};

const tm = tempoMemoryItem;

/** Einheit 20: Tempo-Gedächtnis. */
export const tempoMemoryUnit: UnitDef = {
  slug: 'tempo-gedaechtnis',
  title: 'Tempo-Gedächtnis',
  summary: 'Ein Tempo hören, merken und ohne Begleitung wieder treffen.',
  section: 4,
  exercise: 'rhythm.tempoMemory',
  kind: 'custom',
  newItems: [tm('slow'), tm('moderate'), tm('fast')],
  related: [],
  fixed: FIXED,
  stages: [
    stage('intro', 'Mittleres Tempo', [tm('moderate')], 4, COARSE),
    stage('practice', 'Alle Tempi', [tm('slow'), tm('moderate'), tm('fast')], 4, COARSE),
    stage('vary', 'Mit Störung', [tm('moderate'), tm('fast')], 4, {
      precision: 'coarse',
      distract: 'on',
    }),
    stage('mix', 'Genauer', [tm('slow'), tm('moderate'), tm('fast')], 4, FINE),
    stage('milestone', 'Meilenstein', [tm('slow'), tm('moderate'), tm('fast')], 4, FINE),
  ],
  booklet: {
    intro: [
      'Ein Tempo im Kopf behalten ist das Werkzeug jedes Musikers, der einzählt. Du hörst einen Groove, dann tippst du acht Schläge ohne Begleitung. Ohrwerk misst dein Tempo aus allen acht Tipps.',
      'Erst reicht ±8 %, später ±5 %. In der Lektion „Mit Störung“ folgt auf den Groove ein zweiter in anderem Tempo: Merk dir das erste und lass dich nicht mitziehen.',
    ],
    examples: [
      { item: tm('slow'), note: '60–76 BPM' },
      { item: tm('moderate'), note: '80–108 BPM' },
      { item: tm('fast'), note: '112–144 BPM' },
    ],
    tip: 'Sing innerlich eine Zeile mit, die zum Groove passt, oder wipp mit dem Kopf weiter. Die Grafik zeigt danach, ob du beim Tippen schneller oder langsamer wirst.',
    confusion:
      'Fast alle werden ohne Begleitung schneller. Wenn deine Punkte in der Grafik nach rechts hin nach oben wandern, bremse bewusst.',
  },
};

const n = subdivisionItem;

/** Einheit 21: Unterteilung erkennen. */
export const subdivisionUnit: UnitDef = {
  slug: 'unterteilung',
  title: 'Unterteilung erkennen',
  summary: 'Achtel, Triolen, Sechzehntel, Quintolen und mehr: wie viele Noten pro Schlag?',
  section: 4,
  exercise: 'rhythm.subdivision',
  kind: 'custom',
  newItems: [n(2), n(3), n(4), n(5), n(6), n(7)],
  related: [],
  fixed: FIXED,
  stages: [
    stage('intro', 'Zwei oder drei', [n(2), n(3)], 5),
    stage('practice', 'Bis vier', [n(2), n(3), n(4)], 6),
    stage('vary', 'Quintolen', [n(3), n(4), n(5)], 6),
    stage('mix', 'Bis Septolen', [n(4), n(5), n(6), n(7)], 6),
    stage('milestone', 'Meilenstein', [n(2), n(3), n(4), n(5), n(6), n(7)], 6),
  ],
  booklet: {
    intro: [
      'Zum Klick läuft eine gleichmäßige Kette von Noten. Wie viele kommen auf einen Klick? Zwei sind Achtel, drei Triolen, vier Sechzehntel, fünf Quintolen, sechs Sextolen, sieben Septolen.',
      'Der erste Ton jeder Gruppe ist etwas lauter. Vorweg hörst du einen Takt nur Klicks, damit du den Schlag schon spürst.',
    ],
    examples: [
      { item: n(3), note: '„Tri-o-le“' },
      { item: n(4), note: '„Ap-fel-stru-del“' },
      { item: n(5), note: '„U-ni-ver-si-tät“' },
    ],
    tip: 'Sprich passende Wörter mit: „Tri-o-le“ (3), „Ap-fel-stru-del“ (4), „U-ni-ver-si-tät“ (5). Sechs sind zweimal „Tri-o-le“ auf einen Klick.',
    confusion:
      'Fünf oder sechs? Sechs zerfällt in zweimal drei (oder dreimal zwei), fünf lässt sich nicht gleichmäßig teilen und „stolpert“ etwas.',
  },
};

const p = polyItem;
const TAP = { input: 'tap' } as const;

/** Einheit 23: Polyrhythmen 3:2 und 4:3. */
export const polyUnit: UnitDef = {
  slug: 'polyrhythmen-3-2-4-3',
  title: 'Polyrhythmen 3:2 und 4:3',
  summary: 'Zwei Teilungen gleichzeitig: erkennen und mit zwei Händen tappen.',
  section: 4,
  exercise: 'rhythm.polyrhythm',
  kind: 'custom',
  newItems: [p(3, 2), p(4, 3)],
  related: [],
  fixed: FIXED,
  stages: [
    stage('intro', 'Hören', [p(3, 2), p(4, 3)], 5),
    stage('practice', 'Üben', [p(3, 2), p(4, 3)], 6),
    stage('vary', 'Tappen: 3:2', [p(3, 2)], 3, TAP),
    stage('vary', 'Tappen: 4:3', [p(4, 3)], 3, TAP),
    stage('mix', 'Tappen gemischt', [p(3, 2), p(4, 3)], 4, TAP),
    stage('milestone', 'Meilenstein', [p(3, 2), p(4, 3)], 6),
  ],
  booklet: {
    intro: [
      'Ein Polyrhythmus legt zwei gleichmäßige Teilungen übereinander. Bei 3:2 spielt die obere Stimme (Holzblock) drei Schläge in der Zeit, in der die untere (tiefer Ton) zwei spielt. Auf der Eins treffen sich beide.',
      'Zum Tappen: Die linke Hand (F oder linke Fläche) spielt die tiefen Schläge, die rechte Hand (J oder rechte Fläche) die hohen. Erst hörst du einen Durchgang, dann tappst du drei Durchgänge und die Schluss-Eins, dazu klickt nur die Eins.',
    ],
    examples: [
      { item: p(3, 2), note: '„Nicht so schwie-rig“: 3 gegen 2' },
      { item: p(4, 3), note: '„Pass the gol-den but-ter“: 4 gegen 3' },
    ],
    tip: '3:2 als Merksatz: „Nicht so schwie-rig“. Beide Hände auf „Nicht“, rechts auf „so“ und „rig“, links auf „schwie“. Langsam beginnen, dann wird es ein Groove.',
    confusion: 'Welche Stimme hat drei, welche zwei? Die Zahl vorne gehört immer zur hohen Stimme.',
  },
};

/** Einheit 25: 5:4, 5:3, 7:4. */
export const polyHardUnit: UnitDef = {
  slug: 'polyrhythmen-schwer',
  title: '5:4, 5:3, 7:4',
  summary: 'Schwere Polyrhythmen erkennen und tappen.',
  section: 5,
  exercise: 'rhythm.polyrhythm',
  kind: 'custom',
  newItems: [p(5, 4), p(5, 3), p(7, 4)],
  related: [p(3, 2), p(4, 3)],
  fixed: FIXED,
  stages: [
    stage('intro', 'Hören', [p(5, 4), p(5, 3), p(7, 4)], 5),
    stage('practice', 'Mit Bekanntem', [p(3, 2), p(4, 3), p(5, 4), p(5, 3), p(7, 4)], 6),
    stage('vary', 'Tappen: 5:4', [p(5, 4)], 3, TAP),
    stage('vary', 'Tappen: 5:3 und 7:4', [p(5, 3), p(7, 4)], 3, TAP),
    stage('mix', 'Alles gemischt', [p(3, 2), p(4, 3), p(5, 4), p(5, 3), p(7, 4)], 6),
    stage('milestone', 'Meilenstein', [p(5, 4), p(5, 3), p(7, 4), p(4, 3)], 6),
  ],
  booklet: {
    intro: [
      'Bei 5:4 spielt die hohe Stimme fünf Schläge, während die tiefe vier spielt; bei 5:3 fünf gegen drei, bei 7:4 sieben gegen vier. Die Abstände der hohen Schläge sind dabei nicht mehr an den tiefen festzumachen, das macht sie schwer.',
      'Zum Erkennen hilft das Zählen der tiefen Schläge zwischen zwei Einsen (3 oder 4), dann der hohen (5 oder 7).',
    ],
    examples: [
      { item: p(5, 4), note: 'Fünf gegen vier' },
      { item: p(5, 3), note: 'Fünf gegen drei' },
      { item: p(7, 4), note: 'Sieben gegen vier' },
    ],
    tip: 'Beim Tappen erst nur die hohe Stimme zur tiefen mitzählen, dann die zweite Hand dazunehmen. Die gemeinsame Eins ist dein Anker.',
    confusion:
      '5:4 oder 5:3? Beide haben fünf hohe Schläge. Zähle die tiefen: vier oder drei bis zur nächsten Eins.',
  },
};
