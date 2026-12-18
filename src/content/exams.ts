import type { ItemKey } from '@/exercises/types';
import type { CourseDef } from '@/learning/courses/types';
import { unitItems } from '@/learning/courses/lessons';
import type { ExamDef, ExamPart, ExamProfile } from '@/learning/exam';
import { harmonyCourse } from './courses/harmony';
import { intervalsCourse } from './courses/intervals';
import { scalesCourse } from './courses/scales';

/**
 * Prüfungsprofile für den Prüfungsmodus und den Kurs „Prüfungsvorbereitung“ (D-111).
 * Die Karten stammen aus den Kursen, damit nur geprüft wird, was dort gelernt wurde.
 */

function itemsOf(course: CourseDef, ...slugs: string[]): ItemKey[] {
  const items = slugs.flatMap((slug) => {
    const unit = course.units.find((u) => u.slug === slug);
    if (!unit) throw new Error(`Einheit ${course.id}/${slug} fehlt`);
    return unitItems(unit);
  });
  return [...new Set(items)];
}

const ALL_INTERVALS = itemsOf(intervalsCourse, 'pruefungsrunde');

const TRIADS_AND_SEVENTHS: ItemKey[] = [
  'chord:dur',
  'chord:moll',
  'chord:verm',
  'chord:uebm',
  'chord:maj7',
  'chord:dom7',
  'chord:m7',
  'chord:m7b5',
  'chord:dim7',
];

const JAZZ_CHORDS: ItemKey[] = [
  'chord:maj7',
  'chord:dom7',
  'chord:m7',
  'chord:m7b5',
  'chord:dim7',
  'chord:mMaj7',
  'chord:6',
  'chord:9',
  'chord:m9',
  'chord:7b9',
  'chord:7alt',
];

const INVERSIONS: ItemKey[] = [
  'inversion:3:0',
  'inversion:3:1',
  'inversion:3:2',
  'inversion:4:0',
  'inversion:4:1',
  'inversion:4:2',
  'inversion:4:3',
];

const CADENCES: ItemKey[] = [
  'cad:major:authentic',
  'cad:major:half',
  'cad:major:plagal',
  'cad:major:deceptive',
  'cad:minor:authentic',
  'cad:minor:half',
  'cad:minor:plagal',
  'cad:minor:deceptive',
];

/** Einzelne Teile, aus denen die Prüfungen und Kurslektionen zusammengesetzt werden. */
export const EXAM_PARTS = {
  intervals: {
    id: 'intervalle',
    title: 'Intervalle',
    exercise: 'interval.identify',
    items: ALL_INTERVALS,
    questions: 10,
    replays: 1,
    seconds: 20,
    points: 1,
  },
  chords: {
    id: 'akkorde',
    title: 'Akkorde',
    exercise: 'chord.quality',
    items: TRIADS_AND_SEVENTHS,
    params: { voicings: ['close', 'open'], inversions: true },
    questions: 8,
    replays: 1,
    seconds: 20,
    points: 1,
  },
  inversions: {
    id: 'umkehrungen',
    title: 'Umkehrungen',
    exercise: 'chord.inversion',
    items: INVERSIONS,
    questions: 4,
    replays: 1,
    seconds: 20,
    points: 1,
  },
  jazzChords: {
    id: 'akkorde-jazz',
    title: 'Akkorde (Vierklänge und Optionen)',
    exercise: 'chord.quality',
    items: JAZZ_CHORDS,
    params: { voicings: ['close', 'open', 'drop2'], inversions: true },
    questions: 8,
    replays: 1,
    seconds: 25,
    points: 1,
  },
  cadences: {
    id: 'kadenzen',
    title: 'Kadenzen',
    exercise: 'harmony.cadenceType',
    items: CADENCES,
    questions: 4,
    replays: 2,
    seconds: 30,
    points: 2,
  },
  functions: {
    id: 'funktionen',
    title: 'Funktionen',
    exercise: 'harmony.chordDegree',
    items: itemsOf(harmonyCourse, 'alle-dur', 'dominantseptakkord'),
    questions: 6,
    replays: 2,
    seconds: 25,
    points: 1,
  },
  modes: {
    id: 'modi',
    title: 'Modi',
    exercise: 'scale.modeOverDrone',
    items: itemsOf(scalesCourse, 'alle-modi'),
    questions: 4,
    replays: 1,
    seconds: 30,
    points: 1,
  },
  progressions: {
    id: 'akkordfolgen',
    title: 'Akkordfolgen',
    exercise: 'harmony.progression',
    items: itemsOf(harmonyCourse, 'ii-v-i', 'blues', 'pop-folgen', 'moll-folgen'),
    questions: 4,
    replays: 2,
    seconds: 45,
    points: 2,
  },
  secondary: {
    id: 'zwischendominanten',
    title: 'Zwischendominanten und Substitute',
    exercise: 'harmony.chromatic',
    items: itemsOf(harmonyCourse, 'zwischendominanten', 'tritonus-substitution'),
    questions: 4,
    replays: 2,
    seconds: 30,
    points: 1,
  },
  swing: {
    id: 'swing',
    title: 'Swing oder gerade',
    exercise: 'rhythm.swing',
    items: ['rswing:straight', 'rswing:triplet', 'rswing:light', 'rswing:hard'],
    questions: 2,
    replays: 1,
    seconds: 30,
    points: 1,
  },
  rhythm: {
    id: 'rhythmusdiktat',
    title: 'Rhythmusdiktat',
    exercise: 'rhythm.dictation',
    items: ['rdict:exam'],
    questions: 1,
    replays: 4,
    seconds: 240,
    points: 8,
  },
  melody: {
    id: 'melodiediktat',
    title: 'Melodiediktat',
    exercise: 'melody.dictation',
    items: ['mdict:four'],
    questions: 1,
    replays: 6,
    seconds: 360,
    points: 10,
  },
  jazzMelody: {
    id: 'melodiediktat-jazz',
    title: 'Melodiediktat (chromatisch)',
    exercise: 'melody.dictation',
    items: ['mdict:chromatic'],
    questions: 1,
    replays: 6,
    seconds: 360,
    points: 10,
  },
  twoVoices: {
    id: 'zweistimmig',
    title: 'Zweistimmiges Diktat',
    exercise: 'melody.dictation',
    items: ['mdict:twoVoices'],
    params: { bars: 4 },
    questions: 1,
    replays: 6,
    seconds: 420,
    points: 10,
  },
  chordDictation: {
    id: 'akkorddiktat',
    title: 'Akkorddiktat',
    exercise: 'harmony.dictation',
    items: ['hdict:exam:8'],
    questions: 1,
    replays: 4,
    seconds: 300,
    points: 8,
  },
  jazzChordDictation: {
    id: 'akkorddiktat-jazz',
    title: 'Akkorddiktat (chromatisch)',
    exercise: 'harmony.dictation',
    items: ['hdict:chroma:8'],
    questions: 1,
    replays: 4,
    seconds: 300,
    points: 8,
  },
  sightSinging: {
    id: 'blattsingen',
    title: 'Vom-Blatt-Singen',
    exercise: 'sing.sightReading',
    items: ['ssr:exam'],
    questions: 1,
    replays: 1,
    seconds: 150,
    points: 6,
    prepSeconds: 60,
    mic: true,
  },
} satisfies Record<string, ExamPart>;

/** Komplette Aufnahmeprüfung mit klassischem Schwerpunkt. */
export const CLASSICAL_EXAM: ExamDef = {
  id: 'klassik',
  profile: 'klassik',
  title: 'Aufnahmeprüfung Klassik',
  parts: [
    EXAM_PARTS.intervals,
    EXAM_PARTS.chords,
    EXAM_PARTS.inversions,
    EXAM_PARTS.cadences,
    EXAM_PARTS.rhythm,
    EXAM_PARTS.melody,
    EXAM_PARTS.twoVoices,
    EXAM_PARTS.chordDictation,
    EXAM_PARTS.sightSinging,
  ],
};

/** Komplette Aufnahmeprüfung mit Schwerpunkt Jazz und Pop. */
export const JAZZ_EXAM: ExamDef = {
  id: 'jazz',
  profile: 'jazz',
  title: 'Aufnahmeprüfung Jazz/Pop',
  parts: [
    EXAM_PARTS.intervals,
    EXAM_PARTS.jazzChords,
    EXAM_PARTS.modes,
    EXAM_PARTS.progressions,
    EXAM_PARTS.secondary,
    EXAM_PARTS.swing,
    EXAM_PARTS.rhythm,
    EXAM_PARTS.jazzMelody,
    EXAM_PARTS.jazzChordDictation,
    EXAM_PARTS.sightSinging,
  ],
};

export const EXAMS: Record<ExamProfile, ExamDef> = {
  klassik: CLASSICAL_EXAM,
  jazz: JAZZ_EXAM,
};
