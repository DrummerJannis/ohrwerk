import { useEffect, useMemo, useState } from 'react';
import type { PitchedVoice } from '@/audio/types';
import { t } from '@/content/i18n';
import { chroma } from '@/exercises/by-ear/accompany';
import { isHandsAnswer, type HandsAnswer, type MelodyQuestion } from '@/exercises/by-ear/melody';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { useMidiStore } from '@/ui/midi/midi-store';
import { ChainAnswer } from './ChainAnswer';
import { KeyboardAnswer } from './KeyboardAnswer';
import { handsViews } from './keyboard-view';
import { questionSpeller } from './spelling';

export interface HandsInputProps {
  q: MelodyQuestion;
  voice: PitchedVoice;
  /** Nach der Antwort: gegebene Antwort und ob sie stimmte. */
  result: { answer: unknown; correct: boolean } | null;
  /** Vollständige Antwort (beide Hände voll) oder null. */
  onChange: (answer: HandsAnswer | null) => void;
  /** Ein Ton wurde zurückgenommen (D-137). */
  onRevise?: (count: number) => void;
}

const EMPTY: HandsAnswer = { melody: [], bass: [] };

/** Zwei Hände: Melodie auf der oberen, Grundtöne auf der unteren Klaviatur (MIDI: geteilt). */
export function HandsInput({ q, voice, result, onChange, onRevise }: HandsInputProps) {
  const names = useNoteNames();
  const midiReady = useMidiStore((s) => s.status === 'ready');
  const views = useMemo(() => handsViews(q), [q]);
  const melodyWant = q.notes.slice(1);
  const bassWant = (q.bass ?? []).slice(1);
  const [hands, setHands] = useState<HandsAnswer>(EMPTY);
  const shown = result && isHandsAnswer(result.answer) ? result.answer : hands;

  useEffect(() => {
    const full = hands.melody.length === melodyWant.length && hands.bass.length === bassWant.length;
    onChange(full ? hands : null);
  }, [hands, melodyWant.length, bassWant.length, onChange]);

  const add = (hand: 'melody' | 'bass', midi: number) => {
    const max = hand === 'melody' ? melodyWant.length : bassWant.length;
    setHands((h) => (h[hand].length < max ? { ...h, [hand]: [...h[hand], midi] } : h));
  };
  const undo = (hand: 'melody' | 'bass') => {
    if (hands[hand].length > 0) onRevise?.(1);
    setHands((h) => ({ ...h, [hand]: h[hand].slice(0, -1) }));
  };
  // Töne in der Schreibweise der Tonart, wie in der Lösung: gis in a-Moll (D-173).
  const noteOf = useMemo(() => {
    const spell = questionSpeller('byEar.melody', q);
    return (midi: number) => names.note(spell(midi));
  }, [q, names]);
  const label = (value: string) => noteOf(Number(value));
  const split = views.melody.midiRange?.[0] ?? q.tonic - 7;

  return (
    <div className="flex flex-col gap-5">
      <p className="text-center text-sm text-muted">
        {t('session.handsHint')}
        {midiReady ? ` ${t('session.handsHintMidi', { note: names.midi(split) })}` : null}
      </p>
      <section data-hand="right" className="flex flex-col gap-3">
        <ChainAnswer
          choices={[]}
          length={melodyWant.length}
          values={shown.melody.map(String)}
          onAdd={() => undefined}
          onUndo={() => undo('melody')}
          expected={result ? melodyWant.map(String) : null}
          labelOf={label}
          unit="tone"
          heading={t('session.handRight')}
          first={noteOf(q.notes[0] ?? q.tonic)}
        />
        <KeyboardAnswer
          view={views.melody}
          voice={voice}
          selected={shown.melody}
          showSelection={false}
          onSelect={(midi) => add('melody', midi)}
          result={result ? { answer: shown.melody, correct: result.correct } : null}
        />
      </section>
      <section data-hand="left" className="flex flex-col gap-3">
        <ChainAnswer
          choices={[]}
          length={bassWant.length}
          values={shown.bass.map(String)}
          onAdd={() => undefined}
          onUndo={() => undo('bass')}
          expected={null}
          judge={
            result
              ? {
                  right: (i) => {
                    const given = shown.bass[i];
                    const want = bassWant[i];
                    return (
                      given !== undefined && want !== undefined && chroma(given) === chroma(want)
                    );
                  },
                  want: (i) => noteOf(bassWant[i] ?? 0),
                }
              : null
          }
          labelOf={label}
          unit="tone"
          heading={t('session.handLeft')}
          first={noteOf(q.bass?.[0] ?? q.tonic - 12)}
        />
        <KeyboardAnswer
          view={views.bass}
          voice={voice}
          selected={shown.bass}
          showSelection={false}
          onSelect={(midi) => add('bass', midi)}
          result={result ? { answer: shown.bass, correct: result.correct } : null}
        />
      </section>
    </div>
  );
}
