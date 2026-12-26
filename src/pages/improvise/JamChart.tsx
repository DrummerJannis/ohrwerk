import type { ReactNode } from 'react';
import { t } from '@/content/i18n';
import { JAM_BEATS, type JamPlan } from '@/exercises/by-ear/jam';
import { tokenLabel } from '@/generators/progression';
import type { HarmonySystem } from '@/theory/harmony';
import { cx } from '@/ui/cx';
import type { NoteNames } from '@/ui/hooks/useNoteNames';
import { plainDigits } from './degree';
import { DegreeLabel } from './DegreeLabel';
import type { BandClock } from './use-band';

/** Takte je Zeile: vier wie auf einem Leadsheet, der Blues steht so in drei Zeilen. */
const PER_ROW = 4;
const BEATS = Array.from({ length: JAM_BEATS }, (_, i) => i);

/** Eine Zeile unter dem Takt, etwa bei Echo, wer gerade spielt (D-156). */
export interface BarCaption {
  icon: ReactNode;
  text: string;
  /** Für Screenreader, hinter der Beschreibung des Taktes. */
  label: string;
}

/**
 * Akkordblatt der Folge (D-155): Taktstriche statt Kästen, am Ende der Schlussstrich. Während die
 * Band spielt, zeigt Messing im klingenden Takt die Schläge, die anderen Takte treten zurück.
 */
export function JamChart({
  plan,
  clock,
  names,
  harmony,
  label = t('improvise.chart'),
  caption,
}: {
  plan: JamPlan;
  clock: BandClock | null;
  names: NoteNames;
  harmony: HarmonySystem;
  label?: string;
  caption?: (bar: number) => BarCaption;
}) {
  const last = plan.chords.length - 1;
  return (
    <ol
      aria-label={label}
      className="@container grid grid-cols-4 gap-y-3"
      data-jam-chart=""
      data-bars={plan.chords.length}
    >
      {plan.chords.map((chord, bar) => {
        const current = clock?.bar === bar;
        const lit = clock !== null && clock.bar === bar ? clock.beat : -1;
        const symbol = names.chord(chord.root, chord.type);
        const degree = tokenLabel(plan.key, chord.token, harmony);
        const below = caption?.(bar);
        const described = t('improvise.bar', {
          bar: bar + 1,
          chord: symbol,
          degree: plainDigits(degree),
        });
        return (
          <li
            key={bar}
            aria-current={current ? 'true' : undefined}
            aria-label={below ? `${described}, ${below.label}` : described}
            className={cx(
              // Schrift und Rand wachsen mit der Taktbreite, nicht nur mit der Schriftgröße: So
              // passt „Es7“ auch bei großer Schrift auf ein schmales Handy.
              'flex min-w-0 flex-col gap-1 border-l border-border-strong px-[clamp(0.25rem,2cqi,0.625rem)] pt-1',
              bar % PER_ROW === PER_ROW - 1 && 'border-r',
              bar === last && 'border-r-4 border-double',
            )}
            data-jam-bar={bar}
            data-current={current ? '' : undefined}
          >
            <span
              className={cx(
                'truncate text-[length:min(1.5rem,8cqi)] leading-tight font-semibold tracking-tight',
                clock !== null && !current && 'text-muted',
              )}
            >
              {symbol}
            </span>
            <span className="truncate text-sm text-muted">
              <DegreeLabel label={degree} />
            </span>
            <span aria-hidden="true" className="mt-1 grid grid-cols-4 gap-1">
              {BEATS.map((beat) => (
                <span
                  key={beat}
                  className={cx('h-1 rounded-full', beat <= lit ? 'bg-accent' : 'bg-border')}
                />
              ))}
            </span>
            {below ? (
              <span
                aria-hidden="true"
                className={cx(
                  // Wächst wie das Akkordsymbol mit der Taktbreite: So passt „Hören“ auch bei
                  // großer Schrift auf ein schmales Handy.
                  'mt-0.5 flex min-w-0 items-center gap-1 text-[length:min(0.875rem,4.5cqi)] [&_svg]:size-[1em] [&_svg]:shrink-0',
                  clock !== null && !current ? 'text-muted' : 'text-fg',
                )}
                data-jam-caption=""
              >
                {below.icon}
                <span className="truncate">{below.text}</span>
              </span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
