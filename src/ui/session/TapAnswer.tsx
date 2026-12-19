import { Hand } from 'lucide-react';
import { useCallback, useEffect } from 'react';
import type { PlaybackHandle } from '@/audio/engine';
import type { Musical, RenderOptions } from '@/audio/plan';
import type { PitchedVoice } from '@/audio/types';
import { t } from '@/content/i18n';
import { buildTapAnswer } from '@/exercises/rhythm/tapping';
import type { TapAnswer as TapAnswerData, TapReview, TapTask } from '@/exercises/types';
import { useSettings } from '@/state/settings-store';
import { tendency } from '@/theory/timing';
import type { Score } from '@/theory/notation';
import { Button, Kbd } from '@/ui/components';
import { Notation } from '@/ui/notation/Notation';
import { signedMs } from '@/ui/rhythm/format';
import { TapChart } from '@/ui/rhythm/TapChart';
import { TapPad } from '@/ui/rhythm/TapPad';
import { useTapRecorder } from '@/ui/rhythm/use-tap-recorder';

export interface TapAnswerProps {
  task: TapTask;
  voice: PitchedVoice;
  play: (musical: Musical, options: RenderOptions) => PlaybackHandle | null;
  answered: boolean;
  /** Nach der Antwort: Grafik und Kennzahlen. */
  review: TapReview | null;
  /** Nach der Antwort: Lösung im Notenbild (Rhythmusdiktat). */
  solutionScore: Score | null;
  /** Die gegebene Antwort (für den Hinweis zur Latenz). */
  given: TapAnswerData | null;
  onSubmit: (answer: TapAnswerData) => void;
  /** Aufnahme gestartet (das automatische Vorspielen entfällt dann). */
  onStart?: () => void;
  /** Testmodus: ideale Antwort zum direkten Abgeben. */
  debugSolution: TapAnswerData | null;
}

function summaryOf(review: TapReview): string {
  const stats = review.stats;
  if (!stats) return t('session.noTaps');
  return t('session.tap.stats', {
    mean: signedMs(stats.meanMs),
    sd: Math.round(stats.sdMs),
    max: Math.round(stats.maxAbsMs),
  });
}

/** Tempo-Aufgaben: „Getappt: 104 BPM, Ziel 96 BPM (+8 %)“. */
function tempoLine(tempo: { target: number; tapped: number | null }): string {
  if (tempo.tapped === null) return t('session.tap.tempoTooFew');
  const percent = ((tempo.tapped - tempo.target) / tempo.target) * 100;
  return t('session.tap.tempoResult', {
    tapped: Math.round(tempo.tapped),
    target: Math.round(tempo.target),
    percent: signedMs(percent),
  });
}

/** Antwortart „Tappen“: starten, Einzähler, mittappen, automatisch auswerten. */
export function TapAnswer({
  task,
  voice,
  play,
  answered,
  review,
  solutionScore,
  given,
  onSubmit,
  onStart,
  debugSolution,
}: TapAnswerProps) {
  const recorder = useTapRecorder(play, voice);
  const latency = useSettings((s) => s.tapLatency);
  const running = recorder.state === 'countIn' || recorder.state === 'recording';

  const start = useCallback(() => {
    if (answered || running) return;
    const started = recorder.start(task, (raw) => {
      onSubmit(buildTapAnswer(raw, task, useSettings.getState().tapLatency));
    });
    if (started) onStart?.();
  }, [answered, running, recorder, task, onSubmit, onStart]);

  // Enter startet (vor den Tastenkürzeln der Frage).
  useEffect(() => {
    if (answered || running) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || event.repeat) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('button, a, input, select, textarea')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      start();
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [answered, running, start]);

  if (answered) {
    const stats = review?.stats ?? null;
    const summary = review ? summaryOf(review) : t('session.noTaps');
    const input = given?.input ?? 'keyboard';
    return (
      <div className="flex flex-col gap-4">
        {solutionScore ? (
          <figure className="flex flex-col gap-1">
            <figcaption className="text-sm font-medium text-muted">
              {t('session.rhythmCorrect')}
            </figcaption>
            <Notation score={solutionScore} label={t('session.rhythmSolutionStaff')} />
          </figure>
        ) : null}
        {review ? <TapChart review={review} summary={summary} /> : null}
        <div className="flex flex-col gap-1 text-sm">
          {review?.tempo ? (
            <p>{tempoLine(review.tempo)}</p>
          ) : stats ? (
            <p>{t(`session.tap.tendency.${tendency(stats.meanMs)}`)}</p>
          ) : null}
          {review?.tempo ? null : <p className="text-muted">{summary}</p>}
          {given && given.latencyMs !== 0 ? (
            <p className="text-muted">
              {t('session.tap.latencyUsed', {
                value: given.latencyMs,
                input: t(`session.tap.inputs.${input}`),
              })}
            </p>
          ) : given && latency[input] === undefined ? (
            <p className="text-muted">
              {t('session.tap.latencyMissing', { input: t(`session.tap.inputs.${input}`) })}
            </p>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-h-12 flex-col items-center justify-center gap-1 text-center">
        {recorder.state === 'countIn' ? (
          <p className="text-2xl font-semibold tabular-nums" aria-live="assertive">
            {t('session.tap.countIn', { beat: recorder.countBeat })}
          </p>
        ) : recorder.state === 'recording' ? (
          <p className="text-2xl font-semibold" aria-live="assertive">
            {t('session.tap.go')}{' '}
            <span className="text-base font-normal text-muted tabular-nums">
              {t('session.tap.taps', { count: recorder.count })}
            </span>
          </p>
        ) : (
          <>
            <Button
              variant="primary"
              size="lg"
              icon={<Hand />}
              onClick={start}
              aria-keyshortcuts="Enter"
            >
              {t('session.tap.start')}
            </Button>
            <p className="text-sm text-muted">
              {task.countIn > 0
                ? t('session.tap.startHint')
                : t('session.tap.startHintFree', { count: task.maxTaps ?? 8 })}
              <span aria-hidden="true" className="ml-2 hidden [@media(pointer:fine)]:inline">
                <Kbd>Enter</Kbd>
              </span>
            </p>
          </>
        )}
      </div>
      <TapPad hands={task.hands} active={running} lastTap={recorder.lastTap} onTap={recorder.tap} />
      {debugSolution ? (
        <div className="flex justify-center">
          <Button
            size="sm"
            variant="ghost"
            data-correct="true"
            onClick={() => onSubmit(debugSolution)}
          >
            {t('session.tap.debugPerfect')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
