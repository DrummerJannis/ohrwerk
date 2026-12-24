import { parseMelodyItem, songItem } from '@/exercises/by-ear/melody';
import { SONGS } from '@/exercises/by-ear/songs';
import { parseChordItem } from '@/exercises/chords/items';
import { DEGREE_IDS, degreeItem, DIATONIC, type DegreeContext } from '@/exercises/degrees/items';
import { parseDistortionItem } from '@/exercises/eng/distortion';
import { parseEqItem } from '@/exercises/eng/eq';
import { parseChromaticItem } from '@/exercises/harmony/chromatic';
import {
  CADENCE_TYPES,
  cadenceTypeItem,
  parseChordDegreeItem,
  parseProgressionItem,
} from '@/exercises/harmony/items';
import { parseModulationItem } from '@/exercises/harmony/modulation';
import { intervalItem } from '@/exercises/intervals/items';
import { parseAbsolute } from '@/exercises/pitch/absolute';
import { parseIntonationItem } from '@/exercises/pitch/intonation';
import { parseMotionItem } from '@/exercises/poly/motion';
import { exerciseLogic } from '@/exercises/registry';
import { parseMeterItem } from '@/exercises/rhythm/meter';
import { parseScaleItem } from '@/exercises/scales/identify';
import type { ExerciseId, ItemKey } from '@/exercises/types';
import { progressionTemplate } from '@/generators/progression';
import type { CourseId } from '@/learning/courses/types';
import { chordType } from '@/theory/chords';
import { INTERVALS, type IntervalDirection } from '@/theory/intervals';
import type { Mode } from '@/theory/keys';
import { meterDef } from '@/theory/rhythm';
import { scaleDef } from '@/theory/scales';

/**
 * Klangbibliothek (D-136, aus dem Klanglexikon von D-135): alles Hörbare aus den Kursen zum
 * Nachhören, in Bereiche und Gruppen geordnet. Gespielt wird über die Übungslogik; ausgelassen
 * sind Aufgaben, die nichts Festes zum Anhören haben (Spielen, Singen, Diktate, Notenlesen).
 */
export const LIBRARY_AREAS = [
  'intervals',
  'chords',
  'scales',
  'degrees',
  'harmony',
  'pitch',
  'rhythm',
  'polyphony',
  'engineering',
  'songs',
] as const;
export type LibraryArea = (typeof LIBRARY_AREAS)[number];

/** Tonart der Stufen (auch modal) und der Harmonik (nur Dur und Moll). */
export type LibraryMode = DegreeContext;

export interface LibraryOptions {
  direction: IntervalDirection;
  mode: LibraryMode;
}

export const DEFAULT_OPTIONS: LibraryOptions = { direction: 'up', mode: 'major' };
export const LIBRARY_DIRECTIONS: readonly IntervalDirection[] = ['up', 'down', 'harmonic'];

export interface LibraryGroup {
  /** Schlüssel für Überschrift und Anker (`library.groups.<key>`), im Bereich eindeutig. */
  key: string;
  exercise: ExerciseId;
  items: ItemKey[];
}

export interface LibraryAreaDef {
  id: LibraryArea;
  /** Adressname: `/ueben/klaenge/<slug>`. */
  slug: string;
  /** Kurs, aus dem die Klänge stammen (Symbol und Link „Im Kurs lernen“). */
  course: CourseId;
  /** Richtung wählen (aufwärts, abwärts, zusammen). */
  direction: boolean;
  /** Tonarten zur Auswahl; leer = keine Auswahl. */
  modes: readonly LibraryMode[];
  /** A/B-Vergleiche: Jeder Klang spielt A – B – A – B, umschaltbar. */
  ab: boolean;
  /** Zwei Klänge nacheinander vergleichen. */
  compare: boolean;
}

const AREA_DEFS: Record<LibraryArea, LibraryAreaDef> = {
  intervals: {
    id: 'intervals',
    slug: 'intervalle',
    course: 'intervals',
    direction: true,
    modes: [],
    ab: false,
    compare: true,
  },
  chords: {
    id: 'chords',
    slug: 'akkorde',
    course: 'chords',
    direction: false,
    modes: [],
    ab: false,
    compare: true,
  },
  scales: {
    id: 'scales',
    slug: 'tonleitern',
    course: 'scales',
    direction: false,
    modes: [],
    ab: false,
    compare: true,
  },
  degrees: {
    id: 'degrees',
    slug: 'stufen',
    course: 'degrees',
    direction: false,
    modes: ['major', 'minor', 'dorian', 'mixolydian'],
    ab: false,
    compare: true,
  },
  harmony: {
    id: 'harmony',
    slug: 'harmonik',
    course: 'harmony',
    direction: false,
    modes: ['major', 'minor'],
    ab: false,
    compare: true,
  },
  pitch: {
    id: 'pitch',
    slug: 'tonhoehe',
    course: 'pitch',
    direction: false,
    modes: [],
    ab: false,
    compare: true,
  },
  rhythm: {
    id: 'rhythm',
    slug: 'rhythmus',
    course: 'rhythm',
    direction: false,
    modes: [],
    ab: false,
    compare: true,
  },
  polyphony: {
    id: 'polyphony',
    slug: 'mehrstimmig',
    course: 'polyphony',
    direction: false,
    modes: [],
    ab: false,
    compare: true,
  },
  engineering: {
    id: 'engineering',
    slug: 'klangtechnik',
    course: 'engineering',
    direction: false,
    modes: [],
    ab: true,
    compare: false,
  },
  songs: {
    id: 'songs',
    slug: 'lieder',
    course: 'by-ear',
    direction: false,
    modes: [],
    ab: false,
    compare: false,
  },
};

export function libraryArea(area: LibraryArea): LibraryAreaDef {
  return AREA_DEFS[area];
}

/** Adresse einer Bereichsseite. */
export function libraryAreaPath(area: LibraryArea): string {
  return `/ueben/klaenge/${AREA_DEFS[area].slug}`;
}

/** Die Übersicht in zwei Abschnitten: was man über Tonhöhen hört, und alles andere. */
export const LIBRARY_SECTIONS: readonly { key: string; areas: readonly LibraryArea[] }[] = [
  { key: 'tones', areas: ['intervals', 'chords', 'scales', 'degrees', 'harmony', 'pitch'] },
  { key: 'more', areas: ['rhythm', 'polyphony', 'engineering', 'songs'] },
];

export function areaFromSlug(slug: string | undefined): LibraryArea | null {
  return LIBRARY_AREAS.find((area) => AREA_DEFS[area].slug === slug) ?? null;
}

/** Alte Adressen des Klanglexikons (`?art=kadenzen`) auf den Bereich führen. */
export function areaFromLegacySlug(slug: string | null): LibraryArea | null {
  if (slug === 'kadenzen') return 'harmony';
  return slug === null ? null : areaFromSlug(slug);
}

/** Bereich zu einem Kurs, für den Link auf der Kursseite (absolutes Gehör → Tonhöhe). */
export function areaForCourse(courseId: CourseId): LibraryArea | null {
  if (courseId === 'absolute') return 'pitch';
  return LIBRARY_AREAS.find((area) => AREA_DEFS[area].course === courseId) ?? null;
}

const CHORD_FAMILIES = ['triad', 'seventh', 'extended'] as const;
const SCALE_GROUPS = [
  'grundlagen',
  'kirchentonarten',
  'pentatonikBlues',
  'symmetrisch',
  'jazz',
] as const;

/** Alle Karten einer Übung (in deren Reihenfolge). */
function all(exercise: ExerciseId): ItemKey[] {
  return exerciseLogic(exercise).allItems();
}

function group(key: string, exercise: ExerciseId, items: readonly ItemKey[]): LibraryGroup {
  // Nur Karten, die die Übung auch kennt: So bleibt die Bibliothek bei Änderungen stimmig.
  const known = new Set(all(exercise));
  return { key, exercise, items: items.filter((item) => known.has(item)) };
}

/** Durchgangsakkorde der Chromatik, die es auch leitereigen gibt (IV, ii, vi, V⁷ …). */
function diatonicTokens(mode: Mode): Set<string> {
  const tokens = all('harmony.chordDegree').flatMap((item) => {
    const parsed = parseChordDegreeItem(item);
    return parsed?.mode === mode ? [parsed.token] : [];
  });
  return new Set(tokens);
}

function meterKind(item: ItemKey): 'meterSimple' | 'meterCompound' | 'meterOdd' | null {
  const id = parseMeterItem(item);
  if (!id) return null;
  const meter = meterDef(id);
  if (meter.den === 4 && meter.groups.every((g) => g === 1)) return 'meterSimple';
  if (meter.den === 8 && meter.groups.every((g) => g === 3)) return 'meterCompound';
  return 'meterOdd';
}

/** Lieder: ganzes Lied mit Begleitung, wo es eines gibt, sonst der Anfang. */
function songItems(mode: Mode): ItemKey[] {
  const melody = new Set(all('byEar.melody'));
  return SONGS.filter((song) => song.mode === mode).flatMap((song) => {
    const full = songItem('songfull', song.id);
    const start = songItem('song', song.id);
    if (melody.has(full)) return [full];
    return melody.has(start) ? [start] : [];
  });
}

function groupsOf(area: LibraryArea, options: LibraryOptions): LibraryGroup[] {
  const { direction, mode } = options;
  switch (area) {
    case 'intervals': {
      const within = INTERVALS.filter((i) => i.semitones > 0 && i.semitones <= 12);
      const beyond = INTERVALS.filter((i) => i.semitones > 12);
      return [
        group(
          'simple',
          'interval.identify',
          within.map((i) => intervalItem(i.id, direction)),
        ),
        group(
          'compound',
          'interval.identify',
          beyond.map((i) => intervalItem(i.id, direction)),
        ),
      ];
    }
    case 'chords': {
      const quality = all('chord.quality');
      const family = (item: ItemKey) => {
        const type = parseChordItem(item);
        return type ? chordType(type).family : null;
      };
      return [
        ...CHORD_FAMILIES.map((key) =>
          group(
            key,
            'chord.quality',
            quality.filter((item) => family(item) === key),
          ),
        ),
        group('inversions', 'chord.inversion', all('chord.inversion')),
        group('outerVoices', 'chord.outerVoice', all('chord.outerVoice')),
      ];
    }
    case 'scales': {
      const scales = all('scale.identify');
      const groupOf = (item: ItemKey) => {
        const id = parseScaleItem(item);
        return id ? scaleDef(id).group : null;
      };
      return [
        ...SCALE_GROUPS.map((key) =>
          group(
            key,
            'scale.identify',
            scales.filter((item) => groupOf(item) === key),
          ),
        ),
        group('modesOverDrone', 'scale.modeOverDrone', all('scale.modeOverDrone')),
      ];
    }
    case 'degrees': {
      const diatonic = new Set<string>(DIATONIC[mode]);
      const items = (inScale: boolean) =>
        DEGREE_IDS.filter((id) => diatonic.has(id) === inScale).map((id) => degreeItem(mode, id));
      return [
        group('diatonic', 'degree.single', items(true)),
        group('chromatic', 'degree.single', items(false)),
      ];
    }
    case 'harmony': {
      const key: Mode = mode === 'minor' ? 'minor' : 'major';
      const ofMode = (items: ItemKey[], parse: (item: ItemKey) => { mode: Mode } | null) =>
        items.filter((item) => parse(item)?.mode === key);
      const diatonic = diatonicTokens(key);
      return [
        group(
          'chordDegrees',
          'harmony.chordDegree',
          ofMode(all('harmony.chordDegree'), parseChordDegreeItem),
        ),
        group(
          'cadences',
          'harmony.cadenceType',
          CADENCE_TYPES.map((type) => cadenceTypeItem(key, type)),
        ),
        group(
          'progressions',
          'harmony.progression',
          all('harmony.progression').filter((item) => {
            const id = parseProgressionItem(item);
            return id !== null && progressionTemplate(id).mode === key;
          }),
        ),
        group(
          'chromaticChords',
          'harmony.chromatic',
          ofMode(all('harmony.chromatic'), parseChromaticItem).filter((item) => {
            const token = parseChromaticItem(item)?.token ?? '';
            return !diatonic.has(token.split('.')[0] ?? token);
          }),
        ),
        group(
          'modulations',
          'harmony.modulation',
          ofMode(all('harmony.modulation'), parseModulationItem),
        ),
      ];
    }
    case 'pitch': {
      const intonation = (kind: 'ref' | 'drone') =>
        all('pitch.intonation').filter((item) => parseIntonationItem(item)?.mode === kind);
      return [
        group(
          'tones',
          'pitch.absolute',
          all('pitch.absolute').filter((item) => parseAbsolute(item)?.mode === 'tone'),
        ),
        group('contours', 'pitch.contour', all('pitch.contour')),
        group('intonationRef', 'pitch.intonation', intonation('ref')),
        group('intonationDrone', 'pitch.intonation', intonation('drone')),
      ];
    }
    case 'rhythm': {
      const meters = all('rhythm.meter');
      return [
        ...(['meterSimple', 'meterCompound', 'meterOdd'] as const).map((key) =>
          group(
            key,
            'rhythm.meter',
            meters.filter((item) => meterKind(item) === key),
          ),
        ),
        group('tempo', 'rhythm.tempo', all('rhythm.tempo')),
        group('subdivision', 'rhythm.subdivision', all('rhythm.subdivision')),
        group('swing', 'rhythm.swing', all('rhythm.swing')),
        group('polyrhythm', 'rhythm.polyrhythm', all('rhythm.polyrhythm')),
      ];
    }
    case 'polyphony':
      return [
        group('count', 'poly.count', all('poly.count')),
        group(
          'motion',
          'poly.motion',
          all('poly.motion').filter((item) => parseMotionItem(item) !== null),
        ),
        group('whichVoice', 'poly.whichVoice', all('poly.whichVoice')),
        group('middleVoice', 'poly.middleVoice', all('poly.middleVoice')),
      ];
    case 'engineering': {
      const octave = (dir: 'up' | 'down') =>
        all('eng.eq').filter((item) => {
          const eq = parseEqItem(item);
          return eq?.set === 'oct' && eq.direction === dir;
        });
      return [
        group('level', 'eng.level', all('eng.level')),
        group('pan', 'eng.pan', all('eng.pan')),
        group('eqUp', 'eng.eq', octave('up')),
        group('eqDown', 'eng.eq', octave('down')),
        group('reverb', 'eng.reverb', all('eng.reverb')),
        group('compression', 'eng.compression', all('eng.compression')),
        group(
          'distortion',
          'eng.distortion',
          all('eng.distortion').filter((item) => parseDistortionItem(item)?.family === 'dist'),
        ),
      ];
    }
    case 'songs':
      return [
        group('songsMajor', 'byEar.melody', songItems('major')),
        group('songsMinor', 'byEar.melody', songItems('minor')),
      ];
  }
}

/** Was ein Bereich zeigt; leere Gruppen fallen weg. */
export function libraryGroups(area: LibraryArea, options: LibraryOptions): LibraryGroup[] {
  return groupsOf(area, normalizeOptions(area, options)).filter((g) => g.items.length > 0);
}

/** Tonart, die der Bereich nicht anbietet, auf die erste mögliche setzen (Dorisch → Dur in der Harmonik). */
export function normalizeOptions(area: LibraryArea, options: LibraryOptions): LibraryOptions {
  const { modes } = AREA_DEFS[area];
  const mode = modes.length === 0 || modes.includes(options.mode) ? options.mode : 'major';
  return { direction: options.direction, mode };
}

/** Alle Karten eines Bereichs über alle Richtungen und Tonarten (für die Anzahl). */
export function areaItems(area: LibraryArea): Set<ItemKey> {
  const def = AREA_DEFS[area];
  const directions = def.direction ? LIBRARY_DIRECTIONS : [DEFAULT_OPTIONS.direction];
  const modes = def.modes.length > 0 ? def.modes : [DEFAULT_OPTIONS.mode];
  const items = new Set<ItemKey>();
  for (const direction of directions) {
    for (const mode of modes) {
      for (const g of libraryGroups(area, { direction, mode })) {
        for (const item of g.items) items.add(item);
      }
    }
  }
  return items;
}

/** Wie viele Klänge die ganze Bibliothek hat. */
export function libraryTotal(): number {
  return LIBRARY_AREAS.reduce((sum, area) => sum + areaItems(area).size, 0);
}

/** Lied einer Liedkarte (für Namen und Angaben). */
export function songOfItem(item: ItemKey): string | null {
  const parsed = parseMelodyItem(item);
  return parsed && (parsed.kind === 'song' || parsed.kind === 'songfull') ? parsed.song : null;
}
