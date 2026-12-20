import { compItem } from '@/exercises/eng/compression';
import { distItem, fxItem } from '@/exercises/eng/distortion';
import { eqItem } from '@/exercises/eng/eq';
import { levelItem } from '@/exercises/eng/level';
import { panItem } from '@/exercises/eng/pan';
import { reverbItem } from '@/exercises/eng/reverb';
import type { CourseDef, UnitDef } from '@/learning/courses/types';
import { OCTAVE_BANDS, THIRD_BANDS } from '@/audio/effects';
import { FINAL_PASS, MASTER_PASS } from './mastery';

const octUp = (hz: number) => eqItem('oct', hz, 'up');
const octDown = (hz: number) => eqItem('oct', hz, 'down');
const thirdUp = (hz: number) => eqItem('third', hz, 'up');
const thirdDown = (hz: number) => eqItem('third', hz, 'down');

/** Erst drei weit auseinanderliegende Anker, dann die Bänder dazwischen, zuletzt die Ränder. */
const OCTAVE_GROUPS: readonly (readonly number[])[] = [
  [125, 1000, 8000],
  [250, 500],
  [2000, 4000],
  [63, 16000],
];

/** Terzbänder nach Bereichen: tief, tiefe Mitten, Mitten, hohe Mitten, Höhen. */
const THIRD_GROUPS: readonly (readonly number[])[] = [
  THIRD_BANDS.slice(0, 5),
  THIRD_BANDS.slice(5, 10),
  THIRD_BANDS.slice(10, 15),
  THIRD_BANDS.slice(15, 20),
  THIRD_BANDS.slice(20),
];

const HEADPHONES =
  'Übe mit Kopfhörern oder guten Lautsprechern. Handy- und Laptop-Lautsprecher geben die tiefen Bänder kaum wieder.';

/**
 * Zusatzkurs „Tontechnisches Hören“ (KURSE.md, 3.14): Pegel, Panorama, EQ, Hall, Kompression
 * und Verzerrung im A/B-Vergleich. Wichtig für alle, die selbst aufnehmen oder mischen.
 */
const UNITS: UnitDef[] = [
  {
    slug: 'pegel-grob',
    title: 'Lauter oder leiser?',
    summary: 'Pegelunterschiede von 6 bis 3 dB im A/B-Vergleich.',
    section: 2,
    exercise: 'eng.level',
    kind: 'standard',
    newItems: [levelItem(6), levelItem(4), levelItem(3)],
    booklet: {
      intro: [
        'Willkommen im Tonstudio! In diesem Kurs hörst du immer zwei Fassungen desselben Klangs: A und B. Zuerst wechseln sie sich ab (A, B, A, B), danach schaltest du mit den Knöpfen A und B selbst um, so oft du willst. Das Umschalten ist nahtlos, du hörst also nur den Unterschied.',
        'Los geht es mit der Lautstärke. Pegel misst man in Dezibel (dB). 6 dB mehr heißt doppelte Spannung, das hört jeder. 3 dB sind schon feiner: etwa der Unterschied, ob ein Instrument im Mix „ein bisschen“ lauter ist.',
        HEADPHONES,
      ],
      examples: [
        { item: levelItem(6), note: 'B ist 6 dB lauter' },
        { item: levelItem(3), note: 'B ist 3 dB lauter' },
      ],
      tip: 'Schalte schnell hin und her. Kleine Pegelunterschiede hört man im direkten Wechsel viel besser als mit Pause dazwischen.',
      confusion:
        'Lautere Fassungen klingen oft „besser“ oder „voller“. Lass dich davon nicht täuschen: Gefragt ist nur, welche lauter ist.',
    },
  },
  {
    slug: 'panorama',
    title: 'Links, Mitte, rechts',
    summary: 'Hören, wo ein Klang im Stereobild steht.',
    section: 2,
    exercise: 'eng.pan',
    kind: 'standard',
    newItems: [panItem('l'), panItem('c'), panItem('r'), panItem('hl'), panItem('hr')],
    introGroups: [
      [panItem('l'), panItem('c'), panItem('r')],
      [panItem('hl'), panItem('hr')],
    ],
    booklet: {
      intro: [
        'Mit dem Panoramaregler stellst du ein, wo ein Klang zwischen den Lautsprechern steht. A steht immer in der Mitte, B irgendwo zwischen ganz links und ganz rechts.',
        'Zuerst unterscheidest du links, Mitte und rechts. Danach kommen die Zwischenstellungen halb links und halb rechts dazu.',
        'Für diese Einheit brauchst du Kopfhörer oder zwei Lautsprecher. Mit einem einzelnen Handy-Lautsprecher gibt es kein Links und Rechts.',
      ],
      examples: [
        { item: panItem('l'), note: 'B wandert nach links' },
        { item: panItem('c'), note: 'A und B klingen gleich' },
        { item: panItem('hr'), note: 'B steht halb rechts' },
      ],
      tip: 'Achte beim Umschalten darauf, in welche Richtung der Klang „springt“ und wie weit. Ein kleiner Sprung ist halb, ein großer ganz.',
      confusion:
        'Halb und ganz verwechselt man leicht. Ganz außen klingt der Klang fast nur noch auf einem Ohr.',
    },
  },
  {
    slug: 'pegel-fein',
    title: 'Feine Pegel',
    summary: 'Nur noch 2 oder 1 dB Unterschied.',
    section: 3,
    exercise: 'eng.level',
    kind: 'standard',
    newItems: [levelItem(2), levelItem(1)],
    related: [levelItem(3)],
    booklet: {
      intro: [
        'Jetzt wird es fein: 2 dB und sogar 1 dB. 1 dB gilt als die kleinste Pegeländerung, die man gerade noch sicher hört. Genau das brauchst du beim Mischen, wenn ein Gesang „einen Tick“ lauter soll.',
        'Die Quelle wechselt zwischen rosa Rauschen und einem kleinen Band-Loop. Am Rauschen hört man Pegel leichter, im Loop ist es näher an echter Musik.',
      ],
      examples: [
        { item: levelItem(2), note: 'B ist 2 dB lauter' },
        { item: levelItem(1), note: 'B ist 1 dB lauter' },
      ],
      tip: 'Konzentriere dich auf einen Teil des Klangs, zum Beispiel die Hi-Hat oder den Bass, und vergleiche nur diesen.',
      confusion:
        'Bei 1 dB glaubt man oft, gar keinen Unterschied zu hören. Hör öfter hin und rate mit deinem ersten Eindruck: Er stimmt öfter, als man denkt.',
    },
  },
  {
    slug: 'eq-oktaven-rauschen',
    title: 'EQ: Oktavbänder (Rauschen)',
    summary: 'Ein angehobenes Oktavband in rosa Rauschen erkennen.',
    section: 3,
    exercise: 'eng.eq',
    kind: 'standard',
    newItems: OCTAVE_BANDS.map(octUp),
    introGroups: OCTAVE_GROUPS.map((group) => group.map(octUp)),
    params: { source: 'noise' },
    booklet: {
      intro: [
        'Ein Equalizer (EQ) hebt Frequenzbereiche an oder senkt sie ab. Auf B ist genau ein Oktavband um 10 dB angehoben. Welches? Die Bänder reichen von 63 Hz (tiefer Bass) bis 16 kHz (feinste Höhen).',
        'Die Quelle ist rosa Rauschen: ein gleichmäßiges „Schhh“, in dem jede Oktave gleich viel Energie hat. Daran hört man die Klangfarbe jedes Bands besonders klar. Beide Seiten sind gleich laut, damit nur die Klangfarbe zählt.',
        'Du lernst zuerst drei Anker (125 Hz, 1 kHz, 8 kHz), dann die Bänder dazwischen und zuletzt die äußersten. ' +
          HEADPHONES,
      ],
      examples: [
        { item: octUp(125), note: 'Wummern, Bauch' },
        { item: octUp(1000), note: 'nasal, wie ein Telefon' },
        { item: octUp(8000), note: 'Zischen, Luft' },
      ],
      tip: 'Gib jedem Band ein Wort: 63 Hz Grollen, 125 Hz Wummern, 250 Hz Mulm, 500 Hz Pappe, 1 kHz Nase, 2 kHz Blech, 4 kHz Härte, 8 kHz Zischen, 16 kHz Luft. Sag das Wort leise mit, wenn du es hörst.',
      confusion:
        'Nachbarbänder (etwa 2 und 4 kHz) liegen nur eine Oktave auseinander und werden am häufigsten verwechselt. Frag dich: Klingt es eher hart und blechern oder eher zischend?',
    },
  },
  {
    slug: 'eq-oktaven-musik',
    title: 'EQ: Oktavbänder (Musik)',
    summary: 'Dieselben Bänder in einem Band-Loop wiederfinden.',
    section: 3,
    exercise: 'eng.eq',
    kind: 'review',
    newItems: [],
    pool: OCTAVE_BANDS.map(octUp),
    params: { source: 'loop' },
    booklet: {
      intro: [
        'Jetzt hörst du die Bänder in echter Musik: Schlagzeug, Bass und E-Piano. Das ist schwerer, weil die Musik selbst nicht in jedem Band gleich viel Energie hat.',
        'Jeder Loop ist neu: andere Tonart, anderes Tempo, andere Akkorde. So lernst du die Bänder, nicht einen bestimmten Loop.',
      ],
      examples: [
        { item: octUp(63), note: 'die Bassdrum drückt' },
        { item: octUp(2000), note: 'das Piano wird blechern' },
        { item: octUp(16000), note: 'die Hi-Hat glänzt' },
      ],
      tip: 'Frag dich, welches Instrument sich verändert: Bassdrum und Bass (63–250 Hz), Piano und Snare (250 Hz–4 kHz), Hi-Hat (4–16 kHz). Das grenzt das Band schnell ein.',
      confusion:
        'Im Loop klingen 250 und 500 Hz ähnlich „mulmig“. Hör auf den Bass: Wird er dicker, ist es eher 250 Hz. Wird das Piano dumpf und pappig, eher 500 Hz.',
    },
  },
  {
    slug: 'eq-absenkungen',
    title: 'EQ: Absenkungen',
    summary: 'Ein abgesenktes Band erkennen: Was fehlt?',
    section: 4,
    exercise: 'eng.eq',
    kind: 'standard',
    newItems: OCTAVE_BANDS.map(octDown),
    introGroups: OCTAVE_GROUPS.map((group) => group.map(octDown)),
    related: [],
    params: { source: 'mixed' },
    booklet: {
      intro: [
        'Beim Mischen senkt man öfter ab als man anhebt. Absenkungen zu hören ist aber schwerer: Etwas fehlt, und das Ohr gewöhnt sich schnell daran. Auf B ist jetzt ein Oktavband um 12 dB abgesenkt.',
        'Die Quelle wechselt zwischen Rauschen und Loop. Die Reihenfolge der Bänder ist dieselbe wie bei den Anhebungen.',
      ],
      examples: [
        { item: octDown(125), note: 'B wird dünn' },
        { item: octDown(1000), note: 'B klingt hohl' },
        { item: octDown(8000), note: 'B wird dumpf' },
      ],
      tip: 'Hör zuerst A und merk dir, wie es klingt. Dann frag bei B: Wo ist ein Loch? Oft hilft es, an die Anhebung zu denken: Ein Loch bei 1 kHz klingt wie das Gegenteil von „Telefon“.',
      confusion:
        'Fehlt ein tiefes Band, wirkt B oft leiser, obwohl beide gleich laut sind. Achte auf die Klangfarbe, nicht auf die Lautstärke.',
    },
  },
  {
    slug: 'hall',
    title: 'Hall',
    summary: 'Hall erkennen: ob, wie viel und wie lang.',
    section: 4,
    exercise: 'eng.reverb',
    kind: 'standard',
    newItems: [reverbItem('which'), reverbItem('amount'), reverbItem('length')],
    booklet: {
      intro: [
        'Hall ist der Raum, in dem ein Klang steht: kurze, kräftige Akkorde, danach klingt der Raum nach. Drei Fragen: Liegt auf A oder B Hall? Wo ist mehr Hall? Wo klingt er länger nach?',
        'Die Quelle ist ein luftiger Loop mit kurzen Akkorden und Pausen. In den Pausen hörst du die Hallfahne am besten. Beide Seiten sind gleich laut.',
      ],
      examples: [
        { item: reverbItem('which'), note: 'B mit Hall, A trocken' },
        { item: reverbItem('amount'), note: 'B mit viel Hall' },
        { item: reverbItem('length'), note: 'B mit langem Hall' },
      ],
      tip: 'Hör in die Pausen nach den Akkorden. Trocken ist es dort sofort still. Viel Hall heißt: Der Raum ist laut im Verhältnis zum Klang. Langer Hall heißt: Er klingt lange aus, auch wenn er leise ist.',
      confusion:
        'Viel und lang werden oft verwechselt. Viel Hall macht den Klang weiter weg, langer Hall macht den Raum größer.',
    },
  },
  {
    slug: 'kompression',
    title: 'Kompression',
    summary: 'Komprimiert oder nicht? Bei gleicher Lautheit.',
    section: 4,
    exercise: 'eng.compression',
    kind: 'standard',
    newItems: [compItem('strong'), compItem('medium'), compItem('light')],
    introGroups: [[compItem('strong')], [compItem('medium'), compItem('light')]],
    booklet: {
      intro: [
        'Ein Kompressor macht laute Stellen leiser und verringert so den Unterschied zwischen laut und leise. Das Ergebnis klingt dichter, gleichmäßiger, manchmal auch „gequetscht“.',
        'Eine Seite ist komprimiert. Weil beide gleich laut sind, verrät die Lautstärke nichts. Du musst auf die Dynamik hören: Wie knallen Bassdrum und Snare?',
        'Erst kommt starke Kompression, dann mittlere und leichte.',
      ],
      examples: [
        { item: compItem('strong'), note: 'B stark komprimiert' },
        { item: compItem('medium'), note: 'B mittel komprimiert' },
        { item: compItem('light'), note: 'B leicht komprimiert' },
      ],
      tip: 'Hör auf die Anschläge. Ohne Kompression springt die Snare aus dem Mix. Mit Kompression ist sie stumpfer, dafür werden das Ausklingen und die Hi-Hat dazwischen lauter.',
      confusion:
        'Leichte Kompression ist schwer zu hören. Achte auf die Lücken zwischen den Schlägen: Komprimiert füllen sie sich etwas.',
    },
  },
  {
    slug: 'terzbaender',
    title: 'Terzbänder',
    summary: 'Feinere EQ-Bänder: drei pro Oktave.',
    section: 5,
    exercise: 'eng.eq',
    kind: 'standard',
    newItems: THIRD_BANDS.map(thirdUp),
    introGroups: THIRD_GROUPS.map((group) => group.map(thirdUp)),
    related: [],
    params: { source: 'noise' },
    milestoneReplays: 2,
    booklet: {
      intro: [
        'Ein Terzband ist ein Drittel einer Oktave breit. Damit gibt es 25 Bänder von 63 Hz bis 16 kHz. Auf B ist eines um 12 dB angehoben. So genau stellen Profis einen EQ ein.',
        'Du lernst die Bänder bereichsweise kennen: tief, tiefe Mitten, Mitten, hohe Mitten, Höhen. Später stehen jeweils sechs benachbarte Bänder zur Auswahl, irgendwo im ganzen Spektrum.',
      ],
      examples: [
        { item: thirdUp(800), note: 'knapp unter 1 kHz' },
        { item: thirdUp(1000) },
        { item: thirdUp(1250), note: 'knapp über 1 kHz' },
      ],
      tip: 'Such zuerst die Oktave mit deinen Wörtern aus den Oktavbändern. Dann frag: liegt es genau darauf, etwas tiefer oder etwas höher?',
      confusion:
        'Benachbarte Terzbänder liegen nur vier Halbtöne auseinander, wie eine große Terz. Sing den Ton des Bands nach: Das hilft beim Vergleichen.',
    },
  },
  {
    slug: 'verzerrung-und-mix',
    title: 'Verzerrung und Mix',
    summary: 'Verzerrung hören, dann jeden Effekt am Klang erkennen.',
    section: 5,
    exercise: 'eng.distortion',
    kind: 'standard',
    newItems: [
      distItem('strong'),
      distItem('medium'),
      distItem('light'),
      fxItem('level'),
      fxItem('pan'),
      fxItem('eq'),
      fxItem('reverb'),
      fxItem('compression'),
      fxItem('distortion'),
    ],
    introGroups: [
      [distItem('strong'), distItem('medium'), distItem('light')],
      [fxItem('level'), fxItem('pan'), fxItem('eq')],
      [fxItem('reverb'), fxItem('compression'), fxItem('distortion')],
    ],
    milestoneReplays: 2,
    booklet: {
      intro: [
        'Verzerrung (Sättigung) entsteht, wenn ein Signal übersteuert. Sie macht den Klang rauer und obertonreicher. Erst hörst du, welche Seite verzerrt ist.',
        'Dann kommt das Finale: B hat genau einen Effekt aus diesem Kurs (Pegel, Panorama, EQ, Hall, Kompression oder Verzerrung). Welcher ist es? So hörst du später auch in fremden Mischungen, was gemacht wurde.',
      ],
      examples: [
        { item: distItem('strong'), note: 'B stark verzerrt' },
        { item: distItem('light'), note: 'B leicht verzerrt' },
        { item: fxItem('reverb'), note: 'Hall auf B' },
        { item: fxItem('compression'), note: 'Kompression auf B' },
      ],
      tip: 'Geh die Effekte der Reihe nach durch: Ändert sich die Lautstärke? Der Ort? Die Klangfarbe? Der Raum? Die Dynamik? Oder wird es rau?',
      confusion:
        'Kompression und Verzerrung machen beide dichter. Verzerrung fügt aber neue, raue Obertöne hinzu, Kompression nur ein gleichmäßigeres Laut und Leise.',
    },
  },

  // ── Abschnitt 6: Meisterschaft ─────────────────────────────────────────────
  {
    slug: 'terzbaender-musik',
    title: 'Terzbänder in Musik',
    summary: 'Angehobene Terzbänder in einer laufenden Mischung finden.',
    section: 6,
    exercise: 'eng.eq',
    kind: 'review',
    newItems: [],
    pool: THIRD_BANDS.map(thirdUp),
    params: { source: 'loop' },
    passAt: MASTER_PASS,
    milestoneReplays: 2,
    booklet: {
      intro: [
        'Die Terzbänder kennst du vom Rauschen. Jetzt sind sie in Musik versteckt: Schlagzeug, Bass und Akkorde, eines der 25 Bänder auf B angehoben.',
        'In Musik ist nicht jedes Band gleich gut zu hören. Ein Band, in dem gerade kein Instrument spielt, verändert wenig. Hör dorthin, wo Energie ist.',
      ],
      examples: [{ item: thirdUp(250) }, { item: thirdUp(3150) }],
      tip: 'Ordne zuerst grob zu: Bassdrum und Bass (bis 160 Hz), Wärme und Mulm (200–500 Hz), Präsenz (2–5 kHz), Glanz (ab 6,3 kHz). Dann entscheide zwischen den Nachbarn.',
      confusion:
        'Ein angehobenes Band um 2,5 kHz klingt in Musik schnell „näher“, nicht heller. Diese Präsenz-Wirkung ist typisch für die hohen Mitten.',
    },
  },
  {
    slug: 'terz-absenkungen',
    title: 'Terzband-Absenkungen',
    summary: 'Ein abgesenktes Terzband finden – die feinste EQ-Aufgabe.',
    section: 6,
    exercise: 'eng.eq',
    kind: 'standard',
    newItems: THIRD_BANDS.map(thirdDown),
    introGroups: THIRD_GROUPS.map((group) => group.map(thirdDown)),
    related: [],
    params: { source: 'mixed' },
    passAt: MASTER_PASS,
    milestoneReplays: 2,
    booklet: {
      intro: [
        'Jetzt fehlt etwas: Auf B ist ein Terzband abgesenkt. Absenkungen hört man schwerer als Anhebungen, schmale Bänder schwerer als breite. Das hier ist die schwerste EQ-Aufgabe des Kurses.',
        'Genau das braucht man beim Mischen: Problemfrequenzen finden, die man herausnehmen will. Du lernst die Bänder wieder bereichsweise kennen, auf Rauschen und auf Musik.',
      ],
      examples: [{ item: thirdDown(400) }, { item: thirdDown(4000) }],
      tip: 'Hör nicht, was dazukommt, sondern was fehlt: Wo wird der Klang hohl, dünn oder matt? Die Lücke liegt in diesem Bereich.',
      confusion:
        'Eine Absenkung um 400 Hz klingt oft „besser“, klarer. Das ist kein Fehler: Viele Mischungen haben dort zu viel. Die Frage ist nur, welches Band es war.',
    },
  },
  {
    slug: 'eq-kleiner-hub',
    title: 'Kleine EQ-Änderungen',
    summary: 'Oktavbänder mit nur 6 dB Hub in Musik finden, angehoben und abgesenkt.',
    section: 6,
    exercise: 'eng.eq',
    kind: 'review',
    newItems: [],
    pool: [...OCTAVE_BANDS.map(octUp), ...OCTAVE_BANDS.map(octDown)],
    params: { source: 'loop', gainDb: 6 },
    passAt: MASTER_PASS,
    milestoneReplays: 2,
    booklet: {
      intro: [
        'Bisher waren die EQ-Änderungen kräftig, 10 bis 15 dB. In echten Mischungen sind es oft nur ein paar dB. Hier sind es 6 dB, angehoben oder abgesenkt, in Musik.',
        'Kleine Änderungen hört man vor allem im direkten Vergleich. Schalte oft zwischen A und B hin und her.',
      ],
      examples: [{ item: octUp(1000) }, { item: octDown(125) }],
      tip: 'Hör nicht auf die Lautstärke, sondern auf die Farbe: wärmer, dünner, heller, dumpfer? Jede Oktave hat ihr eigenes Wort.',
      confusion:
        '6 dB in den Höhen fallen mehr auf als 6 dB im Bass. Lass dich davon nicht täuschen: Auch der Bass hat sich verändert, nur leiser für das Ohr.',
    },
  },
  {
    slug: 'meisterrunde',
    title: 'Meisterrunde',
    summary: 'Jeden Effekt am Klang erkennen, in Musik, bestanden ab 95 %.',
    section: 6,
    exercise: 'eng.distortion',
    kind: 'review',
    newItems: [],
    pool: [
      fxItem('level'),
      fxItem('pan'),
      fxItem('eq'),
      fxItem('reverb'),
      fxItem('compression'),
      fxItem('distortion'),
      distItem('light'),
      distItem('medium'),
    ],
    passAt: FINAL_PASS,
    milestoneReplays: 2,
    booklet: {
      intro: [
        'Die letzte Einheit des Kurses: B hat einen Effekt – Pegel, Panorama, EQ, Hall, Kompression oder Verzerrung. Dazu kommt leichte Verzerrung, die man kaum hört. Bestanden ist sie erst bei 95 %.',
        'Wer das sicher erkennt, hört in jeder Mischung, was gemacht wurde. Hör dir danach eigene Lieblingssongs genau so an.',
      ],
      examples: [{ item: fxItem('compression') }, { item: distItem('light') }],
      tip: 'Geh die Liste immer in derselben Reihenfolge durch: Lautstärke, Ort, Farbe, Raum, Dynamik, Rauheit. Die erste Antwort, die passt, ist meist richtig.',
      confusion:
        'Leichte Kompression und ein kleiner Pegelunterschied klingen ähnlich. Kompression verändert aber nur die lauten Stellen, Pegel alles gleichmäßig.',
    },
  },
];

export const engineeringCourse: CourseDef = {
  id: 'engineering',
  title: 'Tontechnisches Hören',
  description:
    'Pegel, Panorama, EQ bis zum einzelnen Terzband, Hall, Kompression und Verzerrung im A/B-Vergleich hören: für alle, die aufnehmen oder mischen.',
  core: false,
  units: UNITS,
};
