import { Check, Delete, X } from 'lucide-react';
import { t } from '@/content/i18n';
import { Button } from '@/ui/components';
import { cx } from '@/ui/cx';
import { answerGridStyle } from './answer-grid';
import { ChoiceAnswer, type Choice } from './ChoiceAnswer';

export interface ChainAnswerProps {
  choices: readonly Choice[];
  length: number;
  values: readonly string[];
  onAdd: (value: string) => void;
  onUndo: () => void;
  /** Nach der Antwort: erwartete Schritte. */
  expected: readonly string[] | null;
  labelOf: (value: string) => string;
  debugNext?: string | null;
  /** Was ein Feld ist: ein Intervallschritt oder ein Ton (Tonstufen). */
  unit?: 'step' | 'tone' | 'chord';
  /** Vorgegebenes erstes Feld (Startton beim Nachspielen), schon beschriftet. */
  first?: string | null;
  /** Eigene Überschrift (z. B. „Rechte Hand: Melodie“). */
  heading?: string;
  /**
   * Nach der Antwort: eigene Bewertung je Feld (z. B. Oktave egal, Akkord in jeder Lage),
   * statt Gleichheit mit `expected`. `want` beschriftet die richtige Lösung.
   */
  judge?: { right: (index: number) => boolean; want: (index: number) => string } | null;
}

/** Intervallketten: Schritt für Schritt benennen, mit Zurück. */
export function ChainAnswer({
  choices,
  length,
  values,
  onAdd,
  onUndo,
  expected,
  labelOf,
  debugNext = null,
  unit = 'step',
  first = null,
  heading: customHeading,
  judge = null,
}: ChainAnswerProps) {
  const full = values.length >= length;
  const showing = expected !== null || judge !== null;
  // Lange Folgen (Lieder): kleine Felder, damit die Klaviatur nicht aus dem Bild rutscht.
  const compact = length + (first === null ? 0 : 1) > 8;
  // Mit vorgegebenem Startton zählt das erste eigene Feld als zweiter Ton.
  const offset = first === null ? 1 : 2;
  const heading =
    customHeading ??
    (unit === 'tone'
      ? t('session.toneSlots')
      : unit === 'chord'
        ? t('session.chordSlots')
        : t('session.chainSlots'));
  const slotName = (number: number) =>
    unit === 'tone'
      ? t('session.toneEmpty', { number })
      : unit === 'chord'
        ? t('session.chordEmpty', { number })
        : t('session.chainEmpty', { number });
  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <h3 className="text-sm font-medium text-muted">{heading}</h3>
          {showing ? null : (
            <Button
              size="sm"
              variant="ghost"
              icon={<Delete />}
              onClick={onUndo}
              disabled={values.length === 0}
              aria-keyshortcuts="Backspace"
            >
              {t('session.chainUndo')}
            </Button>
          )}
        </div>
        <ol
          className={cx('answer-grid', compact && '[--answer-gap:0.375rem]')}
          style={answerGridStyle(
            length + (first !== null ? 1 : 0),
            compact ? [6, 8, 8, 8] : [4, 6, 6, 6],
          )}
        >
          {first !== null ? (
            <li
              aria-label={t('session.startSlot')}
              className={cx(
                'flex flex-col items-center justify-center rounded-control border border-border bg-surface px-1 text-center',
                compact ? 'min-h-10 text-xs' : 'min-h-14 text-sm',
              )}
            >
              <span className="font-medium">{first}</span>
              <span className={cx('text-muted', compact ? 'text-[0.625rem]' : 'text-xs')}>
                {t('session.startSlot')}
              </span>
            </li>
          ) : null}
          {Array.from({ length }, (_, i) => {
            const value = values[i];
            const right = judge ? judge.right(i) : expected !== null && value === expected[i];
            const wrong = showing && !right;
            const want = judge
              ? judge.want(i)
              : expected?.[i] !== undefined
                ? labelOf(expected[i])
                : undefined;
            return (
              <li
                key={i}
                aria-label={slotName(i + offset)}
                className={cx(
                  'flex flex-col items-center justify-center rounded-control border px-1 text-center',
                  compact ? 'min-h-10 text-xs' : 'min-h-14 text-sm',
                  right && 'border-success bg-success-soft text-success',
                  wrong && 'border-danger bg-danger-soft text-danger',
                  !showing && value !== undefined && 'border-accent bg-accent-soft font-medium',
                  !showing && value === undefined && 'border-dashed border-border text-muted',
                )}
              >
                <span className="flex items-center gap-1">
                  {right ? <Check aria-hidden="true" className="size-3.5" /> : null}
                  {wrong ? <X aria-hidden="true" className="size-3.5" /> : null}
                  {value !== undefined
                    ? labelOf(value)
                    : compact
                      ? String(i + offset)
                      : slotName(i + offset)}
                </span>
                {wrong && want !== undefined ? (
                  <span className="text-xs text-fg">{want}</span>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>
      {showing || choices.length === 0 ? null : (
        <ChoiceAnswer
          label={t('session.answers')}
          choices={choices}
          onChoose={(value) => {
            if (!full) onAdd(value);
          }}
          debugCorrect={debugNext}
        />
      )}
    </div>
  );
}
