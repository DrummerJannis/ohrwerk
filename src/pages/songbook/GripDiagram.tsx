import { isBlackKey } from '@/theory/pitch';
import { cx } from '@/ui/cx';

/**
 * Griffbild fürs Handy (D-140): ein flacher Klaviaturausschnitt, auf dem die Töne des Griffs
 * gefüllt sind und einen Punkt tragen, nicht nur Farbe. Nur zum Anschauen; der Text darüber
 * nennt dieselben Töne, darum ist das Bild für Screenreader ausgeblendet.
 */
export function GripDiagram({
  low,
  high,
  notes,
}: {
  low: number;
  high: number;
  notes: readonly number[];
}) {
  const marked = new Set(notes);
  const whites: number[] = [];
  for (let midi = low; midi <= high; midi++) if (!isBlackKey(midi)) whites.push(midi);
  const keyWidth = 100 / whites.length;
  const blackWidth = keyWidth * 0.62;
  return (
    <div
      aria-hidden="true"
      className="rounded-card border border-border bg-surface-2 p-2"
      data-chord-diagram=""
    >
      <div className="relative flex h-16">
        {whites.map((midi) => (
          <span
            key={midi}
            data-marked={marked.has(midi) ? '' : undefined}
            className={cx(
              'relative flex flex-1 items-end justify-center rounded-b-md border border-[oklch(0.75_0.005_280)] pb-1.5',
              marked.has(midi) ? 'bg-success' : 'bg-[oklch(0.98_0.003_280)]',
            )}
          >
            {marked.has(midi) ? <span className="size-2 rounded-full bg-canvas" /> : null}
          </span>
        ))}
        {whites.map((midi, i) => {
          const black = midi + 1;
          if (black > high || !isBlackKey(black)) return null;
          return (
            <span
              key={black}
              data-marked={marked.has(black) ? '' : undefined}
              className={cx(
                'absolute top-0 z-10 flex h-[60%] items-end justify-center rounded-b-sm pb-1',
                marked.has(black) ? 'bg-success' : 'bg-[oklch(0.2_0.01_280)]',
              )}
              style={{
                left: `${String((i + 1) * keyWidth - blackWidth / 2)}%`,
                width: `${String(blackWidth)}%`,
              }}
            >
              {marked.has(black) ? <span className="size-1.5 rounded-full bg-canvas" /> : null}
            </span>
          );
        })}
      </div>
    </div>
  );
}
