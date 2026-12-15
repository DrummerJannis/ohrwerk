import { Check, X } from 'lucide-react';
import { cx } from '@/ui/cx';
import { answerKeyLabel } from './keys';

export interface Choice {
  value: string;
  label: string;
}

export interface ChoiceAnswerProps {
  label: string;
  choices: readonly Choice[];
  onChoose: (value: string) => void;
  /** Nach der Antwort: gewählte und richtige Antwort markieren, keine weitere Auswahl. */
  marks?: { chosen: readonly string[]; correct: readonly string[] } | null;
  /** Nur im Debug-Modus: richtige Antwort für automatische Tests. */
  debugCorrect?: string | null;
  /** Zwei große Knöpfe nebeneinander statt Raster. */
  wide?: boolean;
}

/**
 * Längstes Wort der Beschriftungen: lange Wörter („Subdominantparallele“) brauchen breitere
 * Knöpfe. Getrennt wird nur an normalen Leerzeichen – geschützte Leerzeichen halten
 * Tonfolgen wie „F – As – C“ zusammen.
 */
function longestWord(choices: readonly Choice[]): number {
  return Math.max(0, ...choices.flatMap((c) => c.label.split(/[ \t\n]+/).map((w) => w.length)));
}

/**
 * Ab diesen Wortlängen wird das Raster gröber, damit Wörter nicht mitten im Wort umbrechen –
 * auch nicht, wenn nach der Antwort das Häkchen im Knopf Platz braucht.
 */
const MEDIUM_WORD = 9;
const LONG_WORD = 12;

/** Antwortraster: Knöpfe mit Tastenkürzeln (1–0, Q–P). */
export function ChoiceAnswer({
  label,
  choices,
  onChoose,
  marks = null,
  debugCorrect = null,
  wide = false,
}: ChoiceAnswerProps) {
  const answered = marks !== null;
  const word = wide ? 0 : longestWord(choices);
  return (
    <div
      role="group"
      aria-label={label}
      className={cx(
        'grid gap-2',
        wide
          ? 'grid-cols-2'
          : word >= LONG_WORD
            ? 'grid-cols-2 sm:grid-cols-3'
            : word >= MEDIUM_WORD
              ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
              : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6',
      )}
    >
      {choices.map((choice, index) => {
        const isCorrect = marks?.correct.includes(choice.value) === true;
        const isWrong = !isCorrect && marks?.chosen.includes(choice.value) === true;
        const key = answerKeyLabel(index);
        return (
          <button
            key={choice.value}
            type="button"
            disabled={answered}
            aria-keyshortcuts={key ?? undefined}
            data-value={choice.value}
            data-correct={debugCorrect === choice.value ? 'true' : undefined}
            onClick={() => onChoose(choice.value)}
            className={cx(
              'relative flex items-center justify-center gap-1.5 rounded-control border px-2 text-center font-medium [overflow-wrap:anywhere] transition-colors duration-150',
              wide ? 'min-h-20 text-base' : 'min-h-14 text-sm sm:text-[0.9375rem]',
              isCorrect
                ? 'border-success bg-success-soft text-success'
                : isWrong
                  ? 'border-danger bg-danger-soft text-danger'
                  : answered
                    ? 'border-border bg-surface text-muted'
                    : 'border-border bg-surface-2 text-fg hover:border-border-strong hover:bg-surface-3 active:bg-surface-3',
            )}
          >
            {isCorrect ? <Check aria-hidden="true" className="size-4 shrink-0" /> : null}
            {isWrong ? <X aria-hidden="true" className="size-4 shrink-0" /> : null}
            <span>{choice.label}</span>
            {key && !answered ? (
              <span
                aria-hidden="true"
                className="absolute top-1 right-1.5 hidden font-mono text-[0.625rem] text-muted [@media(pointer:fine)]:block"
              >
                {key}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
