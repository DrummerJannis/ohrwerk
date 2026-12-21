import { useLiveQuery } from 'dexie-react-hooks';
import { CircleCheck, CircleX, Flame, Lightbulb, RotateCcw, Timer, Volume2 } from 'lucide-react';
import type { Ref } from 'react';
import { t } from '@/content/i18n';
import { db } from '@/data/db';
import type { ItemKey } from '@/exercises/types';
import { Button, Kbd } from '@/ui/components';
import { cx } from '@/ui/cx';
import { intervalOfItem } from './labels';
import { STREAK_MIN, streakPraise } from './streak';

export interface FeedbackPanelProps {
  correct: boolean;
  /** Teilpunkte (Intervallketten): richtige und gesamte Schritte. */
  partly: { correct: number; total: number } | null;
  solution: string;
  answer: string;
  item: ItemKey;
  /** Richtige Antworten in Folge einschließlich dieser. */
  streak?: number;
  willRetry: boolean;
  tempo: 'fast' | 'slow' | null;
  onHearYours: (() => void) | null;
  onHearCorrect: () => void;
  onNext: () => void;
  nextRef?: Ref<HTMLButtonElement>;
}

function StreakBadge({ count }: { count: number }) {
  const praise = streakPraise(count);
  return (
    <p className="ohrwerk-pop mt-2 inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-3 py-1 text-sm font-medium text-warning">
      <Flame aria-hidden="true" className="size-4" />
      {t('session.streak', { count })}
      {praise ? <span className="font-semibold">· {praise}</span> : null}
    </p>
  );
}

function MnemonicTip({ item }: { item: ItemKey }) {
  const target = intervalOfItem(item);
  const mnemonic = useLiveQuery(
    () =>
      target
        ? db.mnemonics
            .where('[interval+direction]')
            .equals([target.interval, target.direction])
            .first()
        : undefined,
    [target?.interval, target?.direction],
  );
  if (!mnemonic) return null;
  return (
    <p className="flex items-start gap-2 text-sm">
      <Lightbulb aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
      <span>{t('session.tip', { value: `„${mnemonic.title}“` })}</span>
    </p>
  );
}

/** Rückmeldung nach einer Antwort: Icon und Text, Lösung, Vergleich zum Anhören, Merkhilfe. */
export function FeedbackPanel({
  correct,
  partly,
  solution,
  answer,
  item,
  streak = 0,
  willRetry,
  tempo,
  onHearYours,
  onHearCorrect,
  onNext,
  nextRef,
}: FeedbackPanelProps) {
  const Icon = correct ? CircleCheck : CircleX;
  const headline = correct
    ? t('session.correct')
    : partly && partly.correct > 0
      ? t('session.partly', { correct: partly.correct, total: partly.total })
      : t('session.wrong');

  return (
    <section
      aria-labelledby="feedback-title"
      className={cx(
        'ohrwerk-enter rounded-card p-4 sm:p-5',
        correct ? 'bg-success-soft' : 'bg-danger-soft',
      )}
    >
      <div className="flex items-start gap-3">
        <Icon
          aria-hidden="true"
          className={cx('mt-0.5 size-6 shrink-0', correct ? 'text-success' : 'text-danger')}
        />
        <div className="min-w-0 flex-1">
          <h2
            id="feedback-title"
            className={cx('text-lg font-semibold', correct ? 'text-success' : 'text-danger')}
          >
            {headline}
          </h2>
          <p className="mt-1">{correct ? solution : t('session.solution', { value: solution })}</p>
          {!correct && answer ? (
            <p className="mt-1 text-sm text-muted">{t('session.yourAnswer', { value: answer })}</p>
          ) : null}
          {correct && streak >= STREAK_MIN ? <StreakBadge count={streak} /> : null}
          {tempo === 'fast' ? (
            <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-success">
              <Timer aria-hidden="true" className="size-4" />
              {t('session.fast')}
            </p>
          ) : null}
          {tempo === 'slow' ? (
            <p className="mt-2 flex items-center gap-1.5 text-sm">
              <Timer aria-hidden="true" className="size-4 text-warning" />
              {t('session.slow')}
            </p>
          ) : null}
        </div>
      </div>

      {!correct ? (
        <div className="mt-4 flex flex-col gap-3 border-t border-danger/25 pt-4">
          <div className="flex flex-wrap gap-2">
            {onHearYours ? (
              <Button size="sm" icon={<Volume2 />} onClick={onHearYours}>
                {t('session.hearYours')}
              </Button>
            ) : null}
            <Button size="sm" icon={<Volume2 />} onClick={onHearCorrect}>
              {t('session.hearCorrect')}
            </Button>
          </div>
          <MnemonicTip item={item} />
          {willRetry ? (
            <p className="flex items-center gap-2 text-sm text-muted">
              <RotateCcw aria-hidden="true" className="size-4 shrink-0" />
              {t('session.retryLater')}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 flex justify-end">
        <Button
          ref={nextRef}
          variant="primary"
          size="lg"
          onClick={onNext}
          aria-keyshortcuts="Enter"
          className="w-full sm:w-auto"
        >
          {t('session.next')}
          <span aria-hidden="true" className="hidden [@media(pointer:fine)]:inline">
            <Kbd>⏎</Kbd>
          </span>
        </Button>
      </div>
    </section>
  );
}
