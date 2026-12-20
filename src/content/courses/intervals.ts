import { chainItem } from '@/exercises/intervals/chain';
import { compareItem } from '@/exercises/intervals/compare';
import { ALL_IDS, intervalItems, SIMPLE_IDS, STEP_IDS } from '@/exercises/intervals/items';
import { playItems } from '@/exercises/intervals/play';
import { singIntervalItem } from '@/exercises/sing/interval';
import type { CourseDef, StageDef, UnitDef } from '@/learning/courses/types';
import type { IntervalId } from '@/theory/intervals';
import { ALL_TIMBRES, FINAL_PASS, MASTER_PASS } from './mastery';

const up = (...ids: IntervalId[]) => intervalItems(ids, ['up']);
const down = (...ids: IntervalId[]) => intervalItems(ids, ['down']);
const harm = (...ids: IntervalId[]) => intervalItems(ids, ['harmonic']);
/** Zielton zu einem gehörten Startton singen (Einheit 23). */
const sing = (direction: 'up' | 'down', ...ids: IntervalId[]) =>
  ids.map((id) => singIntervalItem('target', id, direction));

const SIMPLE_ALL = intervalItems(SIMPLE_IDS, ['up', 'down', 'harmonic']);
const COMPOUND_IDS = ALL_IDS.filter((id) => !SIMPLE_IDS.includes(id));
/** Alle 75 Karten: einfache und zusammengesetzte Intervalle in allen drei Richtungen. */
const EVERYTHING = intervalItems(ALL_IDS, ['up', 'down', 'harmonic']);
/** Zusammengesetzte Intervalle in drei Gruppen zum Kennenlernen. */
const COMPOUND_GROUPS: readonly (readonly IntervalId[])[] = [
  ['k9', 'g9', 'k10', 'g10'],
  ['r11', 'tt11', 'r12', 'r15'],
  ['k13', 'g13', 'k14', 'g14'],
];
const EASY_STEPS: IntervalId[] = ['g2', 'k3', 'g3', 'r4', 'r5', 'r8'];

/** Lektionsfolge zum Nachspielen auf der Klaviatur (aufwärts oder abwärts). */
function playStages(direction: 'up' | 'down'): StageDef[] {
  const p = (...ids: IntervalId[]) => playItems(ids, direction);
  return [
    {
      kind: 'intro',
      title: 'Oktave, Quinte, Quarte',
      items: p('r8', 'r5', 'r4'),
      questions: 8,
      register: 'narrow',
    },
    {
      kind: 'practice',
      title: 'Terzen',
      items: p('k3', 'g3', 'r5', 'r8'),
      questions: 10,
      register: 'narrow',
    },
    {
      kind: 'practice',
      title: 'Sekunden',
      items: p('k2', 'g2', 'k3', 'g3'),
      questions: 10,
      register: 'narrow',
    },
    {
      kind: 'vary',
      title: 'Sexten und Septimen',
      items: p('k6', 'g6', 'k7', 'g7', 'r8'),
      questions: 10,
      register: 'narrow',
    },
    {
      kind: 'mix',
      title: 'Alle mit Tritonus',
      items: p(...STEP_IDS),
      questions: 12,
      register: 'narrow',
    },
    {
      kind: 'milestone',
      title: 'Meilenstein',
      items: p(...STEP_IDS),
      questions: 12,
      register: 'narrow',
    },
  ];
}

const UNITS: UnitDef[] = [
  {
    slug: 'r8-r5-up',
    title: 'Oktave und Quinte',
    summary: 'Die beiden „leersten“ Intervalle aufwärts unterscheiden.',
    section: 1,
    exercise: 'interval.identify',
    kind: 'standard',
    newItems: up('r8', 'r5'),
    booklet: {
      intro: [
        'Ein Intervall ist der Abstand zwischen zwei Tönen. Hier hörst du sie nacheinander, und der zweite Ton liegt höher: Das Intervall geht aufwärts.',
        'Die Oktave klingt wie derselbe Ton, nur heller. Die beiden Töne verschmelzen fast miteinander. Die Quinte klingt offen und leer, wie der Anfang einer Fanfare.',
      ],
      examples: [{ item: 'interval:r8:up' }, { item: 'interval:r5:up' }],
      tip: 'Oktave: „derselbe Ton, nur höher“. Quinte: die ersten beiden verschiedenen Töne von „Morgen kommt der Weihnachtsmann“.',
      confusion:
        'Die Quinte ist deutlich kleiner als die Oktave: Sie landet ein gutes Stück unter dem „gleichen Ton“.',
    },
  },
  {
    slug: 'terzen-up',
    title: 'Große und kleine Terz',
    summary: 'Dur- und Moll-Klang im Intervall.',
    section: 1,
    exercise: 'interval.identify',
    kind: 'standard',
    newItems: up('g3', 'k3'),
    booklet: {
      intro: [
        'Terzen sind die Bausteine von Dur und Moll. Die große Terz klingt hell und fröhlich, die kleine Terz weicher und etwas traurig.',
        'Die beiden unterscheiden sich nur um einen Halbton. Achte deshalb auf die Stimmung, nicht auf den Abstand.',
      ],
      examples: [{ item: 'interval:g3:up' }, { item: 'interval:k3:up' }],
      tip: 'Große Terz: „Oh When the Saints“. Kleine Terz: „Greensleeves“.',
      confusion:
        'Große und kleine Terz verwechselt am Anfang fast jeder. Sing die beiden Töne leise mit: Klingt es nach Dur (hell) oder nach Moll (dunkel)?',
    },
  },
  {
    slug: 'r4-r5-up',
    title: 'Quarte und Quinte',
    summary: 'Die häufigste Verwechslung von Anfang an trennen.',
    section: 1,
    exercise: 'interval.identify',
    kind: 'standard',
    newItems: up('r4'),
    related: up('r5'),
    booklet: {
      intro: [
        'Die Quarte kennst du vom Anfang vieler Hymnen und Volkslieder. Der obere Ton klingt oft wie ein Ziel: Man ist angekommen.',
        'Die Quinte ist einen Ganzton größer und klingt offener und weiter. Beide sind „reine“ Intervalle: Sie klingen stabil, ohne Spannung.',
      ],
      examples: [{ item: 'interval:r4:up' }, { item: 'interval:r5:up' }],
      tip: 'Quarte: „O Tannenbaum“ oder „Amazing Grace“. Quinte: „Morgen kommt der Weihnachtsmann“.',
      confusion:
        'Quarte und Quinte sind die häufigste Verwechslung überhaupt. Bei der Quarte klingt der obere Ton wie „angekommen“, bei der Quinte bleibt es offen und weit.',
    },
  },
  {
    slug: 'sekunden-up',
    title: 'Große und kleine Sekunde',
    summary: 'Ganzton- und Halbtonschritt.',
    section: 2,
    exercise: 'interval.identify',
    kind: 'standard',
    newItems: up('g2', 'k2'),
    booklet: {
      intro: [
        'Sekunden sind Schritte: Fast jede Melodie besteht vor allem aus ihnen. Die große Sekunde ist ein Ganzton, die kleine Sekunde ein Halbton, auf der Klaviatur die direkt benachbarte Taste.',
        'Die große Sekunde klingt wie ein normaler Schritt in einer Tonleiter. Die kleine Sekunde klingt eng und reibend.',
      ],
      examples: [{ item: 'interval:g2:up' }, { item: 'interval:k2:up' }],
      tip: 'Große Sekunde: „Alle meine Entchen“. Kleine Sekunde: das Thema aus „Der weiße Hai“.',
      confusion:
        'Die kleine Sekunde ist so eng, dass sie fast wie ein Rutschen klingt. Wirkt der Schritt „schief“, ist es die kleine.',
    },
  },
  {
    slug: 'bis-quinte',
    title: 'Alles bis zur Quinte',
    summary: 'Wiederholung: kleine Sekunde bis Quinte und Oktave gemischt.',
    section: 2,
    exercise: 'interval.identify',
    kind: 'review',
    newItems: [],
    pool: up('k2', 'g2', 'k3', 'g3', 'r4', 'r5', 'r8'),
    booklet: {
      intro: [
        'Jetzt kommt alles zusammen, was du bisher gelernt hast: Sekunden, Terzen, Quarte, Quinte und Oktave.',
        'Ordne zuerst grob ein: Schritt (Sekunde), kleiner Sprung (Terz), mittlerer Sprung (Quarte, Quinte) oder großer Sprung (Oktave). Dann entscheide fein.',
      ],
      examples: up('k2', 'g2', 'k3', 'g3', 'r4', 'r5', 'r8').map((item) => ({ item })),
      tip: 'Erst grob, dann fein: zuerst die Größe schätzen, dann die Klangfarbe prüfen (hell oder dunkel, offen oder eng).',
      confusion:
        'Quarte und Quinte sowie große und kleine Terz bleiben die Hauptverwechslungen. Nimm dir bei ihnen ruhig einen Moment länger.',
    },
  },
  {
    slug: 'sexten-up',
    title: 'Große und kleine Sexte',
    summary: 'Die weiten, warmen Intervalle.',
    section: 2,
    exercise: 'interval.identify',
    kind: 'standard',
    newItems: up('g6', 'k6'),
    related: up('r5', 'r8'),
    booklet: {
      intro: [
        'Sexten sind weite, warme Sprünge. Die große Sexte klingt hell und schwungvoll, die kleine Sexte weicher und sehnsüchtig.',
        'Sie liegen zwischen Quinte und Oktave. Ist ein Sprung größer als die Quinte, aber deutlich kleiner als die Oktave, ist es meist eine Sexte.',
      ],
      examples: [{ item: 'interval:g6:up' }, { item: 'interval:k6:up' }],
      tip: 'Große Sexte: „My Bonnie“. Kleine Sexte: „The Entertainer“ (der Sprung nach den drei kurzen Tönen am Anfang).',
      confusion:
        'Die kleine Sexte wird oft mit der Quinte verwechselt. Sie ist einen Halbton größer und klingt weniger leer, eher weich.',
    },
  },
  {
    slug: 'septimen-up',
    title: 'Kleine und große Septime',
    summary: 'Spannung kurz vor der Oktave.',
    section: 2,
    exercise: 'interval.identify',
    kind: 'standard',
    newItems: up('k7', 'g7'),
    related: up('g6', 'r8'),
    booklet: {
      intro: [
        'Septimen liegen kurz vor der Oktave und klingen deshalb gespannt, als wollten sie weiter.',
        'Die kleine Septime klingt wie ein offener, etwas bluesiger Sprung. Die große Septime ist fast eine Oktave, aber eben einen Halbton zu klein: Sie reibt deutlich.',
      ],
      examples: [{ item: 'interval:k7:up' }, { item: 'interval:g7:up' }],
      tip: 'Kleine Septime: die Titelmelodie von „Star Trek“. Große Septime: der Refrain von „Take On Me“.',
      confusion:
        'Klingt es „fast wie die Oktave, aber schief“, ist es die große Septime. Kleine Septime und große Sexte liegen nur einen Halbton auseinander.',
    },
  },
  {
    slug: 'tritonus-up',
    title: 'Der Tritonus',
    summary: 'Das unruhigste Intervall, im Kontrast zu Quarte und Quinte.',
    section: 2,
    exercise: 'interval.identify',
    kind: 'standard',
    newItems: up('tt'),
    related: up('r4', 'r5'),
    booklet: {
      intro: [
        'Der Tritonus teilt die Oktave genau in der Mitte: drei Ganztöne. Er klingt unruhig und ungelöst. Früher nannte man ihn den „Teufel in der Musik“.',
        'Er liegt genau zwischen Quarte und Quinte. Darum lernst du ihn im Vergleich mit den beiden: Sie klingen rein und stabil, der Tritonus schräg.',
      ],
      examples: [
        { item: 'interval:tt:up' },
        { item: 'interval:r4:up' },
        { item: 'interval:r5:up' },
      ],
      tip: 'Tritonus: „Maria“ aus West Side Story oder der Anfang der „Simpsons“-Titelmelodie.',
      confusion:
        'Liegt ein Sprung zwischen Quarte und Quinte und kommt nicht zur Ruhe, ist es der Tritonus.',
    },
  },
  {
    slug: 'alle-up',
    title: 'Alle Intervalle aufwärts',
    summary: 'Alle 13 Intervalle aufwärts gemischt.',
    section: 2,
    exercise: 'interval.identify',
    kind: 'review',
    newItems: up('r1'),
    pool: up(...SIMPLE_IDS),
    booklet: {
      intro: [
        'Alle Intervalle innerhalb der Oktave, aufwärts gemischt. Neu ist nur die Prime: zweimal derselbe Ton.',
        'Das ist ein großer Schritt. Lass dir Zeit, nutze „Nochmal“ und denk an deine Eselsbrücken.',
      ],
      examples: [{ item: 'interval:r1:up' }, { item: 'interval:k2:up' }],
      tip: 'Ordne in drei Gruppen: Schritte (Sekunden), mittlere Sprünge (Terzen, Quarte, Tritonus, Quinte) und weite Sprünge (Sexten, Septimen, Oktave).',
      confusion:
        'Achte besonders auf die Nachbarn: kleine/große Terz, Quarte/Quinte, kleine/große Sexte, kleine/große Septime und große Septime/Oktave.',
    },
  },
  {
    slug: 'spielen-up',
    title: 'Intervalle spielen: aufwärts',
    summary: 'Ein gehörtes Intervall auf der Klaviatur nachspielen.',
    section: 2,
    exercise: 'interval.play',
    kind: 'custom',
    newItems: playItems(STEP_IDS, 'up'),
    stages: playStages('up'),
    booklet: {
      intro: [
        'Jetzt drehst du es um: Du hörst ein Intervall und spielst den zweiten Ton auf der Klaviatur nach. Der erste Ton ist markiert.',
        'So verbindest du Hören und Spielen. Genau das brauchst du, um Songs nach Gehör zu spielen.',
      ],
      examples: playItems(['r5', 'r4', 'g3'], 'up').map((item) => ({ item })),
      tip: 'Sing den zweiten Ton leise mit, bevor du die Taste suchst. Notfalls zählst du die Halbtöne vom markierten Ton aus.',
      confusion:
        'Oft landet man einen Halbton daneben. Hör dir dann „Deine Antwort“ und die richtige Antwort im Vergleich an.',
    },
  },
  {
    slug: 'r8-r5-r4-down',
    title: 'Abwärts: Oktave, Quinte, Quarte',
    summary: 'Die ersten Intervalle abwärts.',
    section: 2,
    exercise: 'interval.identify',
    kind: 'standard',
    newItems: down('r8', 'r5', 'r4'),
    booklet: {
      intro: [
        'Jetzt geht es abwärts: Der zweite Ton liegt tiefer. Abwärts klingen Intervalle anders, darum lernst du sie neu, beginnend mit denen, die du schon kennst.',
        'Die Oktave abwärts klingt wie ein Fallen auf denselben Ton. Die Quinte abwärts klingt wie ein Schluss. Die Quarte abwärts bleibt offen.',
      ],
      examples: down('r8', 'r5', 'r4').map((item) => ({ item })),
      tip: 'Quinte abwärts: „Familie Feuerstein“. Quarte abwärts: „Eine kleine Nachtmusik“.',
      confusion:
        'Quarte und Quinte abwärts verwechselt man noch leichter als aufwärts. Klingt der untere Ton wie ein Zuhause, ist es meist die Quinte.',
    },
  },
  {
    slug: 'terzen-down',
    title: 'Abwärts: Terzen',
    summary: 'Große und kleine Terz abwärts.',
    section: 2,
    exercise: 'interval.identify',
    kind: 'standard',
    newItems: down('k3', 'g3'),
    booklet: {
      intro: [
        'Große und kleine Terz abwärts. Auch hier hilft die Stimmung: hell bei der großen, weich bei der kleinen Terz.',
        'Die kleine Terz abwärts kennst du bestimmt: Es ist der Ruf des Kuckucks.',
      ],
      examples: down('k3', 'g3').map((item) => ({ item })),
      tip: 'Kleine Terz abwärts: „Kuckuck, Kuckuck, ruft’s aus dem Wald“. Große Terz abwärts: „Swing Low, Sweet Chariot“.',
      confusion:
        'Den Kuckucksruf erkennst du schnell. Klingt es heller und breiter, ist es die große Terz.',
    },
  },
  {
    slug: 'sekunden-down',
    title: 'Abwärts: Sekunden',
    summary: 'Ganz- und Halbton abwärts.',
    section: 3,
    exercise: 'interval.identify',
    kind: 'standard',
    newItems: down('g2', 'k2'),
    booklet: {
      intro: [
        'Schritte nach unten: große und kleine Sekunde abwärts. Viele Melodien enden mit genau so einem Schritt.',
      ],
      examples: down('g2', 'k2').map((item) => ({ item })),
      tip: 'Kleine Sekunde abwärts: „Für Elise“. Große Sekunde abwärts: „Mary Had a Little Lamb“.',
      confusion:
        'Wie aufwärts: Die kleine Sekunde ist eng und reibt, die große ist ein normaler Tonleiterschritt.',
    },
  },
  {
    slug: 'gross-down',
    title: 'Abwärts: Sexten, Septimen, Tritonus',
    summary: 'Die großen Intervalle abwärts.',
    section: 3,
    exercise: 'interval.identify',
    kind: 'standard',
    newItems: down('k6', 'g6', 'k7', 'g7', 'tt'),
    booklet: {
      intro: [
        'Die weiten Intervalle abwärts. In Melodien kommen sie seltener vor, darum brauchen sie etwas mehr Übung.',
        'Tipp: Stell dir den unteren Ton als Ziel vor und sing die Strecke rückwärts nach oben. Dann erkennst du das Intervall wie aufwärts.',
      ],
      examples: down('k6', 'g6', 'k7', 'g7', 'tt').map((item) => ({ item })),
      tip: 'Große Sexte abwärts: „Nobody Knows the Trouble I’ve Seen“. Für die anderen helfen eigene Lieder: Trag sie unter „Eselsbrücken“ ein.',
      confusion:
        'Kleine Septime und große Sexte abwärts liegen nah beieinander. Der Tritonus klingt auch abwärts unruhig und ungelöst.',
    },
  },
  {
    slug: 'alle-down',
    title: 'Alle Intervalle abwärts',
    summary: 'Alle 13 Intervalle abwärts gemischt.',
    section: 3,
    exercise: 'interval.identify',
    kind: 'review',
    newItems: down('r1'),
    pool: down(...SIMPLE_IDS),
    booklet: {
      intro: [
        'Alle Intervalle innerhalb der Oktave abwärts gemischt, dazu die Prime.',
        'Die Gruppen sind dieselben wie aufwärts: Schritte, mittlere Sprünge und weite Sprünge.',
      ],
      examples: down('k2', 'k3', 'r4', 'r5', 'k6', 'r8').map((item) => ({ item })),
      tip: 'Erst die Gruppe bestimmen, dann innerhalb der Gruppe entscheiden.',
      confusion: 'Abwärts verwechselt man Quarte und Quinte besonders oft. Nimm dir dort Zeit.',
    },
  },
  {
    slug: 'konsonanzen-harm',
    title: 'Zusammen: Konsonanzen',
    summary: 'Terzen, Sexten, Quarte, Quinte und Oktave gleichzeitig gespielt.',
    section: 3,
    exercise: 'interval.identify',
    kind: 'standard',
    newItems: harm('r8', 'r5', 'r4', 'g3', 'k3', 'g6', 'k6'),
    introGroups: [harm('r8', 'r5', 'r4'), harm('g3', 'k3', 'g6', 'k6')],
    booklet: {
      intro: [
        'Jetzt erklingen beide Töne gleichzeitig: harmonisch. Du hörst keinen Sprung mehr, sondern einen Zusammenklang.',
        'Konsonanzen klingen ruhig: Oktave und Quinte verschmelzen fast zu einem Ton, die Quarte klingt etwas offener, Terzen und Sexten klingen süß und voll.',
      ],
      examples: harm('r8', 'r5', 'r4', 'g3', 'k3', 'g6', 'k6').map((item) => ({ item })),
      tip: 'Bist du unsicher, nutze „Arpeggiert“: Dann kommen die Töne nacheinander, und du hörst das Intervall wie gewohnt.',
      confusion:
        'Oktave, Quinte und Quarte verschmelzen stark. Bei Terzen und Sexten klingt die kleine Variante jeweils dunkler.',
    },
  },
  {
    slug: 'dissonanzen-harm',
    title: 'Zusammen: Dissonanzen',
    summary: 'Sekunden, Septimen und Tritonus gleichzeitig.',
    section: 3,
    exercise: 'interval.identify',
    kind: 'standard',
    newItems: harm('k2', 'g7', 'g2', 'k7', 'tt'),
    booklet: {
      intro: [
        'Dissonanzen reiben: Die Töne verschmelzen nicht, man hört eine Spannung oder ein Schweben.',
        'Kleine Sekunde und große Septime reiben am stärksten. Große Sekunde und kleine Septime klingen milder, der Tritonus unruhig.',
      ],
      examples: harm('k2', 'g7', 'g2', 'k7', 'tt').map((item) => ({ item })),
      tip: 'Sekunden klingen eng und nah beieinander, Septimen weit und gespannt. Mit „Arpeggiert“ kannst du nachprüfen.',
      confusion:
        'Kleine Sekunde und große Septime klingen beide scharf, große Sekunde und kleine Septime beide mild. Sie sind Umkehrungen voneinander: Achte darauf, ob die Töne eng oder weit auseinanderliegen.',
    },
  },
  {
    slug: 'alle-harm',
    title: 'Alle Intervalle zusammen',
    summary: 'Alle 13 Intervalle harmonisch.',
    section: 3,
    exercise: 'interval.identify',
    kind: 'review',
    newItems: harm('r1'),
    pool: harm(...SIMPLE_IDS),
    booklet: {
      intro: [
        'Alle Intervalle als Zusammenklang gemischt. Neu ist die Prime: Zwei gleiche Töne klingen wie ein einziger, etwas lauterer Ton.',
      ],
      examples: harm('r1', 'k2', 'g3', 'r5', 'k7', 'r8').map((item) => ({ item })),
      tip: 'Erst fragen: Verschmilzt es (Oktave, Quinte, Quarte), klingt es voll (Terzen, Sexten) oder reibt es (Sekunden, Septimen, Tritonus)?',
      confusion:
        'Die Umkehrungspaare bleiben knifflig: Sekunde und Septime, Terz und Sexte, Quarte und Quinte.',
    },
  },
  {
    slug: 'bunt',
    title: 'Bunt gemischt',
    summary: 'Aufwärts, abwärts und zusammen in einer Lektion.',
    section: 3,
    exercise: 'interval.identify',
    kind: 'review',
    newItems: [],
    pool: SIMPLE_ALL,
    booklet: {
      intro: [
        'Alles, was du über einfache Intervalle gelernt hast, kommt jetzt durcheinander: aufwärts, abwärts und zusammen.',
        'Du gibst nur das Intervall an. Die Richtung hörst du selbst.',
      ],
      examples: [
        { item: 'interval:r4:up' },
        { item: 'interval:r4:down' },
        { item: 'interval:r4:harmonic' },
      ],
      tip: 'Achte zuerst auf die Richtung, dann auf die Größe. Ein Intervall bleibt dasselbe, egal ob es auf- oder abwärts geht.',
      confusion:
        'Beim Wechsel der Richtung verrutscht das Gefühl für die Größe leicht. Lieber einmal mehr „Nochmal“.',
    },
  },
  {
    slug: 'vergleichen',
    title: 'Größer oder kleiner?',
    summary: 'Zwei Intervalle vergleichen.',
    section: 3,
    exercise: 'interval.compare',
    kind: 'custom',
    newItems: [compareItem('far'), compareItem('mid'), compareItem('near'), compareItem('close')],
    stages: [
      { kind: 'intro', title: 'Deutlich verschieden', items: [compareItem('far')], questions: 8 },
      { kind: 'practice', title: 'Näher dran', items: [compareItem('far'), compareItem('mid')] },
      { kind: 'practice', title: 'Noch näher', items: [compareItem('mid'), compareItem('near')] },
      {
        kind: 'vary',
        title: 'Abwärts und zusammen',
        items: [compareItem('far'), compareItem('mid')],
        params: { direction: 'mixed' },
      },
      {
        kind: 'mix',
        title: 'Fast gleich',
        items: [compareItem('near'), compareItem('close')],
        questions: 12,
      },
      {
        kind: 'tempo',
        title: 'Tempo',
        items: [compareItem('far'), compareItem('mid'), compareItem('near')],
      },
      {
        kind: 'milestone',
        title: 'Meilenstein',
        items: [compareItem('mid'), compareItem('near'), compareItem('close')],
      },
    ],
    booklet: {
      intro: [
        'Du hörst zwei Intervalle hintereinander und entscheidest: Welches ist größer? Das schult dein Gefühl für Abstände, ganz ohne Namen.',
        'Die beiden Intervalle beginnen auf verschiedenen Tönen. Vergleiche also die Weite der Sprünge, nicht die Tonhöhe.',
      ],
      examples: [
        { item: compareItem('far') },
        { item: compareItem('mid') },
        { item: compareItem('close') },
      ],
      tip: 'Sing die beiden Sprünge innerlich nach und vergleiche, wie weit sich deine Stimme bewegen muss.',
      confusion:
        'Je ähnlicher die beiden Intervalle, desto schwerer. Am Ende unterscheiden sie sich nur um einen Halbton.',
    },
  },
  {
    slug: 'spielen-down',
    title: 'Intervalle spielen: abwärts',
    summary: 'Abwärts nachspielen.',
    section: 3,
    exercise: 'interval.play',
    kind: 'custom',
    newItems: playItems(STEP_IDS, 'down'),
    stages: playStages('down'),
    booklet: {
      intro: [
        'Wie beim Nachspielen aufwärts, nur liegt der gesuchte Ton jetzt unter dem markierten.',
        'Abwärts nachzuspielen ist ungewohnter. Nimm dir Zeit und sing den Ton vorher mit.',
      ],
      examples: playItems(['r5', 'r4', 'k3'], 'down').map((item) => ({ item })),
      tip: 'Denk an deine Eselsbrücken für abwärts: Kuckuck (kleine Terz), „Familie Feuerstein“ (Quinte).',
      confusion:
        'Häufig landet man eine Taste zu hoch oder zu tief. Vergleiche dann beide Antworten.',
    },
  },
  {
    slug: 'ketten-3-4',
    title: 'Intervallketten: 3–4 Töne',
    summary: 'Jeden Schritt einer kurzen Tonfolge benennen.',
    section: 3,
    exercise: 'interval.chain',
    kind: 'custom',
    newItems: [chainItem(3), chainItem(4)],
    stages: [
      {
        kind: 'intro',
        title: 'Drei Töne, leichte Schritte',
        items: [chainItem(3)],
        questions: 6,
        params: { intervals: EASY_STEPS },
      },
      { kind: 'practice', title: 'Drei Töne', items: [chainItem(3)], questions: 8 },
      {
        kind: 'practice',
        title: 'Vier Töne, leichte Schritte',
        items: [chainItem(4)],
        questions: 8,
        params: { intervals: EASY_STEPS },
      },
      {
        kind: 'mix',
        title: 'Drei und vier Töne',
        items: [chainItem(3), chainItem(4)],
        questions: 10,
      },
      {
        kind: 'milestone',
        title: 'Meilenstein',
        items: [chainItem(3), chainItem(4)],
        questions: 10,
      },
    ],
    booklet: {
      intro: [
        'Du hörst eine kurze Tonfolge und benennst jeden Schritt. So hörst du Intervalle wie in echten Melodien.',
        'Tippe die Intervalle der Reihe nach an. Mit „Zurück“ löschst du den letzten Schritt, mit „Prüfen“ gibst du ab.',
      ],
      examples: [{ item: chainItem(3) }, { item: chainItem(4) }],
      tip: 'Merk dir immer nur den letzten Ton. Jeder Schritt ist ein eigenes Intervall, aufwärts oder abwärts.',
      confusion: 'Bei schnellen Folgen geht leicht ein Ton verloren. Nutze „Langsamer“.',
    },
  },
  {
    slug: 'singen',
    title: 'Intervalle singen',
    summary: 'Zum gehörten Startton den Zielton eines Intervalls singen.',
    section: 3,
    exercise: 'interval.sing',
    kind: 'custom',
    newItems: [...sing('up', ...STEP_IDS), ...sing('down', ...STEP_IDS)],
    fixed: { register: 'normal', voices: ['piano'] },
    requires: [{ course: 'singing', unit: 'ton-treffen' }],
    stages: [
      {
        kind: 'intro',
        title: 'Oktave, Quinte, Terzen',
        items: sing('up', 'r8', 'r5', 'g3', 'k3'),
        questions: 6,
      },
      {
        kind: 'practice',
        title: 'Sekunden und Quarte',
        items: sing('up', 'k2', 'g2', 'r4', 'r5'),
        questions: 6,
      },
      {
        kind: 'practice',
        title: 'Sexten, Septimen, Tritonus',
        items: sing('up', 'k6', 'g6', 'k7', 'g7', 'tt'),
        questions: 6,
      },
      {
        kind: 'practice',
        title: 'Abwärts',
        items: sing('down', 'r8', 'r5', 'r4', 'g3', 'k3', 'g2'),
        questions: 6,
      },
      {
        kind: 'mix',
        title: 'Alles gemischt',
        items: [...sing('up', ...STEP_IDS), ...sing('down', ...STEP_IDS)],
        questions: 8,
      },
      {
        kind: 'milestone',
        title: 'Meilenstein',
        items: [...sing('up', ...STEP_IDS), ...sing('down', ...STEP_IDS)],
        questions: 8,
      },
    ],
    booklet: {
      intro: [
        'Jetzt drehst du das Hören um: Du hörst einen Startton, siehst ein Intervall und singst den Zielton. Wer ein Intervall singen kann, hat es wirklich verstanden – und kann später Melodien auf dem Klavier viel schneller finden.',
        'Die App hört über das Mikrofon zu (Kopfhörer auf!) und legt alle Töne in deinen Stimmumfang. Falls du ihn noch nicht gemessen hast, mach das zuerst im Kurs „Singen“.',
      ],
      examples: [
        { item: singIntervalItem('target', 'r5', 'up'), note: 'Quinte aufwärts' },
        { item: singIntervalItem('target', 'g3', 'up'), note: 'große Terz aufwärts' },
        { item: singIntervalItem('target', 'r4', 'down'), note: 'Quarte abwärts' },
      ],
      tip: 'Deine Eselsbrücken funktionieren auch beim Singen: Sing den Anfang des Liedes innerlich und bleib auf dem zweiten Ton stehen.',
      confusion:
        'Große Intervalle werden gern zu klein gesungen. Wenn du zu tief landest, nimm dir beim nächsten Mal mehr Schwung.',
    },
  },
  {
    slug: 'ketten-5-6',
    title: 'Intervallketten: 5–6 Töne',
    summary: 'Längere Folgen.',
    section: 4,
    exercise: 'interval.chain',
    kind: 'custom',
    newItems: [chainItem(5), chainItem(6)],
    stages: [
      {
        kind: 'intro',
        title: 'Fünf Töne, leichte Schritte',
        items: [chainItem(5)],
        questions: 6,
        params: { intervals: EASY_STEPS },
      },
      { kind: 'practice', title: 'Fünf Töne', items: [chainItem(5)], questions: 8 },
      { kind: 'practice', title: 'Sechs Töne', items: [chainItem(6)], questions: 8 },
      {
        kind: 'vary',
        title: 'Andere Klangfarben',
        items: [chainItem(5), chainItem(6)],
        questions: 8,
        voices: ['piano', 'epiano', 'organ', 'sine'],
        register: 'wide',
      },
      {
        kind: 'milestone',
        title: 'Meilenstein',
        items: [chainItem(5), chainItem(6)],
        questions: 10,
      },
    ],
    booklet: {
      intro: [
        'Längere Folgen mit fünf und sechs Tönen. Das trainiert dein Gedächtnis für Melodien, die Grundlage für Melodiediktate.',
      ],
      examples: [{ item: chainItem(5) }, { item: chainItem(6) }],
      tip: 'Teile die Folge in zwei Hälften und merk dir die Kontur: Wo geht es hoch, wo runter?',
      confusion:
        'In der Mitte langer Folgen verrutscht man am leichtesten. Hör dir die Folge bei Bedarf langsamer an.',
    },
  },
  {
    slug: 'none-dezime',
    title: 'None und Dezime',
    summary: 'Die ersten Intervalle über die Oktave.',
    section: 4,
    exercise: 'interval.identify',
    kind: 'standard',
    newItems: up('k9', 'g9', 'k10', 'g10'),
    related: up('r8', 'k2', 'g3'),
    booklet: {
      intro: [
        'Über die Oktave hinaus: Die None ist eine Sekunde plus Oktave, die Dezime eine Terz plus Oktave.',
        'Der Trick: Denk dir die Oktave weg. Klingt der Sprung wie eine weite Sekunde, ist es eine None. Klingt er wie eine weite Terz, ist es eine Dezime.',
      ],
      examples: up('k9', 'g9', 'k10', 'g10').map((item) => ({ item })),
      tip: 'None = Sekunde + Oktave (13 oder 14 Halbtöne). Dezime = Terz + Oktave (15 oder 16 Halbtöne).',
      confusion:
        'Kleine und große None unterscheiden sich wie kleine und große Sekunde, kleine und große Dezime wie die Terzen.',
    },
  },
  {
    slug: 'undezime-bis-r15',
    title: 'Undezime bis Doppeloktave',
    summary: 'Alle zusammengesetzten Intervalle.',
    section: 4,
    exercise: 'interval.identify',
    kind: 'standard',
    newItems: up('r11', 'tt11', 'r12', 'r15', 'k13', 'g13', 'k14', 'g14'),
    introGroups: [up('r11', 'tt11', 'r12', 'r15'), up('k13', 'g13', 'k14', 'g14')],
    related: up('k10', 'g10'),
    booklet: {
      intro: [
        'Die übrigen zusammengesetzten Intervalle: Undezime (Quarte + Oktave), Oktave plus Tritonus, Duodezime (Quinte + Oktave), Tredezimen (Sexten + Oktave), Quartdezimen (Septimen + Oktave) und die Doppeloktave.',
        'Auch hier hilft es, die Oktave wegzudenken und das einfache Intervall zu erkennen.',
      ],
      examples: up('r11', 'r12', 'k13', 'g14', 'r15').map((item) => ({ item })),
      tip: 'Zusammengesetzt heißt: einfaches Intervall plus 12 Halbtöne. Die Doppeloktave ist derselbe Ton, zwei Oktaven höher.',
      confusion:
        'Je weiter der Sprung, desto schwerer die Feinheiten. Undezime und Duodezime verwechselt man so wie Quarte und Quinte.',
    },
  },
  {
    slug: 'blitzrunde',
    title: 'Blitzrunde',
    summary: 'Alle einfachen Intervalle mit knappem Zeitziel.',
    section: 4,
    exercise: 'interval.identify',
    kind: 'custom',
    newItems: [],
    stages: [
      { kind: 'mix', title: 'Aufwärmen', items: SIMPLE_ALL, questions: 12 },
      { kind: 'tempo', title: 'Blitz aufwärts', items: up(...SIMPLE_IDS), rtGoalMs: 2500 },
      { kind: 'tempo', title: 'Blitz abwärts', items: down(...SIMPLE_IDS), rtGoalMs: 2500 },
      { kind: 'tempo', title: 'Blitz zusammen', items: harm(...SIMPLE_IDS), rtGoalMs: 2500 },
      { kind: 'tempo', title: 'Blitz gemischt', items: SIMPLE_ALL, questions: 15, rtGoalMs: 2000 },
      { kind: 'milestone', title: 'Meilenstein', items: SIMPLE_ALL, rtGoalMs: 2000 },
    ],
    booklet: {
      intro: [
        'Jetzt zählt das Tempo: Erkenne Intervalle, ohne lange nachzudenken. Das Ziel liegt zuerst bei 2,5 Sekunden nach dem Abspielen, am Ende bei 2 Sekunden.',
        'Tempo ist wichtig, weil Musik nicht wartet: Beim Spielen nach Gehör musst du Intervalle im Fluss erkennen.',
      ],
      examples: [
        { item: 'interval:k6:up' },
        { item: 'interval:r4:down' },
        { item: 'interval:g3:harmonic' },
      ],
      tip: 'Vertrau dem ersten Eindruck. Wenn du zögerst, entscheide dich trotzdem: Fehler kosten nichts, und die Frage kommt wieder.',
      confusion:
        'Unter Zeitdruck tauchen alte Verwechslungen wieder auf. Das ist normal und zeigt dir, was du wiederholen solltest.',
    },
  },
  {
    slug: 'pruefungsrunde',
    title: 'Prüfungsrunde',
    summary: 'Alles gemischt bis zur Doppeloktave, unter Prüfungsbedingungen.',
    section: 5,
    exercise: 'interval.identify',
    kind: 'review',
    newItems: [],
    pool: [...SIMPLE_ALL, ...up(...COMPOUND_IDS)],
    booklet: {
      intro: [
        'Die Abschlussrunde: alle Intervalle bis zur Doppeloktave, in allen Richtungen gemischt, so wie sie in Aufnahmeprüfungen vorkommen.',
        'Im Meilenstein darfst du jedes Intervall nur einmal wiederholen, „Langsamer“ gibt es nicht. Bestanden ist er ab 85 %.',
      ],
      examples: [
        { item: 'interval:g6:down' },
        { item: 'interval:k10:up' },
        { item: 'interval:tt:harmonic' },
      ],
      tip: 'Ruhig bleiben, kurz einordnen (Schritt, Sprung, weit, über die Oktave), dann entscheiden.',
      confusion:
        'Die Klassiker: Quarte/Quinte, kleine/große Terz, kleine/große Sexte, große Septime/Oktave und die zusammengesetzten Intervalle.',
    },
  },
];

// ── Abschnitt 6: Meisterschaft (D-128) ─────────────────────────────────────
// Nach der Prüfungsrunde fehlt noch: weite Intervalle abwärts und zusammen, lange Ketten,
// fremde Klangfarben und Lagen, echtes Tempo und am Ende alles mit 95 %.

/** Weite Intervalle in einer Richtung (abwärts oder zusammen). */
function compoundUnit(direction: 'down' | 'harmonic'): UnitDef {
  const items = (ids: readonly IntervalId[]) => intervalItems(ids, [direction]);
  const isDown = direction === 'down';
  return {
    slug: isDown ? 'weit-abwaerts' : 'weit-zusammen',
    title: isDown ? 'Weite Intervalle abwärts' : 'Weite Intervalle zusammen',
    summary: isDown ? 'None bis Doppeloktave abwärts.' : 'None bis Doppeloktave als Zusammenklang.',
    section: 6,
    exercise: 'interval.identify',
    kind: 'standard',
    newItems: items(COMPOUND_IDS),
    introGroups: COMPOUND_GROUPS.map(items),
    related: items(['r8', 'k3', 'g3', 'r5']),
    passAt: MASTER_PASS,
    booklet: {
      intro: isDown
        ? [
            'Die zusammengesetzten Intervalle kennst du aufwärts. Abwärts sind sie schwerer, weil der zweite Ton tief und dunkel ankommt.',
            'Der Trick bleibt derselbe: Denk dir die Oktave weg und hör das einfache Intervall abwärts heraus.',
          ]
        : [
            'Jetzt klingen beide Töne zugleich, eine Oktave oder mehr auseinander. So liegen Bass und Melodie im echten Klaviersatz.',
            'Hör den Zusammenklang als Farbe: Eine Dezime klingt wie eine sehr offene Terz, eine Duodezime wie eine leere Quinte.',
          ],
      examples: items(['k9', 'g10', 'r12', 'k13', 'r15']).map((item) => ({ item })),
      tip: 'None = Sekunde + Oktave, Dezime = Terz + Oktave, Undezime = Quarte + Oktave, Duodezime = Quinte + Oktave.',
      confusion: isDown
        ? 'Abwärts verwechselt man leicht die Oktavlage: Ist es eine Terz oder eine Dezime? Hör auf die Weite des Sprungs.'
        : 'Zusammen klingen None und Sekunde, Dezime und Terz verwandt. Die weite Lage klingt offener und weicher.',
    },
  };
}

UNITS.push(compoundUnit('down'), compoundUnit('harmonic'));

const chain7 = chainItem(7);
const chain8 = chainItem(8);
UNITS.push(
  {
    slug: 'ketten-7-8',
    title: 'Intervallketten: 7–8 Töne',
    summary: 'Lange Folgen, so lang wie eine kurze Melodie.',
    section: 6,
    exercise: 'interval.chain',
    kind: 'custom',
    newItems: [chain7, chain8],
    passAt: MASTER_PASS,
    stages: [
      {
        kind: 'intro',
        title: 'Sieben Töne, leichte Schritte',
        items: [chain7],
        questions: 6,
        params: { intervals: EASY_STEPS },
      },
      { kind: 'practice', title: 'Sieben Töne', items: [chain7], questions: 8 },
      { kind: 'practice', title: 'Acht Töne', items: [chain8], questions: 8 },
      {
        kind: 'vary',
        title: 'Andere Klangfarben und Lagen',
        items: [chain7, chain8],
        questions: 8,
        voices: ALL_TIMBRES,
        register: 'wide',
      },
      {
        kind: 'mix',
        title: 'Fünf bis acht Töne',
        items: [chainItem(5), chainItem(6), chain7, chain8],
        questions: 10,
      },
      { kind: 'milestone', title: 'Meilenstein', items: [chain7, chain8], questions: 10 },
    ],
    booklet: {
      intro: [
        'Sieben und acht Töne: So lang ist eine kurze Melodie. Wer solche Ketten sicher hört, kann Melodien Schritt für Schritt nachspielen und aufschreiben.',
      ],
      examples: [{ item: chain7 }, { item: chain8 }],
      tip: 'Merk dir die Folge in zwei Bögen zu drei oder vier Tönen. Sing sie innerlich mit, dann benenne Schritt für Schritt.',
      confusion:
        'Am Ende langer Ketten fehlt oft der Überblick. Hör beim zweiten Abspielen nur auf die zweite Hälfte.',
    },
  },
  {
    slug: 'klangfarben-lagen',
    title: 'Alle Klangfarben und Lagen',
    summary: 'Alle 75 Intervalle auf Klavier, E-Piano, Orgel, Sinus und Pad, tief und hoch.',
    section: 6,
    exercise: 'interval.identify',
    kind: 'review',
    newItems: [],
    pool: EVERYTHING,
    fixed: { register: 'wide', voices: ALL_TIMBRES },
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Bisher klangen die meisten Intervalle vom Klavier in der Mitte. Im echten Leben spielt eine Orgel, ein Pad oder ein Synthesizer, mal tief im Bass, mal hoch oben.',
        'Ein Intervall bleibt dasselbe, egal in welcher Farbe und Lage. Hier übst du genau das: alle einfachen und weiten Intervalle, aufwärts, abwärts und zusammen.',
      ],
      examples: [
        { item: 'interval:k6:down' },
        { item: 'interval:g10:harmonic' },
        { item: 'interval:tt:up' },
      ],
      tip: 'Tiefe Zusammenklänge klingen schnell matschig. Hör dann auf den oberen Ton und sing den unteren innerlich mit.',
      confusion:
        'Sinus und Pad haben kaum Obertöne, deshalb klingen Quinte und Quarte dort besonders ähnlich.',
    },
  },
  {
    slug: 'blitz-alle',
    title: 'Blitzrunde: alle Intervalle',
    summary: 'Einfache und weite Intervalle unter echtem Zeitdruck.',
    section: 6,
    exercise: 'interval.identify',
    kind: 'custom',
    newItems: [],
    passAt: MASTER_PASS,
    stages: [
      { kind: 'mix', title: 'Aufwärmen', items: EVERYTHING, questions: 15 },
      { kind: 'tempo', title: 'Blitz einfach', items: SIMPLE_ALL, questions: 15, rtGoalMs: 1500 },
      { kind: 'tempo', title: 'Blitz weit aufwärts', items: up(...COMPOUND_IDS), rtGoalMs: 2000 },
      {
        kind: 'tempo',
        title: 'Blitz weit abwärts und zusammen',
        items: [...down(...COMPOUND_IDS), ...harm(...COMPOUND_IDS)],
        questions: 15,
        rtGoalMs: 2500,
      },
      { kind: 'tempo', title: 'Blitz gemischt', items: EVERYTHING, questions: 20, rtGoalMs: 2000 },
      { kind: 'milestone', title: 'Meilenstein', items: EVERYTHING, questions: 20, rtGoalMs: 2000 },
    ],
    booklet: {
      intro: [
        'Die erste Blitzrunde hatte 2 Sekunden für einfache Intervalle. Jetzt sind es 1,5 Sekunden, und die weiten Intervalle kommen dazu.',
        'So schnell muss es gehen, wenn du beim Spielen nach Gehör mitten im Lied ein Intervall erkennen willst.',
      ],
      examples: [{ item: 'interval:g3:down' }, { item: 'interval:k10:up' }],
      tip: 'Nicht zählen, sondern erkennen: Jedes Intervall hat seinen eigenen Klang. Wenn du zögerst, nimm den ersten Eindruck.',
      confusion:
        'Unter Druck verrutschen die weiten Intervalle gern um eine Oktave. Erst Weite einschätzen, dann den Klang.',
    },
  },
  {
    slug: 'meisterrunde',
    title: 'Meisterrunde',
    summary: 'Alle 75 Intervalle, alle Klangfarben und Lagen, bestanden ab 95 %.',
    section: 6,
    exercise: 'interval.identify',
    kind: 'review',
    newItems: [],
    pool: EVERYTHING,
    fixed: { register: 'wide', voices: ALL_TIMBRES },
    tempoGoalMs: 2500,
    passAt: FINAL_PASS,
    booklet: {
      intro: [
        'Die letzte Einheit des Kurses: alle Intervalle bis zur Doppeloktave, aufwärts, abwärts und zusammen, auf allen Klangfarben und in allen Lagen.',
        'Bestanden ist der Meilenstein erst bei 95 %. Wer das schafft, hört Intervalle wirklich sicher. Halte es danach mit dem Tagestraining frisch.',
      ],
      examples: [
        { item: 'interval:k7:harmonic' },
        { item: 'interval:r11:down' },
        { item: 'interval:k6:up' },
      ],
      tip: 'Ruhig und gleichmäßig antworten. Einordnen (eng, mittel, weit, über die Oktave), dann den Klang benennen.',
      confusion:
        'Die letzten Fehler sind meist alte Bekannte: Quarte/Quinte, kleine/große Sexte, große Septime/Oktave. Wiederhol sie gezielt im Üben-Bereich.',
    },
  },
);

export const intervalsCourse: CourseDef = {
  id: 'intervals',
  title: 'Intervalle',
  description:
    'Abstände zwischen zwei Tönen erkennen, nachspielen, singen und in Folgen hören: von Oktave und Quinte bis zur Doppeloktave in allen Richtungen, Klangfarben und Lagen.',
  core: true,
  units: UNITS,
};
