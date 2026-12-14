import { dictationItem } from '@/exercises/rhythm/dictation';
import type { CourseDef, SectionNumber, UnitDef } from '@/learning/courses/types';

/**
 * Kurs „Rhythmus“ (KURSE.md, 3.10). Teil 1 (Phase 7a): Rhythmusdiktat mit Bausteinen.
 * Mittappen, Taktarten, Tempo, Swing und Polyrhythmen folgen mit der Tap-Eingabe.
 */
const FIXED = { register: 'normal', voices: ['piano'] } as const;

interface DictationUnitSpec {
  slug: string;
  title: string;
  summary: string;
  section: SectionNumber;
  level: string;
  /** Frühere Stufen, die in der Misch-Lektion mitkommen. */
  related: readonly string[];
  /** Taktzahl der Lektion „Länger“ (Standard 3). */
  longer?: number;
  booklet: UnitDef['booklet'];
}

function dictationUnit(spec: DictationUnitSpec): UnitDef {
  const item = dictationItem(spec.level);
  const related = spec.related.map(dictationItem);
  return {
    slug: spec.slug,
    title: spec.title,
    summary: spec.summary,
    section: spec.section,
    exercise: 'rhythm.dictation',
    kind: 'custom',
    newItems: [item],
    related,
    fixed: FIXED,
    stages: [
      { kind: 'intro', title: 'Kennenlernen', items: [item], questions: 5, params: { bars: 1 } },
      { kind: 'practice', title: 'Üben', items: [item], questions: 6 },
      {
        kind: 'vary',
        title: 'Länger',
        items: [item],
        questions: 5,
        params: { bars: spec.longer ?? 3 },
      },
      { kind: 'mix', title: 'Mit Bekanntem', items: [item, ...related], questions: 6 },
      { kind: 'milestone', title: 'Meilenstein', items: [item], questions: 6 },
    ],
    booklet: spec.booklet,
  };
}

const UNITS: UnitDef[] = [
  dictationUnit({
    slug: 'viertel-halbe',
    title: 'Viertel und Halbe',
    summary: 'Einfache Rhythmen aus Vierteln, Halben und Ganzen hören und nachbauen.',
    section: 1,
    level: 'quarter',
    related: [],
    booklet: {
      intro: [
        'Ein Rhythmus ist eine Folge von Tönen unterschiedlicher Länge über einem gleichmäßigen Puls. Vor jedem Rhythmus hörst du einen Takt Klicks zum Einzählen, dann läuft der Puls leise weiter.',
        'Die Viertel dauert einen Klick, die Halbe zwei, die punktierte Halbe drei und die Ganze vier. Bau den Rhythmus Baustein für Baustein nach: Jeder Baustein füllt eine oder mehrere Zählzeiten.',
      ],
      examples: [{ item: dictationItem('quarter'), note: 'Viertel, Halbe und Ganze' }],
      tip: 'Zähl mit: „eins, zwei, drei, vier“. Setzt auf einer Zählzeit kein neuer Ton ein, klingt die Note davor weiter.',
      confusion:
        'Halbe oder zwei Viertel? Bei zwei Vierteln hörst du auf der zweiten Zählzeit einen neuen Anschlag.',
    },
  }),
  dictationUnit({
    slug: 'achtel',
    title: 'Achtel',
    summary: 'Zwei Achtel auf einer Zählzeit: „eins-und“.',
    section: 1,
    level: 'eighth',
    related: ['quarter'],
    booklet: {
      intro: [
        'Zwei Achtel teilen eine Zählzeit in zwei gleiche Hälften. Man zählt sie „eins-und, zwei-und“. Im Notenbild sind sie mit einem Balken verbunden.',
      ],
      examples: [{ item: dictationItem('eighth'), note: 'Viertel und Achtelpaare' }],
      tip: 'Sprich beim Hören leise „ti-ti“ für zwei Achtel und „ta“ für eine Viertel.',
      confusion:
        'Achtel klingen doppelt so schnell wie Viertel, nicht „irgendwie schneller“. Zähl die Anschläge pro Klick.',
    },
  }),
  dictationUnit({
    slug: 'pausen',
    title: 'Pausen',
    summary: 'Viertel- und Achtelpausen: hörbare Stille im Rhythmus.',
    section: 2,
    level: 'rest',
    related: ['quarter', 'eighth'],
    booklet: {
      intro: [
        'Pausen sind genauso Teil des Rhythmus wie Töne. Die Viertelpause dauert eine Zählzeit, die Achtelpause eine halbe. Achtelpause plus Achtel heißt: der Ton kommt erst auf dem „und“.',
        'Weil der Rhythmus auf einer Klaviertaste gespielt wird, hörst du auch, wann ein Ton endet. Eine Achtel mit Achtelpause danach klingt kürzer als eine Viertel.',
      ],
      examples: [{ item: dictationItem('rest'), note: 'Pausen auf und zwischen den Schlägen' }],
      tip: 'Achte auf den Klick: Hörst du dort keinen Ton, steht da eine Pause, oder die Note davor klingt weiter.',
      confusion:
        'Viertel oder Achtel mit Achtelpause? Beide setzen auf dem Schlag ein, aber die Achtel hört nach einem halben Schlag auf.',
    },
  }),
  dictationUnit({
    slug: 'punktierte-viertel',
    title: 'Punktierte Viertel',
    summary: 'Punktierte Viertel und Achtel: lang – kurz über zwei Zählzeiten.',
    section: 2,
    level: 'dotted',
    related: ['eighth', 'rest'],
    booklet: {
      intro: [
        'Die punktierte Viertel dauert drei Achtel. Mit einer Achtel danach füllt sie zwei Zählzeiten: „eins – (zwei) und“. Der zweite Ton kommt auf dem „und“ der zweiten Zählzeit.',
      ],
      examples: [{ item: dictationItem('dotted'), note: 'Punktierte Viertel mit Achtel' }],
      tip: 'Denk an „Hap-py Birth-day“ ohne Text: lang – kurz – lang.',
      confusion:
        'Viertel und zwei Achtel klingen anders: Dort gibt es auf der zweiten Zählzeit einen Anschlag, bei der punktierten Viertel nicht.',
    },
  }),
  dictationUnit({
    slug: 'sechzehntel',
    title: 'Sechzehntel',
    summary: 'Vier Sechzehntel auf einer Zählzeit: „eins-e-und-e“.',
    section: 2,
    level: 'sixteenth',
    related: ['eighth', 'dotted'],
    booklet: {
      intro: [
        'Vier Sechzehntel teilen eine Zählzeit in vier gleiche Teile. Man zählt „eins-e-und-e“. Im Notenbild haben sie zwei Balken.',
      ],
      examples: [{ item: dictationItem('sixteenth'), note: 'Sechzehntelgruppen' }],
      tip: 'Als Schlagzeuger kennst du das von der Hi-Hat: vier gleichmäßige Schläge pro Viertel.',
      confusion:
        'Achtel oder Sechzehntel? Zähl die Anschläge zwischen zwei Klicks: zwei sind Achtel, vier sind Sechzehntel.',
    },
  }),
  dictationUnit({
    slug: 'achtel-sechzehntel',
    title: 'Achtel und Sechzehntel',
    summary: 'Alle Kombinationen auf einer Zählzeit: Galopp, umgekehrter Galopp und mehr.',
    section: 2,
    level: 'mixed16',
    related: ['sixteenth', 'eighth'],
    booklet: {
      intro: [
        'Achtel und Sechzehntel lassen sich auf einer Zählzeit mischen: Achtel + zwei Sechzehntel („eins – und-e“), zwei Sechzehntel + Achtel („eins-e – und“) und Sechzehntel – Achtel – Sechzehntel („eins-e – e“).',
      ],
      examples: [{ item: dictationItem('mixed16'), note: 'Gemischte Zählzeiten' }],
      tip: 'Stell dir die vier Sechzehntel-Plätze vor und frag: Auf welchen davon setzt ein Ton ein?',
      confusion:
        '„Achtel + zwei Sechzehntel“ und „zwei Sechzehntel + Achtel“ sind Spiegelbilder: Wo liegen die schnellen Töne, vorne oder hinten?',
    },
  }),
  dictationUnit({
    slug: 'punktierte-achtel',
    title: 'Punktierte Achtel',
    summary: 'Punktierte Achtel und Sechzehntel: der scharfe Rhythmus.',
    section: 3,
    level: 'dotted8',
    related: ['mixed16', 'dotted'],
    booklet: {
      intro: [
        'Die punktierte Achtel dauert drei Sechzehntel, die Sechzehntel danach füllt die Zählzeit: „eins – – e“. Umgekehrt (Sechzehntel, punktierte Achtel) entsteht der lombardische Rhythmus: kurz – lang.',
      ],
      examples: [{ item: dictationItem('dotted8'), note: 'Punktierte Achtel' }],
      tip: 'Punktierte Achtel klingen „hüpfend“, viel schärfer als zwei gleiche Achtel.',
      confusion:
        'Punktierte Achtel oder Triole aus Viertel und Achtel? Bei der Punktierung ist der kurze Ton noch kürzer: ein Viertel der Zählzeit statt ein Drittel.',
    },
  }),
  dictationUnit({
    slug: 'synkopen',
    title: 'Synkopen',
    summary: 'Betonung gegen den Schlag: Achtel – Viertel – Achtel.',
    section: 3,
    level: 'syncope',
    related: ['dotted', 'mixed16'],
    booklet: {
      intro: [
        'Eine Synkope setzt zwischen den Schlägen ein und klingt über den nächsten Schlag hinweg. Das typische Muster ist Achtel – Viertel – Achtel: Die Viertel beginnt auf dem „und“ und hält über die nächste Zählzeit.',
      ],
      examples: [{ item: dictationItem('syncope'), note: 'Synkopen über die Zählzeit' }],
      tip: 'Halte den Puls fest im Kopf. Synkopen fühlen sich „vorgezogen“ an, gerade weil auf dem Klick nichts Neues passiert.',
      confusion:
        'Synkope oder zwei Achtel und Viertel? Hörst du auf der Zählzeit einen neuen Anschlag, ist es keine Synkope.',
    },
  }),
  dictationUnit({
    slug: 'ueberbindungen',
    title: 'Überbindungen',
    summary: 'Bindebögen über den Schlag und über den Taktstrich.',
    section: 3,
    level: 'tie',
    related: ['syncope', 'dotted'],
    booklet: {
      intro: [
        'Ein Bindebogen verbindet zwei Noten gleicher Tonhöhe zu einem Ton. So kann ein Ton über die Zählzeit oder sogar über den Taktstrich hinweg klingen. Der zweite Ton wird nicht neu angeschlagen.',
        'In der Bausteine-Eingabe hat ein Baustein mit Bogen am Ende einen „~“: Er bindet in den nächsten Baustein hinüber.',
      ],
      examples: [{ item: dictationItem('tie'), note: 'Gebundene Noten' }],
      tip: 'Hörst du auf einem Klick keinen neuen Anschlag, obwohl vorher ein Ton begann, ist dort eine Überbindung.',
      confusion:
        'Gebundene Viertel klingen wie eine Halbe. Beide Schreibweisen zählen als richtig, wenn sie gleich klingen.',
    },
  }),
  dictationUnit({
    slug: 'achteltriolen',
    title: 'Achteltriolen',
    summary: 'Drei statt zwei: die Zählzeit in drei gleiche Teile teilen.',
    section: 3,
    level: 'triplet',
    related: ['eighth', 'dotted8'],
    booklet: {
      intro: [
        'Eine Achteltriole teilt eine Zählzeit in drei gleiche Teile: „eins-trip-let“. Im Notenbild steht eine 3 über den drei Achteln. Die Viertel-Achtel-Triole (lang – kurz) ist die Grundlage des Swing.',
      ],
      examples: [{ item: dictationItem('triplet'), note: 'Achteltriolen' }],
      tip: 'Sprich „Ana-nas“ oder „Schoko-la-de“ ohne letzte Silbe: drei gleiche Silben pro Schlag.',
      confusion:
        'Triole oder Achtel + zwei Sechzehntel? Bei der Triole sind alle drei Töne gleich lang, sie rollen gleichmäßig.',
    },
  }),
  dictationUnit({
    slug: 'triolen-alle-ebenen',
    title: 'Viertel- und Sechzehnteltriolen',
    summary: 'Triolen auf allen Ebenen: drei Viertel in zwei Schlägen, sechs Sechzehntel in einem.',
    section: 4,
    level: 'tuplets',
    related: ['triplet', 'sixteenth'],
    longer: 2,
    booklet: {
      intro: [
        'Die Vierteltriole verteilt drei Töne gleichmäßig auf zwei Zählzeiten. Sie liegt gegen den Puls und klingt „schwebend“. Die Sechzehnteltriole teilt eine Zählzeit in sechs Teile, oft als eine Achtel und drei schnelle Töne.',
      ],
      examples: [{ item: dictationItem('tuplets'), note: 'Triolen auf allen Ebenen' }],
      tip: 'Für die Vierteltriole: Denk Achteltriolen über zwei Schläge und spiel nur jede zweite.',
      confusion:
        'Vierteltriole oder punktierte Viertel mit Achtel? Bei der Triole sind alle drei Töne gleich lang.',
    },
  }),
  dictationUnit({
    slug: 'quintolen-septolen',
    title: 'Quintolen und Septolen',
    summary: 'Ungerade Unterteilungen: fünf und sieben Töne auf einer Zählzeit.',
    section: 5,
    level: 'quint',
    related: ['tuplets', 'sixteenth'],
    longer: 2,
    booklet: {
      intro: [
        'Eine Quintole teilt die Zählzeit in fünf gleiche Teile, eine Septole in sieben. Im Notenbild steht eine 5 bzw. 7 über der Gruppe. Solche Gruppen kommen in schnellen Läufen, in Neuer Musik und in Schlagzeug-Fills vor.',
      ],
      examples: [{ item: dictationItem('quint'), note: 'Quintolen und Septolen' }],
      tip: 'Sprich „Hip-po-po-ta-mus“ für fünf und „Ka-ta-ri-na-Ma-ri-a“ für sieben gleich schnelle Silben pro Schlag.',
      confusion:
        'Quintole oder Sechzehntel? Fünf Töne sind etwas dichter als vier. Zähl die Anschläge zwischen zwei Klicks.',
    },
  }),
  dictationUnit({
    slug: 'rhythmusdiktat-4-takte',
    title: 'Rhythmusdiktat: 4 Takte',
    summary: 'Alles gemischt, vier Takte in 4/4, 3/4 und 6/8: Prüfungsniveau.',
    section: 5,
    level: 'exam',
    related: ['syncope', 'triplet', 'dotted8'],
    longer: 4,
    booklet: {
      intro: [
        'Im Prüfungsdiktat kommen vier Takte mit allem bisher Gelernten: Punktierungen, Sechzehntel, Synkopen, Überbindungen und Triolen, im 4/4-, 3/4- oder 6/8-Takt.',
        'Höre den ganzen Rhythmus mehrmals. Schreib zuerst, was du sicher weißt, zum Beispiel wiederkehrende Takte. Oft wiederholt sich der erste Takt später.',
      ],
      examples: [{ item: dictationItem('exam'), note: 'Vier Takte Prüfungsniveau' }],
      tip: 'Achte auf die Form: Wiederholt sich ein Takt? Dann musst du ihn nur einmal heraushören.',
    },
  }),
];

export const rhythmCourse: CourseDef = {
  id: 'rhythm',
  title: 'Rhythmus',
  description:
    'Puls, Notenwerte, Pausen, Punktierungen, Synkopen, Triolen und Taktarten: hören, nachbauen und tappen. Als Schlagzeuger kannst du ganze Abschnitte mit dem Springen-Test überspringen.',
  core: true,
  units: UNITS,
};
