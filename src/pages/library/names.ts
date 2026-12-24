import { useMemo } from 'react';
import { SEP, t } from '@/content/i18n';
import { SONGS } from '@/exercises/by-ear/songs';
import { degreeNumber, degreeSyllable, parseDegreeItem } from '@/exercises/degrees/items';
import { parseLevelItem } from '@/exercises/eng/level';
import { parseReverbItem } from '@/exercises/eng/reverb';
import { parseIntervalItem } from '@/exercises/intervals/items';
import { parseIntonationItem } from '@/exercises/pitch/intonation';
import { exerciseLogic } from '@/exercises/registry';
import { parsePolyItem } from '@/exercises/rhythm/polyrhythm';
import { parseTempoItem, ZONE_RANGES } from '@/exercises/rhythm/tempo';
import { useSettings } from '@/state/settings-store';
import { useNoteNames, type NoteNames } from '@/ui/hooks/useNoteNames';
import { useLabeler, type DegreeDisplay, type Labeler } from '@/ui/session/labels';
import { songOfItem } from './areas';
import type { LibraryEntry } from './sound';

export interface LibraryNaming {
  /** Kurzer Name in der Liste, ohne das, was schon über der Liste steht (Richtung, Tonart). */
  name: (entry: LibraryEntry) => string;
  /** Zusatzzeile, z. B. Herkunft und Takt eines Liedes (Dur oder Moll steht darüber). */
  detail: (entry: LibraryEntry) => string | null;
}

function songOf(item: LibraryEntry['item']) {
  const id = songOfItem(item);
  return SONGS.find((song) => song.id === id) ?? null;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Namen der Klänge (rein, für Tests); die Seite nutzt `useLibraryNaming`. */
export function createLibraryNaming(
  labeler: Labeler,
  names: NoteNames,
  display: Pick<DegreeDisplay, 'degrees' | 'minorSolfege'>,
): LibraryNaming {
  /** Beschriftung der Antwort, wie auf den Knöpfen in den Fragen. */
  const choice = ({ exercise, item }: LibraryEntry) => {
    const logic = exerciseLogic(exercise);
    const q = logic.example(item);
    return labeler.choice(exercise, String(logic.solution(q)), q);
  };

  const name = (entry: LibraryEntry): string => {
    const { exercise, item } = entry;
    switch (exercise) {
      case 'interval.identify': {
        const interval = parseIntervalItem(item);
        return interval ? names.intervalLong(interval.interval) : labeler.item(item);
      }
      case 'degree.single': {
        // Immer mit Zahl: Die Tonart wechselt bei jedem Anhören, Tonnamen passen nicht.
        const degree = parseDegreeItem(item);
        if (!degree) return labeler.item(item);
        const number = t('library.names.degree', { name: degreeNumber(degree.id) });
        return display.degrees === 'solfege'
          ? `${number}${SEP}${degreeSyllable(degree.id, degree.context, display.minorSolfege)}`
          : number;
      }
      case 'harmony.chordDegree':
      case 'harmony.cadenceType':
      case 'harmony.chromatic':
      case 'rhythm.meter':
      case 'rhythm.subdivision':
      case 'poly.count':
      case 'eng.eq':
        return choice(entry);
      case 'rhythm.swing':
        return capitalize(choice(entry));
      case 'harmony.modulation':
        return t('library.names.modulation', { name: choice(entry) });
      case 'rhythm.polyrhythm': {
        const poly = parsePolyItem(item);
        return poly ? t('library.names.polyrhythm', { a: poly.a, b: poly.b }) : labeler.item(item);
      }
      case 'rhythm.tempo': {
        const zone = parseTempoItem(item);
        if (!zone) return labeler.item(item);
        const [from, to] = ZONE_RANGES[zone];
        return t('library.names.tempo', {
          zone: t(`library.tempoZones.${zone}`),
          from,
          to,
        });
      }
      case 'eng.level': {
        const db = parseLevelItem(item);
        return db === null ? labeler.item(item) : t('library.names.level', { db });
      }
      case 'eng.reverb': {
        const kind = parseReverbItem(item);
        return kind ? t(`library.names.reverb.${kind}`) : labeler.item(item);
      }
      case 'pitch.intonation': {
        const intonation = parseIntonationItem(item);
        return intonation
          ? t('library.names.intonation', { cents: intonation.cents })
          : labeler.item(item);
      }
      case 'byEar.melody':
        return songOf(item)?.title ?? labeler.item(item);
      default:
        return labeler.item(item);
    }
  };

  const detail = ({ exercise, item }: LibraryEntry): string | null => {
    const song = exercise === 'byEar.melody' ? songOf(item) : null;
    if (!song) return null;
    return t('library.songDetail', { origin: song.origin, meter: song.meter });
  };

  return { name, detail };
}

/** Namen der Klänge nach den Einstellungen (Tonnamen, Stufen, Harmonik). */
export function useLibraryNaming(): LibraryNaming {
  const labeler = useLabeler();
  const names = useNoteNames();
  const degrees = useSettings((s) => s.degreeNames);
  const minorSolfege = useSettings((s) => s.minorSolfege);
  return useMemo(
    () => createLibraryNaming(labeler, names, { degrees, minorSolfege }),
    [labeler, names, degrees, minorSolfege],
  );
}
