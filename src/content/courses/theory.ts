import { BLACK_PCS, keysItem, WHITE_PCS } from '@/exercises/theory/keys';
import type { CourseDef, UnitDef } from '@/learning/courses/types';

/**
 * Kurs „Musiklehre“ (KURSE.md, 3.4). In Phase 4 die Einheiten an der Klaviatur (1–3 und 7);
 * Notenwerte, Schlüssel und Notenlesen folgen in Phase 7, der Rest in Phase 8.
 */
const find = (pcs: readonly number[]) => pcs.map((pc) => keysItem('find', pc));
const name = (pcs: readonly number[]) => pcs.map((pc) => keysItem('name', pc));
const ALL_PCS = [...Array(12).keys()];
const FIXED = { register: 'normal', voices: ['piano'] } as const;

const UNITS: UnitDef[] = [
  {
    slug: 'weisse-tasten',
    title: 'Weiße Tasten',
    summary: 'C D E F G A H auf der Klaviatur finden und benennen.',
    section: 1,
    exercise: 'theory.keys',
    kind: 'custom',
    newItems: [...find(WHITE_PCS), ...name(WHITE_PCS)],
    fixed: FIXED,
    stages: [
      { kind: 'intro', title: 'C, D und E', items: find([0, 2, 4]), questions: 8 },
      { kind: 'practice', title: 'F, G, A und H', items: find([5, 7, 9, 11]), questions: 10 },
      { kind: 'practice', title: 'Tasten benennen', items: name(WHITE_PCS), questions: 10 },
      {
        kind: 'mix',
        title: 'Finden und benennen',
        items: [...find(WHITE_PCS), ...name(WHITE_PCS)],
        questions: 12,
      },
      {
        kind: 'tempo',
        title: 'Tempo',
        items: [...find(WHITE_PCS), ...name(WHITE_PCS)],
        questions: 12,
      },
      {
        kind: 'milestone',
        title: 'Meilenstein',
        items: [...find(WHITE_PCS), ...name(WHITE_PCS)],
        questions: 14,
      },
    ],
    booklet: {
      intro: [
        'Die Klaviatur wiederholt sich alle zwölf Tasten. Orientierung geben die schwarzen Tasten: Sie liegen abwechselnd in Zweier- und Dreiergruppen.',
        'Das C liegt immer direkt links von der Zweiergruppe. Von dort geht es mit den weißen Tasten nach rechts: C, D, E, F, G, A, H – und dann wieder C. Im Deutschen heißt die siebte Taste H, im Englischen B.',
      ],
      examples: [
        { item: keysItem('find', 0), note: 'C: links neben den zwei schwarzen Tasten' },
        { item: keysItem('find', 5), note: 'F: links neben den drei schwarzen Tasten' },
        { item: keysItem('find', 11), note: 'H: die letzte weiße Taste vor dem nächsten C' },
      ],
      tip: 'Zweiergruppe = C, D, E drumherum. Dreiergruppe = F, G, A, H drumherum.',
      confusion:
        'E und F sowie H und C haben keine schwarze Taste dazwischen. Dort liegen die weißen Tasten direkt nebeneinander.',
    },
  },
  {
    slug: 'schwarze-tasten',
    title: 'Schwarze Tasten',
    summary: 'Cis/Des, Es, Fis/Ges …: Kreuz, b und zwei Namen für eine Taste.',
    section: 1,
    exercise: 'theory.keys',
    kind: 'custom',
    newItems: [...find(BLACK_PCS), ...name(BLACK_PCS)],
    fixed: FIXED,
    stages: [
      { kind: 'intro', title: 'Die Zweiergruppe', items: find([1, 3]), questions: 8 },
      { kind: 'practice', title: 'Die Dreiergruppe', items: find([6, 8, 10]), questions: 10 },
      {
        kind: 'practice',
        title: 'Schwarze Tasten benennen',
        items: name(BLACK_PCS),
        questions: 10,
      },
      {
        kind: 'mix',
        title: 'Alle zwölf Tasten',
        items: [...find(ALL_PCS), ...name(BLACK_PCS)],
        questions: 12,
      },
      {
        kind: 'tempo',
        title: 'Tempo',
        items: [...find(ALL_PCS), ...name(BLACK_PCS)],
        questions: 12,
      },
      {
        kind: 'milestone',
        title: 'Meilenstein',
        items: [...find(ALL_PCS), ...name(ALL_PCS)],
        questions: 14,
      },
    ],
    booklet: {
      intro: [
        'Jede schwarze Taste hat zwei Namen. Ein Kreuz (♯) erhöht um einen Halbton: Aus C wird Cis. Ein b (♭) erniedrigt um einen Halbton: Aus D wird Des. Cis und Des sind dieselbe Taste. Das nennt man enharmonische Verwechslung.',
        'Im Deutschen hängt man „-is“ für Kreuz und „-es“ für b an: Fis, Gis, Ges, As. Ausnahmen: Es (statt Ees), As (statt Aes) und B (statt Hes).',
      ],
      examples: [
        { item: keysItem('find', 1), note: 'Cis = Des' },
        { item: keysItem('find', 6), note: 'Fis = Ges' },
        { item: keysItem('find', 10), note: 'Ais = B' },
      ],
      tip: 'Kreuz: die schwarze Taste rechts daneben. b: die schwarze Taste links daneben.',
      confusion:
        'B ist im Deutschen die schwarze Taste unter dem H, im Englischen heißt B die weiße Taste H.',
    },
  },
  {
    slug: 'halb-ganz',
    title: 'Ganz- und Halbtonschritte',
    summary: 'Halb- und Ganztöne auf der Klaviatur zeigen und erkennen.',
    section: 1,
    exercise: 'theory.keys',
    kind: 'custom',
    newItems: [
      keysItem('step', 'half'),
      keysItem('step', 'whole'),
      keysItem('above', 'half'),
      keysItem('above', 'whole'),
    ],
    fixed: FIXED,
    stages: [
      {
        kind: 'intro',
        title: 'Halbton oder Ganzton?',
        items: [keysItem('step', 'half'), keysItem('step', 'whole')],
        questions: 8,
      },
      {
        kind: 'practice',
        title: 'Halbton darüber zeigen',
        items: [keysItem('above', 'half')],
        questions: 8,
      },
      {
        kind: 'practice',
        title: 'Ganzton darüber zeigen',
        items: [keysItem('above', 'half'), keysItem('above', 'whole')],
        questions: 10,
      },
      {
        kind: 'mix',
        title: 'Gemischt',
        items: [
          keysItem('step', 'half'),
          keysItem('step', 'whole'),
          keysItem('above', 'half'),
          keysItem('above', 'whole'),
        ],
        questions: 12,
      },
      {
        kind: 'milestone',
        title: 'Meilenstein',
        items: [
          keysItem('step', 'half'),
          keysItem('step', 'whole'),
          keysItem('above', 'half'),
          keysItem('above', 'whole'),
        ],
        questions: 12,
      },
    ],
    booklet: {
      intro: [
        'Ein Halbton ist der Schritt zur direkt benachbarten Taste, egal ob weiß oder schwarz. Ein Ganzton sind zwei Halbtöne: Eine Taste liegt dazwischen.',
        'Meistens liegt zwischen zwei weißen Tasten eine schwarze, das ist dann ein Ganzton. Nur bei E–F und H–C fehlt die schwarze Taste: Dort ist der Schritt zwischen zwei weißen Tasten ein Halbton.',
      ],
      examples: [
        { item: keysItem('step', 'half'), note: 'E → F: Halbton' },
        { item: keysItem('step', 'whole'), note: 'E → Fis: Ganzton' },
      ],
      tip: 'Zähl die Tasten, nicht die weißen Tasten: eine weiter = Halbton, zwei weiter = Ganzton.',
      confusion:
        'E–F und H–C sehen aus wie Ganztöne, weil beide Tasten weiß sind. Es sind aber Halbtöne.',
    },
  },
  {
    slug: 'durtonleiter',
    title: 'Die Durtonleiter',
    summary: 'Der Bauplan Ganz-Ganz-Halb-Ganz-Ganz-Ganz-Halb und die Stufen jeder Dur-Tonleiter.',
    section: 2,
    exercise: 'theory.keys',
    kind: 'custom',
    newItems: [
      ...[1, 2, 3, 4, 5, 6, 7].map((n) => keysItem('plan', n)),
      ...[2, 3, 4, 5, 6, 7].map((n) => keysItem('degree', n)),
    ],
    fixed: FIXED,
    stages: [
      {
        kind: 'intro',
        title: 'Der Bauplan',
        items: [1, 2, 3, 4, 5, 6, 7].map((n) => keysItem('plan', n)),
        questions: 10,
      },
      {
        kind: 'practice',
        title: 'Stufen 2 bis 4',
        items: [2, 3, 4].map((n) => keysItem('degree', n)),
        questions: 10,
      },
      {
        kind: 'practice',
        title: 'Stufen 5 bis 7',
        items: [5, 6, 7].map((n) => keysItem('degree', n)),
        questions: 10,
      },
      {
        kind: 'mix',
        title: 'Bauplan und Stufen',
        items: [
          ...[1, 2, 3, 4, 5, 6, 7].map((n) => keysItem('plan', n)),
          ...[2, 3, 4, 5, 6, 7].map((n) => keysItem('degree', n)),
        ],
        questions: 12,
      },
      {
        kind: 'tempo',
        title: 'Tempo',
        items: [2, 3, 4, 5, 6, 7].map((n) => keysItem('degree', n)),
        questions: 12,
      },
      {
        kind: 'milestone',
        title: 'Meilenstein',
        items: [
          ...[1, 2, 3, 4, 5, 6, 7].map((n) => keysItem('plan', n)),
          ...[2, 3, 4, 5, 6, 7].map((n) => keysItem('degree', n)),
        ],
        questions: 14,
      },
    ],
    booklet: {
      intro: [
        'Jede Dur-Tonleiter folgt demselben Bauplan aus Ganz- und Halbtönen: Ganz – Ganz – Halb – Ganz – Ganz – Ganz – Halb. Die Halbtöne liegen zwischen der 3. und 4. und zwischen der 7. und 8. Stufe.',
        'Auf C gespielt sind das genau die weißen Tasten. Auf jedem anderen Ton brauchst du schwarze Tasten, damit der Bauplan stimmt. Daher kommen die Vorzeichen: G-Dur hat Fis, D-Dur hat Fis und Cis.',
      ],
      examples: [
        { item: keysItem('plan', 3), note: 'Stufe 3 → 4: Halbton' },
        { item: keysItem('plan', 1), note: 'Stufe 1 → 2: Ganzton' },
        { item: keysItem('degree', 5), note: '5. Stufe von C-Dur: G' },
      ],
      tip: 'Merksatz: „Drei-vier und sieben-acht sind halb.“ Alle anderen Schritte sind ganz.',
      confusion:
        'Die 7. Stufe liegt immer nur einen Halbton unter dem Grundton, auch dann, wenn es dafür eine schwarze Taste braucht (z. B. Fis in G-Dur).',
    },
  },
];

export const theoryCourse: CourseDef = {
  id: 'theory',
  title: 'Musiklehre',
  description:
    'Das Wissen hinter dem Hören: Tasten, Tonleitern, später Noten, Tonarten und Akkorde. Jede Frage hat ein Hörbeispiel.',
  core: true,
  units: UNITS,
};
