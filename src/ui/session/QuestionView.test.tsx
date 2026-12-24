import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { chordPlay, chordPlayItem } from '@/exercises/chords/play';
import { degreeSequence, degreeSequenceItem } from '@/exercises/degrees/sequence';
import { degreeSingle } from '@/exercises/degrees/single';
import { NO_HELPS, type SessionSpec, type Slot, type SlotResult } from '@/exercises/runner/session';
import type { ExerciseConfig } from '@/exercises/types';
import type { Decision } from '@/learning/certainty';
import type * as AudioHooks from '@/ui/audio/use-audio';
import { QuestionView } from './QuestionView';

// Ohne Audio: In jsdom gibt es keinen AudioContext.
vi.mock('@/ui/audio/use-audio', async (importOriginal) => ({
  ...(await importOriginal<typeof AudioHooks>()),
  ensureEngine: () => null,
  useEngine: () => null,
}));

const q = chordPlay.example(chordPlayItem('dur'));
const slot: Slot = { exercise: 'chord.play', part: 0, q, retryOf: null };
const config: ExerciseConfig = { items: [q.item], voices: ['piano'], register: 'normal' };
const spec: SessionSpec = {
  parts: [{ exercise: 'chord.play', config }],
  count: 1,
  seed: 1,
  retryWrong: false,
  passAt: 0.8,
  tempo: false,
  rtGoalMs: null,
  maxReplays: null,
  allowSlower: true,
};

function view(result: SlotResult | null, onAnswer = vi.fn()) {
  return render(
    <QuestionView
      slot={slot}
      config={config}
      spec={spec}
      maxReplays={null}
      result={result}
      willRetry={false}
      autoAdvance={false}
      onAnswer={onAnswer}
      onNext={vi.fn()}
    />,
  );
}

const key = (midi: number) => document.querySelector<HTMLElement>(`[data-midi="${String(midi)}"]`);

async function press(user: ReturnType<typeof userEvent.setup>, midi: number) {
  const el = key(midi);
  if (!el) throw new Error(`Taste ${String(midi)} fehlt`);
  await user.click(el);
}

describe('Akkord greifen (chord.play)', () => {
  it('Grundton ist vorgegeben, Tasten lassen sich an- und abwählen', async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn();
    view(null, onAnswer);
    const check = screen.getByRole('button', { name: 'Prüfen' });
    expect(screen.getByText(/Grundton: .*Tippe die übrigen Töne an/)).toBeInTheDocument();

    // Der Grundton zählt nicht als eigene Auswahl.
    await press(user, 60);
    expect(check).toBeDisabled();

    await press(user, 67);
    await press(user, 64);
    await press(user, 70);
    await press(user, 70); // wieder abgewählt
    expect(check).toBeEnabled();
    expect(key(64)?.getAttribute('aria-label')).toMatch(/klingt$/);
    expect(key(70)?.getAttribute('aria-label')).not.toMatch(/klingt$/);

    await user.click(check);
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer.mock.calls[0]?.[0]).toEqual([64, 67]);
    // Die wieder abgewählte Taste zählt als eine Umentscheidung (D-137).
    expect(onAnswer.mock.calls[0]?.[3]).toEqual({ changes: 1, parts: 2, abandoned: [] });
  });

  it('zeigt nach falscher Antwort Gewähltes und Fehlendes', () => {
    const answer = [63, 67];
    view({
      answer,
      evaluation: chordPlay.evaluate(q, answer),
      rtMs: 1000,
      helps: NO_HELPS,
      fast: false,
      decision: null,
    });
    expect(key(63)?.getAttribute('aria-label')).toMatch(/falsch$/);
    expect(key(67)?.getAttribute('aria-label')).toMatch(/richtig$/);
    expect(key(64)?.getAttribute('aria-label')).toMatch(/richtig$/);
    expect(screen.queryByRole('button', { name: 'Prüfen' })).not.toBeInTheDocument();
  });
});

describe('Tonstufen', () => {
  function degreeView(
    exercise: 'degree.single' | 'degree.sequence',
    question: Slot['q'],
    result: SlotResult | null,
    onNext = vi.fn(),
    onAnswer = vi.fn(),
  ) {
    const cfg: ExerciseConfig = { items: [question.item], voices: ['piano'], register: 'normal' };
    return render(
      <QuestionView
        slot={{ exercise, part: 0, q: question, retryOf: null }}
        config={cfg}
        spec={{ ...spec, parts: [{ exercise, config: cfg }] }}
        maxReplays={null}
        result={result}
        willRetry={false}
        autoAdvance
        onAnswer={onAnswer}
        onNext={onNext}
      />,
    );
  }

  it('„Automatisch weiter“ wartet, bis die Auflösung zum Grundton vorbei ist', () => {
    vi.useFakeTimers();
    try {
      const question = degreeSingle.example('degree:major:7');
      const onNext = vi.fn();
      degreeView(
        'degree.single',
        question,
        {
          answer: '7',
          evaluation: { correct: true, score: 1 },
          rtMs: 900,
          helps: NO_HELPS,
          fast: true,
          decision: null,
        },
        onNext,
      );
      expect(screen.getByText('Stufe 7 in C-Dur: h¹')).toBeInTheDocument();
      // Ohne Audio gilt die Auflösung nach der kurzen Pause als vorbei.
      act(() => {
        vi.advanceTimersByTime(299);
      });
      expect(onNext).not.toHaveBeenCalled();
      act(() => {
        vi.advanceTimersByTime(1);
      });
      act(() => {
        vi.advanceTimersByTime(499);
      });
      expect(onNext).not.toHaveBeenCalled();
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(onNext).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('Tonfolgen: ein Feld pro Ton, Antworten als Stufen', async () => {
    const user = userEvent.setup();
    const question = degreeSequence.example(degreeSequenceItem('major', 3));
    degreeView('degree.sequence', question, null);
    expect(screen.getByText('Deine Töne')).toBeInTheDocument();
    expect(screen.getAllByLabelText(/^Ton \d$/)).toHaveLength(3);
    await user.click(screen.getByRole('button', { name: /^3/ }));
    expect(screen.getByRole('button', { name: 'Prüfen' })).toBeDisabled();
  });

  it('Tonfolgen: eine vollständige, wieder verworfene Folge war eine mögliche Antwort (D-137)', async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn();
    const question = degreeSequence.example(degreeSequenceItem('major', 3));
    degreeView('degree.sequence', question, null, vi.fn(), onAnswer);
    const pick = (name: RegExp) => user.click(screen.getByRole('button', { name }));
    await pick(/^1/);
    await pick(/^3/);
    await pick(/^5/);
    await user.click(screen.getByRole('button', { name: 'Zurück' }));
    await pick(/^2/);
    await user.click(screen.getByRole('button', { name: 'Prüfen' }));
    expect(onAnswer).toHaveBeenCalledTimes(1);
    const [answer, , , decision] = onAnswer.mock.calls[0] as [string[], unknown, unknown, Decision];
    expect(decision.changes).toBe(1);
    expect(decision.parts).toBe(3);
    expect(decision.abandoned).toHaveLength(1);
    const before = decision.abandoned[0] as string[];
    expect(before).toHaveLength(3);
    expect(before.slice(0, 2)).toEqual(answer.slice(0, 2));
    expect(before[2]).not.toEqual(answer[2]);
  });
});
