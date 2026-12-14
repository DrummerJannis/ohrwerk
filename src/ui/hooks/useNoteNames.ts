import { useMemo } from 'react';
import { useSettings } from '@/state/settings-store';
import {
  chordSymbol,
  intervalLabel,
  keyName,
  midiToNote,
  noteLabel,
  pitchClassLabel,
  type ChordTypeId,
  type IntervalId,
  type KeyRef,
  type NoteName,
  type PitchClass,
} from '@/theory';

export interface NoteNames {
  note: (note: NoteName) => string;
  midi: (midi: number) => string;
  pitchClass: (pc: PitchClass) => string;
  interval: (id: IntervalId) => string;
  intervalLong: (id: IntervalId) => string;
  chord: (root: PitchClass, type: ChordTypeId, bass?: PitchClass) => string;
  key: (key: KeyRef) => string;
}

/** Benennung nach den Einstellungen (Tonnamen, Oktaven, Intervallnamen). */
export function useNoteNames(): NoteNames {
  const naming = useSettings((s) => s.noteNaming);
  const octaves = useSettings((s) => s.octaveNotation);
  const intervals = useSettings((s) => s.intervalNames);
  return useMemo(() => {
    const opts = { naming, octaves };
    return {
      note: (note) => noteLabel(note, opts),
      midi: (midi) => noteLabel(midiToNote(midi), opts),
      pitchClass: (pc) => pitchClassLabel(pc, naming),
      interval: (id) => intervalLabel(id, intervals),
      intervalLong: (id) => intervalLabel(id, 'long'),
      chord: (root, type, bass) =>
        chordSymbol(root, type, naming, bass === undefined ? {} : { bass }),
      key: (key) => keyName(key, naming),
    };
  }, [naming, octaves, intervals]);
}
