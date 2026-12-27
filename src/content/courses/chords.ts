import { ALL_CHORD_TYPES, chordItem, chordItems } from '@/exercises/chords/items';
import { inversionItem, inversionItems } from '@/exercises/chords/inversion';
import { outerItem, outerItems } from '@/exercises/chords/outer-voice';
import { chordPlayItem, chordPlayItems } from '@/exercises/chords/play';
import { CHORD_TONES, chordToneItem, type ChordTone } from '@/exercises/sing/chord-tones';
import type { CourseDef, UnitDef } from '@/learning/courses/types';
import { chordType, type ChordTypeId } from '@/theory/chords';
import { ALL_TIMBRES, FINAL_PASS, MASTER_PASS } from './mastery';

const c = (type: ChordTypeId) => chordItem(type);

/** Akkordtöne singen (Einheit 16): Dreiklangstöne in Dur und Moll, dazu alle vier im Septakkord. */
const TRIAD_TONES: readonly ChordTone[] = ['root', 'third', 'fifth'];
const singTones = (type: 'dur' | 'moll' | 'dom7', tones: readonly ChordTone[] = TRIAD_TONES) =>
  tones.map((tone) => chordToneItem(type, tone));

/** Prüfungsauswahl für die letzte Einheit: alles Wichtige, ohne seltene Spezialfälle. */
const EXAM_TYPES: readonly ChordTypeId[] = [
  'dur',
  'moll',
  'verm',
  'uebm',
  'sus4',
  'maj7',
  'dom7',
  'm7',
  'm7b5',
  'dim7',
  'mMaj7',
  '6',
  '9',
  'm9',
  '7b9',
  '7alt',
];

const UNITS: UnitDef[] = [
  // ── Abschnitt 1–2: Dreiklänge ────────────────────────────────────────────
  {
    slug: 'dur-moll',
    title: 'Dur oder Moll?',
    summary: 'Die wichtigste Unterscheidung: hell und offen gegen weich und dunkel.',
    section: 1,
    exercise: 'chord.quality',
    kind: 'standard',
    newItems: [c('dur'), c('moll')],
    booklet: {
      intro: [
        'Ein Dreiklang besteht aus drei Tönen: Grundton, Terz und Quinte. Ob er nach Dur oder Moll klingt, entscheidet allein die Terz. Bei Dur liegt eine große Terz über dem Grundton, bei Moll eine kleine.',
        'Dur klingt hell, offen und fest, Moll weicher, dunkler, oft etwas traurig. Hier hörst du beide in enger Lage: alle drei Töne dicht beieinander, der Grundton unten.',
      ],
      examples: [
        { item: c('dur'), note: 'C-Dur: c¹ e¹ g¹' },
        { item: c('moll'), note: 'c-Moll: c¹ es¹ g¹' },
      ],
      tip: 'Sing nach dem Akkord den mittleren Ton. Liegt er eher hoch und strahlend, ist es Dur; liegt er gedrückt und tiefer, ist es Moll. „Arpeggiert“ spielt die Töne nacheinander, dann hörst du die Terz besser.',
      confusion:
        'Bei sehr tiefen Akkorden verschwimmt die Terz. Achte auf die Farbe des Gesamtklangs, nicht auf einzelne Töne.',
    },
  },
  {
    slug: 'dur-moll-ueberall',
    title: 'Dur oder Moll überall',
    summary: 'Dur und Moll in allen Lagen und Umkehrungen, hoch und tief.',
    section: 2,
    exercise: 'chord.quality',
    kind: 'review',
    newItems: [],
    pool: [c('dur'), c('moll')],
    params: { voicings: ['close', 'open'], inversions: true },
    booklet: {
      intro: [
        'In echter Musik liegt der Grundton nicht immer unten, und die Töne sind nicht immer eng zusammen. Jetzt kommen Dur und Moll auch umgekehrt (ein anderer Akkordton im Bass) und in weiter Lage (Töne über mehr als eine Oktave verteilt).',
        'Der Charakter bleibt: Dur bleibt hell, Moll bleibt weich. Genau diesen Charakter sollst du unabhängig von der Verteilung erkennen.',
      ],
      examples: [
        { item: c('dur'), note: 'Dur in Grundstellung' },
        { item: c('moll'), note: 'Moll in Grundstellung' },
      ],
      tip: 'Hör nicht auf den Bass, sondern auf die Gesamtfarbe. Wenn du unsicher bist: „Arpeggiert“ anhören und den Akkord in Gedanken zurück in die Grundstellung schieben.',
      confusion:
        'Ein Dur-Akkord mit der Quinte im Bass kann kurz offen und leer wirken. Die große Terz darin bleibt trotzdem hell.',
    },
  },
  {
    slug: 'vermindert',
    title: 'Vermindert',
    summary: 'Der enge, dunkle Dreiklang aus zwei kleinen Terzen.',
    section: 2,
    exercise: 'chord.quality',
    kind: 'standard',
    newItems: [c('verm')],
    booklet: {
      intro: [
        'Der verminderte Dreiklang besteht aus zwei kleinen Terzen übereinander. Zwischen Grundton und Quinte liegt dadurch ein Tritonus statt einer reinen Quinte.',
        'Er klingt eng, gespannt und unruhig, als wolle er sich unbedingt irgendwohin auflösen. In Dur steht er auf der 7. Stufe (in C-Dur: h–d–f).',
      ],
      examples: [
        { item: c('verm'), note: 'C°: c¹ es¹ ges¹' },
        { item: c('moll'), note: 'zum Vergleich: c-Moll' },
      ],
      tip: 'Moll mit „zusammengedrückter“ Quinte: Klingt es wie Moll, nur enger und spannungsvoller, ist es vermindert.',
      confusion:
        'Vermindert und Moll teilen die kleine Terz. Der Unterschied ist die Quinte: rein (Moll) oder vermindert (vermindert).',
    },
  },
  {
    slug: 'uebermaessig',
    title: 'Übermäßig',
    summary: 'Der schwebende Dreiklang aus zwei großen Terzen.',
    section: 2,
    exercise: 'chord.quality',
    kind: 'standard',
    newItems: [c('uebm')],
    booklet: {
      intro: [
        'Der übermäßige Dreiklang besteht aus zwei großen Terzen übereinander. Die Quinte ist um einen Halbton erhöht.',
        'Er klingt schwebend, unwirklich, ein wenig wie in einem Traum oder einer Filmmusik. Weil alle Abstände gleich groß sind, hat er kein klares Oben und Unten.',
      ],
      examples: [
        { item: c('uebm'), note: 'C+: c¹ e¹ gis¹' },
        { item: c('dur'), note: 'zum Vergleich: C-Dur' },
      ],
      tip: 'Dur, aber die Quinte will weiter nach oben. Wenn der Akkord „ungelöst schwebt“, ist er übermäßig.',
      confusion:
        'Übermäßig wird oft mit Dur verwechselt, weil die große Terz gleich ist. Achte auf die oberste Spannung: Bei Dur ruht sie, bei übermäßig drängt sie.',
    },
  },
  {
    slug: 'alle-dreiklaenge',
    title: 'Alle vier Dreiklänge',
    summary: 'Dur, Moll, vermindert und übermäßig gemischt, in allen Lagen.',
    section: 2,
    exercise: 'chord.quality',
    kind: 'review',
    newItems: [],
    pool: chordItems(['dur', 'moll', 'verm', 'uebm']),
    params: { voicings: ['close', 'open'], inversions: true },
    booklet: {
      intro: [
        'Jetzt kommen alle vier Dreiklänge gemischt, auch umgekehrt und in weiter Lage. Das ist die Grundlage für alles, was mit Akkorden zu tun hat.',
        'Ordne sie nach Spannung: Dur (ruhig, hell), Moll (ruhig, weich), vermindert (eng, dunkel gespannt), übermäßig (weit, hell gespannt).',
      ],
      examples: [{ item: c('dur') }, { item: c('moll') }, { item: c('verm') }, { item: c('uebm') }],
      tip: 'Erst fragen: Ruht der Akkord oder ist er gespannt? Ruhig → Dur oder Moll. Gespannt → vermindert oder übermäßig. Dann hell oder dunkel.',
      confusion:
        'Vermindert und übermäßig klingen beide „komisch“. Vermindert ist eng und dunkel, übermäßig weit und hell.',
    },
  },
  {
    slug: 'dreiklaenge-greifen',
    title: 'Dreiklänge nachspielen',
    summary: 'Gehörten Dreiklang auf der Klaviatur greifen.',
    section: 2,
    exercise: 'chord.play',
    kind: 'standard',
    newItems: chordPlayItems(['dur', 'moll', 'verm', 'uebm']),
    requires: [{ course: 'theory', unit: 'schwarze-tasten' }],
    booklet: {
      intro: [
        'Jetzt wird gespielt: Du hörst einen Dreiklang, der Grundton ist auf der Klaviatur markiert. Tippe die übrigen Töne an und prüfe.',
        'Bauplan in Halbtönen ab dem Grundton: Dur 4 + 3, Moll 3 + 4, vermindert 3 + 3, übermäßig 4 + 4. Die Oktave ist egal, es zählen die richtigen Töne.',
      ],
      examples: [
        { item: chordPlayItem('dur'), note: 'Grundton, 4 Halbtöne, 3 Halbtöne' },
        { item: chordPlayItem('moll'), note: 'Grundton, 3 Halbtöne, 4 Halbtöne' },
      ],
      tip: 'Erst hören, welche Art es ist, dann bauen. Mit „Deine Antwort“ hörst du deinen Griff und vergleichst ihn mit dem Original.',
      confusion:
        'Wer bei Dur die kleine Terz greift, hat Moll gebaut. Zähl die Halbtöne vom Grundton zur Terz: vier für Dur, drei für Moll.',
    },
  },

  // ── Abschnitt 3: Vorhalte, Umkehrungen, Septakkorde ──────────────────────
  {
    slug: 'sus',
    title: 'sus2 und sus4',
    summary: 'Vorhaltsakkorde ohne Terz: weder Dur noch Moll.',
    section: 3,
    exercise: 'chord.quality',
    kind: 'standard',
    newItems: [c('sus2'), c('sus4')],
    booklet: {
      intro: [
        'Bei sus-Akkorden fehlt die Terz. Sie wird durch die Sekunde (sus2) oder die Quarte (sus4) ersetzt. „sus“ kommt von „suspended“: Der Akkord hängt in der Schwebe.',
        'Ohne Terz ist der Akkord weder Dur noch Moll. sus4 klingt gespannt und will sich in Dur auflösen, sus2 klingt offen und luftig.',
      ],
      examples: [
        { item: c('sus2'), note: 'Csus2: c¹ d¹ g¹' },
        { item: c('sus4'), note: 'Csus4: c¹ f¹ g¹' },
      ],
      tip: 'Kannst du dich nicht zwischen Dur und Moll entscheiden, ist es oft sus. sus4 drückt nach unten zur Terz, sus2 schwebt.',
      confusion:
        'sus2 und sus4 können dieselben Töne haben: Csus2 (c d g) und Gsus4 (g c d). Hör auf den Bass: Was liegt direkt darüber, eine Sekunde oder eine Quarte?',
    },
  },
  {
    slug: 'sextakkord',
    title: 'Grundstellung oder Sextakkord?',
    summary: 'Die erste Umkehrung hören: Terz im Bass.',
    section: 3,
    exercise: 'chord.inversion',
    kind: 'standard',
    newItems: [inversionItem(3, 0), inversionItem(3, 1)],
    booklet: {
      intro: [
        'Ein Dreiklang kann umgekehrt werden: Ein anderer Akkordton liegt unten. Grundstellung heißt Grundton im Bass. Beim Sextakkord (erste Umkehrung) liegt die Terz im Bass.',
        'Der Name kommt vom Abstand Bass bis Grundton: eine Sexte. Der Sextakkord klingt leichter und beweglicher, die Grundstellung fest und geerdet.',
      ],
      examples: [
        { item: inversionItem(3, 0), note: 'c¹ e¹ g¹' },
        { item: inversionItem(3, 1), note: 'e¹ g¹ c²' },
      ],
      tip: 'Sing den tiefsten Ton und dann den Grundton des Akkords. Sind sie gleich, ist es die Grundstellung. Musst du nach oben springen, ist es eher ein Sextakkord.',
      confusion:
        'Achtung, Namensfalle: „Sextakkord“ meint hier die Umkehrung, nicht einen Akkord mit Sexte (6). Der kommt später.',
    },
  },
  {
    slug: 'quartsextakkord',
    title: 'Quartsextakkord',
    summary: 'Alle drei Lagen eines Dreiklangs: Quinte im Bass.',
    section: 3,
    exercise: 'chord.inversion',
    kind: 'standard',
    newItems: [inversionItem(3, 2)],
    booklet: {
      intro: [
        'Beim Quartsextakkord (zweite Umkehrung) liegt die Quinte im Bass. Darüber stehen eine Quarte und eine Sexte, daher der Name.',
        'Er klingt am wenigsten stabil, fast schwebend. In der Klassik steht er gern kurz vor dem Schluss einer Kadenz und drängt zur Dominante.',
      ],
      examples: [
        { item: inversionItem(3, 2), note: 'g¹ c² e²' },
        { item: inversionItem(3, 0), note: 'zum Vergleich: Grundstellung' },
      ],
      tip: 'Die Quarte direkt über dem Bass macht den Quartsextakkord unruhig. Hörst du unten eine Quarte, ist es meist die zweite Umkehrung.',
      confusion:
        'Sextakkord und Quartsextakkord klingen beide leichter als die Grundstellung. Unten eine Terz: Sextakkord. Unten eine Quarte: Quartsextakkord.',
    },
  },
  {
    slug: 'aussenstimmen',
    title: 'Bass und Oberstimme',
    summary: 'Welcher Akkordton liegt ganz unten, welcher ganz oben?',
    section: 3,
    exercise: 'chord.outerVoice',
    kind: 'standard',
    newItems: [...outerItems('bass'), ...outerItems('top')],
    introGroups: [outerItems('bass'), outerItems('top')],
    booklet: {
      intro: [
        'In einem vierstimmigen Satz sind die Außenstimmen am wichtigsten: der Bass (ganz unten) und die Oberstimme (ganz oben, meist die Melodie).',
        'Du hörst einen Dur- oder Moll-Akkord mit vier Tönen. Die Frage ist, welcher Akkordton unten oder oben liegt: Grundton, Terz oder Quinte.',
      ],
      examples: [
        { item: outerItem('top', 1), note: 'Grundton oben: klingt abgeschlossen' },
        { item: outerItem('top', 3), note: 'Terz oben: klingt weich, offen' },
        { item: outerItem('top', 5), note: 'Quinte oben: klingt leer, schwebend' },
      ],
      tip: 'Sing den obersten (oder tiefsten) Ton und dann den Grundton des Akkords. Wie weit liegen sie auseinander? Gleich: Grundton. Eine Terz: Terz. Eine Quinte: Quinte.',
      confusion:
        'Grundton und Quinte oben werden oft verwechselt. Der Grundton oben klingt wie ein Schluss, die Quinte oben wie ein Komma.',
    },
  },
  {
    slug: 'dur-dom7',
    title: 'Dur oder Dominantseptakkord?',
    summary: 'Der erste Vierklang: Dur mit kleiner Septime.',
    section: 3,
    exercise: 'chord.quality',
    kind: 'standard',
    newItems: [c('dom7')],
    related: [c('dur')],
    requires: [{ course: 'intervals', unit: 'septimen-up' }],
    booklet: {
      intro: [
        'Legt man auf einen Dur-Dreiklang noch eine kleine Septime, entsteht der Dominantseptakkord (kurz: 7, z. B. G7). Er ist der wichtigste Vierklang überhaupt.',
        'Er klingt gespannt und will sich auflösen, meist eine Quinte tiefer (G7 → C). Im Blues dagegen bleibt er einfach stehen und klingt rau und lässig.',
      ],
      examples: [
        { item: c('dom7'), note: 'C7: c¹ e¹ g¹ b¹' },
        { item: c('dur'), note: 'zum Vergleich: C-Dur' },
      ],
      tip: 'Hörst du in einem Dur-Klang eine zusätzliche „Reibung“ oben, die weiterwill? Dann ist es der Septakkord.',
      confusion:
        'Bei hohen Lagen kann die Septime im Klang untergehen. Nutze „Arpeggiert“: Der vierte Ton ist dann deutlich zu hören.',
    },
  },
  {
    slug: 'maj7-dom7',
    title: 'maj7 oder 7?',
    summary: 'Große gegen kleine Septime im Akkord.',
    section: 3,
    exercise: 'chord.quality',
    kind: 'standard',
    newItems: [c('maj7')],
    related: [c('dom7')],
    booklet: {
      intro: [
        'Der große Septakkord (maj7, auch Δ7) ist Dur mit großer Septime. Die Septime liegt nur einen Halbton unter der Oktave des Grundtons.',
        'Er klingt weich, warm und schwebend, typisch für Jazz, Bossa Nova und Pop-Balladen. Er will sich nicht auflösen, er ruht in seiner Farbe.',
      ],
      examples: [
        { item: c('maj7'), note: 'Cmaj7: c¹ e¹ g¹ h¹' },
        { item: c('dom7'), note: 'C7: c¹ e¹ g¹ b¹' },
      ],
      tip: 'maj7 = träumerisch, ruhig. 7 = drängend, bluesig. Frag dich: Will der Akkord weiter (7) oder darf er bleiben (maj7)?',
      confusion:
        'Beide haben Dur unten. Der Unterschied ist ein einziger Halbton in der Septime. Arpeggiert hörst du ihn am besten: oben fast der Grundton (maj7) oder klar darunter (7).',
    },
  },
  {
    slug: 'm7-m7b5',
    title: 'm7 oder m7♭5?',
    summary: 'Moll-Septakkord gegen halbvermindert.',
    section: 3,
    exercise: 'chord.quality',
    kind: 'standard',
    newItems: [c('m7'), c('m7b5')],
    booklet: {
      intro: [
        'Der Moll-Septakkord (m7) ist Moll mit kleiner Septime. Er klingt weich, rund und entspannt, typisch für Soul, Funk und Jazz.',
        'Der halbverminderte Septakkord (m7♭5, auch ø) ist ein verminderter Dreiklang mit kleiner Septime. Er klingt dunkler und gespannter. In Moll steht er auf der 2. Stufe (ii in ii–V–i).',
      ],
      examples: [
        { item: c('m7'), note: 'Cm7: c¹ es¹ g¹ b¹' },
        { item: c('m7b5'), note: 'Cm7♭5: c¹ es¹ ges¹ b¹' },
      ],
      tip: 'Beide sind „Moll mit Septime“. Hörst du unter der Weichheit noch eine scharfe, enge Spannung, ist die Quinte vermindert: m7♭5.',
      confusion:
        'm7♭5 klingt wie ein Moll-Sextakkord (m6) eines anderen Grundtons. Bleib beim Gesamtcharakter: düster gespannt = m7♭5.',
    },
  },
  {
    slug: 'dim7',
    title: 'Vermindert 7',
    summary: 'Der vollverminderte Septakkord aus lauter kleinen Terzen.',
    section: 3,
    exercise: 'chord.quality',
    kind: 'standard',
    newItems: [c('dim7')],
    booklet: {
      intro: [
        'Der verminderte Septakkord (°7) besteht aus drei kleinen Terzen übereinander, und von der Septime bis zur Oktave klingt es wieder wie eine kleine Terz. Alle Abstände sind gleich, deshalb klingt er in jeder Umkehrung gleich.',
        'Er ist der dramatischste aller Akkorde: Stummfilm-Schurke, Gewitter, Spannung pur. In Moll steht er auf der 7. Stufe (harmonisches Moll).',
      ],
      examples: [
        { item: c('dim7'), note: 'C°7: c¹ es¹ ges¹ heses¹ (klingt wie a)' },
        { item: c('m7b5'), note: 'zum Vergleich: Cm7♭5' },
      ],
      tip: 'Klingt der Akkord nach Horrorfilm und lässt sich keinem Grundton zuordnen, ist es meist °7.',
      confusion:
        '°7 und m7♭5 unterscheiden sich nur in der Septime (vermindert gegen klein). °7 ist symmetrisch und noch unruhiger.',
    },
  },
  {
    slug: 'alle-septakkorde',
    title: 'Alle Septakkorde',
    summary: 'maj7, 7, m7, m7♭5 und °7 gemischt.',
    section: 3,
    exercise: 'chord.quality',
    kind: 'review',
    newItems: [],
    pool: chordItems(['maj7', 'dom7', 'm7', 'm7b5', 'dim7']),
    params: { inversions: true },
    booklet: {
      intro: [
        'Die fünf wichtigsten Vierklänge gemischt, auch umgekehrt. Diese fünf decken fast alles ab, was in Jazz, Pop und Klassik vorkommt.',
        'Sortiere sie in zwei Schritten: Erst Dur- oder Moll-Unterbau, dann die Septime und die Quinte.',
      ],
      examples: [
        { item: c('maj7') },
        { item: c('dom7') },
        { item: c('m7') },
        { item: c('m7b5') },
        { item: c('dim7') },
      ],
      tip: 'Hell und ruhig: maj7. Hell und drängend: 7. Weich und ruhig: m7. Dunkel gespannt: m7♭5. Dramatisch: °7.',
      confusion:
        'Die häufigsten Paare: maj7 gegen 7 und m7♭5 gegen °7. Übe sie im Kontrast-Training.',
    },
  },

  {
    slug: 'akkordtoene-singen',
    title: 'Akkordtöne singen',
    summary: 'Grundton, Terz, Quinte und Septime aus einem gehörten Akkord singen.',
    section: 3,
    exercise: 'chord.singTones',
    kind: 'custom',
    newItems: [...singTones('dur'), ...singTones('moll'), ...singTones('dom7', CHORD_TONES)],
    fixed: { register: 'normal', voices: ['piano'] },
    requires: [{ course: 'singing', unit: 'ton-treffen' }],
    stages: [
      {
        kind: 'intro',
        title: 'Durdreiklang',
        items: singTones('dur'),
        questions: 6,
      },
      {
        kind: 'practice',
        title: 'Molldreiklang',
        items: singTones('moll'),
        questions: 6,
      },
      {
        kind: 'practice',
        title: 'Dominantseptakkord',
        items: singTones('dom7', CHORD_TONES),
        questions: 6,
      },
      {
        kind: 'mix',
        title: 'Alles gemischt',
        items: [...singTones('dur'), ...singTones('moll'), ...singTones('dom7', CHORD_TONES)],
        questions: 8,
      },
      {
        kind: 'milestone',
        title: 'Meilenstein',
        items: [...singTones('dur'), ...singTones('moll'), ...singTones('dom7', CHORD_TONES)],
        questions: 8,
      },
    ],
    booklet: {
      intro: [
        'Ein Akkord erklingt, und du singst einen Ton daraus: Grundton, Terz, Quinte oder Septime. So hörst du Akkorde nicht nur als Farbe, sondern als einzelne Töne – genau das brauchst du, um Begleitungen nach Gehör zu greifen.',
        'Die App hört über das Mikrofon zu (Kopfhörer auf!) und legt alle Töne in deinen Stimmumfang. Den Akkord kannst du auch gebrochen anhören.',
      ],
      examples: [
        { item: chordToneItem('dur', 'third'), note: 'Durterz' },
        { item: chordToneItem('moll', 'third'), note: 'Mollterz' },
        { item: chordToneItem('dom7', 'seventh'), note: 'Septime' },
      ],
      tip: 'Sing den Akkord leise von unten durch – Grundton, Terz, Quinte, Septime – und bleib auf dem gefragten Ton stehen.',
      confusion:
        'Der Grundton ist nicht immer der höchste oder tiefste Ton, den du hörst. Such den Ton, auf dem der Akkord ruht.',
    },
  },

  // ── Abschnitt 4: Farben und Lagen ────────────────────────────────────────
  {
    slug: 'sexte',
    title: 'Akkorde mit Sexte',
    summary: '6 und m6: Dur und Moll mit großer Sexte.',
    section: 4,
    exercise: 'chord.quality',
    kind: 'standard',
    newItems: [c('6'), c('m6')],
    booklet: {
      intro: [
        'Statt einer Septime kann man auch eine große Sexte dazunehmen. So entstehen C6 (Dur mit Sexte) und Cm6 (Moll mit Sexte).',
        'C6 klingt süß und nostalgisch, wie ein Swing-Schlussakkord. Cm6 klingt geheimnisvoll, ein wenig nach Film noir oder Bossa Nova.',
      ],
      examples: [
        { item: c('6'), note: 'C6: c¹ e¹ g¹ a¹' },
        { item: c('m6'), note: 'Cm6: c¹ es¹ g¹ a¹' },
      ],
      tip: 'Die Sexte liegt einen Ganzton über der Quinte. Klingt der Akkord voll, aber ohne Septimen-Spannung, ist es oft ein Sexten-Akkord.',
      confusion:
        'C6 hat dieselben Töne wie Am7. Was du hörst, hängt am Bass: Liegt c unten, ist es C6. Und nicht verwechseln: „Sextakkord“ heißt in der Klassik die erste Umkehrung.',
    },
  },
  {
    slug: 'seltene-vierklaenge',
    title: 'Seltene Vierklänge',
    summary: 'mMaj7, 7sus4 und maj7♯5.',
    section: 4,
    exercise: 'chord.quality',
    kind: 'standard',
    newItems: [c('mMaj7'), c('7sus4'), c('maj7s5')],
    booklet: {
      intro: [
        'Drei besondere Farben: Moll mit großer Septime (mMaj7) klingt wie ein Agentenfilm. Der 7sus4 ist ein Dominantseptakkord mit Quarte statt Terz, er klingt offen und modern. maj7♯5 ist übermäßig mit großer Septime, schwebend und schillernd.',
        'Alle drei kommen in Jazz und Filmmusik vor. Wichtig ist, ihren Charakter zu kennen und sie von den Grundformen zu trennen.',
      ],
      examples: [
        { item: c('mMaj7'), note: 'CmMaj7: c¹ es¹ g¹ h¹' },
        { item: c('7sus4'), note: 'C7sus4: c¹ f¹ g¹ b¹' },
        { item: c('maj7s5'), note: 'Cmaj7♯5: c¹ e¹ gis¹ h¹' },
      ],
      tip: 'Moll plus „Leitton nach oben“ = mMaj7. Keine Terz, aber Septime = 7sus4. Übermäßig plus große Septime = maj7♯5.',
      confusion:
        'mMaj7 wird oft mit m7 verwechselt, 7sus4 mit sus4. Die Septime macht den Unterschied: groß, klein oder gar keine.',
    },
  },
  {
    slug: 'vierklang-umkehrungen',
    title: 'Vierklang-Umkehrungen',
    summary: 'Grundstellung bis dritte Umkehrung eines Septakkords.',
    section: 4,
    exercise: 'chord.inversion',
    kind: 'standard',
    newItems: inversionItems(4),
    booklet: {
      intro: [
        'Vierklänge haben vier Lagen: Grundstellung, Quintsextakkord (Terz im Bass), Terzquartakkord (Quinte im Bass) und Sekundakkord (Septime im Bass).',
        'Die Namen beschreiben wieder Intervalle über dem Bass. Am leichtesten erkennst du den Sekundakkord: Die Septime unten reibt sich direkt mit dem Grundton darüber.',
      ],
      examples: [
        { item: inversionItem(4, 0), note: 'C7: c¹ e¹ g¹ b¹' },
        { item: inversionItem(4, 1), note: 'e¹ g¹ b¹ c²: Terz unten' },
        { item: inversionItem(4, 2), note: 'g¹ b¹ c² e²: Quinte unten' },
        { item: inversionItem(4, 3), note: 'b¹ c² e² g²: Septime unten, Reibung' },
      ],
      tip: 'Hör zuerst auf die unterste Reibung: Eine Sekunde direkt über dem Bass bedeutet Sekundakkord. Sonst wie bei Dreiklängen: Terz unten, Quinte unten oder Grundton unten.',
      confusion:
        'Quintsextakkord und Terzquartakkord sind am schwersten zu trennen. Sing vom Bass zum Grundton: eine Sexte (Terz im Bass) oder eine Quarte (Quinte im Bass)?',
    },
  },
  {
    slug: 'lagen',
    title: 'Lagen: eng, weit, Drop-2',
    summary: 'Gleicher Akkord, andere Verteilung der Töne.',
    section: 4,
    exercise: 'chord.quality',
    kind: 'review',
    newItems: [],
    pool: chordItems(['maj7', 'dom7', 'm7', 'm7b5']),
    params: { voicings: ['close', 'open', 'drop2'], inversions: true },
    booklet: {
      intro: [
        'Pianisten und Arrangeure verteilen Akkordtöne auf verschiedene Weise. Enge Lage: alle Töne dicht beieinander. Weite Lage: über mehr als eine Oktave verteilt. Drop-2: Der zweithöchste Ton der engen Lage rutscht eine Oktave nach unten, typisch für Jazz-Gitarre und Bigband.',
        'Die Akkordart bleibt gleich, nur der Klang wird offener oder dichter. Du lernst, die Art trotz der Verteilung zu erkennen.',
      ],
      examples: [{ item: c('maj7') }, { item: c('dom7') }, { item: c('m7') }, { item: c('m7b5') }],
      tip: 'Weite Lagen klingen offener, dadurch treten Septimen deutlicher hervor. Konzentrier dich auf die Farbe, nicht auf die Spannweite.',
      confusion:
        'In Drop-2 liegt oft die Quinte unten. Das kann wie eine Umkehrung wirken. Gefragt ist hier nur die Akkordart.',
    },
  },
  {
    slug: 'shell-rootless',
    title: 'Shell- und Rootless-Voicings',
    summary: 'Jazz-Griffe ohne Quinte oder ohne Grundton in der Hand.',
    section: 4,
    exercise: 'chord.quality',
    kind: 'review',
    newItems: [],
    pool: chordItems(['maj7', 'dom7', 'm7']),
    params: { voicings: ['shell', 'rootless'] },
    booklet: {
      intro: [
        'Shell-Voicings sind die Skelette der Jazz-Akkorde: Grundton, Terz und Septime, ohne Quinte. Terz und Septime heißen im Jazz Guide Tones, weil sie die Akkordart bestimmen.',
        'Rootless-Voicings lassen den Grundton in der Hand weg (den spielt der Bass tief unten) und nehmen dafür die None dazu: Terz, Quinte, Septime, None. So klingen Jazz-Pianisten seit Bill Evans.',
      ],
      examples: [
        { item: c('maj7'), note: 'Shell: c e h' },
        { item: c('dom7'), note: 'Shell: c e b' },
        { item: c('m7'), note: 'Shell: c es b' },
      ],
      tip: 'Hör auf die beiden Guide Tones: Terz und Septime. Große Terz + große Septime = maj7, große Terz + kleine Septime = 7, kleine Terz + kleine Septime = m7.',
      confusion:
        'Rootless-Voicings klingen voller und „jazziger“ als die Grundform. Lass dich von der None nicht verwirren: Sie ändert die Akkordart nicht.',
    },
  },
  {
    slug: 'neunerakkorde',
    title: 'Neunerakkorde',
    summary: 'add9, 9, maj9 und m9.',
    section: 4,
    exercise: 'chord.quality',
    kind: 'standard',
    newItems: [c('add9'), c('9'), c('maj9'), c('m9')],
    booklet: {
      intro: [
        'Die None ist die Sekunde eine Oktave höher. Sie macht Akkorde reicher und farbiger. add9 ist ein Dur-Dreiklang mit None, aber ohne Septime: hell und glitzernd, typisch für Pop.',
        '9, maj9 und m9 sind Septakkorde mit None darüber: 9 auf 7, maj9 auf maj7, m9 auf m7. Die Grundfarbe kommt vom Septakkord darunter.',
      ],
      examples: [
        { item: c('add9'), note: 'Cadd9: c e g d' },
        { item: c('9'), note: 'C9: c e g b d' },
        { item: c('maj9'), note: 'Cmaj9: c e g h d' },
        { item: c('m9'), note: 'Cm9: c es g b d' },
      ],
      tip: 'Erst den Septakkord darunter bestimmen (keiner, 7, maj7 oder m7), dann ist die None nur die Glanzschicht obendrauf.',
      confusion:
        'add9 und maj9 klingen beide hell. Der Unterschied ist die große Septime: maj9 hat sie und schwebt, add9 nicht und klingt klarer.',
    },
  },
  {
    slug: 'vierklaenge-greifen',
    title: 'Vierklänge nachspielen',
    summary: 'Septakkorde auf der Klaviatur greifen.',
    section: 4,
    exercise: 'chord.play',
    kind: 'standard',
    newItems: chordPlayItems(['maj7', 'dom7', 'm7', 'm7b5', 'dim7']),
    booklet: {
      intro: [
        'Jetzt greifst du Septakkorde: Grundton ist vorgegeben, du ergänzt Terz, Quinte und Septime.',
        'Bauplan in Halbtönen ab dem Grundton: maj7 4-3-4, 7 4-3-3, m7 3-4-3, m7♭5 3-3-4, °7 3-3-3.',
      ],
      examples: [
        { item: chordPlayItem('maj7'), note: '4 + 3 + 4 Halbtöne' },
        { item: chordPlayItem('dom7'), note: '4 + 3 + 3 Halbtöne' },
        { item: chordPlayItem('m7'), note: '3 + 4 + 3 Halbtöne' },
      ],
      tip: 'Bau erst den Dreiklang, den du hörst, dann die Septime: einen Halbton unter der Oktave (groß) oder einen Ganzton darunter (klein).',
      confusion:
        'Bei °7 ist die Septime ein Halbton tiefer als bei m7♭5: drei kleine Terzen übereinander.',
    },
  },

  // ── Abschnitt 5: Erweiterungen und Alterationen ──────────────────────────
  {
    slug: 'undezime-tredezime',
    title: '11 und 13',
    summary: 'm11, 11 und 13: weite Jazz-Klänge.',
    section: 5,
    exercise: 'chord.quality',
    kind: 'standard',
    newItems: [c('m11'), c('11'), c('13')],
    booklet: {
      intro: [
        'Über der None kommen die Undezime (Quarte eine Oktave höher) und die Tredezime (Sexte eine Oktave höher). Solche Akkorde klingen breit und flächig.',
        'm11 ist ein m9 mit Quarte darüber, sehr weich und modern. 11 ist ein Dominantklang ohne Terz, mit Quarte oben, offen wie ein 7sus4. 13 ist ein Dominantseptakkord mit großer Sexte oben, satt und funky.',
      ],
      examples: [
        { item: c('m11'), note: 'Cm11' },
        { item: c('11'), note: 'C11 (ohne Terz)' },
        { item: c('13'), note: 'C13' },
      ],
      tip: 'Moll-Grund = m11. Dominant ohne Terz, offen = 11. Dominant mit heller Spitze = 13.',
      confusion:
        '11 und 7sus4 sind fast dieselben Klänge. Im Kurs gilt: 11 hat zusätzlich die None und klingt breiter.',
    },
  },
  {
    slug: 'alterierte-none',
    title: '7♭9 oder 7♯9?',
    summary: 'Die alterierte None auf dem Dominantseptakkord.',
    section: 5,
    exercise: 'chord.quality',
    kind: 'standard',
    newItems: [c('7b9'), c('7s9')],
    booklet: {
      intro: [
        'Dominantseptakkorde werden im Jazz gern „alteriert“: Die None wird erniedrigt (♭9) oder erhöht (♯9).',
        '7♭9 klingt dunkel, dramatisch, fast klassisch; er löst sich besonders stark in Moll auf. 7♯9 klingt rau, bluesig und rockig, man nennt ihn auch Hendrix-Akkord.',
      ],
      examples: [
        { item: c('7b9'), note: 'C7♭9: c e g b des' },
        { item: c('7s9'), note: 'C7♯9: c e g b dis' },
      ],
      tip: '7♭9 = Halbton-Reibung über dem Grundton, düster. 7♯9 = Dur und Moll gleichzeitig (große Terz unten, kleine oben), schmutzig.',
      confusion:
        'Die ♯9 klingt wie eine kleine Terz. Wenn du Dur und Moll zugleich hörst, ist es 7♯9.',
    },
  },
  {
    slug: 'alterationen',
    title: '7♯11, 7♭13 und alt',
    summary: 'Weitere Alterationen: lydisch, dunkel und voll alteriert.',
    section: 5,
    exercise: 'chord.quality',
    kind: 'standard',
    newItems: [c('7s11'), c('7b13'), c('7alt')],
    booklet: {
      intro: [
        '7♯11 ist ein Dominantseptakkord mit erhöhter Quarte darüber. Er klingt hell und schwebend (lydisch-dominantisch).',
        '7♭13 hat eine kleine Sexte oben und klingt dunkel und sehnsüchtig. 7alt ist der Sammelbegriff für einen Dominantseptakkord mit alterierten Spannungen (♯9 und ♭13): maximal gespannt, ohne Quinte.',
      ],
      examples: [
        { item: c('7s11'), note: 'C7♯11' },
        { item: c('7b13'), note: 'C7♭13' },
        { item: c('7alt'), note: 'C7alt: c e b dis as' },
      ],
      tip: 'Hell und schwebend: ♯11. Dunkel und weich: ♭13. Viel Reibung und keine Ruhe: alt.',
      confusion:
        '7♭13 und 7alt teilen die ♭13. Beim alt-Akkord kommt die ♯9 dazu: Er klingt schärfer.',
    },
  },
  {
    slug: 'alle-akkorde',
    title: 'Alle Akkorde',
    summary: 'Die wichtigsten Akkordarten gemischt, unter Prüfungsbedingungen.',
    section: 5,
    exercise: 'chord.quality',
    kind: 'review',
    newItems: [],
    pool: chordItems(EXAM_TYPES),
    params: { voicings: ['close', 'open', 'drop2'], inversions: true },
    fixed: { voices: ['piano'] },
    passAt: { milestone: 0.9 },
    booklet: {
      intro: [
        'Die Abschlussprüfung des Kurses: sechzehn Akkordarten gemischt, in verschiedenen Lagen und Umkehrungen, nur mit Klavier, wie in einer Aufnahmeprüfung.',
        'Im Meilenstein brauchst du 90 %. Lass dir Zeit beim ersten Hören und entscheide dich dann.',
      ],
      examples: [{ item: c('dur') }, { item: c('m7b5') }, { item: c('9') }, { item: c('7alt') }],
      tip: 'Arbeite immer in derselben Reihenfolge: Dreiklang darunter (Dur, Moll, vermindert, übermäßig, sus), dann Septime (keine, klein, groß, vermindert), dann Spannungen (9, ♭9, ♯9, alt).',
      confusion:
        'Unter Zeitdruck verwechselt man vor allem maj7/7, m7♭5/°7 und 9/7♭9. Die Statistik zeigt dir deine eigenen Paare.',
    },
  },
];

// ── Abschnitt 6: Meisterschaft (D-128) ─────────────────────────────────────
// Nach der Prüfung: alle 28 Akkordarten, in allen Lagen und Klangfarben, offene Umkehrungen,
// Jazz-Griffe, Tempo und alles nachspielen.

const TRIADS = ALL_CHORD_TYPES.filter((t) => chordType(t).family === 'triad');
const SEVENTHS = ALL_CHORD_TYPES.filter((t) => chordType(t).family === 'seventh');
const JAZZ: readonly ChordTypeId[] = [
  'maj7',
  'dom7',
  'm7',
  'm7b5',
  'maj9',
  '9',
  'm9',
  '13',
  '7b9',
  '7alt',
];
const PLAYABLE = ALL_CHORD_TYPES.filter((t) => chordType(t).family !== 'extended');
const EVERY_VOICING = { voicings: ['close', 'open', 'drop2'], inversions: true };

UNITS.push(
  {
    slug: 'umkehrungen-weit',
    title: 'Umkehrungen in weiter Lage',
    summary: 'Drei- und Vierklang-Umkehrungen, auch weit gegriffen und mit allen Septakkorden.',
    section: 6,
    exercise: 'chord.inversion',
    kind: 'review',
    newItems: [],
    pool: [...inversionItems(3), ...inversionItems(4)],
    params: {
      voicings: ['close', 'open'],
      types: ['dur', 'moll', 'verm', 'maj7', 'dom7', 'm7', 'm7b5', 'mMaj7'],
    },
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Bisher lagen die Umkehrungen meist eng beieinander. Jetzt sind sie auch weit gegriffen, und alle Septakkorde kommen vor.',
        'In weiter Lage hilft nur eins: Hör auf den Bass. Welcher Akkordton liegt ganz unten?',
      ],
      examples: [
        { item: inversionItem(3, 1), note: 'Terz im Bass' },
        { item: inversionItem(4, 3), note: 'Septime im Bass' },
      ],
      tip: 'Sing den tiefsten Ton mit und dann den Grundton des Akkords. Der Abstand verrät die Umkehrung.',
      confusion:
        'Quartsextakkord und Terzquartakkord klingen beide „schwebend“. Im Terzquartakkord steckt zusätzlich die Septime.',
    },
  },
  {
    slug: 'alle-lagen-klangfarben',
    title: 'Alle Akkorde in allen Lagen',
    summary: 'Alle 28 Akkordarten, eng, weit und Drop-2, auf allen Klangfarben.',
    section: 6,
    exercise: 'chord.quality',
    kind: 'review',
    newItems: [],
    pool: chordItems(ALL_CHORD_TYPES),
    params: EVERY_VOICING,
    fixed: { voices: ALL_TIMBRES },
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Jetzt kommen alle 28 Akkordarten dran, auch die seltenen, in jeder Lage und Umkehrung, als Klavier, E-Piano, Orgel, Sinus und Pad.',
        'So klingen Akkorde in echter Musik: mal als warme Orgelfläche, mal als weicher Pad-Teppich.',
      ],
      examples: [{ item: c('mMaj7') }, { item: c('7s11') }, { item: c('add9') }],
      tip: 'Bei weichen Klängen wie Pad oder Sinus fehlen fast alle Obertöne. Hör dort auf die Spannung im Akkord statt auf die Farbe.',
      confusion:
        'add9 und 9 unterscheiden sich nur durch die Septime: 9 hat die kleine Septime und drängt weiter, add9 ruht.',
    },
  },
  {
    slug: 'jazz-griffe',
    title: 'Jazz-Griffe',
    summary: 'Sept- und Nonenakkorde als Shell, Rootless und Drop-2.',
    section: 6,
    exercise: 'chord.quality',
    kind: 'review',
    newItems: [],
    pool: chordItems(JAZZ),
    params: { voicings: ['shell', 'rootless', 'drop2'] },
    fixed: { voices: ['piano', 'epiano'] },
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'So greifen Jazz-Pianisten: Shell-Voicings mit Grundton, Terz und Septime, Rootless-Voicings ganz ohne Grundton, Drop-2 mit gespreizter Lage.',
        'Ohne Grundton musst du den Akkord aus Terz, Septime und Spannungen erkennen. Genau das braucht man beim Begleiten nach Gehör.',
      ],
      examples: [{ item: c('m9') }, { item: c('13') }, { item: c('7alt') }],
      tip: 'Terz und Septime bilden den Kern: große Terz + kleine Septime = Dominante. Alles andere ist Farbe.',
      confusion: 'Rootless 9 und 13 klingen ähnlich. Die 13 bringt einen hellen Ton ganz oben mit.',
    },
  },
  {
    slug: 'blitz-akkorde',
    title: 'Blitzrunde: Akkorde',
    summary: 'Dreiklänge, Septakkorde und Spannungen unter Zeitdruck.',
    section: 6,
    exercise: 'chord.quality',
    kind: 'custom',
    newItems: [],
    passAt: MASTER_PASS,
    stages: [
      { kind: 'mix', title: 'Aufwärmen', items: chordItems(EXAM_TYPES), questions: 12 },
      { kind: 'tempo', title: 'Blitz Dreiklänge', items: chordItems(TRIADS), rtGoalMs: 1500 },
      {
        kind: 'tempo',
        title: 'Blitz Septakkorde',
        items: chordItems(SEVENTHS),
        questions: 15,
        rtGoalMs: 2000,
      },
      {
        kind: 'tempo',
        title: 'Blitz alles',
        items: chordItems(EXAM_TYPES),
        questions: 15,
        params: EVERY_VOICING,
        rtGoalMs: 2500,
      },
      {
        kind: 'milestone',
        title: 'Meilenstein',
        items: chordItems(EXAM_TYPES),
        questions: 15,
        params: EVERY_VOICING,
        rtGoalMs: 2500,
      },
    ],
    booklet: {
      intro: [
        'Im Lied bleibt ein Akkord oft nur einen Takt lang. Deshalb zählt jetzt das Tempo: Dreiklänge in 1,5 Sekunden, Septakkorde in 2, alles gemischt in 2,5 Sekunden.',
      ],
      examples: [{ item: c('moll') }, { item: c('m7') }, { item: c('7b9') }],
      tip: 'Nicht analysieren, sondern wiedererkennen: Jeder Akkord hat seine Stimmung. Vertrau dem ersten Eindruck.',
      confusion:
        'Unter Zeitdruck wird maj7 gern zu Dur und m7 zu Moll. Achte auf die Septime ganz oben oder in der Mitte.',
    },
  },
  {
    slug: 'alle-greifen',
    title: 'Alle Akkorde nachspielen',
    summary: 'Alle Drei- und Vierklänge hören und auf der Klaviatur greifen.',
    section: 6,
    exercise: 'chord.play',
    kind: 'review',
    newItems: [],
    pool: chordPlayItems(PLAYABLE),
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Jetzt greifst du alles, was du hörst: Dreiklänge, sus, alle Septakkorde und die Akkorde mit Sexte (6 und m6). Der Grundton ist vorgegeben.',
        'Wer jeden gehörten Akkord sofort greifen kann, kann Lieder nach Gehör begleiten.',
      ],
      examples: [
        { item: chordPlayItem('mMaj7') },
        { item: chordPlayItem('7sus4') },
        { item: chordPlayItem('m6') },
      ],
      tip: 'Erst den Dreiklang greifen, dann die vierte Stimme: Sexte, kleine oder große Septime.',
      confusion:
        'm6 und m7♭5 bestehen aus denselben Tönen, nur mit anderem Grundton. Der vorgegebene Grundton entscheidet.',
    },
  },
  {
    slug: 'meisterrunde',
    title: 'Meisterrunde',
    summary: 'Alle 28 Akkordarten in allen Lagen und Klangfarben, bestanden ab 95 %.',
    section: 6,
    exercise: 'chord.quality',
    kind: 'review',
    newItems: [],
    pool: chordItems(ALL_CHORD_TYPES),
    params: EVERY_VOICING,
    fixed: { voices: ALL_TIMBRES },
    tempoGoalMs: 3000,
    passAt: FINAL_PASS,
    booklet: {
      intro: [
        'Die letzte Einheit des Kurses: alle 28 Akkordarten, jede Lage, jede Umkehrung, jede Klangfarbe. Bestanden ist sie erst bei 95 %.',
        'Wer das schafft, erkennt Akkorde wie ein Profi. Halte es mit dem Tagestraining frisch.',
      ],
      examples: [{ item: c('maj7s5') }, { item: c('m11') }, { item: c('7b13') }],
      tip: 'Immer dieselbe Reihenfolge: Dreiklang, Septime, Spannungen. Das ordnet auch schwierige Klänge.',
      confusion:
        'Die letzten Fehler zeigen dir deine Paare. Übe sie gezielt im Üben-Bereich mit „Vergleichen“.',
    },
  },
);

export const chordsCourse: CourseDef = {
  id: 'chords',
  title: 'Akkorde',
  description:
    'Von Dur und Moll über Septakkorde bis zu Jazz-Voicings und Alterationen: alle 28 Akkordarten hören, Umkehrungen erkennen und auf der Klaviatur greifen.',
  core: true,
  units: UNITS,
};
