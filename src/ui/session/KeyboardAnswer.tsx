import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { HeldNote } from '@/audio/engine';
import {
  createChordCollector,
  velocityGain,
  type ChordCollector,
  type MidiNoteEvent,
} from '@/audio/midi/messages';
import type { PitchedVoice } from '@/audio/types';
import { SEP, t } from '@/content/i18n';
import { ensureEngine } from '@/ui/audio/use-audio';
import { PianoKeyboard, type KeyMark } from '@/ui/components/PianoKeyboard';
import { useSettings } from '@/state/settings-store';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { keyboardSpan, type KeyboardView } from './keyboard-view';

export interface KeyboardAnswerProps {
  view: KeyboardView;
  voice: PitchedVoice;
  /** Gewählte Tasten (eine bei Einzeltasten, mehrere beim Akkord). */
  selected?: readonly number[];
  /** Ohne Auswahl: Klaviatur nur zum Anschauen und Ausprobieren. */
  onSelect?: (midi: number) => void;
  /**
   * Akkorde vom MIDI-Keyboard: Alles, was innerhalb von 60 ms angeschlagen wird, ersetzt die
   * Auswahl als Ganzes (statt Ton für Ton an- und abzuwählen).
   */
  onChord?: (notes: number[]) => void;
  /** Nach der Antwort: gegebene und richtige Tasten markieren. */
  result?: { answer: readonly number[]; correct: boolean } | null;
  /** „Gewählt: …“ über der Klaviatur zeigen (bei Melodien stehen die Töne in Feldern). */
  showSelection?: boolean;
  /**
   * Name eines gewählten Tons in der Schreibweise der Frage, etwa gis in a-Moll (D-173). Die
   * Tasten selbst behalten ihre festen Namen: Sie benennen Tasten, keine Töne einer Tonart.
   */
  nameOf?: (midi: number) => string;
}

const NONE: readonly number[] = [];

function chroma(midi: number): number {
  return ((midi % 12) + 12) % 12;
}

/** Markierungen nach der Antwort: Gewähltes richtig/falsch, Fehlendes als richtig. */
function resultMarks(
  view: KeyboardView,
  result: { answer: readonly number[]; correct: boolean },
  map: Map<number, KeyMark>,
): void {
  if (view.matchBy === 'pitch') {
    for (const a of result.answer) map.set(a, result.correct ? 'correct' : 'wrong');
    if (!result.correct) for (const target of view.targets) map.set(target, 'correct');
    return;
  }
  const wanted = new Set(view.targets.map(chroma));
  const given = new Set([...result.answer, ...(view.root === null ? [] : [view.root])].map(chroma));
  for (const a of result.answer) map.set(a, wanted.has(chroma(a)) ? 'correct' : 'wrong');
  for (const target of view.targets) {
    if (!given.has(chroma(target))) map.set(target, 'correct');
  }
}

/** Bildschirmklaviatur in der Übung: Tippen spielt den Ton und wählt ihn aus. */
export function KeyboardAnswer({
  view,
  voice,
  selected = NONE,
  onSelect,
  onChord,
  result = null,
  showSelection = true,
  nameOf,
}: KeyboardAnswerProps) {
  const names = useNoteNames();
  const chosenName = nameOf ?? names.midi;
  const midiSound = useSettings((s) => s.midiSound);
  const held = useRef(new Map<number, HeldNote>());
  const chordRef = useRef(onChord);
  useEffect(() => {
    chordRef.current = onChord;
  });
  const collector = useRef<ChordCollector | null>(null);
  useEffect(() => {
    const c = createChordCollector((notes) => chordRef.current?.(notes));
    collector.current = c;
    return () => {
      c.cancel();
    };
  }, []);
  const { low, high, core } = keyboardSpan(view);
  const readOnly = !onSelect;

  const marks = useMemo(() => {
    const map = new Map<number, KeyMark>();
    if (view.root !== null) map.set(view.root, 'root');
    for (const m of view.marked) map.set(m, 'hint');
    if (result) resultMarks(view, result, map);
    else for (const m of selected) if (m !== view.root) map.set(m, 'active');
    return map;
  }, [view, selected, result]);

  const noteOn = useCallback(
    (midi: number, from?: MidiNoteEvent) => {
      held.current.get(midi)?.release();
      held.current.delete(midi);
      if (!from || midiSound) {
        const engine = ensureEngine();
        if (engine) {
          const vel = from ? velocityGain(from.velocity) : undefined;
          held.current.set(midi, engine.noteOn(midi, voice, vel));
        }
      }
      if (result) return;
      if (from && chordRef.current) collector.current?.add(midi);
      else onSelect?.(midi);
    },
    [voice, result, onSelect, midiSound],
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

  // Beim Akkord ist der Grundton vorgegeben und zählt nicht als Auswahl.
  const chosen = view.matchBy === 'pitchClass' ? selected.filter((m) => m !== view.root) : selected;
  const showSelected = showSelection && !readOnly && chosen.length > 0 && !result;

  return (
    <div className="flex flex-col gap-3">
      {view.hint || showSelected ? (
        <p className="text-center text-sm text-muted">
          {view.hint}
          {view.hint && showSelected ? SEP : null}
          {showSelected ? (
            <span className="font-medium text-fg">
              {chosen.length === 1
                ? t('session.selectedNote', { note: chosenName(chosen[0] ?? 60) })
                : t('session.selectedNotes', {
                    notes: [...chosen]
                      .sort((a, b) => a - b)
                      .map((m) => chosenName(m))
                      .join(' '),
                  })}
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
        {...(view.midiRange ? { midiRange: view.midiRange } : {})}
        {...(core ? { core } : {})}
      />
    </div>
  );
}
