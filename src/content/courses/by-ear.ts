import { bassItem } from '@/exercises/by-ear/bass';
import { chordsProgItem, chordsSongItem } from '@/exercises/by-ear/chords';
import { LEAD_ITEM, melodyItem, scaleMelodyItem, songItem } from '@/exercises/by-ear/melody';
import type { ItemKey, ParamValue } from '@/exercises/types';
import type { CourseDef, StageDef, UnitDef } from '@/learning/courses/types';

const penta = (length: 2 | 3 | 4 | 5 | 6) => melodyItem('penta', length);
const song = (id: string) => songItem('song', id);
const full = (id: string) => songItem('songfull', id);
const hands = (id: string) => songItem('hands', id);
const handsLong = (id: string) => songItem('handslong', id);
const major2 = scaleMelodyItem('major', 2);
const major4 = scaleMelodyItem('major', 4);
const minor2 = scaleMelodyItem('minor', 2);
const minor4 = scaleMelodyItem('minor', 4);
const transpose2 = scaleMelodyItem('transpose', 2);
const transpose4 = scaleMelodyItem('transpose', 4);

const stage = (
  kind: StageDef['kind'],
  title: string,
  items: readonly ItemKey[],
  questions: number,
  params?: Readonly<Record<string, ParamValue>>,
): StageDef =>
  params ? { kind, title, items, questions, params } : { kind, title, items, questions };

/** Kinderlieder mit kleinen Schritten, dann bekannte Melodien mit Sprüngen. */
const SONGS_EASY = ['entchen', 'haenschen', 'mary', 'jakob'].map(song);
const SONGS_KNOWN = ['morgen', 'ode', 'london', 'jingle'].map(song);
const SONGS_MORE = ['macdonald', 'yankee', 'row', 'stille-nacht'].map(song);
const FIRST_PHRASES = [...SONGS_EASY, ...SONGS_KNOWN, ...SONGS_MORE];

/**
 * Kurs „Nach Gehör spielen“ (KURSE.md 3.9): Melodien im Fünftonraum (Phase 6), dann
 * Volkslieder, Dur und Moll, Bass, Begleitung, Pop-Folgen, Transponieren, ganze Lieder,
 * Jazz-Griffe und neue Stücke mit beiden Händen (Phase 10). Gespielt wird auf der
 * Bildschirmklaviatur oder mit dem MIDI-Keyboard.
 */
const UNITS: UnitDef[] = [
  // ── Abschnitt 1: Erste Schritte ──────────────────────────────────────────
  {
    slug: 'einen-ton-nachspielen',
    title: 'Einen Ton nachspielen',
    summary: 'Startton bekannt, zweiten Ton finden.',
    section: 1,
    exercise: 'byEar.melody',
    kind: 'standard',
    newItems: [penta(2)],
    booklet: {
      intro: [
        'Willkommen beim Kurs, um den sich alles dreht: Songs nach Gehör spielen. Alles beginnt mit einem einzigen Ton. Zuerst klingt der Grundakkord der Tonart, dann zwei Töne. Der erste ist auf der Klaviatur markiert, den zweiten suchst du.',
        'Der zweite Ton liegt im Fünftonraum über dem Grundton, also auf den Stufen 2 bis 5 (in C-Dur d, e, f oder g). Jede Taste, die du tippst, klingt und landet im Feld darüber. Mit „Zurück“ (oder der Rücktaste) löschst du sie wieder – Ausprobieren ist ausdrücklich erlaubt. Gewertet wird erst, wenn du „Prüfen“ drückst.',
      ],
      examples: [{ item: penta(2), note: 'in C-Dur, Startton c¹' }],
      tip: 'Sing den Ton leise nach und vergleiche mit dem Startton: Wie weit liegt er darüber – ein kleiner Schritt oder ein Sprung? Dann taste dich heran.',
    },
  },
  {
    slug: 'drei-ton-motive',
    title: 'Drei-Ton-Motive',
    summary: 'Kurze Motive im Fünftonraum.',
    section: 1,
    exercise: 'byEar.melody',
    kind: 'standard',
    newItems: [penta(3)],
    requires: [{ course: 'degrees', unit: 'dreiklangstoene' }],
    booklet: {
      intro: [
        'Jetzt folgen auf den Startton zwei weitere Töne. Die Motive bewegen sich in Schritten und Terzen im Fünftonraum (Stufen 1 bis 5) und beginnen und enden auf einem Ton des Grundakkords: 1, 3 oder 5.',
        'Hier hilft dir, was du in „Tonstufen“ gelernt hast: Hör jeden Ton als Stufe in der Tonart, nicht als einzelnen Abstand. Die 1 klingt nach Zuhause, die 3 hell, die 5 offen.',
      ],
      examples: [{ item: penta(3), note: 'in C-Dur' }],
      tip: 'Merk dir die Melodie als Kontur: rauf, runter, wie weit? Spiel sie dann Ton für Ton und hör nach jedem Ton, ob er passt.',
    },
  },

  // ── Abschnitt 2: Grundlagen ──────────────────────────────────────────────
  {
    slug: 'melodien-fuenftonraum',
    title: 'Melodien im Fünftonraum',
    summary: '4–6 Töne, auch mit schwarzen Tasten.',
    section: 2,
    exercise: 'byEar.melody',
    kind: 'standard',
    newItems: [penta(4), penta(5), penta(6)],
    params: { keys: 3 },
    booklet: {
      intro: [
        'Längere Melodien mit vier bis sechs Tönen, jetzt auch mit Quartsprüngen (etwa von 1 nach 4 oder von 2 nach 5). Die Tonarten werden bunter: bis zu drei Vorzeichen, also auch mit schwarzen Tasten.',
        'So spielen Musiker nach Gehör: den Grundton finden, die Melodie in kleine Stücke teilen, jedes Stück als Stufen hören und auf die Tasten übertragen.',
      ],
      examples: [
        { item: penta(4), note: 'vier Töne' },
        { item: penta(6), note: 'sechs Töne' },
      ],
      tip: 'Hör dir die Melodie zwei- oder dreimal an, bevor du spielst. Sing sie innerlich mit und teile sie in zwei Hälften.',
      confusion:
        'Schritt oder Terz? Ein Schritt geht zur Nachbartaste der Tonleiter, eine Terz springt über eine Taste der Tonleiter hinweg.',
    },
  },
  {
    slug: 'volkslied-anfaenge',
    title: 'Volkslied-Anfänge',
    summary: 'Gemeinfreie Lieder, erste Phrase.',
    section: 2,
    exercise: 'byEar.melody',
    kind: 'custom',
    newItems: FIRST_PHRASES,
    stages: [
      stage('intro', 'Kinderlieder', SONGS_EASY, 6),
      stage('intro', 'Bekannte Melodien', SONGS_KNOWN, 6),
      stage('intro', 'Noch mehr Lieder', SONGS_MORE, 6),
      stage('practice', 'Alle Liedanfänge', FIRST_PHRASES, 8, { keys: 2 }),
      stage('mix', 'In anderen Tonarten', [...FIRST_PHRASES, penta(5), penta(6)], 8, { keys: 3 }),
      stage('milestone', 'Meilenstein', FIRST_PHRASES, 8, { keys: 3 }),
    ],
    booklet: {
      intro: [
        'Jetzt wird es musikalisch: Du spielst die Anfänge von Liedern, die du kennst – „Alle meine Entchen“, „Hänschen klein“, „Ode an die Freude“ und andere. Alle sind gemeinfrei, also alt genug, dass jeder sie spielen darf.',
        'Der Titel steht über der Aufgabe, der erste Ton ist markiert. Die Lieder klingen nicht immer in C-Dur, sondern in wechselnden Tonarten – genau wie im echten Leben, wenn jemand ein Lied anstimmt. Spiel nach Gehör, nicht nach Erinnerung an Tasten.',
      ],
      examples: [
        { item: song('entchen'), note: 'Alle meine Entchen, in C-Dur' },
        { item: song('ode'), note: 'Ode an die Freude, in C-Dur' },
      ],
      tip: 'Sing die Melodie innerlich mit und frag dich bei jedem Ton: höher oder tiefer, Schritt oder Sprung? Wiederholte Töne (wie „schwimmen auf dem See“) spielst du einfach mehrmals.',
      confusion:
        'Lieder, die du kennst, spielen dir manchmal einen Streich: Man „weiß“ die Melodie und rutscht dabei in die falsche Richtung. Hör dir den Anfang lieber noch einmal an.',
    },
  },
  {
    slug: 'melodien-dur',
    title: 'Melodien in Dur',
    summary: 'Ganze Tonleiter, Sprünge im Dreiklang.',
    section: 2,
    exercise: 'byEar.melody',
    kind: 'custom',
    newItems: [major2, major4],
    stages: [
      stage('intro', 'Zwei Takte', [major2], 8),
      stage('practice', 'Mit schwarzen Tasten', [major2], 10, { keys: 3 }),
      stage('intro', 'Vier Takte', [major4], 6),
      stage('mix', 'Gemischt', [major2, major4, ...SONGS_KNOWN], 8, { keys: 3 }),
      stage('milestone', 'Meilenstein', [major2, major4], 8, { keys: 3 }),
    ],
    booklet: {
      intro: [
        'Bisher blieben die Melodien im Fünftonraum. Jetzt ist die ganze Dur-Tonleiter dabei, auch die 6 und die 7 und Töne unter dem Grundton. Sprünge kommen vor allem im Dreiklang: 1 – 3 – 5 – 8.',
        'Die Melodien sind neu erfunden, du kannst sie also nicht kennen – nur hören. Zwei Takte haben sieben Töne, vier Takte bekommen einen richtigen Rhythmus.',
      ],
      examples: [
        { item: major2, note: 'zwei Takte in C-Dur' },
        { item: major4, note: 'vier Takte in C-Dur' },
      ],
      tip: 'Die 7 will zur 8, die 4 will zur 3. Wenn du einen Ton nicht sofort findest, frag dich, wohin er strebt.',
      confusion:
        'Sprung oder Schritt? Ein Sprung im Dreiklang (1 → 3 → 5) klingt „gebrochen“, wie ein Akkord nacheinander; ein Schritt klingt wie ein Stück Tonleiter.',
    },
  },

  // ── Abschnitt 3: Fortgeschritten ─────────────────────────────────────────
  {
    slug: 'grundtoene-bass',
    title: 'Grundtöne im Bass',
    summary: 'Basslinie aus I, IV, V.',
    section: 3,
    exercise: 'byEar.bass',
    kind: 'custom',
    newItems: [bassItem('tdom', 4), bassItem('tsd', 4), bassItem('tsd', 8)],
    requires: [{ course: 'harmony', unit: 'basslinie-145' }],
    stages: [
      stage('intro', 'I und V', [bassItem('tdom', 4)], 8),
      stage('intro', 'I, IV und V', [bassItem('tsd', 4)], 8),
      stage('practice', 'Vier Akkorde', [bassItem('tdom', 4), bassItem('tsd', 4)], 10, { keys: 2 }),
      stage('vary', 'Acht Akkorde', [bassItem('tdom', 8), bassItem('tsd', 8)], 8, { keys: 2 }),
      stage('milestone', 'Meilenstein', [bassItem('tsd', 4), bassItem('tsd', 8)], 8, { keys: 3 }),
    ],
    booklet: {
      intro: [
        'Die linke Hand beim Klavierspielen beginnt mit den Grundtönen. Du hörst Akkorde aus I, IV und V und spielst den tiefsten Ton jedes Akkords nach – ganz unten auf der Klaviatur.',
        'Der erste Grundton ist markiert, er ist immer die 1. Danach geht es zur 4 oder zur 5. Die Oktave ist egal: Wenn du den richtigen Ton eine Oktave höher triffst, zählt er auch.',
      ],
      examples: [
        { item: bassItem('tdom', 4), note: 'I und V in C-Dur' },
        { item: bassItem('tsd', 4), note: 'I, IV und V in C-Dur' },
      ],
      tip: 'Hör nur auf den Bass, nicht auf die Akkorde darüber. Von der 1 zur 5 klingt es wie ein Quintsprung nach oben (oder eine Quarte nach unten), von der 1 zur 4 wie eine Quarte nach oben (der Anfang von „Here comes the bride“). Zurück von der 4 zur 1 klingt es wie das „Amen“ am Kirchenschluss.',
      confusion:
        'IV oder V? Die V will zurück zur I (Spannung), die IV klingt weicher und offener. Im Bass: Die 4 liegt einen Ganzton unter der 5.',
    },
  },
  {
    slug: 'begleiten-145',
    title: 'Begleiten mit I, IV, V',
    summary: 'Passende Akkorde zur Melodie greifen.',
    section: 3,
    exercise: 'byEar.chords',
    kind: 'custom',
    newItems: [
      chordsProgItem('basic'),
      ...['mary', 'london', 'haenschen', 'entchen', 'macdonald', 'yankee', 'jingle', 'morgen'].map(
        chordsSongItem,
      ),
    ],
    stages: [
      stage('intro', 'Die drei Hauptakkorde', [chordsProgItem('basic')], 6),
      stage('intro', 'Lieder mit I und V', ['mary', 'london'].map(chordsSongItem), 4),
      stage('intro', 'Lieder mit I, IV und V', ['haenschen', 'entchen'].map(chordsSongItem), 4),
      stage(
        'practice',
        'Mehr Lieder',
        ['macdonald', 'yankee', 'jingle', 'morgen'].map(chordsSongItem),
        5,
        { keys: 2 },
      ),
      stage(
        'milestone',
        'Meilenstein',
        ['mary', 'london', 'haenschen', 'entchen', 'macdonald', 'yankee', 'jingle', 'morgen'].map(
          chordsSongItem,
        ),
        5,
        { keys: 2 },
      ),
    ],
    milestoneReplays: 3,
    booklet: {
      intro: [
        'Mit drei Akkorden kannst du unzählige Lieder begleiten: I, IV und V. In C-Dur sind das C-Dur (c e g), F-Dur (f a c) und G-Dur (g h d). Hier hörst du ein Lied mit Begleitung und greifst die Akkorde der Reihe nach.',
        'Tippe die Töne eines Akkords an und drück „Akkord übernehmen“ (oder Enter). Mit dem MIDI-Keyboard schlägst du den Akkord einfach an. Lage und Umkehrung sind egal – Hauptsache, die drei Töne stimmen.',
      ],
      examples: [
        { item: chordsProgItem('basic'), note: 'I – IV – V – I in C-Dur' },
        { item: chordsSongItem('mary'), note: 'Mary Had a Little Lamb: nur I und V' },
      ],
      tip: 'Achte auf den Bass: Er verrät den Akkord. Und wenn die Melodie auf einem Ton lange bleibt, gehört dieser Ton fast immer zum Akkord.',
      confusion:
        'I oder V? Am Ende eines Liedes steht fast immer die I, kurz davor die V. Klingt eine Stelle gespannt, als ob noch etwas kommt, ist es meist die V.',
    },
  },
  {
    slug: 'pop-folgen',
    title: 'Pop-Folgen',
    summary: 'I–V–vi–IV & Co. nachspielen.',
    section: 3,
    exercise: 'byEar.chords',
    kind: 'custom',
    newItems: ['axis', 'fifties', 'sensitive', 'minor-pop', 'andalusian'].map((id) =>
      chordsProgItem(id as 'axis'),
    ),
    requires: [{ course: 'harmony', unit: 'pop-folgen' }],
    stages: [
      stage('intro', 'I – V – vi – IV', [chordsProgItem('axis')], 6),
      stage(
        'intro',
        'Mit vi in der Mitte',
        [chordsProgItem('fifties'), chordsProgItem('sensitive')],
        6,
      ),
      stage(
        'practice',
        'Alle Dur-Folgen',
        ['basic', 'axis', 'fifties', 'sensitive'].map((id) => chordsProgItem(id as 'axis')),
        8,
        { keys: 2 },
      ),
      stage('vary', 'Moll-Folgen', [chordsProgItem('minor-pop'), chordsProgItem('andalusian')], 6, {
        keys: 1,
      }),
      stage(
        'milestone',
        'Meilenstein',
        ['axis', 'fifties', 'sensitive', 'minor-pop', 'andalusian'].map((id) =>
          chordsProgItem(id as 'axis'),
        ),
        8,
        { keys: 2 },
      ),
    ],
    booklet: {
      intro: [
        'Unzählige Popsongs bestehen aus vier Akkorden, die sich immer wiederholen. Die berühmteste Folge ist I – V – vi – IV, in C-Dur: C – G – a – F. Dazu kommen I – vi – IV – V (die „Fünfziger-Folge“) und vi – IV – I – V.',
        'Neu ist die vi: der Moll-Akkord auf der sechsten Stufe, in C-Dur a-Moll (a c e). Am Ende kommen zwei Moll-Folgen dazu: i – VI – III – VII und die „andalusische“ Folge i – VII – VI – V.',
      ],
      examples: [
        { item: chordsProgItem('axis'), note: 'I – V – vi – IV in C-Dur' },
        { item: chordsProgItem('andalusian'), note: 'i – VII – VI – V in a-Moll' },
      ],
      tip: 'Hör zuerst nur auf den Bass und finde die Grundtöne (1, 5, 6, 4). Dann baust du auf jedem Grundton den Dreiklang aus den Tönen der Tonleiter.',
      confusion:
        'vi oder IV? Beide teilen zwei Töne (in C-Dur a und c). Die vi klingt traurig (Moll), die IV hell und offen (Dur).',
    },
  },
  {
    slug: 'moll-melodien',
    title: 'Moll-Melodien',
    summary: 'Melodien in Moll.',
    section: 3,
    exercise: 'byEar.melody',
    kind: 'custom',
    newItems: [minor2, minor4, song('greensleeves'), song('sailor')],
    stages: [
      stage('intro', 'Zwei Takte in Moll', [minor2], 8),
      stage('practice', 'In vielen Tonarten', [minor2], 10, { keys: 3 }),
      stage('intro', 'Moll-Lieder', [song('greensleeves'), song('sailor')], 4),
      stage('intro', 'Vier Takte', [minor4], 6),
      stage('mix', 'Gemischt', [minor2, minor4, song('greensleeves'), song('sailor'), major2], 8, {
        keys: 3,
      }),
      stage('milestone', 'Meilenstein', [minor2, minor4, song('greensleeves')], 8, { keys: 3 }),
    ],
    booklet: {
      intro: [
        'Moll klingt dunkler als Dur, weil die 3, die 6 und oft die 7 einen Halbton tiefer liegen. In a-Moll sind das nur weiße Tasten: a h c d e f g.',
        'Kurz vor dem Grundton wird die 7 oft erhöht (in a-Moll gis statt g) – der Leitton zieht dann stärker zur 1. Dazu kommen zwei alte Lieder in Moll: „Greensleeves“ und „Drunken Sailor“.',
      ],
      examples: [
        { item: minor2, note: 'zwei Takte in a-Moll' },
        { item: song('greensleeves'), note: 'Greensleeves, in a-Moll' },
      ],
      tip: 'Merk dir die kleine Terz über dem Grundton (a → c): Sie ist der Kern des Moll-Klangs. Klingt ein Ton „zu hell“, nimm die Taste einen Halbton tiefer.',
      confusion:
        'g oder gis? Vor dem Grundton (am Schluss) meist gis, in Abwärtslinien (a – g – f – e) meist g.',
    },
  },

  // ── Abschnitt 4: Vertiefung ──────────────────────────────────────────────
  {
    slug: 'melodie-und-akkorde',
    title: 'Melodie und Akkorde',
    summary: 'Rechte Hand Melodie, linke Hand Grundtöne.',
    section: 4,
    exercise: 'byEar.melody',
    kind: 'custom',
    newItems: ['mary', 'london', 'haenschen', 'entchen', 'macdonald', 'yankee'].map(hands),
    stages: [
      stage('intro', 'Mit I und V', ['mary', 'london'].map(hands), 4),
      stage('intro', 'Mit I, IV und V', ['haenschen', 'entchen'].map(hands), 4),
      stage('practice', 'Mehr Lieder', ['macdonald', 'yankee'].map(hands), 4, { keys: 2 }),
      stage(
        'milestone',
        'Meilenstein',
        ['mary', 'london', 'haenschen', 'entchen', 'macdonald', 'yankee'].map(hands),
        5,
        { keys: 2 },
      ),
    ],
    milestoneReplays: 3,
    booklet: {
      intro: [
        'Jetzt spielst du mit beiden Händen: rechts die Melodie, links die Grundtöne der Akkorde. Genau so klingt ein Lied am Klavier schon richtig voll.',
        'Es gibt zwei Klaviaturen: oben die Melodie, unten den Bass. Mit dem MIDI-Keyboard spielst du einfach mit beiden Händen – alles unter dem Teilungspunkt zählt als linke Hand. Gespielt wird die erste Phrase, vier Takte. Die Grundtöne brauchst du nur bei jedem Akkordwechsel, die Oktave ist egal.',
      ],
      examples: [
        { item: hands('mary'), note: 'Mary Had a Little Lamb' },
        { item: hands('entchen'), note: 'Alle meine Entchen' },
      ],
      tip: 'Spiel zuerst die Melodie allein, dann den Bass allein. Erst wenn beide sitzen, achte darauf, wo die Akkorde wechseln – meist am Taktanfang.',
    },
  },
  {
    slug: 'transponieren',
    title: 'Transponieren',
    summary: 'Gehörtes in einer anderen Tonart spielen.',
    section: 4,
    exercise: 'byEar.melody',
    kind: 'custom',
    newItems: [transpose2, transpose4],
    stages: [
      stage('intro', 'Zwei Takte', [transpose2], 8, { keys: 1 }),
      stage('practice', 'Mehr Tonarten', [transpose2], 10, { keys: 3 }),
      stage('intro', 'Vier Takte', [transpose4], 6, { keys: 2 }),
      stage('mix', 'Gemischt', [transpose2, transpose4], 8, { keys: 4 }),
      stage('milestone', 'Meilenstein', [transpose2, transpose4], 8, { keys: 4 }),
    ],
    booklet: {
      intro: [
        'Eine Sängerin möchte das Lied tiefer, der Bandkollege spielt es in einer anderen Tonart – dann musst du transponieren. Du hörst eine Melodie in einer Tonart und spielst sie in einer anderen nach.',
        'Die Zieltonart steht über der Aufgabe, ihr erster Ton ist markiert. „Nur Referenz“ spielt dir den Grundakkord der neuen Tonart.',
      ],
      examples: [{ item: transpose2, note: 'gehört in C-Dur, gespielt in G-Dur' }],
      tip: 'Denk in Stufen, nicht in Tasten: Hör die Melodie als 1 – 3 – 5 – 4 – 3 und spiel dieselben Stufen in der neuen Tonart.',
      confusion:
        'Achte auf die Vorzeichen der neuen Tonart: In G-Dur ist die 7 ein fis, in F-Dur die 4 ein b.',
    },
  },
  {
    slug: 'ganze-volkslieder',
    title: 'Ganze Volkslieder',
    summary: '8–24 Takte mit Begleitung.',
    section: 4,
    exercise: 'byEar.melody',
    kind: 'custom',
    newItems: [
      'mary',
      'london',
      'jakob',
      'entchen',
      'haenschen',
      'macdonald',
      'yankee',
      'row',
      'morgen',
      'ode',
      'jingle',
      'stille-nacht',
    ].map(full),
    stages: [
      stage('intro', 'Kurze Lieder', ['mary', 'london', 'jakob', 'entchen'].map(full), 3),
      stage('intro', 'Weitere Lieder', ['haenschen', 'macdonald', 'yankee', 'row'].map(full), 3),
      stage('intro', 'Große Melodien', ['morgen', 'ode', 'jingle', 'stille-nacht'].map(full), 3),
      stage(
        'mix',
        'In anderen Tonarten',
        ['entchen', 'haenschen', 'yankee', 'morgen', 'ode', 'jingle'].map(full),
        4,
        { keys: 3 },
      ),
      stage(
        'milestone',
        'Meilenstein',
        ['london', 'haenschen', 'macdonald', 'morgen', 'ode', 'stille-nacht'].map(full),
        4,
        { keys: 3 },
      ),
    ],
    milestoneReplays: 4,
    booklet: {
      intro: [
        'Jetzt spielst du ganze Lieder: acht bis vierundzwanzig Takte, mit Begleitung. Das ist schon richtiges Musizieren nach Gehör.',
        'Lass dir Zeit. Hör das Lied ganz an, dann spiel es Phrase für Phrase. Mit „Langsamer“ und „Nochmal“ kannst du schwierige Stellen so oft hören, wie du willst – nur im Meilenstein sind die Wiederholungen gezählt.',
      ],
      examples: [
        { item: full('mary'), note: 'Mary Had a Little Lamb, mit Begleitung' },
        { item: full('stille-nacht'), note: 'Stille Nacht, im 6/8-Takt' },
      ],
      tip: 'Viele Lieder wiederholen ihre erste Phrase am Ende (zum Beispiel „Hänschen klein“ oder „Ode an die Freude“). Erkennst du die Wiederholung, hast du die Hälfte schon.',
    },
  },

  // ── Abschnitt 5: Prüfungsniveau ──────────────────────────────────────────
  {
    slug: 'ii-v-i-voicings',
    title: 'ii–V–I mit Voicings',
    summary: 'Jazz-Griffe nach Gehör.',
    section: 5,
    exercise: 'byEar.chords',
    kind: 'custom',
    newItems: [
      chordsProgItem('two-five-one'),
      chordsProgItem('turnaround'),
      chordsProgItem('two-five-one-minor'),
    ],
    requires: [{ course: 'harmony', unit: 'ii-v-i' }],
    stages: [
      stage('intro', 'ii – V – I in Dur', [chordsProgItem('two-five-one')], 6),
      stage('practice', 'In vielen Tonarten', [chordsProgItem('two-five-one')], 8, { keys: 3 }),
      stage('intro', 'Turnaround', [chordsProgItem('turnaround')], 5),
      stage('intro', 'ii – V – i in Moll', [chordsProgItem('two-five-one-minor')], 5),
      stage(
        'mix',
        'Gemischt',
        ['two-five-one', 'turnaround', 'two-five-one-minor'].map((id) =>
          chordsProgItem(id as 'turnaround'),
        ),
        8,
        { keys: 4 },
      ),
      stage(
        'milestone',
        'Meilenstein',
        ['two-five-one', 'turnaround', 'two-five-one-minor'].map((id) =>
          chordsProgItem(id as 'turnaround'),
        ),
        8,
        { keys: 5 },
      ),
    ],
    booklet: {
      intro: [
        'Im Jazz klingen die Akkorde als Vierklänge: Dm7 – G7 – Cmaj7 ist die ii – V – I in C-Dur. Pianisten greifen sie oft ohne Grundton (den spielt der Bass) und mit None oder Tredezime – so entstehen weiche „Voicings“.',
        'Hier zählt jeder Griff, der Terz und Septime enthält; Grundton und reine Quinte dürfen fehlen, None und Tredezime dürfen dazu. Beim halbverminderten Akkord in Moll gehört die verminderte Quinte dazu.',
      ],
      examples: [
        { item: chordsProgItem('two-five-one'), note: 'Dm7 – G7 – Cmaj7' },
        { item: chordsProgItem('two-five-one-minor'), note: 'Hø7 – E7 – am7' },
      ],
      tip: 'Von Akkord zu Akkord bewegen sich Terz und Septime nur einen Halbton oder bleiben liegen: In Dm7 – G7 wird das c (Septime von Dm7) zum h (Terz von G7). Such diese kleinen Schritte.',
      confusion:
        'Maj7 oder 7? Die große Septime (in Cmaj7 das h) liegt einen Halbton unter dem Grundton und klingt schwebend; die kleine Septime (in C7 das b) will sich auflösen.',
    },
  },
  {
    slug: 'lead-sheet',
    title: 'Lead Sheet nach Gehör',
    summary: 'Melodie und Harmonik eines neuen Stücks.',
    section: 5,
    exercise: 'byEar.melody',
    kind: 'custom',
    newItems: [LEAD_ITEM, ...['ode', 'jingle', 'stille-nacht', 'morgen'].map(handsLong)],
    stages: [
      stage('intro', 'Neue Stücke', [LEAD_ITEM], 4),
      stage('practice', 'In vielen Tonarten', [LEAD_ITEM], 5, { keys: 3 }),
      stage(
        'vary',
        'Bekannte Lieder',
        ['ode', 'jingle', 'stille-nacht', 'morgen'].map(handsLong),
        4,
        {
          keys: 2,
        },
      ),
      stage(
        'mix',
        'Gemischt',
        [LEAD_ITEM, ...['ode', 'jingle', 'stille-nacht'].map(handsLong)],
        5,
        {
          keys: 3,
        },
      ),
      stage('milestone', 'Meilenstein', [LEAD_ITEM], 5, { keys: 4 }),
    ],
    milestoneReplays: 4,
    booklet: {
      intro: [
        'Ein Lead Sheet ist das, womit Bands arbeiten: die Melodie und darüber die Akkorde. Hier hörst du ein Stück, das du noch nie gehört hast, und schreibst es mit beiden Händen „ab“ – rechts die Melodie, links die Grundtöne der Akkorde.',
        'Die Harmonien stammen aus I, IV, V und vi, also allem, was du bisher kennst. Wenn du das schaffst, kannst du einfache Songs nach Gehör spielen – das Ziel dieses Kurses.',
      ],
      examples: [{ item: LEAD_ITEM, note: 'vier Takte in C-Dur' }],
      tip: 'Arbeite in drei Durchgängen: erst die Melodie, dann die Grundtöne, dann prüfen, ob beide zusammenpassen. Wo die Melodie lange auf einem Ton liegt, gehört er fast immer zum Akkord.',
    },
  },
];

export const byEarCourse: CourseDef = {
  id: 'by-ear',
  title: 'Nach Gehör spielen',
  description:
    'Melodien, Bass und Akkorde hören und auf der Klaviatur nachspielen – von zwei Tönen bis zum Lead Sheet. Mit MIDI-Keyboard oder Bildschirmklaviatur.',
  core: true,
  // Nachspielen dauert länger als Benennen: weniger Fragen, mehr Wiederholungen.
  jump: { questions: 10, replays: 3 },
  units: UNITS,
};
