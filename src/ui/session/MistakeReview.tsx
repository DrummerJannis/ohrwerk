import { ArrowLeftRight, CircleCheck, Undo2, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useRef } from 'react';
import type { Musical } from '@/audio/plan';
import { t } from '@/content/i18n';
import type { Mistake } from '@/exercises/runner/mistakes';
import { exerciseLogic } from '@/exercises/registry';
import { Button } from '@/ui/components';
import { useLabeler } from './labels';
import { usePlayer } from './use-player';

/** Pause zwischen deiner und der richtigen Antwort beim Vergleichen. */
const COMPARE_GAP_MS = 600;

function correctMusical(mistake: Mistake): Musical | null {
  const playback = exerciseLogic(mistake.exercise).playback(mistake.q);
  return playback.ab ? null : (playback.solution ?? playback.main);
}

function yourMusical(mistake: Mistake): Musical | null {
  return exerciseLogic(mistake.exercise).answerPlayback(mistake.q, mistake.answer);
}

/**
 * Fehler-Rückblick am Lektionsende (D-135): Jede falsche Karte einmal, mit Lösung zum Anhören
 * und dem direkten Vergleich mit der eigenen Antwort. Was man gerade falsch hatte, hört man so
 * noch einmal bewusst – kurz bevor es aus dem Arbeitsgedächtnis verschwindet. Dazu die
 * unsicheren Treffer (D-137): richtig, aber erst nach viel Hin und Her.
 */
export function MistakeReview({ mistakes }: { mistakes: readonly Mistake[] }) {
  const labeler = useLabeler();
  const player = usePlayer();
  const generation = useRef(0);
  const timer = useRef<number | null>(null);

  const cancelPending = useCallback(() => {
    generation.current += 1;
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  }, []);
  useEffect(() => cancelPending, [cancelPending]);

  const play = useCallback(
    (mistake: Mistake, musical: Musical) => {
      const { tempo } = exerciseLogic(mistake.exercise).playback(mistake.q);
      return player.play(musical, { voice: mistake.q.voice, tempo });
    },
    [player],
  );

  const listen = (mistake: Mistake) => {
    cancelPending();
    const musical = correctMusical(mistake);
    if (musical) play(mistake, musical);
  };

  const compare = (mistake: Mistake) => {
    cancelPending();
    const yours = yourMusical(mistake);
    const correct = correctMusical(mistake);
    if (!yours || !correct) return;
    const handle = play(mistake, yours);
    if (!handle) return;
    const current = generation.current;
    void handle.finished.then((reason) => {
      if (reason !== 'ended' || current !== generation.current) return;
      timer.current = window.setTimeout(() => {
        timer.current = null;
        if (current === generation.current) play(mistake, correct);
      }, COMPARE_GAP_MS);
    });
  };

  if (mistakes.length === 0) return null;
  const unsure = mistakes.filter((m) => m.unsure).length;
  const intro =
    unsure === 0
      ? t('session.summary.reviewIntro')
      : unsure === mistakes.length
        ? t('session.summary.reviewIntroUnsure')
        : t('session.summary.reviewIntroBoth');
  return (
    <section
      aria-labelledby="summary-review"
      className="border-t-[0.5px] border-[var(--separator)] pt-4"
    >
      <h3 id="summary-review" className="text-sm font-medium text-muted">
        {t('session.summary.reviewTitle')}
      </h3>
      <p className="mt-1 text-sm text-pretty text-muted">{intro}</p>
      <ul className="mt-2 divide-y-[0.5px] divide-[var(--separator)]">
        {mistakes.map((mistake) => {
          const solution = labeler.solution(mistake.exercise, mistake.q);
          const canListen = correctMusical(mistake) !== null;
          // Ein unsicherer Treffer war richtig: Es gibt nichts zu vergleichen.
          const canCompare = !mistake.unsure && canListen && yourMusical(mistake) !== null;
          return (
            <li
              key={`${mistake.exercise}:${mistake.q.item}`}
              data-mistake={mistake.unsure ? 'unsure' : ''}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
            >
              <div className="min-w-0 flex-1 basis-56">
                <p className="font-medium text-pretty">{solution}</p>
                {mistake.unsure ? (
                  <p className="mt-0.5 flex items-center gap-1 text-sm text-muted">
                    <Undo2 aria-hidden="true" className="size-3.5 shrink-0 text-warning" />
                    {t('session.summary.reviewUnsure')}
                  </p>
                ) : (
                  <p className="mt-0.5 text-sm text-muted">
                    {t('session.yourAnswer', {
                      value: labeler.answer(mistake.exercise, mistake.q, mistake.answer),
                    })}
                    {mistake.fixed ? (
                      <span className="ml-2 inline-flex items-center gap-1 whitespace-nowrap text-success">
                        <CircleCheck aria-hidden="true" className="size-3.5" />
                        {t('session.summary.reviewFixed')}
                      </span>
                    ) : null}
                  </p>
                )}
              </div>
              {canListen ? (
                <div className="flex gap-2">
                  <Button size="sm" icon={<Volume2 />} onClick={() => listen(mistake)}>
                    {t('session.summary.reviewListen')}
                    <span className="sr-only">: {solution}</span>
                  </Button>
                  {canCompare ? (
                    <Button size="sm" icon={<ArrowLeftRight />} onClick={() => compare(mistake)}>
                      {t('session.summary.reviewCompare')}
                      <span className="sr-only">: {solution}</span>
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
