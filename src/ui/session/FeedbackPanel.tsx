import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeftRight,
  Check,
  Ear,
  Flame,
  Lightbulb,
  RotateCcw,
  Timer,
  Undo2,
  Volume2,
  X,
} from 'lucide-react';
import { useLayoutEffect, useRef, useState, type Ref, type RefObject } from 'react';
import { t } from '@/content/i18n';
import { db } from '@/data/db';
import type { ItemKey } from '@/exercises/types';
import type { DecisionResult } from '@/learning/certainty';
import { Button, Kbd } from '@/ui/components';
import { cx } from '@/ui/cx';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { intervalOfItem } from './labels';
import { HEAD_GAP, revealBy, stickyHeadBottom } from './reveal';
import { sameKeyText } from './same-key';
import { praiseFor, STREAK_MIN, streakPraise } from './streak';

/** Ein Hörmerkmal in der Rückmeldung: Name des Klangs und woran man ihn erkennt. */
export interface SoundTraitLine {
  label: string;
  text: string;
  /** Merkmal der eigenen (falschen) Antwort statt der Lösung. */
  yours: boolean;
}

export interface FeedbackPanelProps {
  correct: boolean;
  /** Teilpunkte (Intervallketten): richtige und gesamte Schritte. */
  partly: { correct: number; total: number } | null;
  solution: string;
  answer: string;
  /** Karte der Frage: Merkhilfe zum Intervall (fehlt bei Übungen ohne Karten). */
  item?: ItemKey;
  /** Lösung und Antwort als ganze Sätze, ohne „Richtig war:“ und „Deine Antwort:“ davor. */
  plain?: boolean;
  /** Eigene Beschriftung der Hörknöpfe, z. B. „Mit Fehler“ und „Richtig“. */
  hearLabels?: { yours?: string; correct?: string };
  /** Die Hörknöpfe auch nach einer richtigen Antwort zeigen. */
  hearAlways?: boolean;
  /** Beschriftung von „Weiter“, z. B. „Zum Ergebnis“ nach der letzten Frage. */
  nextLabel?: string;
  /** Überschrift nach einem Fehler statt „Leider falsch“, z. B. „5 von 7 Tönen im Takt“. */
  wrongHeadline?: string;
  /** Richtige Antworten in Folge einschließlich dieser. */
  streak?: number;
  /** Position der Frage in der Sitzung: wählt das Lob (wechselt von Frage zu Frage). */
  position?: number;
  willRetry: boolean;
  tempo: 'fast' | 'slow' | null;
  /** Umentscheidungen vor „Prüfen“ (D-137); null bei Antworten per Antippen. */
  decision?: DecisionResult | null;
  onHearYours: (() => void) | null;
  onHearCorrect: () => void;
  /** Erst die eigene, dann die richtige Antwort (nur wenn beide klingen). */
  onHearDifference?: (() => void) | null;
  /** Hörmerkmale nach einem Fehler (Lösung, ggf. eigene Antwort). */
  traits?: readonly SoundTraitLine[];
  onNext: () => void;
  nextRef?: Ref<HTMLButtonElement>;
  /**
   * Noch einmal versuchen, neben „Weiter“ (Singen im Lied, D-152). Mit `first` ist es der
   * Hauptknopf (Enter) und „Weiter“ steht daneben.
   */
  retry?: { label: string; onClick: () => void; first: boolean };
  retryRef?: Ref<HTMLButtonElement>;
  /** Antwortbereich, der über dem Blatt sichtbar bleiben soll. */
  revealRef?: RefObject<HTMLElement | null>;
}

/** Enter als Tastenhinweis auf dem Hauptknopf (nur mit Maus und Tastatur sichtbar). */
function EnterHint() {
  return (
    <span aria-hidden="true" className="hidden [@media(pointer:fine)]:inline">
      <Kbd>⏎</Kbd>
    </span>
  );
}

function StreakBadge({ count }: { count: number }) {
  const praise = streakPraise(count);
  return (
    <p className="ohrwerk-pop mt-2 inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-sm font-medium text-warning shadow-[inset_0_0_0_1px_var(--border)]">
      <Flame aria-hidden="true" className="size-4" />
      {t('session.streak', { count })}
      {praise ? <span className="font-semibold">· {praise}</span> : null}
    </p>
  );
}

/**
 * Was das Hin und Her vor „Prüfen“ bedeutet (D-137), als leise Zeile: nach einem Treffer, wie oft
 * man umentschieden hat; nach einem Fehler nur, wenn die richtige Antwort schon einmal dastand.
 */
function decisionNote(decision: DecisionResult, correct: boolean): string | null {
  if (!correct) return decision.hadRight ? t('session.decision.hadRight') : null;
  if (decision.certainty === 'unsure') {
    return t('session.decision.unsure', { count: decision.changes });
  }
  if (decision.certainty === 'hesitant') {
    return decision.changes === 1
      ? t('session.decision.hesitantOne')
      : t('session.decision.hesitant', { count: decision.changes });
  }
  return null;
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

/** Hörmerkmale: woran man die Lösung erkennt – und worin sich die eigene Antwort unterscheidet. */
function TraitList({ traits }: { traits: readonly SoundTraitLine[] }) {
  return (
    <ul className="flex flex-col gap-2 text-sm">
      {traits.map((trait) => (
        <li
          key={trait.label}
          data-trait={trait.yours ? 'yours' : 'solution'}
          className={cx('flex items-start gap-2', trait.yours && 'text-muted')}
        >
          <Ear aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>
            <strong className="font-semibold">
              {trait.yours ? t('session.traitYours', { label: trait.label }) : trait.label}:
            </strong>{' '}
            {trait.text}
          </p>
        </li>
      ))}
    </ul>
  );
}

/**
 * Rückmeldung nach einer Antwort als Blatt, das von unten in die Daumenzone gleitet (D-134):
 * Lob oder „Leider falsch“ mit Icon, Lösung, Vergleich zum Anhören, Merkhilfe und „Weiter“ –
 * immer an derselben Stelle wie „Prüfen“. Ein Platzhalter im Seitenfluss hält alles darüber
 * erreichbar; ist die Antwort verdeckt, rollt die Seite sie einmal ins Bild.
 */
export function FeedbackPanel({
  correct,
  partly,
  solution,
  answer,
  item,
  plain = false,
  hearLabels,
  hearAlways = false,
  nextLabel,
  wrongHeadline,
  streak = 0,
  position = 0,
  willRetry,
  tempo,
  decision = null,
  onHearYours,
  onHearCorrect,
  onHearDifference = null,
  traits = [],
  onNext,
  nextRef,
  retry,
  retryRef,
  revealRef,
}: FeedbackPanelProps) {
  const note = decision ? decisionNote(decision, correct) : null;
  const names = useNoteNames();
  const sheetRef = useRef<HTMLElement>(null);
  const [height, setHeight] = useState(0);
  const revealed = useRef(false);

  useLayoutEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const update = () => {
      setHeight(sheet.offsetHeight);
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(sheet);
    return () => {
      observer.disconnect();
    };
  }, []);

  // Einmal, sobald das Blatt steht. Am Handy (Blatt fest unten): Liegt die Antwort darunter,
  // rollt die Seite sie ins Bild, aber nie so weit, dass ihr Anfang unter dem Kopf verschwindet.
  // Am Desktop (Blatt im Fluss unter der Antwort): Das Blatt selbst kommt ins Bild.
  useLayoutEffect(() => {
    const sheet = sheetRef.current;
    if (revealed.current || height === 0 || !sheet) return;
    revealed.current = true;
    const behavior: ScrollBehavior =
      document.documentElement.dataset.motion === 'reduced' ? 'auto' : 'smooth';
    if (getComputedStyle(sheet).position !== 'fixed') {
      sheet.scrollIntoView({ block: 'nearest', behavior });
      return;
    }
    const target = revealRef?.current;
    if (!target) return;
    const box = target.getBoundingClientRect();
    const by = revealBy({
      bottom: box.bottom,
      viewport: window.innerHeight,
      cover: height,
      keepTop: box.top,
      margin: stickyHeadBottom() + HEAD_GAP,
    });
    if (by > 0) window.scrollBy({ top: by, behavior });
  }, [height, revealRef]);

  const Icon = correct ? Check : X;
  const praise = correct ? praiseFor(position, streak) : null;
  const headline =
    praise ??
    wrongHeadline ??
    (partly && partly.correct > 0
      ? t('session.partly', { correct: partly.correct, total: partly.total })
      : t('session.wrong'));
  // Vorgelesen wird immer ausdrücklich „Richtig:“, auch wenn das Lob „Sauber!“ heißt.
  const spokenPrefix = praise && !praise.startsWith(t('session.correct'));
  // Seltene Namen wie his oder fisis bekommen ihre Taste dazu (D-174).
  const sameKey = sameKeyText(
    correct || !answer ? [solution] : [solution, answer],
    names.pitchClass,
  );

  return (
    <>
      {/* Am Handy liegt das Blatt fest unten: Der Platzhalter hält alles darüber erreichbar. Auch
          mit großer Schrift auf kleinen Handys bleibt über dem Blatt ein Fenster zur Aufgabe. */}
      <div aria-hidden="true" className="sm:hidden" style={{ height }} />
      <section
        ref={sheetRef}
        aria-labelledby="feedback-title"
        data-tone={correct ? 'right' : 'wrong'}
        className="feedback-rise z-30 max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0"
      >
        <div
          className={cx(
            'flex flex-col rounded-t-[1.75rem] max-sm:max-h-[min(80dvh,calc(100dvh-12rem))] max-sm:shadow-[inset_0_1px_0_oklch(1_0_0/0.07),0_-12px_32px_-14px_var(--floor)] sm:rounded-card',
            correct
              ? 'bg-[linear-gradient(var(--sheet-right),var(--sheet-right))]'
              : 'bg-[linear-gradient(var(--sheet-wrong),var(--sheet-wrong))]',
            'bg-surface',
          )}
        >
          <div className="min-h-0 overflow-y-auto px-5 pt-5 sm:px-6 sm:pt-6 short:pt-3">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className={cx(
                  'mt-px flex size-8 shrink-0 items-center justify-center rounded-full text-canvas',
                  correct ? 'bg-success' : 'bg-danger',
                )}
              >
                <Icon className="size-5" strokeWidth={3} />
              </span>
              <div className="min-w-0 flex-1">
                <h2
                  id="feedback-title"
                  className={cx(
                    'text-xl leading-8 font-bold tracking-tight',
                    correct ? 'text-success' : 'text-danger',
                  )}
                >
                  {spokenPrefix ? (
                    <span className="sr-only">{t('session.correctSpoken')} </span>
                  ) : null}
                  {headline}
                </h2>
                <p className="mt-0.5 text-pretty hyphenate" data-feedback-solution="">
                  {correct || plain ? solution : t('session.solution', { value: solution })}
                </p>
                {!correct && answer ? (
                  <p
                    className="mt-1 text-sm text-pretty hyphenate text-muted"
                    data-feedback-answer=""
                  >
                    {plain ? answer : t('session.yourAnswer', { value: answer })}
                  </p>
                ) : null}
                {sameKey ? (
                  <p
                    className="mt-1 text-sm text-pretty hyphenate text-muted"
                    data-feedback-same-key=""
                  >
                    {sameKey}
                  </p>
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
                {note ? (
                  <p
                    className="mt-2 flex items-start gap-1.5 text-sm text-pretty"
                    data-decision={decision?.certainty}
                  >
                    <Undo2
                      aria-hidden="true"
                      className={cx(
                        'mt-0.5 size-4 shrink-0',
                        decision?.certainty === 'unsure' || !correct
                          ? 'text-warning'
                          : 'text-muted',
                      )}
                    />
                    {note}
                  </p>
                ) : null}
              </div>
            </div>

            {!correct || hearAlways ? (
              <div
                className={cx(
                  'mt-4 flex flex-col gap-3 border-t pt-4',
                  correct ? 'border-success/25' : 'border-danger/25',
                )}
              >
                <div className="flex flex-wrap gap-2">
                  {onHearYours ? (
                    <Button size="sm" icon={<Volume2 />} onClick={onHearYours}>
                      {hearLabels?.yours ?? t('session.hearYours')}
                    </Button>
                  ) : null}
                  <Button size="sm" icon={<Volume2 />} onClick={onHearCorrect}>
                    {hearLabels?.correct ?? t('session.hearCorrect')}
                  </Button>
                  {onHearDifference ? (
                    <Button size="sm" icon={<ArrowLeftRight />} onClick={onHearDifference}>
                      {t('session.hearDifference')}
                    </Button>
                  ) : null}
                </div>
                {traits.length > 0 ? <TraitList traits={traits} /> : null}
                {item !== undefined && !correct ? <MnemonicTip item={item} /> : null}
                {willRetry ? (
                  <p className="flex items-center gap-2 text-sm text-muted">
                    <RotateCcw aria-hidden="true" className="size-4 shrink-0" />
                    {t('session.retryLater')}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Mit „Noch einmal“: am Handy untereinander, der Hauptknopf unten am Daumen; am
              Desktop nebeneinander, der Hauptknopf rechts. */}
          <div
            className={cx(
              'flex px-5 pt-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] sm:px-6 sm:pb-6 short:pt-2 short:pb-[calc(env(safe-area-inset-bottom)+0.5rem)]',
              retry ? 'flex-col gap-2 sm:flex-row sm:justify-end sm:gap-3' : 'justify-end',
              retry && 'short:flex-row short:gap-3',
            )}
          >
            {retry && !retry.first ? (
              <Button
                ref={retryRef}
                size="lg"
                icon={<RotateCcw />}
                onClick={retry.onClick}
                className="w-full sm:w-auto short:flex-1"
                data-feedback-retry=""
              >
                {retry.label}
              </Button>
            ) : null}
            <Button
              ref={nextRef}
              variant={retry?.first ? 'secondary' : 'primary'}
              size="lg"
              onClick={onNext}
              aria-keyshortcuts={retry?.first ? undefined : 'Enter'}
              className={cx('w-full sm:w-auto sm:min-w-44', retry && 'short:flex-1')}
            >
              {nextLabel ?? t('session.next')}
              {retry?.first ? null : <EnterHint />}
            </Button>
            {retry?.first ? (
              <Button
                ref={retryRef}
                variant="primary"
                size="lg"
                icon={<RotateCcw />}
                onClick={retry.onClick}
                aria-keyshortcuts="Enter"
                className="w-full sm:w-auto sm:min-w-44 short:flex-1"
                data-feedback-retry=""
              >
                {retry.label}
                <EnterHint />
              </Button>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
