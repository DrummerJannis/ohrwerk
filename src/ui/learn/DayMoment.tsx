import { Flame, Shield, ShieldCheck, Target } from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { t, type StringKey } from '@/content/i18n';
import { playCue } from '@/ui/audio/cues';
import { Button } from '@/ui/components';
import { cx } from '@/ui/cx';
import { haptic } from '@/ui/feedback/haptics';
import { markDayMomentSeen, type DayMoment } from './record';
import { WeekPlates } from './WeekPlates';

/** Ab hier rollt der Zähler, danach zeichnet sich die Figur des Tages in ihre Platte. */
const ROLL_AT_MS = 380;

function reducedMotion(): boolean {
  return document.documentElement.dataset.motion === 'reduced';
}

/** Die Zahl rollt einmal wie ein Zählwerk vom alten auf den neuen Wert. */
function RollingNumber({ from, to }: { from: number; to: number }) {
  const [still] = useState(reducedMotion);
  if (still || from === to) return <span className="tabular-nums">{to}</span>;
  return (
    <span className="relative inline-flex h-[1.1em] overflow-hidden leading-[1.1] tabular-nums">
      <span className="day-roll-out absolute inset-x-0 top-0 text-center">{from}</span>
      <span className="day-roll-in">{to}</span>
    </span>
  );
}

const MILESTONE_TEXT: Partial<Record<number, StringKey>> = {
  3: 'dayMoment.milestone3',
  7: 'dayMoment.milestone7',
  14: 'dayMoment.milestone14',
  30: 'dayMoment.milestone30',
  50: 'dayMoment.milestone50',
  100: 'dayMoment.milestone100',
  365: 'dayMoment.milestone365',
};

function milestoneText(days: number): string {
  const key = MILESTONE_TEXT[days];
  return key ? t(key) : t('dayMoment.milestoneMany', { value: days });
}

function Line({ icon, children, tone }: { icon: ReactNode; children: ReactNode; tone?: 'accent' }) {
  return (
    <li className="flex items-start gap-2.5 text-left">
      <span
        className={cx(
          'mt-0.5 flex size-5 shrink-0 items-center justify-center [&_svg]:size-4.5',
          tone === 'accent' ? 'text-accent' : 'text-muted',
        )}
        aria-hidden="true"
      >
        {icon}
      </span>
      <span>{children}</span>
    </li>
  );
}

/**
 * Der Lerntag-Moment (D-134), einmal am Tag nach der ersten Lektion und einmal beim Tagesziel:
 * Der Serienzähler rollt eine Zahl weiter, die Figur des Tages zeichnet sich in ihre Platte.
 * Kein Konfetti, keine Punkte: ein kurzer, ruhiger Moment mit einem Klang.
 */
export function DayMomentStep({
  moment,
  onContinue,
}: {
  moment: DayMoment;
  onContinue: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shown = useRef(false);
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
    if (shown.current) return;
    shown.current = true;
    markDayMomentSeen(moment);
    playCue('cueStreak');
    haptic('streak');
  }, [moment]);

  const { extended, days } = moment;
  const line = extended
    ? moment.milestone !== null
      ? milestoneText(moment.milestone)
      : days === 1
        ? t('dayMoment.first')
        : t('dayMoment.next', { value: days + 1 })
    : moment.lessonsToday === 1
      ? t('dayMoment.goalTextOne')
      : t('dayMoment.goalText', { value: moment.lessonsToday });

  let freeze: ReactNode = null;
  if (moment.freezeEarned) {
    freeze = (
      <Line icon={<ShieldCheck />} tone="accent">
        {t('dayMoment.freezeEarned')}
      </Line>
    );
  } else if (extended && moment.savedYesterday) {
    freeze = <Line icon={<ShieldCheck />}>{t('dayMoment.freezeSaved')}</Line>;
  } else if (extended && moment.untilFreeze !== null) {
    freeze = (
      <Line icon={<Shield />}>
        {moment.untilFreeze === 1
          ? t('dayMoment.freezeUntilOne')
          : t('dayMoment.freezeUntil', { value: moment.untilFreeze })}
      </Line>
    );
  } else if (extended) {
    freeze = <Line icon={<ShieldCheck />}>{t('dayMoment.freezeFull')}</Line>;
  }

  return (
    <section
      aria-labelledby="day-moment-title"
      className="mx-auto flex w-full max-w-md flex-col items-center text-center max-sm:min-h-[calc(100dvh-4rem)]"
    >
      {/* Am Handy steht der Moment mittig, „Weiter“ unten in der Daumenzone wie bei den Fragen. */}
      <div className="flex w-full flex-1 flex-col items-center justify-center gap-7 py-6 sm:pt-12">
        <div className="flex flex-col items-center">
          <span
            aria-hidden="true"
            className="day-kindle flex size-22 items-center justify-center rounded-full bg-plate text-accent shadow-[inset_0_0_0_1px_var(--plate-edge),0_14px_30px_-14px_var(--floor)] short:size-16"
          >
            {extended ? (
              <Flame className="size-11 short:size-8" strokeWidth={1.75} />
            ) : (
              <Target className="size-11 short:size-8" strokeWidth={1.75} />
            )}
          </span>
          {extended ? (
            <>
              <p
                aria-hidden="true"
                className="mt-5 text-7xl leading-none font-bold tracking-tight short:mt-3 short:text-6xl"
              >
                <RollingNumber from={moment.from} to={days} />
              </p>
              <h2
                ref={headingRef}
                id="day-moment-title"
                tabIndex={-1}
                className="mt-2 text-xl font-bold tracking-tight outline-none"
              >
                <span className="sr-only">
                  {days === 1
                    ? t('dayMoment.spokenOne')
                    : t('dayMoment.spokenMany', { value: days })}
                </span>
                <span aria-hidden="true">
                  {days === 1 ? t('dayMoment.unitOne') : t('dayMoment.unitMany')}
                </span>
              </h2>
            </>
          ) : (
            <h2
              ref={headingRef}
              id="day-moment-title"
              tabIndex={-1}
              className="mt-5 text-[1.75rem] leading-tight font-bold tracking-tight outline-none"
            >
              {t('dayMoment.goalTitle')}
            </h2>
          )}
          <p className="mt-2 max-w-xs text-muted">{line}</p>
        </div>

        <WeekPlates
          week={moment.week}
          size="lg"
          fresh={extended ? moment.day : undefined}
          freshDelay={ROLL_AT_MS + 220}
          className="w-full max-w-80"
        />

        {(extended && moment.goalReached) || freeze ? (
          <ul className="flex w-full max-w-80 flex-col gap-2.5 border-t-[0.5px] border-[var(--separator)] pt-5 text-sm">
            {extended && moment.goalReached ? (
              <Line icon={<Target />} tone="accent">
                {t('dayMoment.goalLine')}
              </Line>
            ) : null}
            {freeze}
          </ul>
        ) : null}
      </div>
      <div className="w-full pt-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] sm:w-auto sm:pb-6">
        <Button
          variant="primary"
          size="lg"
          onClick={onContinue}
          className="w-full sm:w-auto sm:min-w-44"
        >
          {t('dayMoment.continue')}
        </Button>
      </div>
    </section>
  );
}

/**
 * Legt den Lerntag-Moment zwischen Zusammenfassung und nächsten Schritt: Der erste Klick auf eine
 * Aktion der Zusammenfassung (`data-summary-actions`) zeigt erst den Moment, sein „Weiter“ führt
 * dann genau diese Aktion aus. Die Zusammenfassung bleibt dabei erhalten (nur verborgen).
 */
export function DayMomentGate({
  moment,
  children,
}: {
  moment: DayMoment | null | undefined;
  children: ReactNode;
}) {
  const [showing, setShowing] = useState(false);
  const done = useRef(false);
  const pending = useRef<HTMLElement | null>(null);

  const onClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (!moment || done.current) return;
    if (!(event.target instanceof Element)) return;
    const action = event.target.closest<HTMLElement>('a[href], button');
    if (!action?.closest('[data-summary-actions]')) return;
    event.preventDefault();
    event.stopPropagation();
    pending.current = action;
    setShowing(true);
  };

  const proceed = () => {
    done.current = true;
    const action = pending.current;
    pending.current = null;
    setShowing(false);
    action?.click();
  };

  return (
    <>
      <div hidden={showing} onClickCapture={onClickCapture}>
        {children}
      </div>
      {showing && moment ? <DayMomentStep moment={moment} onContinue={proceed} /> : null}
    </>
  );
}
