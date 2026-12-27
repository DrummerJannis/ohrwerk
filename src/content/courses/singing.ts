import { chordToneItem } from '@/exercises/sing/chord-tones';
import { singIntervalItem, type SingDirection } from '@/exercises/sing/interval';
import { singMatchItem } from '@/exercises/sing/match';
import { scaleTriadItem } from '@/exercises/sing/scale-triad';
import { lowerVoiceItem, sightItem } from '@/exercises/sing/sight-reading';
import type { DegreeId } from '@/exercises/degrees/items';
import type { ItemKey, ParamValue } from '@/exercises/types';
import type { CourseDef, StageDef, UnitDef } from '@/learning/courses/types';
import type { IntervalId } from '@/theory/intervals';
import type { Mode } from '@/theory/keys';
import { FINAL_PASS, MASTER_PASS } from './mastery';

/**
 * Kurs „Singen“ (KURSE.md 3.12, Phase 9): Mit Mikrofon nachsingen, Intervalle und Stufen singen,
 * vom Blatt singen. Alle Übungen liegen im gemessenen Stimmumfang. Singen braucht Zeit, deshalb
 * wenige Fragen je Lektion und keine Tempo-Lektionen.
 */
const one = singMatchItem(1);
const three = singMatchItem(3);
const five = singMatchItem(5);

const iv = (id: IntervalId, direction: SingDirection): ItemKey =>
  singIntervalItem('both', id, direction);
const both = (ids: readonly IntervalId[], direction?: SingDirection): ItemKey[] =>
  ids.flatMap((id) => (direction ? [iv(id, direction)] : [iv(id, 'up'), iv(id, 'down')]));

const scale = (mode: Mode, direction: SingDirection) =>
  scaleTriadItem({ kind: 'scale', mode, direction });
const triad = (mode: Mode, direction: SingDirection) =>
  scaleTriadItem({ kind: 'triad', mode, direction });
const degree = (mode: Mode, d: DegreeId) => scaleTriadItem({ kind: 'degree', mode, degree: d });

const steps = sightItem('steps');
const leaps = sightItem('leaps');
const minor = sightItem('minor');
const chromatic = sightItem('chromatic');
const exam = sightItem('exam');
const allKeys = sightItem('allKeys');
const master = sightItem('master');

const stage = (
  kind: StageDef['kind'],
  title: string,
  items: readonly ItemKey[],
  questions: number,
  params?: Readonly<Record<string, ParamValue>>,
): StageDef =>
  params ? { kind, title, items, questions, params } : { kind, title, items, questions };

const FIXED = { register: 'normal', voices: ['piano'] } as const;
const NO_GUIDE = { guide: false } as const;

const SECONDS = ['k2', 'g2', 'k3', 'g3'] as const satisfies readonly IntervalId[];
const PERFECT = ['r4', 'r5', 'r8'] as const satisfies readonly IntervalId[];
const WIDE = ['k6', 'g6', 'k7', 'g7'] as const satisfies readonly IntervalId[];

const MAJOR_DEGREES: readonly DegreeId[] = ['1', '2', '3', '4', '5', '6', '7'];
const MINOR_DEGREES: readonly DegreeId[] = ['1', '2', 'b3', '4', '5', 'b6', 'b7'];

/** Alle singbaren Intervalle (kleine Sekunde bis Oktave, mit Tritonus). */
const ALL_INTERVALS = [
  ...SECONDS,
  'r4',
  'tt',
  'r5',
  ...WIDE,
  'r8',
] as const satisfies readonly IntervalId[];
const ALL_DEGREES: ItemKey[] = [
  ...MAJOR_DEGREES.map((d) => degree('major', d)),
  ...MINOR_DEGREES.map((d) => degree('minor', d)),
];
const NEW_CHORDS = ['verm', 'uebm', 'maj7', 'm7', 'm7b5'] as const;
const SEVENTH_CHORDS = ['dom7', 'maj7', 'm7', 'm7b5'] as const;
/** Grundton, Terz und Quinte im Dominantseptakkord kamen bisher nur nebenbei vor. */
const DOM7_REST: ItemKey[] = (['root', 'third', 'fifth'] as const).map((tone) =>
  chordToneItem('dom7', tone),
);
const NEW_CHORD_TONES: ItemKey[] = NEW_CHORDS.flatMap((type) =>
  (type === 'verm' || type === 'uebm'
    ? (['root', 'third', 'fifth'] as const)
    : (['root', 'third', 'fifth', 'seventh'] as const)
  ).map((tone) => chordToneItem(type, tone)),
);

const UNITS: UnitDef[] = [
  // ── Abschnitt 1: Die eigene Stimme ─────────────────────────────────────────
  {
    slug: 'stimmumfang',
    title: 'Dein Stimmumfang',
    summary: 'Tiefsten und höchsten bequemen Ton finden, dann die ersten Töne nachsingen.',
    section: 1,
    exercise: 'sing.match',
    kind: 'custom',
    newItems: [one],
    fixed: FIXED,
    measurement: 'voiceRange',
    stages: [
      stage('intro', 'Erste Töne', [one], 4),
      stage('practice', 'Mitsingen', [one], 5),
      stage('milestone', 'Meilenstein', [one], 5),
    ],
    booklet: {
      intro: [
        'In diesem Kurs singst du. Die App hört über das Mikrofon zu und zeigt dir live, welchen Ton du singst und wie nah du am Ziel bist. Nimm dafür Kopfhörer: Sonst hört das Mikrofon das Klavier aus dem Lautsprecher mit.',
        'Miss zuerst deinen Stimmumfang. Der Assistent fragt nach deinem tiefsten und deinem höchsten bequemen Ton – nicht nach dem tiefsten, den du gerade noch herausquetschst. Danach legt die App jede Übung in diesen Bereich, egal ob deine Stimme tief oder hoch ist.',
        'In den Lektionen hörst du einen Ton und singst ihn nach. Die Anzeige zeigt den Zielton und deinen Ton. Wenn du eine Sekunde still bist, wertet die App aus.',
      ],
      examples: [{ item: one, note: 'Ton hören, nachsingen' }],
      tip: 'Sing auf „la“ oder „du“ und halte den Ton ruhig, etwa eine Sekunde lang. Offene Vokale erkennt das Mikrofon am sichersten.',
      confusion:
        'Viele singen anfangs eine Oktave daneben, vor allem tiefe Stimmen bei hohen Klaviertönen. Das ist kein Fehler: „Oktave egal“ ist in den Einstellungen eingeschaltet, solange du es nicht ausschaltest.',
    },
  },
  {
    slug: 'ton-treffen',
    title: 'Einen Ton treffen',
    summary: 'Einen gehörten Ton nachsingen, erst mit Anzeige, dann nur nach Gehör.',
    section: 1,
    exercise: 'sing.match',
    kind: 'custom',
    newItems: [one],
    fixed: FIXED,
    stages: [
      stage('intro', 'Mit Anzeige', [one], 5),
      stage('practice', 'Ohne Zielanzeige', [one], 6, NO_GUIDE),
      stage('vary', 'Sicher werden', [one], 6, NO_GUIDE),
      stage('milestone', 'Meilenstein', [one], 6, NO_GUIDE),
    ],
    booklet: {
      intro: [
        'Jetzt verlässt du dich nach und nach nur noch auf dein Ohr. In der ersten Lektion zeigt die Anzeige noch, wo der Zielton liegt. Danach zeigt sie nur, was du singst – den Ton findest du selbst.',
        'Nach jeder Antwort siehst du deine Tonhöhenkurve und kannst deine Aufnahme anhören. Hör genau hin: Klingt dein Ton wie der vom Klavier, nur in deiner Stimme?',
      ],
      examples: [{ item: one, note: 'ohne Zielanzeige' }],
      tip: 'Hör den Ton, sing ihn zuerst innerlich und erst dann laut. Wer sofort losschießt, rutscht oft von unten in den Ton.',
      confusion:
        'Das Klavier klingt anders als deine Stimme. Lass dich von der Klangfarbe nicht verwirren: Es geht nur um die Höhe.',
    },
  },

  // ── Abschnitt 2: Tonfolgen und erste Intervalle ────────────────────────────
  {
    slug: 'fuenftonraum',
    title: 'Fünftonraum nachsingen',
    summary: 'Kurze Tonfolgen aus drei und fünf Tönen nachsingen.',
    section: 2,
    exercise: 'sing.match',
    kind: 'custom',
    newItems: [three, five],
    fixed: FIXED,
    stages: [
      stage('intro', 'Drei Töne', [three], 5),
      stage('practice', 'Drei Töne üben', [three], 6),
      stage('intro', 'Fünf Töne', [five], 5),
      stage('mix', 'Gemischt', [three, five], 6),
      stage('milestone', 'Meilenstein', [three, five], 6),
    ],
    booklet: {
      intro: [
        'Jetzt hörst du eine kurze Tonfolge und singst sie nach. Alle Töne stammen aus den ersten fünf Tönen einer Durtonleiter: do, re, mi, fa, sol. Die Folge beginnt immer auf do und bewegt sich meist in Schritten.',
        'Sing die Töne nacheinander, mit kleinen Pausen oder gebunden. Die App erkennt jeden neuen Ton und vergleicht ihn mit dem Ziel. Wenn du fertig bist, sei kurz still oder drück „Fertig“.',
      ],
      examples: [
        { item: three, note: 'drei Töne' },
        { item: five, note: 'fünf Töne' },
      ],
      tip: 'Merk dir die Form: rauf, runter, gleich? Wenn du die Bewegung weißt, findest du die Töne viel leichter.',
      confusion:
        'Zwei gleiche Töne hintereinander musst du neu ansetzen, sonst hört die App nur einen langen Ton. Sing „la – la“ mit kleinem Absatz.',
    },
  },
  {
    slug: 'sekunden-terzen',
    title: 'Sekunden und Terzen singen',
    summary: 'Vom Startton aus eine Sekunde oder Terz singen, auf und ab.',
    section: 2,
    exercise: 'sing.interval',
    kind: 'custom',
    newItems: both(SECONDS),
    fixed: FIXED,
    stages: [
      stage('intro', 'Sekunden aufwärts', both(['k2', 'g2'], 'up'), 6),
      stage('intro', 'Terzen aufwärts', both(['k3', 'g3'], 'up'), 6),
      stage('practice', 'Aufwärts gemischt', both(SECONDS, 'up'), 6),
      stage('practice', 'Abwärts', both(SECONDS, 'down'), 6),
      stage('mix', 'Auf und ab', both(SECONDS), 6),
      stage('milestone', 'Meilenstein', both(SECONDS), 8),
    ],
    booklet: {
      intro: [
        'Du hörst einen Startton und siehst, welches Intervall gefragt ist. Sing zuerst den Startton, dann den Zielton. Die App prüft beide.',
        'Die große Sekunde ist ein Ganztonschritt wie do – re, die kleine Sekunde ein Halbtonschritt wie mi – fa. Die große Terz klingt wie der Anfang einer Durtonleiter mit Sprung (do – mi), die kleine Terz wie der Moll-Anfang (do – me).',
      ],
      examples: [
        { item: iv('g2', 'up'), note: 'do – re' },
        { item: iv('k2', 'up'), note: 'mi – fa' },
        { item: iv('g3', 'up'), note: 'do – mi' },
        { item: iv('k3', 'down'), note: 'abwärts: sol – mi' },
      ],
      tip: 'Für die Terz kannst du den Ton dazwischen leise mitdenken: do – (re) – mi. So landest du sicher auf dem richtigen Ton.',
      confusion:
        'Die kleine Sekunde ist eng, und viele singen sie zu groß. Denk sie als winzigen Schritt, fast wie ein Seufzer: zwei Töne, die aneinanderkleben.',
    },
  },
  {
    slug: 'quarte-quinte-oktave',
    title: 'Quarte, Quinte, Oktave',
    summary: 'Die reinen Intervalle vom Startton aus singen.',
    section: 2,
    exercise: 'sing.interval',
    kind: 'custom',
    newItems: both(PERFECT),
    fixed: FIXED,
    stages: [
      stage('intro', 'Quinte und Oktave', both(['r5', 'r8'], 'up'), 6),
      stage('intro', 'Die Quarte', [iv('r4', 'up'), iv('r5', 'up')], 6),
      stage('practice', 'Abwärts', both(PERFECT, 'down'), 6),
      stage('mix', 'Mit Terzen gemischt', [...both(PERFECT), iv('g3', 'up'), iv('k3', 'up')], 6),
      stage('milestone', 'Meilenstein', both(PERFECT), 8),
    ],
    booklet: {
      intro: [
        'Quarte, Quinte und Oktave heißen „rein“. Sie klingen offen und leer, ohne Dur- oder Mollfarbe. Gerade deshalb sind sie gute Ankerpunkte für die Stimme.',
        'Die Quinte ist do – sol, die Quarte do – fa, die Oktave do – do. Abwärts gesungen kehrt sich alles um: Die Quinte abwärts ist sol – do, wie ein Schluss.',
      ],
      examples: [
        { item: iv('r5', 'up'), note: 'do – sol' },
        { item: iv('r4', 'up'), note: 'do – fa' },
        { item: iv('r8', 'up'), note: 'do – do' },
        { item: iv('r5', 'down'), note: 'sol – do' },
      ],
      tip: 'Die Quarte aufwärts klingt wie ein Signal, ein „Achtung!“. Die Quinte klingt weiter und ruhiger. Die Oktave ist derselbe Ton, nur höher.',
      confusion:
        'Quarte und Quinte werden leicht vertauscht. Sing die Tonleiter innerlich mit: Bis fa sind es vier Töne, bis sol fünf.',
    },
  },

  // ── Abschnitt 3: Große Intervalle, Leitern, Akkorde, Stufen ────────────────
  {
    slug: 'sexten-septimen',
    title: 'Sexten und Septimen',
    summary: 'Die großen Intervalle und den Tritonus vom Startton aus singen.',
    section: 3,
    exercise: 'sing.interval',
    kind: 'custom',
    newItems: [...both(WIDE), ...both(['tt'])],
    fixed: FIXED,
    stages: [
      stage('intro', 'Sexten aufwärts', both(['g6', 'k6'], 'up'), 6),
      stage('intro', 'Septimen aufwärts', both(['k7', 'g7'], 'up'), 6),
      stage('practice', 'Abwärts', both(WIDE, 'down'), 6),
      stage('practice', 'Der Tritonus', [...both(['tt']), iv('r4', 'up'), iv('r5', 'up')], 6),
      stage('mix', 'Alle Intervalle', [...both(WIDE), ...both(['tt']), ...both(PERFECT)], 6),
      stage('milestone', 'Meilenstein', [...both(WIDE), ...both(['tt'])], 8),
    ],
    booklet: {
      intro: [
        'Sexten und Septimen sind weite Sprünge. Die große Sexte ist do – la, die kleine Sexte do – le. Die kleine Septime ist do – te, einen Ganzton unter der Oktave; die große Septime ist do – ti, nur einen Halbton unter der Oktave.',
        'Dazu kommt der Tritonus: drei Ganztöne, genau die Hälfte der Oktave (do – fi). Er klingt unruhig und will sich auflösen.',
      ],
      examples: [
        { item: iv('g6', 'up'), note: 'do – la' },
        { item: iv('k7', 'up'), note: 'do – te' },
        { item: iv('g7', 'up'), note: 'do – ti' },
        { item: iv('tt', 'up'), note: 'do – fi' },
      ],
      tip: 'Septimen findest du von der Oktave aus: Denk dir die Oktave und geh einen Ganzton (kleine Septime) oder einen Halbton (große Septime) zurück.',
      confusion:
        'Beim Tritonus landest du leicht auf der Quarte oder Quinte. Er liegt genau dazwischen: etwas höher als fa, etwas tiefer als sol.',
    },
  },
  {
    slug: 'tonleitern-dreiklaenge',
    title: 'Tonleitern und Dreiklänge',
    summary: 'Dur und Moll, Dreiklang und Tonleiter, auf und ab singen.',
    section: 3,
    exercise: 'sing.scaleTriad',
    kind: 'custom',
    newItems: [
      triad('major', 'up'),
      triad('major', 'down'),
      triad('minor', 'up'),
      triad('minor', 'down'),
      scale('major', 'up'),
      scale('major', 'down'),
      scale('minor', 'up'),
      scale('minor', 'down'),
    ],
    fixed: FIXED,
    stages: [
      stage('intro', 'Durdreiklang', [triad('major', 'up'), triad('major', 'down')], 5),
      stage('practice', 'Molldreiklang', [triad('minor', 'up'), triad('minor', 'down')], 5),
      stage('intro', 'Durtonleiter', [scale('major', 'up'), scale('major', 'down')], 4),
      stage('practice', 'Molltonleiter', [scale('minor', 'up'), scale('minor', 'down')], 4),
      stage(
        'mix',
        'Alles gemischt',
        [
          triad('major', 'up'),
          triad('minor', 'down'),
          scale('major', 'down'),
          scale('minor', 'up'),
        ],
        6,
      ),
      stage(
        'milestone',
        'Meilenstein',
        [
          triad('major', 'down'),
          triad('minor', 'up'),
          scale('major', 'up'),
          scale('minor', 'down'),
        ],
        6,
      ),
    ],
    booklet: {
      intro: [
        'Du hörst den Grundton und singst von ihm aus einen Dreiklang (do – mi – sol – do) oder eine ganze Tonleiter über eine Oktave. Abwärts beginnst du oben auf dem Grundton.',
        'Moll heißt hier natürliches Moll: Terz, Sexte und Septime liegen einen Halbton tiefer als in Dur. Der Molldreiklang ist do – me – sol – do.',
      ],
      examples: [
        { item: triad('major', 'up'), note: 'do – mi – sol – do' },
        { item: triad('minor', 'up'), note: 'do – me – sol – do' },
        { item: scale('major', 'up'), note: 'Durtonleiter aufwärts' },
        { item: scale('minor', 'down'), note: 'Molltonleiter abwärts' },
      ],
      tip: 'Bei der Tonleiter helfen die Halbtonschritte: in Dur zwischen mi – fa und ti – do. Dort singst du bewusst eng.',
      confusion:
        'Abwärts singen ist schwerer, die Töne rutschen gern zu tief. Denk jeden Ton eher etwas zu hoch, dann landest du richtig.',
    },
  },
  {
    slug: 'akkordtoene',
    title: 'Akkordtöne',
    summary: 'Grundton, Terz, Quinte oder Septime aus einem gehörten Akkord singen.',
    section: 3,
    exercise: 'chord.singTones',
    kind: 'custom',
    newItems: [
      chordToneItem('dur', 'root'),
      chordToneItem('dur', 'third'),
      chordToneItem('dur', 'fifth'),
      chordToneItem('moll', 'root'),
      chordToneItem('moll', 'third'),
      chordToneItem('moll', 'fifth'),
      chordToneItem('dom7', 'seventh'),
    ],
    fixed: FIXED,
    stages: [
      stage(
        'intro',
        'Grundton und Quinte',
        [chordToneItem('dur', 'root'), chordToneItem('dur', 'fifth')],
        6,
      ),
      stage(
        'practice',
        'Die Terz',
        [chordToneItem('dur', 'third'), chordToneItem('moll', 'third')],
        6,
      ),
      stage(
        'practice',
        'Dur und Moll',
        (['dur', 'moll'] as const).flatMap((type) =>
          (['root', 'third', 'fifth'] as const).map((tone) => chordToneItem(type, tone)),
        ),
        6,
      ),
      stage(
        'intro',
        'Die Septime',
        [chordToneItem('dom7', 'seventh'), chordToneItem('dom7', 'root')],
        6,
      ),
      stage(
        'milestone',
        'Meilenstein',
        [
          chordToneItem('dur', 'third'),
          chordToneItem('dur', 'fifth'),
          chordToneItem('moll', 'root'),
          chordToneItem('moll', 'third'),
          chordToneItem('dom7', 'seventh'),
        ],
        8,
      ),
    ],
    booklet: {
      intro: [
        'Ein Akkord erklingt, und du singst einen bestimmten Ton daraus: den Grundton, die Terz, die Quinte oder bei Septakkorden die Septime. Du kannst den Akkord auch gebrochen anhören.',
        'Der Grundton ist der Ton, auf dem der Akkord steht – meist der tiefste. Die Terz macht Dur oder Moll. Die Quinte liegt darüber und klingt offen. Die Septime im Dominantseptakkord ist der Ton, der nach unten zieht.',
      ],
      examples: [
        { item: chordToneItem('dur', 'root'), note: 'den Grundton' },
        { item: chordToneItem('moll', 'third'), note: 'die Mollterz' },
        { item: chordToneItem('dom7', 'seventh'), note: 'die Septime' },
      ],
      tip: 'Wenn du unsicher bist, sing den Akkord von unten leise durch (Grundton, Terz, Quinte) und bleib auf dem gefragten Ton stehen.',
      confusion:
        'Der höchste Ton des Akkords ist nicht immer die Quinte. Je nach Lage kann oben auch der Grundton oder die Terz liegen.',
    },
  },
  {
    slug: 'stufen-kadenz',
    title: 'Stufen nach Kadenz',
    summary: 'Nach einer Kadenz die angezeigte Stufe singen, in Dur und Moll.',
    section: 3,
    exercise: 'sing.scaleTriad',
    kind: 'custom',
    newItems: [
      ...MAJOR_DEGREES.map((d) => degree('major', d)),
      ...MINOR_DEGREES.map((d) => degree('minor', d)),
    ],
    fixed: FIXED,
    stages: [
      stage(
        'intro',
        'Dreiklangstöne',
        (['1', '3', '5'] as const).map((d) => degree('major', d)),
        6,
      ),
      stage(
        'practice',
        'Der Fünftonraum',
        (['1', '2', '3', '4', '5'] as const).map((d) => degree('major', d)),
        6,
      ),
      stage(
        'practice',
        'Alle Stufen in Dur',
        MAJOR_DEGREES.map((d) => degree('major', d)),
        6,
      ),
      stage(
        'intro',
        'Moll',
        MINOR_DEGREES.map((d) => degree('minor', d)),
        6,
      ),
      stage(
        'milestone',
        'Meilenstein',
        [
          ...MAJOR_DEGREES.map((d) => degree('major', d)),
          degree('minor', 'b3'),
          degree('minor', 'b6'),
        ],
        8,
      ),
    ],
    booklet: {
      intro: [
        'Erst klingt eine Kadenz und legt die Tonart fest. Dann siehst du eine Stufe, zum Beispiel 3, und singst diesen Ton der Tonart – ohne dass er vorher gespielt wird.',
        'Dafür brauchst du den Grundton im Ohr. Von ihm aus findest du jede Stufe, indem du innerlich die Tonleiter hinauf oder hinunter gehst.',
      ],
      examples: [
        { item: degree('major', '3'), note: 'Stufe 3 in Dur: mi' },
        { item: degree('major', '5'), note: 'Stufe 5 in Dur: sol' },
        { item: degree('minor', 'b3'), note: 'Stufe ♭3 in Moll: me' },
      ],
      tip: 'Sing nach der Kadenz zuerst leise den Grundton. Dann geh in Gedanken die Leiter bis zur gefragten Stufe – erst später springst du direkt.',
      confusion:
        'Die 7 liegt nur einen Halbton unter dem Grundton oben. Sing sie nicht von unten, sondern denk sie als „knapp vor dem Ziel“.',
    },
  },
  {
    slug: 'blatt-schritte',
    title: 'Vom Blatt: Schritte',
    summary: 'Kurze Melodien in Schritten aus Noten singen.',
    section: 3,
    exercise: 'sing.sightReading',
    kind: 'custom',
    newItems: [steps],
    fixed: FIXED,
    requires: [{ course: 'theory', unit: 'violinschluessel' }],
    stages: [
      stage('intro', 'Erste Melodien', [steps], 4),
      stage('practice', 'Weiter üben', [steps], 5),
      stage('vary', 'Sicher werden', [steps], 5),
      stage('milestone', 'Meilenstein', [steps], 5),
    ],
    booklet: {
      intro: [
        'Vom Blatt singen heißt: Du siehst Noten und singst sie, ohne sie vorher gehört zu haben. Zuerst klingt eine Kadenz, dann der Grundton. Von da an bist du dran.',
        'Die Melodien hier sind zwei Takte lang und bewegen sich fast nur in Schritten. Der Rhythmus spielt noch keine Rolle: Sing in deinem Tempo, Ton für Ton. Die App wählt den Schlüssel passend zu deiner Stimme – hohe Stimmen lesen im Violinschlüssel, tiefe im Bassschlüssel.',
      ],
      examples: [{ item: steps, note: 'zwei Takte, Schritte' }],
      tip: 'Such vor dem Singen den Grundton in den Noten. Dann lies die Melodie als Stufen: 1 – 2 – 3 – 2 – 1. Stufen kannst du singen, Notennamen allein nicht.',
      confusion:
        'Linie oder Zwischenraum? Von einer Linie zum nächsten Zwischenraum ist es ein Schritt, von Linie zu Linie eine Terz.',
    },
  },

  // ── Abschnitt 4: Sprünge, Rhythmus, zweite Stimme ──────────────────────────
  {
    slug: 'blatt-spruenge',
    title: 'Vom Blatt: Sprünge',
    summary: 'Dreiklangs- und Quartsprünge in kurzen Melodien.',
    section: 4,
    exercise: 'sing.sightReading',
    kind: 'custom',
    newItems: [leaps],
    fixed: FIXED,
    stages: [
      stage('intro', 'Dreiklangssprünge', [leaps], 4),
      stage('practice', 'Weiter üben', [leaps], 5),
      stage('mix', 'Mit Schritten gemischt', [leaps, steps], 5),
      stage('milestone', 'Meilenstein', [leaps], 5),
    ],
    booklet: {
      intro: [
        'Jetzt springen die Melodien: oft entlang eines Dreiklangs (1 – 3 – 5) und ab und zu eine Quarte. Dazu kommen Tonarten mit bis zu zwei Vorzeichen.',
        'Sprünge triffst du am sichersten, wenn du weißt, auf welcher Stufe du landest. Ein Sprung von 1 nach 5 ist leicht, wenn du die Quinte als „sol“ im Ohr hast.',
      ],
      examples: [{ item: leaps, note: 'Dreiklangssprünge' }],
      tip: 'Schau dir vor dem Singen die Sprünge an und sing die Zieltöne kurz innerlich. Bei einem Dreiklang hilft es, alle drei Töne als Akkord zu denken.',
      confusion:
        'Nach einem großen Sprung geht die Melodie meist schrittweise in die Gegenrichtung zurück. Rechne damit, dann bist du schneller.',
    },
  },
  {
    slug: 'blatt-rhythmus-moll',
    title: 'Vom Blatt: Rhythmus und Moll',
    summary: 'Mit Einzähler und Metronom im Takt singen, auch in Moll.',
    section: 4,
    exercise: 'sing.sightReading',
    kind: 'custom',
    newItems: [minor],
    fixed: FIXED,
    requires: [{ course: 'theory', unit: 'notenwerte' }],
    stages: [
      stage('intro', 'Im Takt singen', [minor], 4),
      stage('practice', 'Weiter üben', [minor], 5),
      stage('mix', 'Mit Sprüngen gemischt', [minor, leaps], 5),
      stage('milestone', 'Meilenstein', [minor], 5),
    ],
    booklet: {
      intro: [
        'Ab jetzt zählt auch der Rhythmus. Nach der Kadenz und dem Grundton drückst du auf „Singen“. Es folgt ein Takt Einzähler, danach läuft das Metronom weiter, und du singst im Takt. Die App wertet aus, ob jeder Ton zur richtigen Zeit kommt.',
        'Dazu kommen Melodien in Moll. Sie klingen dunkler, weil Terz und Sexte tiefer liegen als in Dur. Die Septime bleibt erhöht und zieht als Leitton zum Grundton (harmonisches Moll). Auch Moll-Melodien enden fast immer auf dem Grundton.',
      ],
      examples: [{ item: minor, note: 'mit Metronom' }],
      tip: 'Zähl im Einzähler leise mit und atme auf dem letzten Schlag ein. Dann kommt der erste Ton pünktlich.',
      confusion:
        'Lange Noten sind leicht zu kurz gesungen. Halte sie bis zum nächsten Schlag – ein kleiner Absatz davor reicht für den nächsten Ton.',
    },
  },
  {
    slug: 'unterstimme',
    title: 'Die Unterstimme',
    summary: 'Zu einer gespielten Oberstimme die Unterstimme singen.',
    section: 4,
    exercise: 'sing.lowerVoice',
    kind: 'custom',
    newItems: [lowerVoiceItem(2), lowerVoiceItem(4)],
    fixed: FIXED,
    stages: [
      stage('intro', 'Zwei Takte', [lowerVoiceItem(2)], 4),
      stage('practice', 'Zwei Takte üben', [lowerVoiceItem(2)], 5),
      stage('practice', 'Vier Takte', [lowerVoiceItem(4)], 4),
      stage('milestone', 'Meilenstein', [lowerVoiceItem(2), lowerVoiceItem(4)], 5),
    ],
    booklet: {
      intro: [
        'Jetzt singst du nicht allein: Das Klavier spielt eine Oberstimme, und du singst die Unterstimme aus den Noten dazu. Das ist die Grundlage für Chorsingen und zweistimmiges Musizieren.',
        'Die Unterstimme ist ruhig: Sie singt in halben Noten meist den Grundton des Akkords, wie eine einfache Bassstimme, und endet auf dem Grundton der Tonart. Kopfhörer sind hier besonders wichtig: Das Mikrofon soll nur dich hören.',
      ],
      examples: [{ item: lowerVoiceItem(2), note: 'zwei Takte zweistimmig' }],
      tip: 'Lass dich von der Oberstimme nicht mitziehen. Hör sie als Begleitung und halte dich an deine Noten – wie an eine eigene Melodie.',
      confusion:
        'Bewegt sich die Oberstimme, rutschst du leicht mit. Deine Töne wechseln nur zu jedem halben Takt: Bleib liegen, bis die nächste Note kommt.',
    },
  },

  // ── Abschnitt 5: Prüfungsniveau ────────────────────────────────────────────
  {
    slug: 'blatt-chromatisch',
    title: 'Vom Blatt: chromatisch',
    summary: 'Melodien mit Chromatik und kurzer Modulation singen.',
    section: 5,
    exercise: 'sing.sightReading',
    kind: 'custom',
    newItems: [chromatic],
    fixed: FIXED,
    stages: [
      stage('intro', 'Vier Takte', [chromatic], 4),
      stage('practice', 'Weiter üben', [chromatic], 4),
      stage('mix', 'Gemischt', [chromatic, minor], 4),
      stage('milestone', 'Meilenstein', [chromatic], 4),
    ],
    booklet: {
      intro: [
        'Die Melodien sind jetzt vier Takte lang und enthalten Töne außerhalb der Tonart: chromatische Durchgänge und Wechselnoten, Leittöne zu Nebenstufen, manchmal eine kurze Modulation in eine verwandte Tonart.',
        'Ein Kreuz vor einer Note hebt sie um einen Halbton und zieht nach oben, ein B senkt sie und zieht nach unten. Das hilft beim Singen: Der veränderte Ton will fast immer einen Halbton weiter.',
      ],
      examples: [{ item: chromatic, note: 'mit Chromatik' }],
      tip: 'Sing ein „fi“ als Leitton zur 5 (fi – sol) und ein „te“ als Weg zur 6 (te – la). Wenn du weißt, wohin der Ton will, triffst du ihn.',
      confusion:
        'Nach einer Modulation gilt ein neuer Grundton. Such im Notenbild, wo die neue Tonart angekommen ist, und denk die Stufen von dort.',
    },
  },
  {
    slug: 'pruefungsniveau',
    title: 'Prüfungsniveau',
    summary: 'Acht Takte vom Blatt mit punktierten Rhythmen, wie in der Aufnahmeprüfung.',
    section: 5,
    exercise: 'sing.sightReading',
    kind: 'custom',
    newItems: [exam],
    fixed: FIXED,
    stages: [
      stage('intro', 'Acht Takte', [exam], 3),
      stage('practice', 'Weiter üben', [exam], 4),
      stage('mix', 'Alles gemischt', [exam, chromatic, minor], 4),
      stage('milestone', 'Meilenstein', [exam], 4),
    ],
    booklet: {
      intro: [
        'Acht Takte vom Blatt, wie in einer Aufnahmeprüfung: Dur oder Moll mit bis zu vier Vorzeichen, punktierte Rhythmen, gebaut als Periode oder Satz.',
        'In der Prüfung bekommst du meist den Grundton oder einen Akkord und einen Moment zum Anschauen. Nutze ihn: Tonart, Taktart, höchster und tiefster Ton, Wiederholungen. Erst dann singst du.',
      ],
      examples: [{ item: exam, note: 'acht Takte' }],
      tip: 'Sing durch, auch wenn ein Ton danebengeht. In der Prüfung zählt, dass du im Takt bleibst und dich wieder fängst – nicht, dass jeder Ton perfekt ist.',
      confusion:
        'Punktierte Viertel und Achtel werden oft gleichmäßig gesungen. Die punktierte Note ist lang, die Achtel danach kurz – wie „Taaa-ta“.',
    },
  },

  // ── Abschnitt 6: Meisterschaft ─────────────────────────────────────────────
  {
    slug: 'alle-intervalle',
    title: 'Alle Intervalle',
    summary: 'Jedes Intervall bis zur Oktave auf und ab singen, kreuz und quer gemischt.',
    section: 6,
    exercise: 'sing.interval',
    kind: 'custom',
    newItems: [],
    fixed: FIXED,
    passAt: MASTER_PASS,
    stages: [
      stage('practice', 'Alle aufwärts', both(ALL_INTERVALS, 'up'), 8),
      stage('practice', 'Alle abwärts', both(ALL_INTERVALS, 'down'), 8),
      stage('mix', 'Kreuz und quer', both(ALL_INTERVALS), 8),
      stage('milestone', 'Meilenstein', both(ALL_INTERVALS), 10),
    ],
    booklet: {
      intro: [
        'Bisher kamen die Intervalle in Gruppen. Jetzt kommt jedes Intervall von der kleinen Sekunde bis zur Oktave, aufwärts und abwärts, ohne Vorwarnung.',
        'Ziel ist, dass du jedes Intervall sofort singen kannst, ohne die Tonleiter dazwischen mitzudenken. Bestanden ist die Einheit ab 85 %, der Meilenstein ab 90 %.',
      ],
      examples: [
        { item: iv('tt', 'down'), note: 'Tritonus abwärts' },
        { item: iv('k6', 'up'), note: 'kleine Sexte aufwärts' },
        { item: iv('g7', 'down'), note: 'große Septime abwärts' },
      ],
      tip: 'Abwärts hilft ein bekannter Weg: Eine Quinte abwärts ist der Schluss sol – do, eine kleine Sexte abwärts führt vom hohen do hinunter zum mi.',
      confusion:
        'Große Sexte und kleine Septime liegen nur einen Halbton auseinander. Die Septime hat Spannung und will weiter, die Sexte klingt ruhig und offen.',
    },
  },
  {
    slug: 'akkordtoene-septakkorde',
    title: 'Akkordtöne in allen Akkorden',
    summary: 'Töne aus verminderten, übermäßigen und allen Septakkorden singen.',
    section: 6,
    exercise: 'chord.singTones',
    kind: 'custom',
    newItems: [...NEW_CHORD_TONES, ...DOM7_REST],
    fixed: FIXED,
    passAt: MASTER_PASS,
    stages: [
      stage(
        'intro',
        'Vermindert und übermäßig',
        (['verm', 'uebm'] as const).flatMap((type) =>
          (['third', 'fifth'] as const).map((tone) => chordToneItem(type, tone)),
        ),
        6,
      ),
      stage(
        'intro',
        'Die Septimen',
        SEVENTH_CHORDS.map((type) => chordToneItem(type, 'seventh')),
        6,
      ),
      stage(
        'practice',
        'Terzen in Septakkorden',
        SEVENTH_CHORDS.map((type) => chordToneItem(type, 'third')),
        6,
      ),
      stage(
        'practice',
        'Halbvermindert',
        NEW_CHORD_TONES.filter((i) => i.includes(':m7b5:')),
        6,
      ),
      stage('mix', 'Alles gemischt', [...NEW_CHORD_TONES, ...DOM7_REST], 8),
      stage(
        'milestone',
        'Meilenstein',
        [...NEW_CHORD_TONES, chordToneItem('dom7', 'seventh'), chordToneItem('moll', 'third')],
        10,
      ),
    ],
    booklet: {
      intro: [
        'Jetzt kommen alle wichtigen Akkorde dazu: der verminderte Dreiklang (zwei kleine Terzen), der übermäßige (zwei große Terzen), der große Septakkord (Dur mit großer Septime), der Mollseptakkord und der halbverminderte Septakkord.',
        'Wer aus jedem Akkord jeden Ton heraussingen kann, hört Akkorde wirklich von innen. Das brauchst du in der Prüfung beim Akkordsingen und beim Begleiten nach Gehör.',
      ],
      examples: [
        { item: chordToneItem('verm', 'fifth'), note: 'verminderte Quinte' },
        { item: chordToneItem('uebm', 'fifth'), note: 'übermäßige Quinte' },
        { item: chordToneItem('maj7', 'seventh'), note: 'große Septime' },
        { item: chordToneItem('m7b5', 'seventh'), note: 'kleine Septime im halbverminderten' },
      ],
      tip: 'Die Septime findest du am schnellsten vom Grundton eine Oktave höher aus: Die große Septime liegt einen Halbton darunter, die kleine einen Ganzton.',
      confusion:
        'Im verminderten Dreiklang ist die Quinte tiefer als gewohnt, im übermäßigen höher. Sing zuerst die normale Quinte innerlich und geh dann einen Halbton nach unten oder oben.',
    },
  },
  {
    slug: 'stufen-alle',
    title: 'Alle Stufen in Dur und Moll',
    summary: 'Nach der Kadenz jede Stufe in Dur und Moll sicher treffen.',
    section: 6,
    exercise: 'sing.scaleTriad',
    kind: 'custom',
    newItems: [],
    fixed: FIXED,
    passAt: MASTER_PASS,
    stages: [
      stage(
        'practice',
        'Dur, alle Stufen',
        MAJOR_DEGREES.map((d) => degree('major', d)),
        8,
      ),
      stage(
        'practice',
        'Moll, alle Stufen',
        MINOR_DEGREES.map((d) => degree('minor', d)),
        8,
      ),
      stage('mix', 'Dur und Moll', ALL_DEGREES, 10),
      stage('milestone', 'Meilenstein', ALL_DEGREES, 10),
    ],
    booklet: {
      intro: [
        'Hier kommen alle Stufen in Dur und Moll gemischt. Nach jeder Kadenz kann es eine andere Tonart sein, und du springst direkt auf die gefragte Stufe.',
        'Am Ende solltest du nicht mehr die Leiter hinaufsteigen müssen: Du hörst den Grundton und weißt, wie sich die 6 oder die ♭3 anfühlt.',
      ],
      examples: [
        { item: degree('major', '7'), note: 'ti, knapp unter do' },
        { item: degree('minor', 'b6'), note: 'le in Moll' },
        { item: degree('minor', '4'), note: 'fa in Moll' },
      ],
      tip: 'Jede Stufe hat ihren Charakter: Die 7 zieht nach oben, die 4 nach unten zur 3, die 6 klingt weich. Merk dir das Gefühl, nicht den Abstand.',
      confusion:
        'In Moll heißt der Grundton hier do, und die Terz ist me. Wer la-basiert denkt, muss umdenken – die Anzeige nennt die Stufe immer vom Grundton aus.',
    },
  },
  {
    slug: 'blatt-alle-tonarten',
    title: 'Vom Blatt: alle Tonarten',
    summary: 'Vier Takte in Tonarten bis sechs Vorzeichen, auch im 6/8-Takt.',
    section: 6,
    exercise: 'sing.sightReading',
    kind: 'custom',
    newItems: [allKeys],
    fixed: FIXED,
    passAt: MASTER_PASS,
    stages: [
      stage('intro', 'Viele Vorzeichen', [allKeys], 4),
      stage('practice', 'Weiter üben', [allKeys], 5),
      stage('mix', 'Mit Prüfungsmelodien', [allKeys, exam], 5),
      stage('milestone', 'Meilenstein', [allKeys], 6),
    ],
    booklet: {
      intro: [
        'Jetzt kommen alle Tonarten bis sechs Kreuze oder Bs, in Dur und Moll, mit punktierten Rhythmen und auch im 6/8-Takt.',
        'Für deine Stimme ist jede Tonart gleich schwer: Du singst Stufen, nicht Notennamen. Schwer ist nur das Lesen. Such vor dem Singen den Grundton und merk dir, welche Töne erhöht oder erniedrigt sind.',
      ],
      examples: [{ item: allKeys, note: 'vier Takte, alle Tonarten' }],
      tip: 'Im 6/8-Takt zählst du zwei große Schläge mit je drei Achteln: EINS-und-a ZWEI-und-a. Das Metronom tickt diese großen Schläge.',
      confusion:
        'Bei vielen Vorzeichen ist der Grundton nicht leicht zu finden. Bei Kreuzen liegt der Dur-Grundton einen Halbton über dem letzten Kreuz, bei Bs ist das vorletzte B der Dur-Grundton (nur bei einem B ist es F-Dur). Die Moll-Tonart liegt eine kleine Terz darunter – den Unterschied hörst du an der Kadenz.',
    },
  },
  {
    slug: 'unterstimme-lang',
    title: 'Lange Unterstimmen',
    summary: 'Acht Takte Unterstimme zu einer gespielten Oberstimme singen.',
    section: 6,
    exercise: 'sing.lowerVoice',
    kind: 'custom',
    newItems: [lowerVoiceItem(8)],
    fixed: FIXED,
    passAt: MASTER_PASS,
    stages: [
      stage('intro', 'Acht Takte', [lowerVoiceItem(8)], 3),
      stage('practice', 'Weiter üben', [lowerVoiceItem(8)], 4),
      stage('mix', 'Gemischt', [lowerVoiceItem(4), lowerVoiceItem(8)], 4),
      stage('milestone', 'Meilenstein', [lowerVoiceItem(8)], 5),
    ],
    booklet: {
      intro: [
        'Die Unterstimme wird doppelt so lang: acht Takte zu einer Oberstimme, die das Klavier spielt. Jetzt zählt Ausdauer – dranbleiben, auch wenn die Oberstimme sich viel bewegt.',
        'Kopfhörer sind Pflicht, sonst hört das Mikrofon die Oberstimme mit.',
      ],
      examples: [{ item: lowerVoiceItem(8), note: 'acht Takte zweistimmig' }],
      tip: 'Lies die Unterstimme vorher als Folge von Grundtönen: Meist ist es eine einfache Kadenz, 1 – 4 – 5 – 1. Wer das Muster sieht, singt sicherer.',
      confusion:
        'Nach vier Takten kommt oft ein Halbschluss auf der 5. Dort ist die Melodie nicht zu Ende – bleib im Takt und sing weiter.',
    },
  },
  {
    slug: 'blatt-meister',
    title: 'Vom Blatt: Meisterniveau',
    summary: 'Acht Takte mit Chromatik, Modulation, großen Sprüngen und 6/8-Takt.',
    section: 6,
    exercise: 'sing.sightReading',
    kind: 'custom',
    newItems: [master],
    fixed: FIXED,
    passAt: MASTER_PASS,
    stages: [
      stage('intro', 'Meistermelodien', [master], 3),
      stage('practice', 'Weiter üben', [master], 4),
      stage('mix', 'Gemischt', [master, allKeys, chromatic], 4),
      stage('milestone', 'Meilenstein', [master], 5),
    ],
    booklet: {
      intro: [
        'Die schwersten Melodien: acht Takte in Dur oder Moll bis fünf Vorzeichen, mit Chromatik oder einer Modulation zur Dominante, Sprüngen bis zur Oktave und punktierten Rhythmen, auch im 6/8-Takt.',
        'Das ist mehr, als die meisten Aufnahmeprüfungen verlangen. Wer das sicher singt, kann fast alles vom Blatt.',
      ],
      examples: [{ item: master, note: 'acht Takte, Meisterniveau' }],
      tip: 'Nimm dir vor dem Singen die schwierigen Stellen vor: große Sprünge, Vorzeichen, punktierte Rhythmen. Sing sie einmal innerlich, dann das ganze Stück.',
      confusion:
        'Große Sprünge abwärts landen oft zu tief. Denk den Zielton als Stufe der Tonart und nicht als Abstand – dann triffst du ihn.',
    },
  },
  {
    slug: 'meisterrunde',
    title: 'Meisterrunde',
    summary: 'Vom Blatt auf allen Stufen bis zum Meisterniveau, bestanden ab 95 %.',
    section: 6,
    exercise: 'sing.sightReading',
    kind: 'custom',
    newItems: [],
    fixed: FIXED,
    passAt: FINAL_PASS,
    milestoneReplays: 4,
    stages: [
      stage('practice', 'Prüfungsniveau', [exam, chromatic], 3),
      stage('practice', 'Alle Tonarten', [allKeys, minor], 3),
      stage('mix', 'Alles gemischt', [master, allKeys, exam, chromatic], 4),
      stage('milestone', 'Meilenstein', [master, allKeys, exam], 5),
    ],
    booklet: {
      intro: [
        'Die letzte Einheit des Kurses: Vom-Blatt-Singen auf allen Stufen bis zum Meisterniveau, gemischt. Bestanden ist sie erst bei 95 %.',
        'Wer das schafft, singt vom Blatt sicherer, als es eine Aufnahmeprüfung verlangt. Halte es frisch: ein paar Minuten am Tag reichen.',
      ],
      examples: [{ item: master }, { item: allKeys }],
      tip: 'Ruhig bleiben, Tonart und Takt anschauen, den Grundton innerlich halten. Ein danebengegangener Ton ist kein Grund aufzuhören – fang dich und sing weiter.',
      confusion:
        'Wenn es nicht klappt, liegt es meist am Rhythmus, nicht an den Tönen. Lies schwierige Takte zuerst nur rhythmisch.',
    },
  },
];

export const singingCourse: CourseDef = {
  id: 'singing',
  title: 'Singen',
  description:
    'Mit Mikrofon: Töne nachsingen, Intervalle, Akkordtöne und Stufen treffen, vom Blatt singen – in deinem Stimmumfang, bis über das Prüfungsniveau hinaus.',
  core: true,
  jump: { questions: 8 },
  units: UNITS,
};
