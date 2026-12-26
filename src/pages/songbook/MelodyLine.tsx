/**
 * Eine Stelle aus einem Lied als Punkte, Zeile für Zeile wie im Lied („Stufen im Lied“, D-145;
 * „Grundton im Lied“, D-146). Auf einer Linie verrät die Höhe nichts; als Melodie entfaltet sich
 * die Stelle, mit einem Text unter jedem Ton. Der Ton, der gerade klingt, wächst im Takt mit.
 */

import { cx } from '@/ui/cx';
import { lineRows } from './song-round';

/** Abstand der Punkte zum oberen und unteren Rand einer Zeile (Prozent ihrer Höhe). */
const LINE_PAD = 14;

/** Ungefähre Breite eines Zeichens der Beschriftung, in em (Ziffern und Kleinbuchstaben). */
const LABEL_CHAR_EM = 0.54;

/** Aussehen eines Punktes: schlicht, betont, gefragt, richtig oder falsch. */
export type MelodyDot = 'plain' | 'strong' | 'ask' | 'right' | 'wrong';

export interface MelodyLabel {
  text: string;
  tone: 'muted' | 'strong' | 'right' | 'wrong';
  /** Wert für das Prüfattribut `data-…-label`. */
  mark?: string;
}

const DOT_CLASSES: Record<MelodyDot, string> = {
  plain: 'size-3 bg-muted',
  strong: 'size-3 bg-fg',
  ask: 'size-4 bg-fg shadow-[0_0_0_3px_var(--color-canvas),0_0_0_5px_var(--color-fg)]',
  right: 'size-4 bg-success',
  wrong: 'size-4 bg-danger',
};

const LABEL_CLASSES: Record<MelodyLabel['tone'], string> = {
  muted: 'text-muted',
  strong: 'font-semibold',
  right: 'font-semibold text-success',
  wrong: 'font-semibold text-danger',
};

export function MelodyLine({
  pitches,
  lines,
  contour,
  shown = () => true,
  dot,
  label,
  sounding,
  testId,
  srText = null,
}: {
  /** Töne der Stelle (MIDI). */
  pitches: readonly number[];
  /** Töne je Zeile. */
  lines: readonly number[];
  /** Als Melodie (Höhe der Töne) statt auf einer Linie. */
  contour: boolean;
  /** Welche Töne zu sehen sind (Zeilen ohne sichtbaren Ton entfallen). */
  shown?: (note: number) => boolean;
  dot: (note: number) => MelodyDot;
  label: (note: number) => MelodyLabel | null;
  /** Der Ton (ab 0), der gerade klingt. */
  sounding: number | null;
  /** Prüfattribute: `data-{testId}-line`, `-note` und `-label`. */
  testId: string;
  /** Text für Bildschirmleser (die Punkte selbst sind verborgen). */
  srText?: string | null;
}) {
  const low = Math.min(...pitches);
  const high = Math.max(...pitches);
  const columns = Math.max(...lines);
  const level = (pitch: number) => (high === low ? 0.5 : (pitch - low) / (high - low));
  const y = (note: number) =>
    contour ? LINE_PAD + (1 - level(pitches[note] ?? low)) * (100 - 2 * LINE_PAD) : 50;
  const rows = lineRows(lines).filter((row) => row.some(shown));
  const grid = { gridTemplateColumns: `repeat(${String(columns)}, minmax(0, 1fr))` };
  // Längster Text unter einem Punkt („gr2“, „Sol“): Sind die Spalten dafür zu schmal (viele Töne,
  // kleines Handy, große Schrift), wird die Schrift so weit kleiner, dass Nachbarn nicht
  // ineinanderlaufen. Gemessen an der Breite der Zeile (Container), mit etwas Luft; `text-xs`
  // bleibt als Rückfall für Browser ohne Container-Einheiten.
  const longest = Math.max(1, ...pitches.map((_, note) => label(note)?.text.length ?? 0));
  const labelFont = `min(0.75rem, ${(92 / (LABEL_CHAR_EM * longest * columns)).toFixed(2)}cqi)`;
  return (
    <div
      className="@container flex flex-col gap-1"
      {...{ [`data-${testId}-line`]: contour ? 'melody' : 'flat' }}
    >
      {srText ? <p className="sr-only">{srText}</p> : null}
      {rows.map((row, r) => {
        const visible = row.filter(shown);
        return (
          <div key={r} aria-hidden="true">
            <div className="relative h-14 short:h-10 [@media(min-height:800px)]:h-16">
              <svg
                className={cx(
                  'pointer-events-none absolute inset-0 size-full',
                  contour ? 'text-border-strong' : 'text-border',
                )}
                viewBox={`0 0 ${String(columns)} 100`}
                preserveAspectRatio="none"
              >
                <polyline
                  key={contour ? 'melody' : 'flat'}
                  className={contour ? 'ohrwerk-enter' : undefined}
                  points={visible
                    .map((note, i) => `${String(i + 0.5)},${String(y(note))}`)
                    .join(' ')}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <div className="relative grid h-full" style={grid}>
                {row.map((note) => {
                  if (!shown(note)) return <span key={note} />;
                  const look = dot(note);
                  const now = sounding === note;
                  return (
                    <span
                      key={note}
                      className="relative"
                      {...{ [`data-${testId}-note`]: String(note) }}
                    >
                      <span
                        className={cx(
                          // Die Höhe entfaltet sich langsam, der klingende Ton folgt sofort.
                          'absolute left-1/2 -translate-1/2 rounded-full [transition:top_500ms_ease-out,scale_150ms,background-color_150ms]',
                          now && look === 'plain' ? 'size-3 bg-fg' : DOT_CLASSES[look],
                          now && 'scale-150',
                        )}
                        style={{ top: `${String(y(note))}%` }}
                      />
                    </span>
                  );
                })}
              </div>
            </div>
            <div
              className="grid h-5 text-center text-xs leading-5 tabular-nums short:h-4 short:leading-4"
              style={{ ...grid, fontSize: labelFont }}
            >
              {row.map((note) => {
                const text = label(note);
                if (!text) return <span key={note} />;
                return (
                  <span
                    key={note}
                    className={cx('overflow-visible whitespace-nowrap', LABEL_CLASSES[text.tone])}
                    {...{ [`data-${testId}-label`]: text.mark }}
                  >
                    {text.text}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
