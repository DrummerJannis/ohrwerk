import { Check, X } from 'lucide-react';
import { cx } from '@/ui/cx';
import { keyMode, type PlateMode } from '@/ui/figures/chladni';
import { NodalFigure } from '@/ui/figures/NodalFigure';
import { answerGridStyle, type ColumnLimits } from './answer-grid';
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
  /** Klangfigur je Antwort (sonst die feste Figur des Werts). */
  figures?: ReadonlyMap<string, PlateMode> | null;
}

/**
 * Längstes Wort der Beschriftungen: lange Wörter („Subdominantparallele“) brauchen breitere
 * Knöpfe. Getrennt wird nur an normalen Leerzeichen – geschützte Leerzeichen halten
 * Tonfolgen wie „F – As – C“ zusammen.
 */
function longestWord(choices: readonly Choice[]): number {
  return Math.max(0, ...choices.flatMap((c) => c.label.split(/[ \t\n]+/).map((w) => w.length)));
}

/** Längste ganze Beschriftung: bestimmt, wie viele Knöpfe auf breiten Schirmen nebeneinander passen. */
function longestLabel(choices: readonly Choice[]): number {
  return Math.max(0, ...choices.map((c) => c.label.length));
}

/**
 * Höchstzahl an Spalten je Breite. Auf dem Handy entscheidet das längste Wort (Umbruch zwischen
 * Wörtern ist dort in Ordnung), auf breiten Schirmen die ganze Beschriftung – so bleibt
 * „große Sekunde“ auf dem Mac in einer Zeile.
 */
function columnLimits(choices: readonly Choice[], wide: boolean): ColumnLimits {
  if (wide) return [2, 2, 2, 2];
  const word = longestWord(choices);
  const label = longestLabel(choices);
  const base = word >= MEDIUM_WORD ? 2 : label <= 3 ? 4 : 3;
  if (word >= LONG_WORD) return [base, 3, 3, 3];
  if (label <= 3) return [base, 7, 7, 7];
  if (label <= 8) return [base, 4, 5, 6];
  if (label <= 14) return [base, 3, 4, 4];
  return [base, 2, 3, 3];
}

/**
 * Ab diesen Wortlängen wird das Raster gröber, damit Wörter nicht mitten im Wort umbrechen –
 * auch nicht, wenn nach der Antwort das Häkchen im Knopf Platz braucht.
 */
const MEDIUM_WORD = 9;
const LONG_WORD = 12;

/** Antwortraster: Knöpfe mit Tastenkürzeln (1–0, Q–P), Reihen gleich voll. */
export function ChoiceAnswer({
  label,
  choices,
  onChoose,
  marks = null,
  debugCorrect = null,
  wide = false,
  figures: figureMap = null,
}: ChoiceAnswerProps) {
  const answered = marks !== null;
  const word = wide ? 0 : longestWord(choices);
  // Jede Antwort trägt ihre Klangfigur – dieselbe, in die sich nach der Antwort der Sand auf
  // der Platte legt. Bei sehr langen Wörtern bleibt der Platz dem Text.
  const figures = word < MEDIUM_WORD;
  return (
    <div
      role="group"
      aria-label={label}
      className="answer-grid"
      style={answerGridStyle(choices.length, columnLimits(choices, wide))}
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
              // Tasten mit Anschlag: Vor der Antwort stehen sie leicht über der Platte und sinken
              // beim Drücken ein. Danach liegen sie flach; die richtige federt einmal auf, die
              // falsch gewählte schüttelt kurz den Kopf.
              'relative isolate flex key-travel items-center justify-center gap-2 overflow-hidden rounded-control px-2 text-center font-semibold [overflow-wrap:anywhere]',
              wide ? 'min-h-20 text-base' : 'min-h-14 text-sm sm:text-[0.9375rem]',
              isCorrect
                ? 'answer-pop bg-success-soft text-success shadow-[inset_0_0_0_1.5px_var(--success)]'
                : isWrong
                  ? 'answer-shake bg-danger-soft text-danger shadow-[inset_0_0_0_1.5px_var(--danger)]'
                  : answered
                    ? 'bg-surface text-muted shadow-[inset_0_0_0_1px_var(--border)]'
                    : 'bg-surface text-fg shadow-[inset_0_0_0_1px_var(--border),var(--key-lift)] hover:bg-surface-2 hover:shadow-[inset_0_0_0_1px_var(--border-strong),var(--key-lift)] active:bg-surface-3 active:shadow-[inset_0_0_0_1px_var(--border-strong),var(--key-press)]',
            )}
          >
            {isCorrect ? (
              /* Dieselbe Figur, in die sich gerade der Sand auf der Platte legt, zeichnet sich
                 auf dem richtigen Knopf: So gehören Klang und Antwort sichtbar zusammen. */
              <NodalFigure
                mode={figureMap?.get(choice.value) ?? keyMode(choice.value)}
                trace
                traceWidth={1.5}
                className="pointer-events-none absolute top-1/2 left-1/2 -z-10 size-28 -translate-x-1/2 -translate-y-1/2 [mask-image:radial-gradient(closest-side,rgb(0_0_0/0.3)_30%,black_72%)] text-success/25"
              />
            ) : null}
            {isCorrect ? <Check aria-hidden="true" className="size-4 shrink-0" /> : null}
            {isWrong ? <X aria-hidden="true" className="size-4 shrink-0" /> : null}
            {figures && !isCorrect && !isWrong ? (
              <NodalFigure
                mode={figureMap?.get(choice.value) ?? keyMode(choice.value)}
                className={cx(
                  'shrink-0',
                  wide ? 'size-6' : 'size-5',
                  answered ? 'text-muted/50' : 'text-sand/70',
                )}
              />
            ) : null}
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
