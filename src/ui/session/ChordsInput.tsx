import { Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { PitchedVoice } from '@/audio/types';
import { t } from '@/content/i18n';
import { chordMatches } from '@/exercises/by-ear/accompany';
import { chordShapes, type ChordsQuestion } from '@/exercises/by-ear/chords';
import { tokenChord } from '@/generators/progression';
import { Button } from '@/ui/components';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { useMidiStore } from '@/ui/midi/midi-store';
import { ChainAnswer } from './ChainAnswer';
import { KeyboardAnswer } from './KeyboardAnswer';
import type { KeyboardView } from './keyboard-view';
import { questionSpeller } from './spelling';

export interface ChordsInputProps {
  q: ChordsQuestion;
  view: KeyboardView;
  voice: PitchedVoice;
  result: { answer: unknown; correct: boolean } | null;
  /** Alle Akkorde gegriffen (sonst null). */
  onChange: (answer: number[][] | null) => void;
  /** Gegriffene Töne wurden zurückgenommen (D-137): so viele. */
  onRevise?: (count: number) => void;
}

function asChords(value: unknown): number[][] {
  return Array.isArray(value) ? value.filter((c): c is number[] => Array.isArray(c)) : [];
}

/**
 * Akkordfolge greifen: Töne antippen und „Akkord übernehmen“ (oder Enter). Vom MIDI-Keyboard
 * zählt jeder Anschlag als ganzer Akkord.
 */
export function ChordsInput({ q, view, voice, result, onChange, onRevise }: ChordsInputProps) {
  const names = useNoteNames();
  const midiReady = useMidiStore((s) => s.status === 'ready');
  const shapes = useMemo(() => chordShapes(q), [q]);
  const length = shapes.length;
  const [chords, setChords] = useState<number[][]>([]);
  const [current, setCurrent] = useState<number[]>([]);
  const shown = result ? asChords(result.answer) : chords;
  const full = chords.length >= length;

  useEffect(() => {
    onChange(chords.length === length ? chords : null);
  }, [chords, length, onChange]);

  const take = useCallback(() => {
    if (current.length === 0) return;
    setChords((list) =>
      list.length < length ? [...list, [...current].sort((a, b) => a - b)] : list,
    );
    setCurrent([]);
  }, [current, length]);

  // Enter übernimmt den gegriffenen Akkord (wenn alle da sind, prüft Enter wie sonst).
  useEffect(() => {
    if (result) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || current.length === 0) return;
      event.preventDefault();
      take();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current.length, take, result]);

  const symbol = (i: number) => {
    const token = q.tokens[i];
    if (token === undefined) return '';
    const chord = tokenChord(q.key, token);
    return names.chord(chord.root, chord.type);
  };
  // Akkordtöne wie in der Lösung: in der Tonart, leiterfremde wie im Akkord (D-173).
  const spell = useMemo(() => questionSpeller('byEar.chords', q), [q]);
  const noteList = (value: string) =>
    value
      .split('.')
      .map((m) => names.note(spell(Number(m))))
      .join(' ');

  return (
    <div className="flex flex-col gap-4">
      <ChainAnswer
        choices={[]}
        length={length}
        values={shown.map((c) => c.join('.'))}
        onAdd={() => undefined}
        onUndo={() => {
          if (current.length > 0) {
            onRevise?.(current.length);
            setCurrent([]);
          } else {
            onRevise?.(chords.at(-1)?.length ?? 0);
            setChords((list) => list.slice(0, -1));
          }
        }}
        expected={null}
        judge={
          result
            ? {
                right: (i) => {
                  const shape = shapes[i];
                  return shape !== undefined && chordMatches(shape, shown[i] ?? []);
                },
                want: symbol,
              }
            : null
        }
        labelOf={noteList}
        unit="chord"
      />
      {result ? null : (
        <p className="text-center text-sm text-muted">
          {t('session.chordsHint')}
          {/* Den MIDI-Satz nur, wenn ein Keyboard bereitsteht: am iPhone nie (kein Web MIDI). */}
          {midiReady ? ` ${t('session.chordsHintMidi')}` : null}
        </p>
      )}
      <KeyboardAnswer
        view={view}
        voice={voice}
        selected={current}
        onSelect={(midi) => {
          if (full) return;
          if (current.includes(midi)) onRevise?.(1);
          setCurrent((keys) =>
            keys.includes(midi) ? keys.filter((k) => k !== midi) : [...keys, midi],
          );
        }}
        onChord={(notes) => {
          setCurrent([]);
          setChords((list) =>
            list.length < length ? [...list, [...notes].sort((a, b) => a - b)] : list,
          );
        }}
        // Nach der Antwort zeigen die Felder, was stimmte; die Klaviatur bleibt nur zum Ausprobieren.
        result={result ? { answer: [], correct: true } : null}
      />
      {result ? null : (
        <div className="flex justify-center">
          <Button
            variant="secondary"
            icon={<Plus />}
            onClick={take}
            disabled={current.length === 0 || full}
          >
            {t('session.chordTake')}
          </Button>
        </div>
      )}
    </div>
  );
}
