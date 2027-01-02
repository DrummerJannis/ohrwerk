import { Check, X } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { KeyHint } from '@/ui/components';
import { cx } from '@/ui/cx';
import { TapTick } from '@/ui/feedback/TapTick';
import { keyMode, type PlateMode } from '@/ui/figures/chladni';
import { NodalFigure } from '@/ui/figures/NodalFigure';
import { fitEm, fitFont } from '@/ui/text-fit';
import { answerGridStyle, fittingColumns, type ColumnLimits } from './answer-grid';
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

/**
 * Wie weit ein Name kleiner werden darf, damit eine Spalte mehr passt (große Schrift auf dem
 * kleinen Handy): auf 85 %. Bei 150 % Schrift bleibt er so immer noch größer als bei 100 %.
 */
const MIN_SHRINK = 0.85;

/**
 * Bei großer Schrift auf schmalen Bildschirmen: höchstens so viele Spalten, dass das breiteste
 * Wort der Namen (auf `MIN_SHRINK` verkleinert) in einen Knopf passt. Gemessen wird am Raster,
 * die Wortbreite kommt aus der Schrifttabelle (`fitEm`). Ohne Messung (Tests) keine Grenze.
 */
function useColumnCap(needEm: number) {
  const grid = useRef<HTMLDivElement>(null);
  const [cap, setCap] = useState(Infinity);
  useLayoutEffect(() => {
    const element = grid.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const button = element.querySelector('button');
      if (!button) return;
      const style = getComputedStyle(button);
      const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      const need = needEm * parseFloat(style.fontSize) * MIN_SHRINK + padding;
      const gap = parseFloat(getComputedStyle(element).columnGap) || 0;
      const next = fittingColumns(element.clientWidth, gap, need);
      setCap((prev) => (prev === next ? prev : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [needEm]);
  return { grid, cap };
}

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
  const labels = choices.map((c) => c.label).join(' ');
  const { grid, cap } = useColumnCap(fitEm(labels, { weight: 'semibold' }));
  // Passt das breiteste Wort auch so nicht ganz, wird der Name etwas kleiner (höchstens auf
  // MIN_SHRINK, dafür sorgt die Spaltenzahl), statt mitten im Wort zu brechen.
  const labelFit = { '--label-fit': fitFont(labels, { weight: 'semibold' }) } as CSSProperties;
  const word = wide ? 0 : longestWord(choices);
  // Jede Antwort trägt ihre Klangfigur – dieselbe, in die sich nach der Antwort der Sand auf
  // der Platte legt. Bei sehr langen Wörtern bleibt der Platz dem Text.
  const figures = word < MEDIUM_WORD;
  return (
    <div
      ref={grid}
      role="group"
      aria-label={label}
      className="answer-grid"
      style={answerGridStyle(choices.length, columnLimits(choices, wide), cap)}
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
              // Figur und Name stehen nebeneinander, solange das längste Wort neben der Figur Platz
              // hat; sonst rutscht der Name darunter (große Schrift, schmales Handy), statt
              // mitten im Wort zu brechen.
              '@container relative isolate flex key-travel flex-wrap content-center items-center justify-center gap-x-2 gap-y-1 overflow-hidden rounded-control px-2 text-center font-semibold',
              // Mit Tastenkürzel oben rechts bleibt über und unter dem Text so viel frei, wie das
              // Kürzel hoch ist: Ein Name über zwei Zeilen (große Schrift) reicht nie darunter.
              // Einzeilig ändert das nichts, die Mindesthöhe ist größer.
              key && '[@media(pointer:fine)]:py-3.5',
              wide ? 'min-h-20 text-base' : 'min-h-14 text-sm sm:text-[0.9375rem]',
              isCorrect
                ? 'answer-pop bg-success-soft text-success shadow-[inset_0_0_0_1.5px_var(--success)]'
                : isWrong
                  ? 'answer-shake bg-danger-soft text-danger shadow-[inset_0_0_0_1.5px_var(--danger)]'
                  : answered
                    ? 'bg-[var(--fill)] text-muted'
                    : 'bg-[var(--fill)] text-fg shadow-[var(--key-lift)] hover:bg-[var(--fill-hover)] active:bg-[var(--fill-hover)] active:shadow-[var(--key-press)]',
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
            {/* Breite: so schmal wie das längste Wort, wächst bis zur ganzen Zeile. Nur wenn
                selbst ein Wort nicht in den Knopf passt, bricht es (min-w-0). */}
            <span
              className="w-min max-w-max min-w-0 grow text-[length:min(1em,var(--label-fit))] [overflow-wrap:break-word]"
              style={labelFit}
            >
              {choice.label}
            </span>
            {key && !answered ? <KeyHint label={key} /> : null}
            {/* Am iPhone tickt die richtige Antwort beim Antippen (D-182). */}
            {answered ? null : <TapTick />}
          </button>
        );
      })}
    </div>
  );
}
