import { dictationItem } from '@/exercises/rhythm/dictation';
import { rhythmMeter } from '@/exercises/rhythm/meter';
import { rhythmPolyrhythm } from '@/exercises/rhythm/polyrhythm';
import { rhythmTempo } from '@/exercises/rhythm/tempo';
import { rhythmTempoMemory } from '@/exercises/rhythm/tempo-memory';
import { timingItem } from '@/exercises/rhythm/timing';
import {
  meterCompoundUnit,
  meterFiveUnit,
  meterNineTwelveUnit,
  meterOddUnit,
  meterSimpleUnit,
  polyHardUnit,
  polyUnit,
  subdivisionUnit,
  swingUnit,
  tempoMemoryUnit,
  tempoUnit,
} from './rhythm-hearing';
import type { CourseDef, SectionNumber, UnitDef } from '@/learning/courses/types';
import { FINAL_PASS, MASTER_PASS } from './mastery';

/**
 * Kurs „Rhythmus“ (KURSE.md, 3.10): Puls und Timing mittappen, Rhythmusdiktat mit Bausteinen
 * und zum Nachtappen; Taktarten, Tempo, Swing, Unterteilung und Polyrhythmen stehen in
 * `rhythm-hearing.ts` und werden hier an ihrer Stelle eingereiht (26 Einheiten).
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
  /** Taktzahl der Lektion „Tappen“ (Standard 1). */
  tapBars?: number;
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
      // Nachtappen statt Bauen: hören, dann nach dem Einzähler zum leisen Puls tappen.
      {
        kind: 'vary',
        title: 'Tappen',
        items: [item],
        questions: 4,
        params: { bars: spec.tapBars ?? 1, input: 'tap' },
      },
      { kind: 'milestone', title: 'Meilenstein', items: [item], questions: 6 },
    ],
    booklet: spec.booklet,
  };
}

const click = timingItem('click');
const groove = timingItem('groove');
const eighths = timingItem('eighths');
const offbeat = timingItem('offbeat');
const gap = timingItem('gap');
const PULSE = { precision: 'pulse' } as const;
const TIGHT = { precision: 'tight' } as const;

/** Einheit 1: Den Puls finden (zum Klick und zum Groove mittappen). */
const pulseUnit: UnitDef = {
  slug: 'puls-finden',
  title: 'Den Puls finden',
  summary: 'Zum Klick und zum Schlagzeug gleichmäßig mittappen.',
  section: 1,
  exercise: 'rhythm.timing',
  kind: 'custom',
  newItems: [click, groove],
  related: [],
  fixed: FIXED,
  stages: [
    { kind: 'intro', title: 'Zum Klick', items: [click], questions: 4, params: PULSE },
    { kind: 'practice', title: 'Zum Groove', items: [groove], questions: 4, params: PULSE },
    { kind: 'mix', title: 'Klick und Groove', items: [click, groove], questions: 4, params: PULSE },
    {
      kind: 'milestone',
      title: 'Meilenstein',
      items: [click, groove],
      questions: 4,
      params: PULSE,
    },
  ],
  booklet: {
    intro: [
      'Der Puls ist der gleichmäßige Schlag unter der Musik, auf den man mitklatscht oder mitwippt. Alles im Rhythmus bezieht sich auf ihn.',
      'Du hörst erst vier Klicks zum Einzählen, dann tippst du vier Takte lang auf jeden Schlag: auf die große Fläche, mit der Leertaste oder mit F und J. Danach zeigt dir eine Grafik jeden Tipp: oben zu früh, unten zu spät, im grünen Band getroffen.',
      'Wichtig für genaue Werte: Miss einmal deine Tipp-Latenz unter Einstellungen, Rhythmus. Bildschirm und Bluetooth-Kopfhörer verzögern etwas, Ohrwerk rechnet das dann heraus.',
    ],
    examples: [
      { item: click, note: 'Ein Takt Einzähler, dann Klick' },
      { item: groove, note: 'Ein Takt Einzähler, dann Bassdrum, Snare und Hi-Hat' },
    ],
    tip: 'Tipp nicht hinterher, sondern mit dem Klick: Hör auf den Abstand zwischen den Schlägen und lass den Tipp genau dort landen.',
    confusion:
      'Eilen oder schleppen? Wer aufgeregt ist, kommt meist zu früh. Die gestrichelte Linie in der Grafik zeigt deinen Mittelwert.',
  },
};

/** Einheit 22: Timing-Präzision (streng, mit Achteln, Offbeats und Lücke). */
const precisionUnit: UnitDef = {
  slug: 'timing-praezision',
  title: 'Timing-Präzision',
  summary: 'Eilst oder schleppst du? Streuung in Millisekunden, Offbeats und Lücken.',
  section: 4,
  exercise: 'rhythm.timing',
  kind: 'custom',
  newItems: [eighths, offbeat, gap],
  related: [click, groove],
  fixed: FIXED,
  stages: [
    { kind: 'intro', title: 'Genau zum Klick', items: [click], questions: 4, params: TIGHT },
    {
      kind: 'practice',
      title: 'Achtel und Offbeats',
      items: [eighths, offbeat],
      questions: 5,
      params: TIGHT,
    },
    { kind: 'vary', title: 'Durch die Lücke', items: [gap], questions: 4, params: TIGHT },
    {
      kind: 'mix',
      title: 'Alles gemischt',
      items: [click, groove, eighths, offbeat, gap],
      questions: 5,
      params: TIGHT,
    },
    {
      kind: 'milestone',
      title: 'Meilenstein',
      items: [groove, eighths, offbeat, gap],
      questions: 5,
      params: TIGHT,
    },
  ],
  booklet: {
    intro: [
      'Jetzt zählt jede Millisekunde: Im Mittel höchstens 20 ms neben dem Schlag und eine Streuung bis 25 ms. Das ist das Niveau, auf dem eine Band „tight“ klingt.',
      'Offbeats liegen genau zwischen den Klicks. Bei der Lücke verstummt der Klick nach zwei Takten: Du hältst das Tempo allein, bis er auf der nächsten Eins zurückkommt. So merkst du, ob du ohne Klick schneller oder langsamer wirst.',
    ],
    examples: [
      { item: offbeat, note: 'Klick auf dem Schlag, du tappst das „und“' },
      { item: gap, note: 'Zwei Takte Klick, zwei Takte Stille' },
    ],
    tip: 'Bei Offbeats hilft es, die Schläge innerlich mitzuzählen („eins und zwei und“) und nur auf „und“ zu tippen. In der Lücke: weiterzählen, nicht nachdenken.',
    confusion:
      'Große Streuung, aber Mittel nahe null? Dann schwankst du um den Schlag. Großes Mittel, kleine Streuung: Du liegst gleichmäßig daneben. Das lässt sich leichter korrigieren.',
  },
};

const UNITS: UnitDef[] = [
  pulseUnit,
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
  meterSimpleUnit,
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
      tip: 'Denk an das Ende der ersten Zeile der „Ode an die Freude“: lang – kurz – lang.',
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
      tip: 'Sprich „A-na-nas“ oder „Scho-ko-la“: drei gleiche Silben pro Schlag.',
      confusion:
        'Triole oder Achtel + zwei Sechzehntel? Bei der Triole sind alle drei Töne gleich lang, sie rollen gleichmäßig.',
    },
  }),
  meterCompoundUnit,
  tempoUnit,
  swingUnit,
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
        'Die Vierteltriole verteilt drei Töne gleichmäßig auf zwei Zählzeiten. Sie liegt gegen den Puls und klingt „schwebend“. Die Sechzehnteltriole teilt eine Achtel in drei gleiche Teile. Auf einer Zählzeit stehen dann sechs schnelle Töne oder eine Achtel und drei schnelle Töne.',
      ],
      examples: [{ item: dictationItem('tuplets'), note: 'Triolen auf allen Ebenen' }],
      tip: 'Für die Vierteltriole: Denk Achteltriolen über zwei Schläge und spiel nur jede zweite.',
      confusion:
        'Vierteltriole oder punktierte Viertel mit Achtel? Bei der Triole sind alle drei Töne gleich lang.',
    },
  }),
  meterNineTwelveUnit,
  meterFiveUnit,
  meterOddUnit,
  tempoMemoryUnit,
  subdivisionUnit,
  precisionUnit,
  polyUnit,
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
  polyHardUnit,
  dictationUnit({
    slug: 'rhythmusdiktat-4-takte',
    title: 'Rhythmusdiktat: 4 Takte',
    summary: 'Alles gemischt, vier Takte in 4/4, 3/4 und 6/8: Prüfungsniveau.',
    section: 5,
    level: 'exam',
    related: ['syncope', 'triplet', 'dotted8'],
    longer: 4,
    // Vier Takte aus dem Gedächtnis zu tappen wäre eine Merk-, keine Rhythmusaufgabe.
    tapBars: 2,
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

// ── Abschnitt 6: Meisterschaft (D-128) ─────────────────────────────────────
// Diktate in 9/8, 12/8 und ungeraden Takten, alle Taktarten ohne Betonung, feines Tempo,
// Polyrhythmen getappt und am Ende vier Takte auf Meisterniveau mit 95 %.

const masterDictation = (spec: DictationUnitSpec): UnitDef => ({
  ...dictationUnit(spec),
  passAt: MASTER_PASS,
  milestoneReplays: 3,
});
const TAP = { input: 'tap' } as const;
const EXACT = { precision: 'exact' } as const;

UNITS.push(
  masterDictation({
    slug: 'diktat-neun-zwoelf-achtel',
    title: 'Diktat in 9/8 und 12/8',
    summary: 'Zusammengesetzte Takte mit Punktierungen, Sechzehnteln und Bindungen.',
    section: 6,
    level: 'compound',
    related: ['exam'],
    booklet: {
      intro: [
        'Im 9/8- und 12/8-Takt zählt man drei oder vier große Schläge, jeder aus drei Achteln. So swingen Blues-Balladen und viele Gigues.',
        'Die Bausteine kennst du aus dem 6/8-Takt. Jetzt kommen sie in längeren Takten und mit Punktierungen innerhalb der Dreiergruppe.',
      ],
      examples: [{ item: dictationItem('compound'), note: '6/8, 9/8 oder 12/8' }],
      tip: 'Zähl die großen Schläge mit: „eins – zwei – drei“ im 9/8, „eins – zwei – drei – vier“ im 12/8. Jeder Schlag ist eine Dreiergruppe.',
      confusion:
        'Achtel-Punktierung in der Gruppe (lang-kurz-lang) verwechselt man mit gleichmäßigen Achteln. Hör auf das kleine Hüpfen.',
    },
  }),
  masterDictation({
    slug: 'diktat-ungerade-takte',
    title: 'Diktat in ungeraden Takten',
    summary: '5/8, 7/8 und 5/4 mit Zweier- und Dreiergruppen.',
    section: 6,
    level: 'odd',
    related: ['compound'],
    booklet: {
      intro: [
        'Ungerade Takte bestehen aus Zweier- und Dreiergruppen: 5/8 als 3 + 2, 7/8 als 2 + 2 + 3. So klingen viele Prog-Rock-Songs, Balkan-Musik und Filmmusik.',
        'Als Schlagzeuger kennst du das vielleicht schon. Jetzt schreibst du es auf.',
      ],
      examples: [{ item: dictationItem('odd'), note: '5/8, 7/8 oder 5/4' }],
      tip: 'Finde zuerst die Gruppierung: Wo liegen die langen Gruppen (drei Achtel), wo die kurzen (zwei)? Dann füll die Bausteine ein.',
      confusion:
        'Im 7/8 kann die lange Gruppe vorne, in der Mitte oder hinten stehen. Achte auf die Betonungen.',
    },
  }),
  {
    slug: 'taktarten-ohne-betonung',
    title: 'Alle Taktarten ohne Betonung',
    summary: 'Von 2/4 bis 11/8, nur am Rhythmus und an den Harmoniewechseln erkennen.',
    section: 6,
    exercise: 'rhythm.meter',
    kind: 'review',
    newItems: [],
    pool: rhythmMeter.allItems(),
    params: { accent: 'off' },
    fixed: FIXED,
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Alle Taktarten des Kurses gemischt, auch 11/8 mit 3 + 3 + 3 + 2, und ohne lautere Eins. Du erkennst den Takt nur noch daran, wie sich Rhythmus und Harmonie gruppieren.',
      ],
      examples: rhythmMeter
        .allItems()
        .slice(-2)
        .map((item) => ({ item })),
      tip: 'Such die Wiederholung: Wann beginnt das Muster von vorn? Zähl die Achtel bis dahin.',
      confusion: '6/8 und 3/4 haben gleich viele Achtel. 6/8 hat zwei große Schläge, 3/4 drei.',
    },
  },
  {
    slug: 'tempo-fein',
    title: 'Tempo ganz genau',
    summary: 'Tempo auf eine Metronomstufe genau schätzen, etwa ±2 %.',
    section: 6,
    exercise: 'rhythm.tempo',
    kind: 'custom',
    newItems: [],
    fixed: FIXED,
    passAt: MASTER_PASS,
    stages: [
      {
        kind: 'practice',
        title: 'Tempo fein',
        items: rhythmTempo.allItems(),
        questions: 8,
        params: EXACT,
      },
      {
        kind: 'mix',
        title: 'Alle Bereiche',
        items: rhythmTempo.allItems(),
        questions: 10,
        params: EXACT,
      },
      {
        kind: 'milestone',
        title: 'Meilenstein',
        items: rhythmTempo.allItems(),
        questions: 10,
        params: EXACT,
      },
    ],
    booklet: {
      intro: [
        'Jetzt liegen die Antworten nur eine Metronomstufe auseinander, etwa 4 %. Bei 120 BPM stehen zum Beispiel 112, 116, 120, 126 und 132 zur Wahl. So genau hören Produzenten und Drummer mit Klick-Erfahrung.',
        'Volle Punkte gibt es nur für die genaue Zahl. Eine Stufe daneben bringt noch Teilpunkte, je weiter daneben, desto weniger.',
      ],
      examples: rhythmTempo
        .allItems()
        .slice(0, 2)
        .map((item) => ({ item })),
      tip: 'Vergleich mit einem Tempo, das du sicher kennst (z. B. 120 BPM). Ist es ein bisschen schneller oder langsamer?',
      confusion:
        'Viele Achtel lassen ein Stück schneller wirken, als es ist. Hör auf den Puls, nicht auf die Notendichte.',
    },
  },
  {
    slug: 'tempo-gedaechtnis-fein',
    title: 'Tempo-Gedächtnis fein',
    summary: 'Ein Tempo merken, abgelenkt werden und es auf 5 % genau wiedertappen.',
    section: 6,
    exercise: 'rhythm.tempoMemory',
    kind: 'review',
    newItems: [],
    pool: rhythmTempoMemory.allItems(),
    params: { precision: 'fine', distract: 'on' },
    fixed: FIXED,
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Ein Tempo im Kopf behalten, während dazwischen etwas anderes läuft: genau das brauchst du, wenn ein Song ohne Klick wieder einsetzt.',
      ],
      examples: rhythmTempoMemory
        .allItems()
        .slice(0, 1)
        .map((item) => ({ item })),
      tip: 'Klopf das Tempo innerlich weiter, auch während der Ablenkung. Nicht neu schätzen, sondern festhalten.',
      confusion:
        'Nach der Ablenkung zieht das Ohr zum zuletzt gehörten Tempo. Halte dein eigenes fest.',
    },
  },
  {
    slug: 'polyrhythmen-tappen',
    title: 'Alle Polyrhythmen tappen',
    summary: 'Beide Hände: alle Polyrhythmen des Kurses selbst tappen.',
    section: 6,
    exercise: 'rhythm.polyrhythm',
    kind: 'review',
    newItems: [],
    pool: rhythmPolyrhythm.allItems(),
    params: TAP,
    fixed: FIXED,
    passAt: MASTER_PASS,
    booklet: {
      intro: [
        'Hören reicht nicht: Jetzt tappst du jeden Polyrhythmus selbst, mit beiden Händen, von 3:2 bis zu den schweren.',
      ],
      examples: rhythmPolyrhythm
        .allItems()
        .slice(-2)
        .map((item) => ({ item })),
      tip: 'Sprich die gemeinsame Zählung mit, z. B. bei 3:2 „Nicht so schwie-rig“, bei 4:3 „Pass the gol-den but-ter“. Erst langsam, dann im Tempo.',
      confusion:
        'Die Hände rutschen gern in denselben Rhythmus. Lass eine Hand stur laufen und setz die andere dazu.',
    },
  },
  {
    ...masterDictation({
      slug: 'meisterrunde',
      title: 'Meisterrunde',
      summary: 'Vier Takte mit allem, auch in 12/8, 5/8 und 7/8, bestanden ab 95 %.',
      section: 6,
      level: 'master',
      related: ['compound', 'odd', 'exam'],
      longer: 6,
      tapBars: 2,
      booklet: {
        intro: [
          'Die letzte Einheit des Kurses: vier bis sechs Takte mit allen Bausteinen, in geraden, zusammengesetzten und ungeraden Takten. Bestanden ist sie erst bei 95 %.',
          'Wer das schafft, kann fast jeden Rhythmus aufschreiben, den er hört. Halte es mit dem Tagestraining frisch.',
        ],
        examples: [{ item: dictationItem('master'), note: 'Vier Takte Meisterniveau' }],
        tip: 'Erst die Taktart, dann die Form (wiederholt sich etwas?), dann Takt für Takt.',
        confusion:
          'Bei langen Diktaten passieren die Fehler meist in der Mitte. Hör dort gezielt noch einmal hin.',
      },
    }),
    passAt: FINAL_PASS,
  },
);

export const rhythmCourse: CourseDef = {
  id: 'rhythm',
  title: 'Rhythmus',
  description:
    'Puls, Notenwerte, Pausen, Punktierungen, Synkopen, Triolen und Taktarten: hören, nachbauen und tappen. Als Schlagzeuger kannst du ganze Abschnitte mit dem Springen-Test überspringen.',
  core: true,
  units: UNITS,
};
