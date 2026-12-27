import { melodyDictationItem } from '@/exercises/melody/dictation';
import type { ItemKey, ParamValue } from '@/exercises/types';
import type { CourseDef, StageDef, UnitDef } from '@/learning/courses/types';
import { FINAL_PASS, MASTER_PASS } from './mastery';

/**
 * Kurs „Melodiediktat“ (KURSE.md 3.11, Phase 8): hören, behalten, aufschreiben. Jede Einheit
 * beginnt kurz (ein Takt oder wenige Vorzeichen) und wird dann länger; Diktate dauern, deshalb
 * wenige Fragen je Lektion und mehr Wiederholungen im Meilenstein.
 */
const m = (id: string): ItemKey => melodyDictationItem(id);

const stage = (
  kind: StageDef['kind'],
  title: string,
  items: readonly ItemKey[],
  questions: number,
  params?: Readonly<Record<string, ParamValue>>,
): StageDef =>
  params ? { kind, title, items, questions, params } : { kind, title, items, questions };

const FIXED = { register: 'normal', voices: ['piano'] } as const;

const UNITS: UnitDef[] = [
  // ── Abschnitt 2: Erste Diktate ─────────────────────────────────────────────
  {
    slug: 'drei-toene',
    title: 'Drei Töne',
    summary: 'c, d und e in Vierteln aufschreiben.',
    section: 2,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('three')],
    fixed: FIXED,
    milestoneReplays: 3,
    requires: [
      { course: 'theory', unit: 'violinschluessel' },
      { course: 'degrees', unit: 'fuenftonraum' },
    ],
    stages: [
      stage('intro', 'Ein Takt', [m('three')], 4, { bars: 1 }),
      stage('practice', 'Zwei Takte', [m('three')], 5),
      stage('practice', 'Sicher werden', [m('three')], 5),
      stage('milestone', 'Meilenstein', [m('three')], 5),
    ],
    booklet: {
      intro: [
        'Beim Melodiediktat schreibst du eine gehörte Melodie in Noten auf. Jedes Diktat beginnt gleich: Erst klingt eine Kadenz, damit du die Tonart im Ohr hast, dann der Anfangston, dann die Melodie.',
        'Hier kommen nur drei Töne vor: c¹, d¹ und e¹, also die Stufen 1, 2 und 3 von C-Dur. Alle Noten sind Viertel, der Rhythmus ist vorgegeben. Du tippst die Töne der Reihe nach auf der Klaviatur, und das Notenbild wächst mit. Mit „Zurück“ löschst du den letzten Ton.',
      ],
      examples: [{ item: m('three'), note: 'Kadenz, Anfangston, Melodie' }],
      tip: 'Sing die Melodie leise mit Zahlen mit: 1, 2, 3. Wenn du sie singen kannst, kannst du sie aufschreiben.',
      confusion:
        'Zwei gleiche Töne hintereinander klingen wie ein langer Ton, sind aber zwei Anschläge. Achte auf den neuen Anschlag.',
    },
  },
  {
    slug: 'fuenftonraum',
    title: 'Der Fünftonraum',
    summary: 'Melodien von c¹ bis g¹, Schritte und Terzen.',
    section: 2,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('penta')],
    fixed: FIXED,
    milestoneReplays: 3,
    stages: [
      stage('intro', 'Ein Takt', [m('penta')], 4, { bars: 1 }),
      stage('practice', 'Zwei Takte', [m('penta')], 5),
      stage('mix', 'Gemischt mit drei Tönen', [m('penta'), m('three')], 5),
      stage('milestone', 'Meilenstein', [m('penta')], 5),
    ],
    booklet: {
      intro: [
        'Jetzt kommen f¹ und g¹ dazu: die Stufen 1 bis 5. Die Melodien bewegen sich meist in Schritten, ab und zu mit einer Terz. Sie enden fast immer auf dem Grundton – die Melodie kommt nach Hause.',
        'Neu sind auch Zweiviertel- und Dreivierteltakt. Die Taktart steht im Auftrag und vorn im Notenbild; die Taktstriche setzt die App von selbst.',
      ],
      examples: [{ item: m('penta'), note: 'Stufen 1 bis 5' }],
      tip: 'Hör jeden Ton als Stufe, nicht als Abstand zum vorigen. Die 5 klingt offen, die 1 nach Ruhe, die 3 hell.',
      confusion:
        'Terz oder Schritt? Bei einer Terz fehlt ein Ton dazwischen. Sing den fehlenden Ton innerlich mit, dann merkst du die Lücke.',
    },
  },
  {
    slug: 'dreiklangsspruenge',
    title: 'Dreiklangssprünge',
    summary: '1, 3 und 5 in der Melodie erkennen.',
    section: 2,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('triad')],
    fixed: FIXED,
    milestoneReplays: 3,
    stages: [
      stage('intro', 'Ein Takt', [m('triad')], 4, { bars: 1 }),
      stage('practice', 'Zwei Takte', [m('triad')], 5),
      stage('mix', 'Gemischt', [m('triad'), m('penta')], 5),
      stage('milestone', 'Meilenstein', [m('triad')], 5),
    ],
    booklet: {
      intro: [
        'Melodien springen am liebsten durch Akkorde. In dieser Einheit springen sie durch den Grundakkord (c–e–g–c) und den Dominantakkord (g–h–d). Diese Sprünge kennst du aus „Tonstufen“.',
        'Die Melodie bleibt innerhalb einer Oktave. Nach einem großen Sprung geht sie meist in Gegenrichtung schrittweise weiter.',
      ],
      examples: [{ item: m('triad'), note: 'Sprünge im Dreiklang' }],
      tip: 'Erkennst du einen Dreiklang, schreib ihn als Ganzes: Grundton, Terz, Quinte. Das ist schneller als jeden Sprung einzeln zu bestimmen.',
      confusion:
        'Terz oder Quarte? Eine Quarte von g nach c klingt wie „nach Hause“, eine Terz von e nach g nur heller.',
    },
  },
  {
    slug: 'ganze-tonleiter',
    title: 'Die ganze Tonleiter',
    summary: 'Eine Oktave, Schritte und kleine Sprünge.',
    section: 2,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('scale')],
    fixed: FIXED,
    milestoneReplays: 3,
    stages: [
      stage('intro', 'Ein Takt', [m('scale')], 4, { bars: 1 }),
      stage('practice', 'Zwei Takte', [m('scale')], 5),
      stage('mix', 'Gemischt', [m('scale'), m('triad'), m('penta')], 5),
      stage('milestone', 'Meilenstein', [m('scale')], 5),
    ],
    booklet: {
      intro: [
        'Jetzt nutzt die Melodie die ganze Tonleiter. Manche liegen über dem Grundton (c¹ bis c²), andere um ihn herum (g bis g¹). Achte deshalb auf den Anfangston: Er sagt dir, wo die Melodie liegt.',
        'Die Leittonregel hilft beim Hören: Die 7 (h) will nach oben zur 8 (c). Hörst du einen Ton, der stark weiter will, ist es oft der Leitton.',
      ],
      examples: [{ item: m('scale'), note: 'eine Oktave' }],
      tip: 'Merk dir Ankertöne: Wo kommt der Grundton vor, wo die 5? Die Töne dazwischen findest du dann schrittweise.',
      confusion:
        'Die 6 und die 7 verwechselt man leicht. Die 7 drängt nach oben zum Grundton, die 6 fällt lieber zur 5.',
    },
  },

  // ── Abschnitt 3: Rhythmus dazu ─────────────────────────────────────────────
  {
    slug: 'nur-rhythmus',
    title: 'Nur Rhythmus',
    summary: 'Den Rhythmus einer Melodie notieren.',
    section: 3,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('rhythm')],
    fixed: FIXED,
    milestoneReplays: 3,
    requires: [{ course: 'rhythm', unit: 'pausen' }],
    stages: [
      stage('intro', 'Ein Takt', [m('rhythm')], 4, { bars: 1 }),
      stage('practice', 'Zwei Takte', [m('rhythm')], 5),
      stage('practice', 'Sicher werden', [m('rhythm')], 5),
      stage('milestone', 'Meilenstein', [m('rhythm')], 5),
    ],
    booklet: {
      intro: [
        'Diesmal zählen nur die Notenwerte, nicht die Töne. Du hörst eine Melodie mit Vierteln, Achteln und Halben und tippst die Notenwerte der Reihe nach an. Alle Noten stehen auf einer Linie.',
        'Mit „Punkt“ wird der nächste Wert punktiert, mit „Pause“ wird er zur Pause. Ein Takt ist voll, wenn die Schläge stimmen – die App zeigt dir, bei welchem Takt und welcher Zählzeit du bist.',
      ],
      examples: [{ item: m('rhythm'), note: 'Rhythmus aufschreiben' }],
      tip: 'Klopf beim Hören leise den Puls mit und zähl mit: „eins und zwei und“. Lange Töne (Halbe) überdauern zwei Schläge, Achtel teilen einen Schlag.',
      confusion:
        'Zwei Achtel oder eine Viertel? Bei zwei Achteln hörst du auf einem Schlag zwei Anschläge.',
    },
  },
  {
    slug: 'tonhoehe-und-rhythmus',
    title: 'Tonhöhe und Rhythmus',
    summary: 'Zwei Takte komplett aufschreiben.',
    section: 3,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('both')],
    fixed: FIXED,
    milestoneReplays: 3,
    stages: [
      stage('intro', 'Ein Takt', [m('both')], 4, { bars: 1 }),
      stage('practice', 'Zwei Takte', [m('both')], 5),
      stage('mix', 'Gemischt', [m('both'), m('rhythm'), m('scale')], 5),
      stage('milestone', 'Meilenstein', [m('both')], 5),
    ],
    booklet: {
      intro: [
        'Jetzt alles zusammen: Töne und Notenwerte. Wähl zuerst den Notenwert (Viertel ist voreingestellt), dann tipp die Taste. Der Wert bleibt gewählt, bis du einen anderen nimmst. So schreibst du mehrere Viertel hintereinander, ohne neu zu wählen.',
        'Bewertet wird Ton für Ton: Stimmt die Tonhöhe, stimmt der Rhythmus? Ein falscher Ton kostet nicht das ganze Diktat, du bekommst Teilpunkte.',
      ],
      examples: [{ item: m('both'), note: 'Töne und Rhythmus' }],
      tip: 'Arbeite in zwei Durchgängen: Beim ersten Hören das Gerüst (Rhythmus und Kontur), beim zweiten die genauen Töne.',
      confusion:
        'Am Ende steht oft eine lange Note. Hör, ob sie zwei Schläge (Halbe) oder drei (punktierte Halbe) dauert.',
    },
  },
  {
    slug: 'andere-tonarten',
    title: 'Andere Tonarten',
    summary: 'Diktate mit bis zu zwei Vorzeichen.',
    section: 3,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('keys')],
    fixed: FIXED,
    milestoneReplays: 3,
    requires: [{ course: 'theory', unit: 'quintenzirkel' }],
    stages: [
      stage('intro', 'Ein Vorzeichen', [m('keys')], 4, { keys: 1 }),
      stage('practice', 'Bis zwei Vorzeichen', [m('keys')], 5),
      stage('mix', 'Gemischt', [m('keys'), m('both')], 5),
      stage('milestone', 'Meilenstein', [m('keys')], 5),
    ],
    booklet: {
      intro: [
        'Die Melodien stehen jetzt auch in G-, D-, F- oder B-Dur. Die Vorzeichen stehen vorn im Notenbild und gelten für alle Töne. Tippst du in G-Dur fis auf der Klaviatur, steht die Note ohne eigenes Kreuz im Notenbild – das Kreuz steht schon vorn.',
        'Die App schreibt jeden Ton passend zur Tonart. Soll ein Ton anders heißen (etwa as statt gis), drück „Umdeuten“.',
      ],
      examples: [{ item: m('keys'), note: 'mit Vorzeichen' }],
      tip: 'Denk in Stufen, nicht in Tasten: Die Melodie 1–2–3 klingt in jeder Tonart gleich. Erst zum Schluss überträgst du die Stufen auf die Tasten der Tonart.',
      confusion:
        'In F-Dur ist die 4 ein b, nicht h. Ein h würde nach Dominante klingen und stark nach c weiterziehen.',
    },
  },
  {
    slug: 'moll',
    title: 'Moll',
    summary: 'Melodien in Moll mit Leitton.',
    section: 3,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('minor')],
    fixed: FIXED,
    milestoneReplays: 3,
    stages: [
      stage('intro', 'a-Moll', [m('minor')], 4, { keys: 0 }),
      stage('practice', 'Bis zwei Vorzeichen', [m('minor')], 5),
      stage('mix', 'Dur und Moll', [m('minor'), m('keys')], 5),
      stage('milestone', 'Meilenstein', [m('minor')], 5),
    ],
    booklet: {
      intro: [
        'Moll-Melodien klingen dunkler: Die 3 ist tief (in a-Moll c statt cis). Die Vorzeichen sind die der Dur-Parallele, a-Moll hat also keine.',
        'Vor dem Grundton wird die 7 meist erhöht: in a-Moll gis statt g. Dieser Leitton bekommt ein eigenes Kreuz im Notenbild, denn er steht nicht in den Vorzeichen.',
      ],
      examples: [{ item: m('minor'), note: 'harmonisches Moll' }],
      tip: 'Hörst du kurz vor dem Schluss einen Ton, der sehr eng nach oben zieht, ist es der erhöhte Leitton.',
      confusion:
        'Zwischen 6 und erhöhter 7 liegt in harmonischem Moll eine übermäßige Sekunde (f–gis), so groß wie eine kleine Terz. Diesen Sprung vermeiden die Melodien hier.',
    },
  },

  // ── Abschnitt 4: Längere Melodien ──────────────────────────────────────────
  {
    slug: 'vier-takte',
    title: 'Vier Takte',
    summary: 'Längere Phrasen behalten und aufschreiben.',
    section: 4,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('four')],
    fixed: FIXED,
    milestoneReplays: 4,
    stages: [
      stage('intro', 'Drei Takte', [m('four')], 4, { bars: 3 }),
      stage('practice', 'Vier Takte', [m('four')], 5),
      stage('mix', 'Gemischt', [m('four'), m('minor'), m('keys')], 5),
      stage('milestone', 'Meilenstein', [m('four')], 5),
    ],
    booklet: {
      intro: [
        'Vier Takte kann man nicht mehr Ton für Ton im Kopf behalten. Teil die Melodie deshalb in zwei Hälften: Die ersten zwei Takte fragen, die letzten zwei antworten. Oft wiederholt sich ein Rhythmus.',
        'Darunter liegt ein Harmoniegerüst: meist Tonika, Subdominante, Dominante und zurück zur Tonika. Auf den betonten Zählzeiten stehen fast immer Akkordtöne.',
      ],
      examples: [{ item: m('four'), note: 'vier Takte' }],
      tip: 'Schreib beim ersten Hören nur die Töne auf der Eins jedes Takts. Das Gerüst steht, den Rest füllst du beim nächsten Hören.',
      confusion:
        'Wiederholt sich ein Takt, achte auf kleine Unterschiede: Oft ist der Rhythmus gleich, aber die Töne liegen eine Stufe höher.',
    },
  },
  {
    slug: 'grosse-spruenge',
    title: 'Große Sprünge',
    summary: 'Quarte bis Sexte in der Melodie.',
    section: 4,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('leaps')],
    fixed: FIXED,
    milestoneReplays: 4,
    stages: [
      stage('intro', 'C-Dur und a-Moll', [m('leaps')], 4, { keys: 0 }),
      stage('practice', 'Bis zwei Vorzeichen', [m('leaps')], 5),
      stage('mix', 'Gemischt', [m('leaps'), m('four')], 5),
      stage('milestone', 'Meilenstein', [m('leaps')], 5),
    ],
    booklet: {
      intro: [
        'Jetzt springen die Melodien weiter: Quarte, Quinte und Sexte. Der Umfang wird größer als eine Oktave. Nach einem großen Sprung geht es fast immer schrittweise zurück – das hilft dir beim Weiterhören.',
        'Große Sprünge verbinden meist Akkordtöne: von der 5 hinauf zur 1, von der 1 hinunter zur 5, von der 3 hinauf zur 1.',
      ],
      examples: [{ item: m('leaps'), note: 'Quarte bis Sexte' }],
      tip: 'Denk an Liedanfänge: Quarte aufwärts wie „O Tannenbaum“, Quinte wie „Morgen kommt der Weihnachtsmann“, große Sexte wie „My Bonnie“.',
      confusion:
        'Quarte oder Quinte? Die Quarte klingt wie ein Aufbruch, die Quinte leer und weit.',
    },
  },
  {
    slug: 'basslinien',
    title: 'Basslinien',
    summary: 'Im Bassschlüssel aufschreiben.',
    section: 4,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('bass')],
    fixed: FIXED,
    milestoneReplays: 4,
    requires: [{ course: 'theory', unit: 'bassschluessel' }],
    stages: [
      stage('intro', 'C-Dur und a-Moll', [m('bass')], 4, { keys: 0 }),
      stage('practice', 'Bis zwei Vorzeichen', [m('bass')], 5),
      stage('mix', 'Gemischt', [m('bass'), m('leaps')], 5),
      stage('milestone', 'Meilenstein', [m('bass')], 5),
    ],
    booklet: {
      intro: [
        'Basslinien liegen tief und stehen im Bassschlüssel. Sie springen mehr als Melodien, denn sie spielen oft die Grundtöne der Akkorde: 1, 4 und 5.',
        'Am Schluss steht fast immer der Sprung von der 5 zur 1: der Bass eines Ganzschlusses.',
      ],
      examples: [{ item: m('bass'), note: 'im Bassschlüssel' }],
      tip: 'Hör den Bass als Akkordfolge: Welcher Akkord klingt gerade? Sein Grundton ist meist der Basston.',
      confusion:
        'Tiefe Töne sind schwerer zu unterscheiden. Sing sie eine Oktave höher nach – die Stufe bleibt gleich.',
    },
  },
  {
    slug: 'auftakt-punktierungen',
    title: 'Auftakt und Punktierungen',
    summary: 'Typische Liedrhythmen, auch im 6/8-Takt.',
    section: 4,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('pickup')],
    fixed: FIXED,
    milestoneReplays: 4,
    stages: [
      stage('intro', 'Zwei Takte', [m('pickup')], 4, { bars: 2 }),
      stage('practice', 'Vier Takte', [m('pickup')], 5),
      stage('mix', 'Gemischt', [m('pickup'), m('four'), m('bass')], 5),
      stage('milestone', 'Meilenstein', [m('pickup')], 5),
    ],
    booklet: {
      intro: [
        'Viele Lieder beginnen vor der Eins: mit einem Auftakt. Der erste Takt ist dann kürzer, der letzte auch, zusammen ergeben sie einen ganzen Takt. Der Auftrag sagt dir, wenn eine Melodie mit Auftakt beginnt.',
        'Neu sind punktierte Rhythmen: punktierte Viertel mit Achtel (lang – kurz) und punktierte Achtel mit Sechzehntel (hüpfend). Im 6/8-Takt zählst du zwei große Schläge mit je drei Achteln.',
      ],
      examples: [{ item: m('pickup'), note: 'mit Auftakt' }],
      tip: 'Der Auftakt ist unbetont, die Eins danach betont. Klopf mit: Wo kommt der erste starke Schlag?',
      confusion:
        'Punktierte Viertel mit Achtel oder zwei Viertel? Bei der Punktierung kommt der zweite Ton spät, kurz vor dem nächsten Schlag.',
    },
  },

  // ── Abschnitt 5: Prüfungsniveau ────────────────────────────────────────────
  {
    slug: 'chromatische-wechselnoten',
    title: 'Chromatische Wechselnoten',
    summary: 'Chromatik in der Melodie hören und schreiben.',
    section: 5,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('chromatic')],
    fixed: FIXED,
    milestoneReplays: 4,
    stages: [
      stage('intro', 'Zwei Takte', [m('chromatic')], 4, { bars: 2 }),
      stage('practice', 'Vier Takte', [m('chromatic')], 5),
      stage('mix', 'Gemischt', [m('chromatic'), m('pickup')], 5),
      stage('milestone', 'Meilenstein', [m('chromatic')], 5),
    ],
    booklet: {
      intro: [
        'Eine chromatische Wechselnote umspielt einen Ton von unten, einen Halbton tiefer: g – fis – g oder d – cis – d. Sie gehört nicht zur Tonart und bekommt ein eigenes Vorzeichen.',
        'Weil sie so nah am Hauptton liegt, klingt sie wie ein kurzes Anlehnen. Die App schreibt sie als erhöhten Ton (fis, cis), wie es bei Wechselnoten von unten üblich ist.',
      ],
      examples: [{ item: m('chromatic'), note: 'Wechselnote von unten' }],
      tip: 'Hörst du einen Ton, der fast gleich klingt wie der nächste und sofort zurückkehrt, ist es eine Wechselnote.',
      confusion:
        'Leitton oder Wechselnote? Der Leitton führt zum Grundton, die Wechselnote kehrt sofort zu dem Ton zurück, von dem sie kam.',
    },
  },
  {
    slug: 'modulierende-melodien',
    title: 'Modulierende Melodien',
    summary: 'Modulation zur Dominante.',
    section: 5,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('modulating')],
    fixed: FIXED,
    milestoneReplays: 4,
    stages: [
      stage('intro', 'C-Dur', [m('modulating')], 4, { keys: 0 }),
      stage('practice', 'Bis zwei Vorzeichen', [m('modulating')], 5),
      stage('mix', 'Gemischt', [m('modulating'), m('chromatic')], 5),
      stage('milestone', 'Meilenstein', [m('modulating')], 5),
    ],
    booklet: {
      intro: [
        'Diese Melodien beginnen in der Tonart und wechseln in der zweiten Hälfte in die Dominanttonart: von C-Dur nach G-Dur. Erkennbar ist das am neuen Leitton: In G-Dur wird aus f ein fis.',
        'Am Ende steht nicht der alte Grundton, sondern der neue: Die Melodie schließt auf g. Hör den Schluss deshalb als neues Zuhause.',
      ],
      examples: [{ item: m('modulating'), note: 'C-Dur nach G-Dur' }],
      tip: 'Achte auf das erste fis: Ab da denkst du in der neuen Tonart weiter.',
      confusion:
        'Klingt der Schluss offen wie ein Halbschluss? Ist die Melodie moduliert, klingt er geschlossen – nur eben in der neuen Tonart.',
    },
  },
  {
    slug: 'zweistimmig',
    title: 'Zweistimmig',
    summary: 'Ober- und Unterstimme aufschreiben.',
    section: 5,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('twoVoices')],
    fixed: FIXED,
    milestoneReplays: 4,
    stages: [
      stage('intro', 'Ein Takt', [m('twoVoices')], 4, { bars: 1 }),
      stage('practice', 'Zwei Takte', [m('twoVoices')], 5),
      stage('practice', 'Sicher werden', [m('twoVoices')], 5),
      stage('milestone', 'Meilenstein', [m('twoVoices')], 5),
    ],
    booklet: {
      intro: [
        'Zwei Stimmen klingen gleichzeitig: oben die Melodie im Violinschlüssel, unten eine ruhige Bassstimme im Bassschlüssel. Die Unterstimme bewegt sich in langen Noten, meist Grundtöne und Terzen der Akkorde.',
        'Oben schaltest du zwischen Ober- und Unterstimme um. Beide Notenbilder sind zu sehen; das aktive ist hervorgehoben. Geprüft wird, wenn beide Stimmen voll sind.',
      ],
      examples: [{ item: m('twoVoices'), note: 'zwei Stimmen' }],
      tip: 'Schreib zuerst die Oberstimme, sie ist leichter zu hören. Dann hör gezielt nach unten: Die Unterstimme ist langsamer.',
      confusion:
        'Hörst du den Bass eine Oktave zu hoch? Vergleich ihn mit dem Anfangston der Unterstimme, der vor dem Diktat klingt.',
    },
  },
  {
    slug: 'acht-takte',
    title: 'Acht Takte',
    summary: 'Prüfungsniveau: Periode und Satz.',
    section: 5,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('eight')],
    fixed: FIXED,
    milestoneReplays: 6,
    stages: [
      stage('intro', 'Vier Takte', [m('eight')], 3, { bars: 4 }),
      stage('practice', 'Acht Takte', [m('eight')], 4),
      stage('mix', 'Alles gemischt', [m('eight'), m('modulating'), m('chromatic'), m('pickup')], 4),
      stage('milestone', 'Meilenstein', [m('eight')], 4),
    ],
    booklet: {
      intro: [
        'Acht Takte wie in der Aufnahmeprüfung. Solche Melodien sind fast immer gebaut wie eine Periode oder ein Satz. Die Periode hat zwei Hälften: Der Vordersatz endet offen auf der Dominante, der Nachsatz beginnt gleich und schließt auf der Tonika.',
        'Der Satz beginnt mit einem Gedanken von zwei Takten, der sofort wiederholt wird (oft eine Stufe versetzt). Danach folgen vier Takte, die weiterspinnen und zum Schluss führen.',
        'Im Meilenstein darfst du die Melodie bis zu sechsmal wiederholen, wie in einer echten Prüfung.',
      ],
      examples: [{ item: m('eight'), note: 'Periode oder Satz' }],
      tip: 'Hör die Form zuerst: Wo wiederholt sich etwas? Was sich wiederholt, schreibst du nur einmal heraus und kopierst es im Kopf.',
      confusion:
        'Vordersatz und Nachsatz beginnen gleich. Der Unterschied liegt am Ende: offen auf der Dominante oder geschlossen auf der Tonika.',
    },
  },
];

// ── Abschnitt 6: Meisterschaft (D-128) ─────────────────────────────────────
// Alle Tonarten, Moll mit Chromatik, lange Basslinien, zweistimmig über vier Takte und am
// Ende acht Takte auf Meisterniveau mit 95 %.

UNITS.push(
  {
    slug: 'alle-tonarten',
    title: 'Alle Tonarten',
    summary: 'Vier Takte in Dur und Moll mit bis zu sechs Vorzeichen.',
    section: 6,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('allKeys')],
    fixed: FIXED,
    milestoneReplays: 5,
    passAt: MASTER_PASS,
    stages: [
      stage('intro', 'Zwei Takte', [m('allKeys')], 4, { bars: 2 }),
      stage('practice', 'Vier Takte', [m('allKeys')], 4),
      stage('mix', 'Mit Bekanntem', [m('allKeys'), m('four'), m('pickup')], 4),
      stage('milestone', 'Meilenstein', [m('allKeys')], 4),
    ],
    booklet: {
      intro: [
        'Jetzt kommen alle Tonarten dran, bis Fis-Dur, Ges-Dur und es-Moll. Die Melodien sind gebaut wie bisher, nur die Vorzeichen werden mehr.',
        'Hör weiter in Stufen und schreib erst am Ende in die Tonart um. Die Vorzeichen stehen vorne, du musst sie nicht vor jede Note setzen.',
      ],
      examples: [{ item: m('allKeys'), note: 'bis sechs Vorzeichen' }],
      tip: 'Merke dir für jede Tonart die Lage des Halbtonschritts 7–1. Der Leitton ist dein sicherster Anker.',
      confusion:
        'In Tonarten mit vielen Vorzeichen vergisst man leicht ein Vorzeichen. Kontrollier am Ende jeden Ton gegen die Vorzeichnung.',
    },
  },
  {
    slug: 'moll-chromatik',
    title: 'Moll mit Chromatik',
    summary: 'Vier Takte in Moll mit chromatischen Wechselnoten.',
    section: 6,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('minorChromatic')],
    fixed: FIXED,
    milestoneReplays: 5,
    passAt: MASTER_PASS,
    stages: [
      stage('intro', 'Zwei Takte', [m('minorChromatic')], 4, { bars: 2 }),
      stage('practice', 'Vier Takte', [m('minorChromatic')], 4),
      stage('mix', 'Mit Bekanntem', [m('minorChromatic'), m('chromatic'), m('minor')], 4),
      stage('milestone', 'Meilenstein', [m('minorChromatic')], 4),
    ],
    booklet: {
      intro: [
        'Moll-Melodien mit chromatischen Wechselnoten: Ein Ton wird kurz von unten angehoben und kehrt sofort zurück. Dazu kommen Leitton und erhöhte Sexte wie in echten Moll-Melodien.',
      ],
      examples: [{ item: m('minorChromatic'), note: 'Moll mit Chromatik' }],
      tip: 'Chromatische Wechselnoten klingen wie ein kurzes Anlehnen: Der Ton davor und danach ist gleich. Schreib erst die Hauptnoten, dann die Wechselnote.',
      confusion:
        'Ob Kreuz oder Auflösungszeichen hängt von der Tonart ab. In c-Moll braucht der Leitton ein Auflösungszeichen (aus b wird h), eine Wechselnote unter g dagegen ein Kreuz (fis).',
    },
  },
  {
    slug: 'basslinien-lang',
    title: 'Lange Basslinien',
    summary: 'Vier Takte Bass mit Punktierungen und bis zu vier Vorzeichen.',
    section: 6,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('bassLong')],
    fixed: FIXED,
    milestoneReplays: 5,
    passAt: MASTER_PASS,
    stages: [
      stage('intro', 'Zwei Takte', [m('bassLong')], 4, { bars: 2 }),
      stage('practice', 'Vier Takte', [m('bassLong')], 4),
      stage('mix', 'Mit Bekanntem', [m('bassLong'), m('bass')], 4),
      stage('milestone', 'Meilenstein', [m('bassLong')], 4),
    ],
    booklet: {
      intro: [
        'Basslinien über vier Takte, mit punktierten Rhythmen und in mehr Tonarten. Sie springen öfter als Melodien, weil sie die Grundtöne der Akkorde spielen.',
      ],
      examples: [{ item: m('bassLong'), note: 'Bassschlüssel' }],
      tip: 'Denk in Akkorden: Ein Basston auf der Eins ist fast immer der Grundton. Dazwischen laufen Durchgänge.',
      confusion:
        'Im Bassschlüssel liegen die Noten anders als im Violinschlüssel. Kontrollier die erste Note am Anfangston.',
    },
  },
  {
    slug: 'zweistimmig-lang',
    title: 'Zweistimmig: vier Takte',
    summary: 'Ober- und Unterstimme über vier Takte, auch in Moll.',
    section: 6,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('twoVoicesLong')],
    fixed: FIXED,
    milestoneReplays: 6,
    passAt: MASTER_PASS,
    stages: [
      stage('intro', 'Zwei Takte', [m('twoVoicesLong')], 3, { bars: 2 }),
      stage('practice', 'Vier Takte', [m('twoVoicesLong')], 3),
      stage('mix', 'Mit Bekanntem', [m('twoVoicesLong'), m('twoVoices')], 3),
      stage('milestone', 'Meilenstein', [m('twoVoicesLong')], 3),
    ],
    booklet: {
      intro: [
        'Zwei Stimmen über vier Takte, in Dur und Moll. So sieht ein zweistimmiges Diktat in der Aufnahmeprüfung aus.',
      ],
      examples: [{ item: m('twoVoicesLong'), note: 'Ober- und Unterstimme' }],
      tip: 'Schreib erst die Oberstimme ganz, dann die Unterstimme. Beim zweiten Durchgang nur auf den Bass hören.',
      confusion:
        'Wenn beide Stimmen sich kreuzen oder auf demselben Ton landen, verliert man leicht die Spur. Folge einer Stimme bis zum Ende.',
    },
  },
  {
    slug: 'meisterrunde',
    title: 'Meisterrunde',
    summary: 'Acht Takte mit Chromatik in bis zu vier Vorzeichen, bestanden ab 95 %.',
    section: 6,
    exercise: 'melody.dictation',
    kind: 'custom',
    newItems: [m('master')],
    fixed: FIXED,
    milestoneReplays: 6,
    passAt: FINAL_PASS,
    stages: [
      stage('intro', 'Vier Takte', [m('master')], 3, { bars: 4 }),
      stage('practice', 'Acht Takte', [m('master')], 3),
      stage(
        'mix',
        'Alles gemischt',
        [m('master'), m('allKeys'), m('minorChromatic'), m('eight')],
        4,
      ),
      stage('milestone', 'Meilenstein', [m('master')], 4),
    ],
    booklet: {
      intro: [
        'Die letzte Einheit des Kurses: acht Takte als Periode oder Satz, mit Sprüngen bis zur Sexte, Punktierungen, chromatischen Wechselnoten, in Dur und Moll. Bestanden ist sie erst bei 95 %.',
        'Wer das schafft, schreibt Melodien sicherer auf als in den meisten Aufnahmeprüfungen verlangt. Halte es mit dem Tagestraining frisch.',
      ],
      examples: [{ item: m('master'), note: 'Meisterniveau' }],
      tip: 'Plan die Durchgänge: 1. Form und Schluss, 2. Rhythmus, 3. Tonhöhen, 4. Kontrolle.',
      confusion: 'Die letzten Fehler sind oft Rhythmusdetails in der Mitte. Zähl dort laut mit.',
    },
  },
);

export const melodyCourse: CourseDef = {
  id: 'melody',
  title: 'Melodiediktat',
  description:
    'Melodien hören, behalten und in Noten aufschreiben – von drei Tönen bis zu acht Takten auf Meisterniveau in allen Tonarten.',
  core: true,
  jump: { questions: 8, replays: 3 },
  units: UNITS,
};
