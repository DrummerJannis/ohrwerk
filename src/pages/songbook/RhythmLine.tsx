/**
 * Rhythmus im Lied (D-147): eine Zeile als Rhythmusbild. Vor dem Klopfen stehen die Töne in
 * gleichen Abständen (wie viele, nicht wie lang); danach rückt jeder Ton an seinen Platz im Takt,
 * seine Länge als Balken, mit Taktstrichen, Zählzeiten und deinen Tipps als feinen Marken darüber.
 */

import { t } from '@/content/i18n';
import type { NoteMark, RhythmSpan } from '@/exercises/by-ear/song-rhythm';
import { cx } from '@/ui/cx';

const EPS = 1e-6;

function dotClass(mark: NoteMark | null, lit: boolean, tapping: boolean): string {
  switch (mark) {
    case 'hit':
      return 'bg-success';
    case 'early':
    case 'late':
      return 'bg-danger';
    case 'missed':
      return 'bg-canvas shadow-[inset_0_0_0_2px_var(--color-danger)]';
    case null:
      // Beim Klopfen treten die schon getippten Töne deutlich hervor.
      return lit ? 'bg-fg' : tapping ? 'bg-border-strong' : 'bg-muted';
  }
}

export function RhythmLine({
  notes,
  span,
  timed,
  marks = null,
  taps = [],
  lit = 0,
  tapping = false,
  sounding = null,
  srText,
}: {
  /** Einsatz und Ende jedes Tons (Schläge ab dem Einzähler). */
  notes: readonly { start: number; end: number }[];
  span: RhythmSpan;
  /** An ihrem Platz im Takt statt in gleichen Abständen. */
  timed: boolean;
  /** Wie jeder Ton geklopft wurde (nach dem Klopfen). */
  marks?: readonly NoteMark[] | null;
  /** Deine Tipps in Schlägen ab dem Einzähler. */
  taps?: readonly number[];
  /** So viele Töne sind beim Klopfen schon getippt (sie leuchten). */
  lit?: number;
  /** Gerade wird geklopft. */
  tapping?: boolean;
  /** Der Ton (ab 0), der gerade klingt. */
  sounding?: number | null;
  /** Text für Bildschirmleser (das Bild selbst ist verborgen). */
  srText: string;
}) {
  const from = Math.min(span.from, ...taps);
  const to = Math.max(span.to, ...taps);
  const width = Math.max(EPS, to - from);
  const at = (beat: number) => ((beat - from) / width) * 100;
  const even = (i: number) => ((i + 0.5) / Math.max(1, notes.length)) * 100;
  const x = (i: number) => (timed ? at(notes[i]?.start ?? from) : even(i));
  const grid: { beat: number; bar: boolean }[] = [];
  if (timed) {
    const first = Math.ceil(from / span.pulse - EPS) * span.pulse;
    for (let beat = first; beat <= to + EPS; beat += span.pulse) {
      const bar = Math.abs(beat / span.bar - Math.round(beat / span.bar)) < EPS;
      grid.push({ beat, bar });
    }
  }
  const wrong = marks ? notes.map((_, i) => marks[i] !== undefined && marks[i] !== 'hit') : [];
  return (
    <div className="flex flex-col gap-1" data-song-rhythm-line={timed ? 'timed' : 'even'}>
      <p className="sr-only">{srText}</p>
      <div aria-hidden="true" className="px-3">
        <div className="relative h-16 short:h-12">
          {timed ? null : <span className="absolute inset-x-0 top-1/2 h-px bg-border" />}
          {/* Taktstriche über die ganze Höhe, Zählzeiten als Lineal am unteren Rand. */}
          {grid.map(({ beat, bar }) => (
            <span
              key={beat}
              className={cx(
                'absolute w-px -translate-x-1/2',
                bar ? 'inset-y-1 bg-border-strong' : 'bottom-1 h-1.5 bg-border-strong',
              )}
              style={{ left: `${String(at(beat))}%` }}
            />
          ))}
          {/* Jeder Ton als Kapsel bis zu seinem Ende, mit Luft vor dem nächsten Punkt: Lange Töne
              sind lange Kapseln, kurze bleiben Punkte. */}
          {timed
            ? notes.map((note, i) => (
                <span
                  key={`len-${String(i)}`}
                  className="absolute top-1/2 h-2.5 -translate-y-1/2 rounded-full bg-border-strong/50"
                  style={{
                    left: `${String(at(note.start))}%`,
                    width: `max(0px, calc(${String(Math.max(0, at(note.end) - at(note.start)))}% - 10px))`,
                  }}
                />
              ))
            : null}
          {timed
            ? taps.map((tap, i) => (
                <span
                  key={`tap-${String(i)}`}
                  className="absolute top-[8%] h-[26%] w-0.5 -translate-x-1/2 rounded-full bg-fg"
                  style={{ left: `${String(at(tap))}%` }}
                  data-song-rhythm-tap-mark=""
                />
              ))
            : null}
          {notes.map((_, i) => {
            const mark = marks?.[i] ?? null;
            const now = sounding === i;
            return (
              <span
                key={i}
                className={cx(
                  // Die Töne rücken einmal an ihren Platz, der klingende folgt sofort.
                  'absolute top-1/2 size-3 -translate-1/2 rounded-full [transition:left_500ms_ease-out,scale_150ms,background-color_150ms]',
                  dotClass(mark, i < lit || now, tapping),
                  now && 'scale-150',
                )}
                style={{ left: `${String(x(i))}%` }}
                data-song-rhythm-note={mark ?? ''}
              />
            );
          })}
        </div>
        {marks ? (
          // Daneben liegende Töne tragen ihre Nummer: Das Bild ist so auch ohne Farben lesbar.
          <div className="relative h-4 text-xs leading-4 font-semibold text-danger tabular-nums">
            {notes.map((_, i) =>
              wrong[i] ? (
                <span
                  key={i}
                  className="absolute -translate-x-1/2"
                  style={{ left: `${String(x(i))}%` }}
                >
                  {i + 1}
                </span>
              ) : null,
            )}
          </div>
        ) : null}
      </div>
      {timed && taps.length > 0 ? (
        <p
          aria-hidden="true"
          className="flex items-center gap-2 px-3 text-xs text-muted short:hidden"
        >
          <span className="inline-block h-3 w-0.5 rounded-full bg-fg" />
          {t('songbook.rhythm.legendTaps')}
        </p>
      ) : null}
    </div>
  );
}
