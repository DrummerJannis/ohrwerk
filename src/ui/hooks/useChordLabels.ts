import { useMemo } from 'react';
import { tokenChord, tokenLabel } from '@/generators/progression';
import { useSettings } from '@/state/settings-store';
import { chordPitchClasses } from '@/theory/chords';
import type { KeyRef } from '@/theory/keys';
import { useNoteNames } from '@/ui/hooks/useNoteNames';

/** Akkordsymbol und Stufe einer Stufe in der Tonart, nach den Einstellungen benannt. */
export function useChordLabels(tonality: KeyRef) {
  const names = useNoteNames();
  const harmony = useSettings((s) => s.harmonyNames);
  return useMemo(
    () => ({
      symbol: (token: string) => {
        const chord = tokenChord(tonality, token);
        return names.chord(chord.root, chord.type);
      },
      degree: (token: string) => tokenLabel(tonality, token, harmony),
      tones: (token: string) => {
        const chord = tokenChord(tonality, token);
        return chordPitchClasses(chord.root, chord.type).map(names.pitchClass);
      },
    }),
    [tonality, names, harmony],
  );
}

export type ChordLabels = ReturnType<typeof useChordLabels>;
