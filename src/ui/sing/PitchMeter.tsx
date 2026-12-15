import { centsOff, nearestPitch } from '@/audio/pitch/analysis';
import { t } from '@/content/i18n';
import { cx } from '@/ui/cx';
import { useNoteNames } from '@/ui/hooks/useNoteNames';

export interface PitchMeterProps {
  /** Aktuelle Tonhöhe (MIDI mit Nachkommastellen); null = gerade kein Ton. */
  midi: number | null;
  /** Pegel 0–1 (RMS). */
  level: number;
  /** Zielton: Zeiger zeigt die Abweichung zum Ziel statt zum nächsten Ton. */
  target?: number | null;
  /** Toleranz in Cent (grüner Bereich). */
  tolerance?: number;
  /** Oktave egal (nur bei Ziel). */
  octave?: boolean;
}

const SCALE = 100;

/** Live-Anzeige: Tonname, Abweichung in Cent mit Zeiger und Pegel. */
export function PitchMeter({
  midi,
  level,
  target = null,
  tolerance = 50,
  octave = false,
}: PitchMeterProps) {
  const names = useNoteNames();
  const nearest = midi === null ? null : nearestPitch(midi);
  const cents =
    midi === null ? null : target !== null ? centsOff(midi, target, octave) : (nearest?.cents ?? 0);
  const clamped = cents === null ? 0 : Math.max(-SCALE, Math.min(SCALE, cents));
  const inside = cents !== null && Math.abs(cents) <= tolerance;
  const direction = cents === null ? null : inside ? 'ok' : cents < 0 ? 'low' : 'high';
  const band = (Math.min(tolerance, SCALE) / SCALE) * 50;
  // Pegel in dB auf 0–100 % (−60 dB … 0 dB).
  const db = level > 0 ? 20 * Math.log10(level) : -60;
  const levelPercent = Math.max(0, Math.min(100, ((db + 60) / 60) * 100));

  return (
    <div className="flex flex-col items-center gap-3" data-pitch-meter>
      <div className="flex items-baseline gap-3" aria-live="off">
        <span
          className={cx(
            'min-w-[4ch] text-center text-4xl font-semibold tabular-nums',
            midi === null ? 'text-muted' : inside ? 'text-success' : 'text-fg',
          )}
          data-sung={nearest?.midi ?? ''}
        >
          {nearest ? names.midi(nearest.midi) : '–'}
        </span>
        <span className="min-w-[7ch] text-sm text-muted tabular-nums">
          {cents === null
            ? t('sing.silent')
            : t('sing.cents', {
                value: `${cents > 0 ? '+' : cents < 0 ? '−' : '±'}${Math.abs(Math.round(cents))}`,
              })}
        </span>
      </div>
      <div className="relative h-8 w-full max-w-sm" aria-hidden="true">
        <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
        <div
          className="absolute top-1 bottom-1 rounded-full bg-success-soft"
          style={{ left: `${50 - band}%`, right: `${50 - band}%` }}
        />
        <div className="absolute top-0 bottom-0 left-1/2 w-px bg-muted" />
        {cents === null ? null : (
          <div
            className={cx(
              'absolute top-0 bottom-0 w-1 -translate-x-1/2 rounded-full transition-[left] duration-75',
              inside ? 'bg-success' : 'bg-warning',
            )}
            style={{ left: `${50 + (clamped / SCALE) * 50}%` }}
          />
        )}
      </div>
      <p className="min-h-5 text-sm text-muted">
        {target !== null
          ? direction === null
            ? t('sing.targetIs', { note: names.midi(target) })
            : t(`sing.direction.${direction}`)
          : ' '}
      </p>
      <div
        className="h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-surface-2"
        aria-hidden="true"
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${levelPercent}%` }} />
      </div>
    </div>
  );
}
