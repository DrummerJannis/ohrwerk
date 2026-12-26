import {
  Anchor,
  AudioLines,
  AudioWaveform,
  BookAudio,
  CalendarCheck,
  ChartColumn,
  Compass,
  Disc3,
  Dumbbell,
  Gauge,
  GitCompareArrows,
  GraduationCap,
  Hand,
  Headphones,
  House,
  Info,
  KeyboardMusic,
  ListMusic,
  ListOrdered,
  ListPlus,
  Mic,
  Music,
  Repeat2,
  ScanSearch,
  TrendingUpDown,
  SlidersHorizontal,
  Trophy,
} from 'lucide-react';
import { SEP, t, type StringKey } from '@/content/i18n';
import type { CourseDef } from '@/learning/courses/types';
import {
  LIBRARY_AREAS,
  libraryArea,
  libraryAreaPath,
  type LibraryArea,
} from '@/pages/library/areas';
import { SETTINGS_SECTIONS, settingsSectionPath } from '@/pages/settings/sections';
import {
  SONG_DEGREES_PATH,
  SONG_INTERVAL_PATH,
  SONG_RHYTHM_PATH,
  SONG_TONIC_PATH,
  SONG_WHICH_PATH,
  SONGBOOK_PATH,
  songPath,
  WRONG_NOTE_PATH,
} from '@/pages/songbook/paths';
import { ECHO_PATH } from '@/pages/echo/paths';
import { IMPROVISE_PATH } from '@/pages/improvise/paths';
import { TRANSCRIBE_PATH } from '@/pages/transcribe/paths';
import { SONGS } from '@/exercises/by-ear/songs';
import { courseIcon } from '@/ui/learn/course-icons';
import { coursePath, unitAnchor } from '@/ui/learn/paths';
import { sectionName } from '@/ui/learn/sections';
import type { SearchEntry } from './search';

/** Suchwörter je Bereich der Klangbibliothek. */
const AREA_KEYWORDS: Record<LibraryArea, string> = {
  intervals:
    'intervall intervalle tonschritt tonschritte abstand sekunde terz quarte quinte sexte septime oktave tritonus',
  chords:
    'akkord akkorde dur moll vermindert übermäßig septakkord dreiklang vierklang umkehrung sextakkord quartsextakkord lage',
  scales:
    'tonleiter tonleitern skala skalen modus modi kirchentonarten dorisch phrygisch lydisch mixolydisch äolisch lokrisch pentatonik blues jazz',
  degrees: 'stufe stufen tonstufe tonstufen solmisation do re mi grundton',
  harmony:
    'harmonik akkordstufe funktion tonika dominante subdominante kadenz kadenzen schluss ganzschluss halbschluss trugschluss akkordfolge progression zwischendominante neapolitaner modulation',
  pitch: 'tonhöhe absolutes gehör töne verstimmung intonation cent melodieverlauf kontur',
  rhythm: 'rhythmus taktart taktarten takt metrum tempo bpm unterteilung triole swing polyrhythmus',
  polyphony:
    'mehrstimmig stimmen stimmführung sopran alt tenor bass parallel gegenbewegung seitenbewegung mittelstimme',
  engineering:
    'tontechnik klangtechnik mix eq equalizer frequenz pegel lautstärke panorama hall reverb kompression kompressor verzerrung',
  songs: 'lied lieder volkslied volkslieder melodie mitsingen nachspielen',
};

/** Seiten für „Alles auf einen Blick“, nach Bereichen. */
export const SEARCH_OVERVIEW: { title: StringKey; paths: string[] }[] = [
  { title: 'search.overviewLearn', paths: ['/lernen', '/lernen/einstufung', '/training'] },
  {
    title: 'search.overviewPractice',
    paths: [
      '/ueben/lieder',
      '/ueben/heraushoeren',
      '/ueben/improvisieren',
      '/ueben/echo',
      '/ueben/intervalle',
      '/ueben/klaenge',
      '/ueben/nebenbei',
      '/ueben/pruefung',
      '/ueben/hoerschwelle',
      '/ueben/stimmumfang',
      '/ueben/eselsbruecken',
      '/sound-check',
    ],
  },
  { title: 'search.overviewMore', paths: ['/statistik', '/einstellungen', '/ueber'] },
];

/** Alle Seiten und Werkzeuge außerhalb der Kurse, mit Suchwörtern. */
export function pageEntries(): SearchEntry[] {
  const page = (entry: Omit<SearchEntry, 'kind'>): SearchEntry => ({ kind: 'page', ...entry });
  return [
    page({
      title: t('nav.start'),
      text: t('start.intro'),
      keywords: 'startseite heute tagesziel streak serie weiter lernen',
      to: '/',
      icon: House,
    }),
    page({
      title: t('daily.title'),
      text: t('daily.cardIntro'),
      keywords: 'wiederholen fällig karten lernkarten schwächen täglich',
      to: '/training',
      icon: CalendarCheck,
    }),
    page({
      title: t('learn.back'),
      text: t('search.learnText'),
      keywords: 'lernen kurse übersicht lernpfad',
      to: '/lernen',
      icon: GraduationCap,
    }),
    page({
      title: t('placement.title'),
      text: t('placement.cardText'),
      keywords: 'vorkenntnisse einstieg einstufen springen überspringen',
      to: '/lernen/einstufung',
      icon: Compass,
    }),
    page({
      title: t('practice.title'),
      text: t('practice.intro'),
      keywords: 'werkzeuge frei',
      to: '/ueben',
      icon: Dumbbell,
    }),
    page({
      title: t('practice.hub.intervals'),
      text: t('practice.hub.intervalsText'),
      keywords: 'frei üben größer kleiner nachspielen intervallketten auswahl',
      to: '/ueben/intervalle',
      icon: courseIcon('intervals'),
    }),
    page({
      title: t('custom.cardTitle'),
      text: t('custom.cardText'),
      keywords: 'eigene übung mix zusammenstellen speichern neu',
      to: '/ueben',
      icon: ListPlus,
    }),
    page({
      title: t('listen.title'),
      text: t('listen.cardText'),
      keywords:
        'passiv zuhören mitraten unterwegs kochen ansage sprachausgabe nebenher berieseln abendrunde schlafen abends',
      to: '/ueben/nebenbei',
      icon: Headphones,
    }),
    page({
      title: t('songbook.title'),
      text: t('songbook.cardText'),
      keywords:
        'lied lieder liederbuch volkslied volkslieder melodie melodien nachspielen heraushören raushören auswendig auffrischen wiederholen vergessen klavier spielen tonart transponieren akkorde begleiten begleitung im takt mitspielen timing singen nachsingen vorsingen summen stimme mikrofon aus dem kopf',
      to: SONGBOOK_PATH,
      icon: ListMusic,
    }),
    // Jedes Lied einzeln: „Entchen“ führt direkt zum Lied.
    ...SONGS.map((def) =>
      page({
        title: def.title,
        context: t('songbook.title'),
        text: def.origin,
        keywords:
          'lied liederbuch nachspielen heraushören akkorde begleiten im takt mitspielen singen nachsingen',
        to: songPath(def.id),
        icon: Music,
      }),
    ),
    page({
      title: t('songbook.which.title'),
      context: t('songbook.title'),
      text: t('songbook.which.cardText'),
      keywords:
        'welches lied lied erkennen lieder erkennen wiedererkennen raten quiz ratespiel melodie erkennen rhythmus erkennen titel name anfang mittendrin töne rhythmus gedächtnis repertoire unterwegs ohne klavier kopfhörer',
      to: SONG_WHICH_PATH,
      icon: Disc3,
    }),
    page({
      title: t('songbook.wrongNote.title'),
      context: t('songbook.title'),
      text: t('songbook.wrongNote.cardText'),
      keywords:
        'falscher ton falsche töne fehler fehlersuche verspielt schief daneben stimmt nicht melodie lied lieder erkennen hören unterwegs ohne klavier kopfhörer inneres ohr',
      to: WRONG_NOTE_PATH,
      icon: ScanSearch,
    }),
    page({
      title: t('songbook.interval.title'),
      context: t('songbook.title'),
      text: t('songbook.interval.cardText'),
      keywords:
        'intervall intervalle schritt schritte sprung sprünge abstand sekunde terz quarte quinte sexte septime oktave aufwärts abwärts melodie lied lieder nachspielen relatives hören unterwegs ohne klavier kopfhörer',
      to: SONG_INTERVAL_PATH,
      icon: TrendingUpDown,
    }),
    page({
      title: t('songbook.degrees.title'),
      context: t('songbook.title'),
      text: t('songbook.degrees.cardText'),
      keywords:
        'stufen stufe tonstufen tonstufe stufenhören funktionelles hören grundton terz quinte leitton solmisation do re mi relative melodie lied lieder tonart kadenz unterwegs ohne klavier kopfhörer',
      to: SONG_DEGREES_PATH,
      icon: ListOrdered,
    }),
    page({
      title: t('songbook.tonic.title'),
      context: t('songbook.title'),
      text: t('songbook.tonic.cardText'),
      keywords:
        'grundton tonika tonart finden tonart bestimmen zuhause ankommen schluss schlusston dur moll parallel melodie lied lieder ohne kadenz nachspielen unterwegs ohne klavier kopfhörer',
      to: SONG_TONIC_PATH,
      icon: Anchor,
    }),
    page({
      title: t('songbook.rhythm.title'),
      context: t('songbook.title'),
      text: t('songbook.rhythm.cardText'),
      keywords:
        'rhythmus rhythmen klopfen tippen tappen mitklopfen nachklopfen takt im takt einzähler puls notenwerte lang kurz auftakt melodie lied lieder aus dem kopf gedächtnis timing unterwegs ohne klavier kopfhörer',
      to: SONG_RHYTHM_PATH,
      icon: Hand,
    }),
    page({
      title: t('transcribe.title'),
      text: t('transcribe.cardText'),
      keywords:
        'heraushören raushören transkribieren transkription eigene aufnahme datei mp3 audio video lied song langsamer verlangsamen tempo schleife loop wiederholen abschnitt stelle nachspielen notizen',
      to: TRANSCRIBE_PATH,
      icon: AudioWaveform,
    }),
    page({
      title: t('improvise.title'),
      text: t('improvise.cardText'),
      keywords:
        'improvisieren improvisation impro jam jammen frei spielen solo begleitung band playalong play along mitspielen akkordfolge pop blues shuffle moll kadenz pentatonik tonleiter schlagzeug bass e-piano',
      to: IMPROVISE_PATH,
      icon: KeyboardMusic,
    }),
    page({
      title: t('echo.title'),
      text: t('echo.cardText'),
      keywords:
        'echo nachspielen vorspielen call and response ruf und antwort frage antwort melodie phrase lick licks nach gehör spielen sofort nachspielen band mitspielen improvisieren lernen gehör klavier',
      to: ECHO_PATH,
      icon: Repeat2,
    }),
    page({
      title: t('library.title'),
      text: t('library.cardText'),
      keywords:
        'klanglexikon lexikon bibliothek nachschlagen anhören nachhören hören klang klänge beispiele vergleichen unterschied hörmerkmal ohne fragen',
      to: '/ueben/klaenge',
      icon: BookAudio,
    }),
    ...LIBRARY_AREAS.map((area) =>
      page({
        title: t('library.searchTitle', { area: t(`library.areas.${area}`) }),
        text: t(`library.areaTexts.${area}`),
        keywords: `klangbibliothek anhören nachhören ${AREA_KEYWORDS[area]}`,
        to: libraryAreaPath(area),
        icon: courseIcon(libraryArea(area).course),
      }),
    ),
    page({
      title: t('contrast.title'),
      text: t('contrast.text'),
      keywords: 'verwechslungen verwechselt drill unterschied paare',
      to: '/ueben',
      icon: GitCompareArrows,
    }),
    page({
      title: t('exam.cardTitle'),
      text: t('exam.cardText'),
      keywords: 'aufnahmeprüfung prüfung note klassik jazz pop zeitlimit hochschule konservatorium',
      to: '/ueben/pruefung',
      icon: Trophy,
    }),
    page({
      title: t('threshold.title'),
      text: t('threshold.cardText'),
      keywords: 'cent feinhörig unterschied tonhöhe schwelle',
      to: '/ueben/hoerschwelle',
      icon: Gauge,
    }),
    page({
      title: t('voiceRange.title'),
      text: t('voiceRange.cardText'),
      keywords: 'stimme mikrofon tiefster höchster ton singen lage',
      to: '/ueben/stimmumfang',
      icon: Mic,
    }),
    page({
      title: t('mnemonics.title'),
      text: t('practice.mnemonicsText'),
      keywords: 'lieder songs merken intervalle anfang',
      to: '/ueben/eselsbruecken',
      icon: Music,
    }),
    page({
      title: t('soundCheck.title'),
      text: t('practice.hub.soundCheckText'),
      keywords:
        'klang testen ton lautsprecher kopfhörer metronom drone akkorde kadenzen klaviatur stummschalter',
      to: '/sound-check',
      icon: AudioLines,
    }),
    page({
      title: t('nav.stats'),
      text: t('search.statsText'),
      keywords: 'fortschritt woche trefferquote heatmap verwechslungen karten prüfungen ergebnisse',
      to: '/statistik',
      icon: ChartColumn,
    }),
    page({
      title: t('settings.title'),
      text: t('settings.intro'),
      keywords: 'optionen anpassen',
      to: '/einstellungen',
      icon: SlidersHorizontal,
    }),
    page({
      title: t('about.title'),
      text: t('about.intro'),
      keywords: 'version datenschutz lizenzen quellen',
      to: '/ueber',
      icon: Info,
    }),
  ];
}

/** Die Bereiche der Einstellungen als Suchtreffer. */
export function settingEntries(): SearchEntry[] {
  return SETTINGS_SECTIONS.map((section) => ({
    kind: 'setting',
    title: t(section.title),
    context: t('search.settingIn'),
    keywords: section.keywords,
    to: settingsSectionPath(section.id),
    icon: SlidersHorizontal,
  }));
}

/** Kurse und ihre Einheiten. Eine Einheit führt an ihre Stelle im Lernpfad. */
export function courseEntries(courses: readonly CourseDef[]): SearchEntry[] {
  return courses.flatMap((course) => [
    {
      kind: 'course' as const,
      title: course.title,
      text: course.description,
      to: coursePath(course.id),
      icon: courseIcon(course.id),
    },
    ...course.units.map((unit, index) => ({
      kind: 'unit' as const,
      title: unit.title,
      context: t('search.unitIn', {
        course: course.title,
        section: `${t('learn.unit', { number: index + 1 })}${SEP}${sectionName(unit.section)}`,
      }),
      text: unit.summary,
      to: `${coursePath(course.id)}#${unitAnchor(unit.slug)}`,
      icon: courseIcon(course.id),
    })),
  ]);
}

/** Der ganze Suchindex in der Reihenfolge, in der gleich gute Treffer erscheinen. */
export function allSearchEntries(courses: readonly CourseDef[]): SearchEntry[] {
  return [...pageEntries(), ...courseEntries(courses), ...settingEntries()];
}
