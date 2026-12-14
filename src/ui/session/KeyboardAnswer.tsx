import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { HeldNote } from '@/audio/engine';
import type { PitchedVoice } from '@/audio/types';
import { t } from '@/content/i18n';
import { isBlackKey } from '@/theory/pitch';
import { ensureEngine } from '@/ui/audio/use-audio';
import { PianoKeyboard, type KeyMark } from '@/ui/components/PianoKeyboard';
import { useNoteNames } from '@/ui/hooks/useNoteNames';

export interface KeyboardAnswerProps {
  start: number;
  voice: PitchedVoice;
  selected: number | null;
  onSelect: (midi: number) => void;
  /** Nach der Antwort: richtige und gegebene Taste markieren. */
  result: { answer: number; target: number } | null;
}

const SPAN = 14;

function whiteBelow(midi: number): number {
  let m = midi;
  while (isBlackKey(m)) m -= 1;
  return m;
}

function whiteAbove(midi: number): number {
  let m = midi;
  while (isBlackKey(m)) m += 1;
  return m;
}

/** Nachspielen auf der Bildschirmklaviatur: Tippen spielt den Ton und wählt ihn aus. */
export function KeyboardAnswer({ start, voice, selected, onSelect, result }: KeyboardAnswerProps) {
  const names = useNoteNames();
  const held = useRef(new Map<number, HeldNote>());
  const low = whiteBelow(Math.max(21, start - SPAN));
  const high = whiteAbove(Math.min(108, start + SPAN));

  const marks = useMemo(() => {
    const map = new Map<number, KeyMark>();
    map.set(start, 'root');
    if (result) {
      if (result.answer !== result.target) map.set(result.answer, 'wrong');
      map.set(result.target, 'correct');
    } else if (selected !== null && selected !== start) {
      map.set(selected, 'active');
    }
    return map;
  }, [start, selected, result]);

  const noteOn = useCallback(
    (midi: number) => {
      const engine = ensureEngine();
      held.current.get(midi)?.release();
      if (engine) held.current.set(midi, engine.noteOn(midi, voice));
      if (!result) onSelect(midi);
    },
    [voice, result, onSelect],
  );

  const noteOff = useCallback((midi: number) => {
    held.current.get(midi)?.release();
    held.current.delete(midi);
  }, []);

  useEffect(() => {
    const notes = held.current;
    return () => {
      for (const note of notes.values()) note.release();
      notes.clear();
    };
  }, []);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-center text-sm text-muted">
        {t('session.startNote', { note: names.midi(start) })}
        {selected !== null && !result ? (
          <>
            {' · '}
            <span className="font-medium text-fg">
              {t('session.selectedNote', { note: names.midi(selected) })}
            </span>
          </>
        ) : null}
      </p>
      <PianoKeyboard
        low={low}
        high={high}
        labelFor={names.midi}
        showLabels="c"
        marks={marks}
        onNoteOn={noteOn}
        onNoteOff={noteOff}
        label={t('session.keyboard')}
        centerOn={start}
      />
    </div>
  );
}
