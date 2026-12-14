import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { HeldNote } from '@/audio/engine';
import type { PitchedVoice } from '@/audio/types';
import { t } from '@/content/i18n';
import { isBlackKey } from '@/theory/pitch';
import { ensureEngine } from '@/ui/audio/use-audio';
import { PianoKeyboard, type KeyMark } from '@/ui/components/PianoKeyboard';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import type { KeyboardView } from './keyboard-view';

export interface KeyboardAnswerProps {
  view: KeyboardView;
  voice: PitchedVoice;
  /** Ohne Auswahl: Klaviatur nur zum Anschauen und Ausprobieren. */
  selected?: number | null;
  onSelect?: (midi: number) => void;
  /** Nach der Antwort: gegebene und richtige Taste markieren. */
  result?: { answer: number; correct: boolean } | null;
}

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

/** Bildschirmklaviatur in der Übung: Tippen spielt den Ton und wählt ihn aus. */
export function KeyboardAnswer({
  view,
  voice,
  selected = null,
  onSelect,
  result = null,
}: KeyboardAnswerProps) {
  const names = useNoteNames();
  const held = useRef(new Map<number, HeldNote>());
  const low = whiteBelow(Math.max(21, view.low));
  const high = whiteAbove(Math.min(108, view.high));
  const readOnly = !onSelect;

  const marks = useMemo(() => {
    const map = new Map<number, KeyMark>();
    if (view.root !== null) map.set(view.root, 'root');
    for (const m of view.marked) map.set(m, 'hint');
    if (result) {
      if (result.correct) map.set(result.answer, 'correct');
      else {
        map.set(result.answer, 'wrong');
        if (view.target !== null) map.set(view.target, 'correct');
      }
    } else if (selected !== null && selected !== view.root) {
      map.set(selected, 'active');
    }
    return map;
  }, [view, selected, result]);

  const noteOn = useCallback(
    (midi: number) => {
      const engine = ensureEngine();
      held.current.get(midi)?.release();
      if (engine) held.current.set(midi, engine.noteOn(midi, voice));
      if (!result) onSelect?.(midi);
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

  const showSelected = !readOnly && selected !== null && !result;

  return (
    <div className="flex flex-col gap-3">
      {view.hint || showSelected ? (
        <p className="text-center text-sm text-muted">
          {view.hint}
          {view.hint && showSelected ? ' · ' : null}
          {showSelected ? (
            <span className="font-medium text-fg">
              {t('session.selectedNote', { note: names.midi(selected) })}
            </span>
          ) : null}
        </p>
      ) : null}
      <PianoKeyboard
        low={low}
        high={high}
        labelFor={names.midi}
        showLabels={result ? 'c' : view.labels}
        marks={marks}
        onNoteOn={noteOn}
        onNoteOff={noteOff}
        label={readOnly ? t('session.keyboardReadonly') : t('session.keyboard')}
        centerOn={view.root ?? view.marked[0] ?? low + 5}
      />
    </div>
  );
}
