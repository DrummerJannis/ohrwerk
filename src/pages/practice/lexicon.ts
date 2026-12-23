import { parseChordItem } from '@/exercises/chords/items';
import { DEGREE_IDS, degreeItem, DIATONIC } from '@/exercises/degrees/items';
import { CADENCE_TYPES, cadenceTypeItem } from '@/exercises/harmony/items';
import { intervalItem } from '@/exercises/intervals/items';
import { exerciseLogic } from '@/exercises/registry';
import { parseScaleItem } from '@/exercises/scales/identify';
import type { ExerciseId, ItemKey } from '@/exercises/types';
import { chordType } from '@/theory/chords';
import { INTERVALS, type IntervalDirection } from '@/theory/intervals';
import { scaleDef } from '@/theory/scales';

/**
 * Klanglexikon (D-135): jeder Klang zum Nachhören, nach Art geordnet. Gespielt wird über die
 * Übungslogik, also bei jedem Anhören auf einem anderen Grundton – so wie in den Fragen.
 */
export const LEXICON_CATEGORIES = ['intervals', 'chords', 'scales', 'degrees', 'cadences'] as const;
export type LexiconCategory = (typeof LEXICON_CATEGORIES)[number];

export type LexiconMode = 'major' | 'minor';

export interface LexiconGroup {
  /** Schlüssel für die Überschrift (`lexicon.groups.<key>`); null = ohne Überschrift. */
  key: string | null;
  items: ItemKey[];
}

export interface LexiconView {
  exercise: ExerciseId;
  groups: LexiconGroup[];
}

const EXERCISES: Record<LexiconCategory, ExerciseId> = {
  intervals: 'interval.identify',
  chords: 'chord.quality',
  scales: 'scale.identify',
  degrees: 'degree.single',
  cadences: 'harmony.cadenceType',
};

/** Feste Reihenfolge der Gruppen; leere Gruppen fallen weg. */
const CHORD_FAMILIES = ['triad', 'seventh', 'extended'] as const;
const SCALE_GROUPS = [
  'grundlagen',
  'kirchentonarten',
  'pentatonikBlues',
  'symmetrisch',
  'jazz',
] as const;

function grouped<K extends string>(
  items: readonly ItemKey[],
  order: readonly K[],
  keyOf: (item: ItemKey) => K | null,
): LexiconGroup[] {
  return order
    .map((key) => ({ key, items: items.filter((item) => keyOf(item) === key) }))
    .filter((group) => group.items.length > 0);
}

/** Was das Lexikon für eine Art zeigt; Intervalle in einer Richtung, Stufen und Kadenzen in Dur oder Moll. */
export function lexiconView(
  category: LexiconCategory,
  direction: IntervalDirection,
  mode: LexiconMode,
): LexiconView {
  const exercise = EXERCISES[category];
  const known = new Set(exerciseLogic(exercise).allItems());
  const usable = (items: readonly ItemKey[]) => items.filter((item) => known.has(item));
  switch (category) {
    case 'intervals': {
      const within = INTERVALS.filter((i) => i.semitones > 0 && i.semitones <= 12);
      const beyond = INTERVALS.filter((i) => i.semitones > 12);
      return {
        exercise,
        groups: [
          { key: 'simple', items: usable(within.map((i) => intervalItem(i.id, direction))) },
          { key: 'compound', items: usable(beyond.map((i) => intervalItem(i.id, direction))) },
        ].filter((group) => group.items.length > 0),
      };
    }
    case 'chords':
      return {
        exercise,
        groups: grouped([...known], CHORD_FAMILIES, (item) => {
          const type = parseChordItem(item);
          return type ? chordType(type).family : null;
        }),
      };
    case 'scales':
      return {
        exercise,
        groups: grouped([...known], SCALE_GROUPS, (item) => {
          const id = parseScaleItem(item);
          return id ? scaleDef(id).group : null;
        }),
      };
    case 'degrees': {
      const diatonic = new Set<string>(DIATONIC[mode]);
      const ids = [...DEGREE_IDS];
      return {
        exercise,
        groups: [
          {
            key: 'diatonic',
            items: usable(ids.filter((id) => diatonic.has(id)).map((id) => degreeItem(mode, id))),
          },
          {
            key: 'chromatic',
            items: usable(ids.filter((id) => !diatonic.has(id)).map((id) => degreeItem(mode, id))),
          },
        ].filter((group) => group.items.length > 0),
      };
    }
    case 'cadences':
      return {
        exercise,
        groups: [
          { key: null, items: usable(CADENCE_TYPES.map((type) => cadenceTypeItem(mode, type))) },
        ],
      };
  }
}

/** Alle Karten einer Ansicht in Anzeigereihenfolge. */
export function viewItems(view: LexiconView): ItemKey[] {
  return view.groups.flatMap((group) => group.items);
}

/** Kurzer Adressname der Art (für `?art=`). */
export const CATEGORY_SLUGS: Record<LexiconCategory, string> = {
  intervals: 'intervalle',
  chords: 'akkorde',
  scales: 'tonleitern',
  degrees: 'stufen',
  cadences: 'kadenzen',
};

export function categoryFromSlug(slug: string | null): LexiconCategory {
  const found = LEXICON_CATEGORIES.find((c) => CATEGORY_SLUGS[c] === slug);
  return found ?? 'intervals';
}
