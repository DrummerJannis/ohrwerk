import { BLACK_PCS, keysItem, WHITE_PCS } from '@/exercises/theory/keys';
import { theoryRhythmItem } from '@/exercises/theory/rhythm';
import { naturalsIn, staffItem } from '@/exercises/theory/staff';
import type { CourseDef, UnitDef } from '@/learning/courses/types';
import { THEORY_MASTERY_UNITS } from './theory-mastery';
import { THEORY_NOTATION_UNITS } from './theory-notation';

/**
 * Kurs „Musiklehre“ (KURSE.md, 3.4). Phase 4: die Einheiten an der Klaviatur (1–3 und 7);
 * Phase 7: Notenwerte, Takt, Violin- und Bassschlüssel, Hilfslinien (4–6, 8, 9); Phase 8: Intervalle,
 * Tonarten, Akkorde, Funktionen und Tonleitern im Notenbild (10–22, `theory-notation.ts`).
 */
const find = (pcs: readonly number[]) => pcs.map((pc) => keysItem('find', pc));
const name = (pcs: readonly number[]) => pcs.map((pc) => keysItem('name', pc));
const ALL_PCS = [...Array(12).keys()];
const FIXED = { register: 'normal', voices: ['piano'] } as const;

const value = (codes: readonly string[]) => codes.map((c) => theoryRhythmItem('value', c));
const rest = (codes: readonly string[]) => codes.map((c) => theoryRhythmItem('rest', c));
const ratio = (pairs: readonly string[]) => pairs.map((p) => theoryRhythmItem('ratio', p));
const meter = (ids: readonly string[]) => ids.map((m) => theoryRhythmItem('meter', m));
const missing = (codes: readonly string[]) => codes.map((c) => theoryRhythmItem('missing', c));
const treble = (pitches: readonly number[]) => pitches.map((m) => staffItem('name', 'treble', m));
const bass = (pitches: readonly number[]) => pitches.map((m) => staffItem('name', 'bass', m));
const octT = (pitches: readonly number[]) => pitches.map((m) => staffItem('octave', 'treble', m));
const octB = (pitches: readonly number[]) => pitches.map((m) => staffItem('octave', 'bass', m));

const VALUES_ALL = value(['w', 'h', 'q', '8', '16', 'h.', 'q.', '8.']);
const RESTS_ALL = rest(['w', 'h', 'q', '8', '16']);
const RATIOS_ALL = ratio([
  'w:h',
  'h:q',
  'q:8',
  '8:16',
  'w:q',
  'h:8',
  'q:16',
  'w:8',
  'h.:q',
  'q.:8',
  '8.:16',
]);
const METERS_ALL = meter(['2/4', '3/4', '4/4', '6/8']);
const MISSING_ALL = missing(['h', 'q', '8', 'q.', '16']);
const TREBLE_ALL = treble(naturalsIn(60, 79));
const BASS_ALL = bass(naturalsIn(43, 60));
const OCT_TREBLE = octT(naturalsIn(55, 84));
const OCT_BASS = octB(naturalsIn(36, 64));

const NOTE_VALUES: UnitDef = {
  slug: 'notenwerte',
  title: 'Notenwerte und Pausen',
  summary: 'Ganze bis Sechzehntel, Pausen und der Punkt hinter der Note.',
  section: 2,
  exercise: 'theory.rhythm',
  kind: 'custom',
  newItems: [...VALUES_ALL, ...RESTS_ALL, ...RATIOS_ALL],
  fixed: FIXED,
  stages: [
    { kind: 'intro', title: 'Ganze, Halbe, Viertel', items: value(['w', 'h', 'q']), questions: 8 },
    {
      kind: 'practice',
      title: 'Achtel und Sechzehntel',
      items: value(['w', 'h', 'q', '8', '16']),
      questions: 10,
    },
    {
      kind: 'practice',
      title: 'Wie viele passen hinein?',
      items: ratio(['w:h', 'h:q', 'q:8', '8:16', 'w:q', 'h:8', 'q:16', 'w:8']),
      questions: 10,
    },
    {
      kind: 'practice',
      title: 'Der Punkt',
      items: [...value(['h.', 'q.', '8.']), ...ratio(['h.:q', 'q.:8', '8.:16'])],
      answerItems: VALUES_ALL,
      questions: 10,
    },
    { kind: 'practice', title: 'Pausen', items: RESTS_ALL, questions: 10 },
    {
      kind: 'mix',
      title: 'Alles gemischt',
      items: [...VALUES_ALL, ...RESTS_ALL, ...RATIOS_ALL],
      questions: 12,
    },
    {
      kind: 'milestone',
      title: 'Meilenstein',
      items: [...VALUES_ALL, ...RESTS_ALL, ...RATIOS_ALL],
      questions: 14,
    },
  ],
  booklet: {
    intro: [
      'Ein Notenwert sagt, wie lange ein Ton klingt. Die Ganze dauert vier Viertel, die Halbe zwei, die Viertel eine. Achtel und Sechzehntel teilen weiter: zwei Achtel sind eine Viertel, zwei Sechzehntel sind eine Achtel.',
      'Erkennen kannst du sie am Aussehen: Die Ganze ist ein leerer Kopf ohne Hals, die Halbe hat einen Hals, die Viertel ist gefüllt. Achtel haben ein Fähnchen, Sechzehntel zwei. Mehrere Achtel oder Sechzehntel werden mit Balken verbunden.',
      'Ein Punkt hinter der Note verlängert sie um die Hälfte: Die punktierte Viertel dauert drei Achtel, die punktierte Halbe drei Viertel. Zu jedem Notenwert gibt es eine Pause gleicher Länge.',
    ],
    examples: [
      { item: theoryRhythmItem('value', 'h'), note: 'Halbe: zwei Schläge' },
      { item: theoryRhythmItem('ratio', 'q:8'), note: 'Eine Viertel, dann zwei Achtel' },
      { item: theoryRhythmItem('value', 'q.'), note: 'Punktierte Viertel: drei Achtel lang' },
      { item: theoryRhythmItem('rest', 'q'), note: 'Viertelpause: ein Schlag Stille' },
    ],
    tip: 'Jede Stufe halbiert: Ganze → 2 Halbe → 4 Viertel → 8 Achtel → 16 Sechzehntel. Der Punkt legt die Hälfte drauf.',
    confusion:
      'Ganze und halbe Pause sehen fast gleich aus. Die ganze Pause hängt unter der Linie (schwer, sie fällt herunter), die halbe Pause sitzt auf der Linie.',
  },
};

const METERS_UNIT: UnitDef = {
  slug: 'taktarten',
  title: 'Takt und Taktarten',
  summary: '2/4, 3/4, 4/4 und 6/8: Was im Takt steht und was fehlt.',
  section: 2,
  exercise: 'theory.rhythm',
  kind: 'custom',
  newItems: [...METERS_ALL, ...MISSING_ALL],
  fixed: FIXED,
  requires: [{ course: 'theory', unit: 'notenwerte' }],
  stages: [
    {
      kind: 'intro',
      title: 'Zwei, drei oder vier Viertel',
      items: meter(['2/4', '3/4', '4/4']),
      questions: 8,
    },
    {
      kind: 'practice',
      title: '6/8: zweimal drei Achtel',
      items: meter(['3/4', '6/8']),
      answerItems: METERS_ALL,
      questions: 10,
    },
    {
      kind: 'practice',
      title: 'Was fehlt im Takt?',
      items: missing(['h', 'q', '8']),
      questions: 10,
    },
    { kind: 'practice', title: 'Punktiert und Sechzehntel', items: MISSING_ALL, questions: 10 },
    { kind: 'mix', title: 'Alles gemischt', items: [...METERS_ALL, ...MISSING_ALL], questions: 12 },
    {
      kind: 'milestone',
      title: 'Meilenstein',
      items: [...METERS_ALL, ...MISSING_ALL],
      questions: 14,
    },
  ],
  booklet: {
    intro: [
      'Musik ist in Takte eingeteilt, getrennt durch Taktstriche. Die Taktangabe vorn sagt, was in einen Takt passt: oben die Anzahl, unten der Notenwert. 3/4 heißt: drei Viertel pro Takt.',
      'Bei 6/8 passen sechs Achtel in den Takt, aber gezählt wird in zwei Gruppen zu je drei Achteln. Deshalb sind die Achtel in Dreiergruppen verbunden. Im 3/4-Takt sind es drei Gruppen zu je zwei Achteln. Beide Takte sind gleich lang, fühlen sich aber ganz anders an.',
    ],
    examples: [
      { item: theoryRhythmItem('meter', '3/4'), note: '3/4: eins, zwei, drei' },
      { item: theoryRhythmItem('meter', '6/8'), note: '6/8: eins-zwei-drei, vier-fünf-sechs' },
      { item: theoryRhythmItem('missing', 'q'), note: 'Am Ende fehlt eine Viertel' },
    ],
    tip: 'Zähl die Viertel im Takt zusammen, Achtel als halbe Viertel. Was zur Taktangabe fehlt, ist die Lösung.',
    confusion:
      '3/4 und 6/8 haben gleich viele Achtel. Achte auf die Balken: Zweiergruppen gehören zu 3/4, Dreiergruppen zu 6/8.',
  },
};

const TREBLE_UNIT: UnitDef = {
  slug: 'violinschluessel',
  title: 'Violinschlüssel',
  summary: 'Noten von c¹ bis g² im Violinschlüssel lesen.',
  section: 2,
  exercise: 'theory.staff',
  kind: 'custom',
  newItems: TREBLE_ALL,
  fixed: FIXED,
  stages: [
    { kind: 'intro', title: 'c¹ bis g¹', items: treble([60, 62, 64, 65, 67]), questions: 8 },
    {
      kind: 'practice',
      title: 'a¹ bis g²',
      items: treble([69, 71, 72, 74, 76, 77, 79]),
      questions: 10,
    },
    {
      kind: 'practice',
      title: 'Die fünf Linien',
      items: treble([64, 67, 71, 74, 77]),
      questions: 10,
    },
    { kind: 'mix', title: 'Alles gemischt', items: TREBLE_ALL, questions: 12 },
    { kind: 'tempo', title: 'Tempo', items: TREBLE_ALL, questions: 12 },
    { kind: 'milestone', title: 'Meilenstein', items: TREBLE_ALL, questions: 14 },
  ],
  booklet: {
    intro: [
      'Der Violinschlüssel legt fest, wo das g¹ liegt: Er windet sich um die zweite Linie von unten. Von dort aus geht es Linie, Zwischenraum, Linie … jeweils einen Stammton weiter.',
      'Das c¹ (eingestrichenes c) steht auf einer kleinen Hilfslinie unter dem System. Auf den fünf Linien liegen von unten e¹, g¹, h¹, d² und f², in den Zwischenräumen f¹, a¹, c² und e².',
    ],
    examples: [
      { item: staffItem('name', 'treble', 60), note: 'c¹ auf der Hilfslinie' },
      { item: staffItem('name', 'treble', 67), note: 'g¹: dort beginnt der Schlüssel' },
      { item: staffItem('name', 'treble', 72), note: 'c² im dritten Zwischenraum' },
    ],
    tip: 'Zwischenräume von unten: F – A – C – E. Linien von unten: E – G – H – D – F („Eine Gute Hupe Dröhnt Fürchterlich“).',
    confusion:
      'Nachbarn verwechselt man am leichtesten: Liegt die Note auf der Linie oder im Zwischenraum darüber? Zähl vom g¹ (zweite Linie) aus.',
  },
};

const BASS_UNIT: UnitDef = {
  slug: 'bassschluessel',
  title: 'Bassschlüssel',
  summary: 'Noten von G bis c¹ im Bassschlüssel lesen.',
  section: 2,
  exercise: 'theory.staff',
  kind: 'custom',
  newItems: BASS_ALL,
  fixed: FIXED,
  requires: [{ course: 'theory', unit: 'violinschluessel' }],
  stages: [
    { kind: 'intro', title: 'c bis g', items: bass([48, 50, 52, 53, 55]), questions: 8 },
    {
      kind: 'practice',
      title: 'G bis H und a bis c¹',
      items: bass([43, 45, 47, 57, 59, 60]),
      questions: 10,
    },
    {
      kind: 'practice',
      title: 'Die fünf Linien',
      items: bass([43, 47, 50, 53, 57]),
      questions: 10,
    },
    { kind: 'mix', title: 'Alles gemischt', items: BASS_ALL, questions: 12 },
    { kind: 'tempo', title: 'Tempo', items: BASS_ALL, questions: 12 },
    { kind: 'milestone', title: 'Meilenstein', items: BASS_ALL, questions: 14 },
  ],
  booklet: {
    intro: [
      'Der Bassschlüssel (F-Schlüssel) zeigt mit seinen zwei Punkten auf die vierte Linie von unten: Dort liegt das kleine f. Alles andere zählst du von dort aus.',
      'Auf den Linien liegen von unten G, H, d, f und a, in den Zwischenräumen A, c, e und g. Das c¹ steht auf einer Hilfslinie über dem System, genau dort, wo im Violinschlüssel die Hilfslinie unten liegt.',
    ],
    examples: [
      { item: staffItem('name', 'bass', 53), note: 'f: zwischen den beiden Punkten' },
      { item: staffItem('name', 'bass', 48), note: 'c im zweiten Zwischenraum' },
      { item: staffItem('name', 'bass', 60), note: 'c¹ auf der Hilfslinie oben' },
    ],
    tip: 'Linien von unten: G – H – D – F – A („Geh Hin Du Faules Aas“). Zwischenräume: A – C – E – G („Alle Cowboys Essen Gern“).',
    confusion:
      'Im Bassschlüssel liegt alles eine Terz anders als im Violinschlüssel: Was dort ein e¹ wäre, ist hier ein G. Lies nicht mit den Augen des Violinschlüssels.',
  },
};

const OCTAVES_UNIT: UnitDef = {
  slug: 'hilfslinien-oktaven',
  title: 'Hilfslinien und Oktaven',
  summary: 'Große bis zweigestrichene Oktave: Töne genau benennen, auch auf Hilfslinien.',
  section: 3,
  exercise: 'theory.staff',
  kind: 'custom',
  newItems: [...OCT_TREBLE, ...OCT_BASS],
  fixed: FIXED,
  requires: [{ course: 'theory', unit: 'bassschluessel' }],
  stages: [
    {
      kind: 'intro',
      title: 'Alle C',
      items: [...octT([60, 72, 84]), ...octB([36, 48, 60])],
      questions: 8,
    },
    {
      kind: 'practice',
      title: 'Hilfslinien oben',
      items: octT([77, 79, 81, 83, 84]),
      questions: 10,
    },
    {
      kind: 'practice',
      title: 'Hilfslinien unten',
      items: [...octT([55, 57, 59, 60]), ...octB([36, 38, 40, 41])],
      questions: 10,
    },
    {
      kind: 'practice',
      title: 'Bassschlüssel mit Oktave',
      items: octB([43, 45, 47, 48, 52, 55, 57, 62, 64]),
      questions: 10,
    },
    { kind: 'mix', title: 'Alles gemischt', items: [...OCT_TREBLE, ...OCT_BASS], questions: 12 },
    { kind: 'milestone', title: 'Meilenstein', items: [...OCT_TREBLE, ...OCT_BASS], questions: 14 },
  ],
  booklet: {
    intro: [
      'Jeder Ton kommt in vielen Oktaven vor. Im Deutschen heißen sie: große Oktave (C bis H), kleine Oktave (c bis h), eingestrichene (c¹ bis h¹), zweigestrichene (c² bis h²) und so weiter. Das c¹ ist das mittlere C des Klaviers, wissenschaftlich C4.',
      'Über und unter dem System geht es mit Hilfslinien weiter. Zwei Hilfslinien über dem Violinschlüssel liegt das c³, zwei unter dem Bassschlüssel das große C. In den Einstellungen kannst du zwischen deutscher (c¹) und wissenschaftlicher Schreibweise (C4) wechseln.',
    ],
    examples: [
      { item: staffItem('octave', 'treble', 60), note: 'c¹ = C4, das mittlere C' },
      { item: staffItem('octave', 'treble', 84), note: 'c³: zwei Hilfslinien oben' },
      { item: staffItem('octave', 'bass', 36), note: 'großes C: zwei Hilfslinien unten' },
    ],
    tip: 'Merk dir die C als Ankerpunkte: großes C, kleines c, c¹, c², c³. Jeder Ton zwischen zwei C gehört zur Oktave des unteren C.',
    confusion:
      'Das h¹ liegt in der eingestrichenen Oktave, das c² direkt darüber schon in der zweigestrichenen. Die neue Oktave beginnt immer beim C.',
  },
};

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
        'Zwischen E und F und zwischen H und C liegt keine schwarze Taste. Dort führen Kreuz und b auf die weiße Nachbartaste: Eis ist F, His ist C, Fes ist E und Ces ist H. Solche Namen kommen in Tonarten mit vielen Vorzeichen vor, etwa His in cis-Moll.',
      ],
      examples: [
        { item: keysItem('find', 1), note: 'Cis = Des' },
        { item: keysItem('find', 6), note: 'Fis = Ges' },
        { item: keysItem('find', 10), note: 'Ais = B' },
      ],
      tip: 'Kreuz: die Taste rechts daneben. b: die Taste links daneben. Meist ist das eine schwarze Taste, bei E, F, H und C die weiße.',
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
  NOTE_VALUES,
  METERS_UNIT,
  TREBLE_UNIT,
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
  BASS_UNIT,
  OCTAVES_UNIT,
  ...THEORY_NOTATION_UNITS,
  ...THEORY_MASTERY_UNITS,
];

export const theoryCourse: CourseDef = {
  id: 'theory',
  title: 'Musiklehre',
  description:
    'Das Wissen hinter dem Hören: Tasten, Notenwerte, Takt, Noten lesen, Intervalle, alle 30 Tonarten, Akkorde und Funktionen bis zur Jazz-Harmonik. Jede Frage hat ein Hörbeispiel.',
  core: true,
  units: UNITS,
};
