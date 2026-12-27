import {
  absoluteItem,
  BLACK_KEYS,
  PITCH_CLASSES,
  WHITE_KEYS,
  type AbsoluteMode,
} from '@/exercises/pitch/absolute';
import { singAbsoluteItem } from '@/exercises/sing/absolute';
import type { ItemKey } from '@/exercises/types';
import type { CourseDef, SectionNumber, StageDef, UnitDef } from '@/learning/courses/types';
import { ALL_TIMBRES, FINAL_PASS, MASTER_PASS } from './mastery';

/**
 * Zusatzkurs „Absolutes Gehör“ (KURSE.md, 3.3): Tonklassen ohne Referenz erkennen.
 * Ein neuer Ton kommt erst dazu, wenn die bisherigen zu 90 % sitzen (Meilenstein).
 */
const FIXED = { register: 'narrow', voices: ['piano'] } as const;
const PASS = { milestone: 0.9 };

interface Step {
  slug: string;
  title: string;
  pcs: number[];
  name: string;
  section: SectionNumber;
  intro: string;
  tip: string;
  confusion: string;
}

const STEPS: Step[] = [
  {
    slug: 'zwei-toene',
    title: 'Zwei Töne',
    pcs: [0, 7],
    name: 'C und G',
    section: 2,
    intro:
      'Du lernst C und G zu erkennen, ohne Vergleichston. Vor jeder Frage laufen ein paar schnelle, zufällige Töne durch. Sie sollen dein Ohr „löschen“, damit du nicht vom letzten Ton aus rechnest.',
    tip: 'Achte auf den Charakter: Viele empfinden C als schlicht und gerade, G als heller und offener. Such dir dein eigenes Bild.',
    confusion:
      'Am Anfang ist Raten normal. Absolutes Gehör lernt man als Erwachsener langsam. Kleine Schritte und tägliches Üben helfen am meisten.',
  },
  {
    slug: 'drei-toene',
    title: 'Drei Töne',
    pcs: [4],
    name: 'E',
    section: 2,
    intro: 'Zu C und G kommt das E. Damit hast du die drei Töne des C-Dur-Akkords.',
    tip: 'E liegt zwischen C und G. Wenn du schwankst, frag dich: Klingt es eher nach C, eher nach G oder nach keinem von beiden?',
    confusion: 'E und G verwechseln viele am Anfang, weil beide „hell“ wirken.',
  },
  {
    slug: 'vier-toene',
    title: 'Vier Töne',
    pcs: [9],
    name: 'A',
    section: 3,
    intro: 'Neu ist das A, der Stimmton, nach dem sich ganze Orchester richten (440 Hz).',
    tip: 'Wer ein Instrument stimmt, kennt das A schon. Denk an den Ton, der vor einem Konzert erklingt.',
    confusion: 'A und G liegen nur einen Ganzton auseinander. Hör länger hin, bevor du antwortest.',
  },
  {
    slug: 'fuenf-toene',
    title: 'Fünf Töne',
    pcs: [2],
    name: 'D',
    section: 3,
    intro: 'Das D kommt dazu. Jetzt sind fünf der sieben weißen Tasten dabei.',
    tip: 'D liegt einen Ganzton über C. Vergleich es im Kopf mit deinem C-Bild: ein bisschen heller, etwas „unruhiger“.',
    confusion: 'D und E sowie C und D werden gern verwechselt.',
  },
  {
    slug: 'sechs-toene',
    title: 'Sechs Töne',
    pcs: [5],
    name: 'F',
    section: 3,
    intro: 'Neu ist das F, direkt über dem E.',
    tip: 'Viele empfinden F als weich und warm. Prüf, ob das für dich auch so ist.',
    confusion:
      'E und F liegen nur einen Halbton auseinander. Das ist der schwierigste Nachbar unter den weißen Tasten.',
  },
  {
    slug: 'sieben-toene',
    title: 'Sieben Töne',
    pcs: [11],
    name: 'H',
    section: 4,
    intro: 'Mit dem H sind alle weißen Tasten komplett: C, D, E, F, G, A, H.',
    tip: 'H strebt zum C hinauf. Viele hören darin eine leichte Spannung.',
    confusion: 'H und C liegen einen Halbton auseinander und werden oft vertauscht.',
  },
  {
    slug: 'acht-toene',
    title: 'Acht Töne',
    pcs: [10],
    name: 'B',
    section: 4,
    intro: 'Die erste schwarze Taste: das B (im Englischen B♭), einen Halbton unter dem H.',
    tip: 'B klingt neben H oft dunkler und runder.',
    confusion: 'B und H, B und A: Die Nachbarn sind jetzt besonders eng.',
  },
  {
    slug: 'neun-toene',
    title: 'Neun Töne',
    pcs: [6],
    name: 'Fis',
    section: 4,
    intro: 'Neu ist Fis, genau in der Mitte zwischen C und dem nächsten C (der Tritonus).',
    tip: 'Fis ist vom C am weitesten entfernt und klingt im Vergleich oft fremd und schillernd.',
    confusion: 'Fis wird gern mit F oder G verwechselt.',
  },
  {
    slug: 'zehn-toene',
    title: 'Zehn Töne',
    pcs: [3],
    name: 'Es',
    section: 5,
    intro: 'Das Es kommt dazu, einen Halbton unter dem E.',
    tip: 'Es ist der Grundton von Es-Dur, der Tonart vieler Blasmusik-Stücke.',
    confusion: 'Es, E und D liegen dicht beieinander.',
  },
  {
    slug: 'elf-toene',
    title: 'Elf Töne',
    pcs: [1],
    name: 'Cis',
    section: 5,
    intro: 'Neu ist Cis, einen Halbton über dem C.',
    tip: 'Cis und C: der kleinstmögliche Unterschied direkt neben deinem ersten Ton.',
    confusion: 'Cis wird gern mit C oder D verwechselt.',
  },
  {
    slug: 'alle-zwoelf',
    title: 'Alle zwölf',
    pcs: [8],
    name: 'Gis',
    section: 5,
    intro: 'Mit Gis sind alle zwölf Töne dabei. Ab jetzt kann jeder Ton kommen.',
    tip: 'Bei zwölf Möglichkeiten ist ein Halbton daneben schon ein guter Treffer. Die Statistik zeigt dir, welche Töne noch wackeln.',
    confusion: 'Gis liegt zwischen G und A und wird mit beiden verwechselt.',
  },
];

const known: number[] = [];
const UNITS: UnitDef[] = [];
for (const step of STEPS) {
  known.push(...step.pcs);
  UNITS.push({
    slug: step.slug,
    title: step.title,
    summary: `Neu: ${step.name}. Erkennen ohne Vergleichston.`,
    section: step.section,
    exercise: 'pitch.absolute',
    kind: 'standard',
    newItems: step.pcs.map((pc) => absoluteItem(pc)),
    fixed: FIXED,
    passAt: PASS,
    booklet: {
      intro: [step.intro],
      examples: [...known].sort((a, b) => a - b).map((pc) => ({ item: absoluteItem(pc) })),
      tip: step.tip,
      confusion: step.confusion,
    },
  });
  // Wenn alle weißen Tasten da sind: einmal in drei Oktaven festigen, bevor die schwarzen kommen.
  if (step.slug === 'sieben-toene') {
    UNITS.push({
      slug: 'weisse-tasten-oktaven',
      title: 'Weiße Tasten in drei Oktaven',
      summary: 'C, D, E, F, G, A, H tief, mittel und hoch.',
      section: 4,
      exercise: 'pitch.absolute',
      kind: 'review',
      newItems: [],
      pool: WHITE_KEYS.map((pc) => absoluteItem(pc)),
      fixed: { register: 'normal', voices: ['piano'] },
      passAt: PASS,
      booklet: {
        intro: [
          'Alle sieben weißen Tasten sitzen. Bevor die schwarzen dazukommen, hörst du sie jetzt in drei Oktaven: eine tiefer, in der Mitte und eine höher.',
          'Ein Ton behält seinen Namen in jeder Oktave. Genau das macht absolutes Hören aus: Du erkennst die Tonklasse, nicht eine bestimmte Taste.',
        ],
        examples: [0, 4, 7, 9].map((pc) => ({ item: absoluteItem(pc) })),
        tip: 'Tiefe Töne klingen dunkler, hohe heller. Hör an dieser Färbung vorbei auf den Kern des Tons.',
        confusion: 'Tief im Bass verschwimmen Nachbartöne leichter. Lass dir dort etwas mehr Zeit.',
      },
    });
  }
}

UNITS.push({
  slug: 'klangfarben-lagen',
  title: 'Andere Klangfarben und Lagen',
  summary: 'Alle zwölf Töne auf allen Klangfarben und in allen Oktaven.',
  section: 5,
  exercise: 'pitch.absolute',
  kind: 'review',
  newItems: [],
  pool: PITCH_CLASSES.map((pc) => absoluteItem(pc)),
  fixed: { register: 'wide', voices: ALL_TIMBRES },
  passAt: PASS,
  booklet: {
    intro: [
      'Bisher kamen alle Töne vom Klavier in der Mitte der Klaviatur. Jetzt erklingen sie auch als E-Piano, Orgel, Sinus und Pad, tief im Bass und hoch oben.',
      'Ein C bleibt ein C, egal ob es tief brummt oder hoch pfeift. Genau das unterscheidet absolutes Gehör vom Wiedererkennen eines einzelnen Klangs.',
    ],
    examples: [0, 4, 7, 9].map((pc) => ({ item: absoluteItem(pc) })),
    tip: 'Hör durch die Klangfarbe hindurch: Welcher Ton steckt darin?',
    confusion:
      'Sehr tiefe und sehr hohe Töne sind schwerer. Fehler eine Oktave daneben gibt es hier nicht: Nur die Tonklasse zählt.',
  },
});

// ── Abschnitt 6: Meisterschaft (D-128) ─────────────────────────────────────
// Wer alle zwölf Töne sicher erkennt, ist noch nicht fertig: Töne kommen im Alltag kurz,
// unsauber, zu zweit, als Akkord, als Tonart und mitten in Melodien. Und zum absoluten Gehör
// gehört auch, einen Ton ohne Vorlage zu singen.

const items = (mode: AbsoluteMode, pcs: readonly number[]): ItemKey[] =>
  pcs.map((pc) => absoluteItem(pc, mode));
const all = (mode: AbsoluteMode) => items(mode, PITCH_CLASSES);
const exampleOf = (mode: AbsoluteMode, pcs: readonly number[]) =>
  pcs.map((pc) => ({ item: absoluteItem(pc, mode) }));

/** Eine neue Art in zwei Schritten: erst die weißen Tasten, dann alle zwölf. */
function modeUnits(
  mode: AbsoluteMode,
  slug: string,
  title: string,
  fixed: UnitDef['fixed'],
  white: Omit<UnitDef['booklet'], 'examples'>,
  black: Omit<UnitDef['booklet'], 'examples'>,
  summaries: [string, string],
): UnitDef[] {
  return [
    {
      slug: `${slug}-weiss`,
      title: `${title}: weiße Tasten`,
      summary: summaries[0],
      section: 6,
      exercise: 'pitch.absolute',
      kind: 'standard',
      newItems: items(mode, WHITE_KEYS),
      introGroups: [items(mode, [0, 4, 7]), items(mode, [2, 5, 9, 11])],
      ...(fixed ? { fixed } : {}),
      passAt: MASTER_PASS,
      booklet: { ...white, examples: exampleOf(mode, [0, 4, 7, 9]) },
    },
    {
      slug: `${slug}-alle`,
      title: `${title}: alle zwölf`,
      summary: summaries[1],
      section: 6,
      exercise: 'pitch.absolute',
      kind: 'standard',
      newItems: items(mode, BLACK_KEYS),
      pool: all(mode),
      ...(fixed ? { fixed } : {}),
      passAt: MASTER_PASS,
      booklet: { ...black, examples: exampleOf(mode, [1, 3, 6, 8, 10]) },
    },
  ];
}

const singStage = (
  kind: StageDef['kind'],
  title: string,
  stageItems: readonly ItemKey[],
  questions: number,
): StageDef => ({ kind, title, items: stageItems, questions });
const sing = (pcs: readonly number[]) => pcs.map(singAbsoluteItem);

UNITS.push(
  {
    slug: 'kurze-toene',
    title: 'Kurze Töne',
    summary: 'Alle zwölf Töne, aber nur einen Augenblick lang.',
    section: 6,
    exercise: 'pitch.absolute',
    kind: 'standard',
    newItems: all('short'),
    introGroups: [
      items('short', [0, 4, 7, 9]),
      items('short', [2, 5, 11, 10]),
      items('short', [6, 3, 1, 8]),
    ],
    fixed: { register: 'normal', voices: ['piano', 'epiano'] },
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Bisher hattest du zwei Sekunden Zeit, in einen Ton hineinzuhören. In echter Musik dauert ein Ton oft nur einen Augenblick. Jetzt klingt jeder Ton nur noch kurz an.',
        'Ziel ist, dass du den Ton erkennst, bevor du überhaupt nachdenkst – so, wie du eine Farbe erkennst, ohne sie lange anzusehen.',
      ],
      examples: exampleOf('short', [0, 4, 7, 9]),
      tip: 'Hör nicht nach, ob er „wie C klingt“, sondern nimm den ersten Eindruck. Der ist bei kurzen Tönen meist der richtige.',
      confusion:
        'Bei kurzen Tönen werden Halbtonnachbarn häufiger vertauscht. Die Statistik zeigt dir, welche.',
    },
  },
  {
    slug: 'blitzrunde',
    title: 'Blitzrunde',
    summary: 'Alle zwölf Töne in allen Klangfarben und Lagen, mit knappem Zeitziel.',
    section: 6,
    exercise: 'pitch.absolute',
    kind: 'review',
    newItems: [],
    pool: PITCH_CLASSES.map((pc) => absoluteItem(pc)),
    fixed: { register: 'wide', voices: ALL_TIMBRES },
    tempoGoalMs: 2000,
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Wer absolutes Gehör hat, muss nicht überlegen. In dieser Runde zählt nur „richtig und schnell“: höchstens zwei Sekunden pro Ton, auf allen Klangfarben und in allen Oktaven.',
      ],
      examples: [0, 6, 9].map((pc) => ({ item: absoluteItem(pc) })),
      tip: 'Leg die Finger schon auf die Antworttasten (1–0, Q, W am Mac). Dann geht die Zeit nur fürs Hören drauf.',
      confusion:
        'Wenn du zu oft zu langsam bist, übe erst wieder ohne Zeitdruck. Tempo kommt mit der Sicherheit.',
    },
  },
  {
    slug: 'verstimmte-toene',
    title: 'Verstimmte Töne',
    summary: 'Töne, die 15 bis 35 Cent daneben liegen, trotzdem richtig benennen.',
    section: 6,
    exercise: 'pitch.absolute',
    kind: 'standard',
    newItems: all('detuned'),
    introGroups: [
      items('detuned', [0, 4, 7, 9]),
      items('detuned', [2, 5, 11, 10]),
      items('detuned', [6, 3, 1, 8]),
    ],
    fixed: { register: 'normal', voices: ['piano', 'organ', 'sine'] },
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Nicht jedes Instrument ist sauber gestimmt: alte Klaviere, Orchester auf 442 Hz, Sänger, die etwas tief liegen. Jetzt ist jeder Ton 15 bis 35 Cent zu hoch oder zu tief. Gemeint ist immer der nächstgelegene Ton.',
        'So lernst du, dass ein Ton ein Bereich ist und kein einzelner Punkt. Wer nur bei perfekter Stimmung sicher ist, wird in echter Musik oft unsicher.',
      ],
      examples: exampleOf('detuned', [0, 7, 9]),
      tip: 'Frag dich zuerst, welcher Ton es ist, und erst danach, ob er etwas daneben liegt. Die Verstimmung soll dich nicht vom Namen abbringen.',
      confusion:
        'Ein zu hohes E wird leicht zum F, ein zu tiefes F zum E. Bei 35 Cent ist der Ton schon gut ein Drittel des Wegs zum Nachbarn.',
    },
  },
  ...modeUnits(
    'dyad',
    'unterer-ton',
    'Der untere Ton',
    { register: 'normal', voices: ['piano', 'epiano'] },
    {
      intro: [
        'Jetzt klingen zwei Töne gleichzeitig, eine kleine Terz bis große Sexte auseinander. Du nennst den unteren.',
        'Das ist der erste Schritt vom einzelnen Ton zur Musik: Im Klavierstück, im Chor oder in der Band klingt kaum je ein Ton allein.',
      ],
      tip: 'Hör zuerst auf den Bass, als wäre der obere Ton nicht da. Der untere Ton trägt den Klang.',
      confusion:
        'Anfangs rutscht man leicht zum oberen Ton. Hilfreich: erst „Arpeggiert“ anhören, dann wieder zusammen.',
    },
    {
      intro: [
        'Jetzt sind auch die schwarzen Tasten dabei: Cis, Es, Fis, Gis und B als unterer Ton eines Zweiklangs.',
      ],
      tip: 'Wenn du schwankst, sing den unteren Ton leise nach. Allein klingt er schon vertraut.',
      confusion:
        'Fis und G, B und H liegen eng beieinander und werden im Zweiklang leichter vertauscht als allein.',
    },
    [
      'Zwei Töne gleichzeitig: den unteren benennen, zuerst auf den weißen Tasten.',
      'Der untere Ton eines Zweiklangs auf allen zwölf Tasten.',
    ],
  ),
  ...modeUnits(
    'chord',
    'akkord-grundton',
    'Akkorde benennen',
    { register: 'normal', voices: ['piano', 'epiano', 'organ'] },
    {
      intro: [
        'Ein Dur- oder Mollakkord erklingt, eng oder weit gegriffen, der Grundton liegt unten. Du nennst den Grundton: Bei C-Dur und c-Moll ist die Antwort beide Male „C“.',
        'Wer Akkorde so benennen kann, hört bei einem Song direkt „das ist D-Dur, dann G-Dur“ – genau, was du zum Mitspielen nach Gehör brauchst.',
      ],
      tip: 'Achte auf den tiefsten Ton und auf die Farbe des ganzen Klangs. Ob Dur oder Moll, ist für die Antwort egal.',
      confusion:
        'Die Quinte im Akkord lenkt ab: Bei C-Dur liegt das G mit drin. Halte dich an den Bass.',
    },
    {
      intro: [
        'Jetzt alle zwölf Grundtöne: Akkorde auf Cis, Es, Fis, Gis und B kommen dazu, jeweils in Dur oder Moll. Jede schwarze Taste hat auf den Knöpfen einen Namen: Für Des-Dur tippst du also Cis, für As-Dur Gis.',
      ],
      tip: 'Die „schwarzen“ Tonarten haben oft einen eigenen Charakter. Viele empfinden Des-Dur als weich und Fis-Dur als hell.',
      confusion:
        'Halbtonnachbarn wie D und Es oder G und Gis sind auch im Akkord die häufigste Verwechslung.',
    },
    [
      'Den Grundton eines Dur- oder Mollakkords benennen, zuerst auf den weißen Tasten.',
      'Dur- und Mollakkorde auf allen zwölf Grundtönen.',
    ],
  ),
  ...modeUnits(
    'key',
    'tonart',
    'Tonarten erkennen',
    { register: 'normal', voices: ['piano', 'epiano', 'organ'] },
    {
      intro: [
        'Eine kurze Kadenz erklingt, in Dur oder in Moll. Du nennst ihre Tonart, also den Grundton, auf dem sie zur Ruhe kommt.',
        'Das ist die alltäglichste Form des absoluten Hörens: Ein Stück beginnt, und du weißt, in welcher Tonart es steht – ohne Instrument und ohne Stimmton.',
      ],
      tip: 'Hör auf den letzten Akkord. Er ist die Tonika, und sein Grundton ist die Antwort.',
      confusion:
        'Der vorletzte Akkord ist die Dominante, eine Quinte über der Tonika. Wer ihn nennt, liegt genau eine Quinte daneben.',
    },
    {
      intro: ['Jetzt alle zwölf Tonarten, in Dur und in Moll.'],
      tip: 'Vergleich im Kopf mit Tonarten, die du gut kennst: Liegt es knapp über C oder knapp unter D?',
      confusion:
        'Cis und D, Gis und A: Halbtöne auseinander, aber im Charakter oft deutlich verschieden. Hör auf diesen Charakter.',
    },
    [
      'Die Tonart einer Kadenz in Dur oder Moll benennen, zuerst die weißen Grundtöne.',
      'Alle zwölf Tonarten, in Dur und in Moll.',
    ],
  ),
  {
    slug: 'letzter-ton',
    title: 'Der letzte Ton',
    summary: 'In einer kurzen Tonfolge den letzten Ton benennen.',
    section: 6,
    exercise: 'pitch.absolute',
    kind: 'standard',
    newItems: all('melody'),
    introGroups: [
      items('melody', [0, 4, 7, 9]),
      items('melody', [2, 5, 11, 10]),
      items('melody', [6, 3, 1, 8]),
    ],
    fixed: { register: 'normal', voices: ['piano', 'epiano'] },
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Vier Töne erklingen nacheinander. Du nennst nur den letzten. Die Töne davor sind die schwerste Ablenkung: Dein Ohr will den letzten Ton aus den vorigen ausrechnen, also relativ hören.',
        'Absolutes Gehör heißt hier, jeden Ton für sich zu erkennen, egal, was vorher kam. Genau das brauchst du, um eine Melodie direkt in Tönen mitzuhören.',
      ],
      examples: exampleOf('melody', [0, 7]),
      tip: 'Lass die ersten drei Töne vorbeiziehen und hör ganz frisch auf den langen letzten.',
      confusion:
        'Wer rechnet („zwei Schritte über dem vorigen“), macht Folgefehler. Hör den Ton direkt.',
    },
  },
  {
    slug: 'singen-weiss',
    title: 'Töne singen: weiße Tasten',
    summary: 'Einen genannten Ton ohne Vorgabeton singen: C, D, E, F, G, A, H.',
    section: 6,
    exercise: 'sing.absolute',
    kind: 'custom',
    newItems: sing(WHITE_KEYS),
    fixed: { register: 'normal', voices: ['piano'] },
    requires: [{ course: 'singing', unit: 'ton-treffen' }],
    passAt: MASTER_PASS,
    stages: [
      singStage('intro', 'C, E und G', sing([0, 4, 7]), 6),
      singStage('practice', 'D, F, A und H', sing([2, 5, 9, 11]), 6),
      singStage('mix', 'Alle weißen Tasten', sing(WHITE_KEYS), 8),
      singStage('milestone', 'Meilenstein', sing(WHITE_KEYS), 8),
    ],
    booklet: {
      intro: [
        'Jetzt drehst du das absolute Hören um: Die App nennt einen Ton, und du singst ihn – ganz ohne Vorgabeton. Erst nach deiner Antwort erklingt der richtige Ton zum Vergleich.',
        'Die Oktave ist egal, sing einfach in deiner bequemen Lage. Nimm Kopfhörer, damit das Mikrofon nur dich hört. Falls du deinen Stimmumfang noch nicht gemessen hast, mach das zuerst im Kurs „Singen“.',
      ],
      examples: sing([0, 4, 7, 9]).map((item) => ({ item })),
      tip: 'Stell dir den Ton erst innerlich vor, bevor du singst. Viele finden das A zuerst, weil es der Stimmton ist, und denken sich von dort weiter.',
      confusion:
        'Wer leicht zu tief ansetzt, landet einen Halbton daneben. Sing den Ton mit klarem Einsatz und halte ihn kurz.',
    },
  },
  {
    slug: 'singen-alle',
    title: 'Töne singen: alle zwölf',
    summary: 'Jeden der zwölf Töne auf Ansage singen.',
    section: 6,
    exercise: 'sing.absolute',
    kind: 'custom',
    newItems: sing(BLACK_KEYS),
    fixed: { register: 'normal', voices: ['piano'] },
    passAt: MASTER_PASS,
    stages: [
      singStage('intro', 'Fis, B und Es', sing([6, 10, 3]), 6),
      singStage('practice', 'Cis und Gis', sing([1, 8, 0, 7]), 6),
      singStage('mix', 'Alle zwölf', sing(PITCH_CLASSES), 8),
      singStage('mix', 'Alle zwölf, noch einmal', sing(PITCH_CLASSES), 8),
      singStage('milestone', 'Meilenstein', sing(PITCH_CLASSES), 10),
    ],
    booklet: {
      intro: [
        'Jetzt kommen die schwarzen Tasten dazu. Damit kannst du jeden Ton der Musik aus dem Gedächtnis anstimmen – zum Beispiel den ersten Ton eines Liedes, bevor die Band einsetzt.',
      ],
      examples: sing([1, 6, 10]).map((item) => ({ item })),
      tip: 'Schwarze Tasten liegen zwischen zwei weißen, die du schon singen kannst. Stell dir den Nachbarn vor und verschieb ihn innerlich um einen Halbton.',
      confusion: 'Cis und D, Gis und A: Hier liegen die meisten Fehler einen Halbton daneben.',
    },
  },
  {
    slug: 'meisterpruefung',
    title: 'Meisterprüfung',
    summary:
      'Alles gemischt: einzelne, kurze und verstimmte Töne, Zweiklänge, Akkorde, Tonarten, Melodien.',
    section: 6,
    exercise: 'pitch.absolute',
    kind: 'review',
    newItems: [],
    pool: [
      ...PITCH_CLASSES.map((pc) => absoluteItem(pc)),
      ...all('short'),
      ...all('detuned'),
      ...all('dyad'),
      ...all('chord'),
      ...all('key'),
      ...all('melody'),
    ],
    fixed: { register: 'wide', voices: ALL_TIMBRES },
    tempoGoalMs: 3500,
    passAt: FINAL_PASS,
    booklet: {
      intro: [
        'Die letzte Einheit des Kurses mischt alles, was du gelernt hast, auf allen Klangfarben und in allen Lagen. Bestanden ist sie erst bei 95 %.',
        'Wer hier besteht, erkennt Töne ohne Vergleich – allein, kurz, unsauber, im Zusammenklang, als Akkord, als Tonart und mitten in einer Melodie. Bleib danach mit dem Tagestraining dran: Absolutes Gehör will gepflegt werden.',
      ],
      examples: [
        { item: absoluteItem(9) },
        { item: absoluteItem(2, 'chord') },
        { item: absoluteItem(7, 'key') },
      ],
      tip: 'Lies vor jeder Antwort kurz die Frage: Mal ist der untere Ton gemeint, mal der Grundton, mal der letzte.',
      confusion:
        'Bei Akkorden und Tonarten liegt man oft eine Quinte daneben. Achte auf den Bass und den Schlussklang.',
    },
  },
);

export const absoluteCourse: CourseDef = {
  id: 'absolute',
  title: 'Absolutes Gehör',
  description:
    'Zusatzkurs: Töne ohne Vergleichston benennen und singen – erst einzeln, dann kurz, verstimmt, im Zweiklang, als Akkord, als Tonart und in Melodien.',
  core: false,
  units: UNITS,
};
