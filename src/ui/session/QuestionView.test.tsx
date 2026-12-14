import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { chordPlay, chordPlayItem } from '@/exercises/chords/play';
import { NO_HELPS, type SessionSpec, type Slot, type SlotResult } from '@/exercises/runner/session';
import type { ExerciseConfig } from '@/exercises/types';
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
  });

  it('zeigt nach falscher Antwort Gewähltes und Fehlendes', () => {
    const answer = [63, 67];
    view({
      answer,
      evaluation: chordPlay.evaluate(q, answer),
      rtMs: 1000,
      helps: NO_HELPS,
      fast: false,
    });
    expect(key(63)?.getAttribute('aria-label')).toMatch(/falsch$/);
    expect(key(67)?.getAttribute('aria-label')).toMatch(/richtig$/);
    expect(key(64)?.getAttribute('aria-label')).toMatch(/richtig$/);
    expect(screen.queryByRole('button', { name: 'Prüfen' })).not.toBeInTheDocument();
  });
});
