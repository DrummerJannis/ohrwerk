import type { PointerEvent } from 'react';
import { t } from '@/content/i18n';
import type { TapInput } from '@/theory/timing';
import { Kbd } from '@/ui/components';
import { cx } from '@/ui/cx';
import { useMidiStore } from '@/ui/midi/midi-store';

export interface TapPadProps {
  hands: 1 | 2;
  /** Nimmt gerade Tipps an. */
  active: boolean;
  /** Zuletzt getippte Hand (lässt die Fläche kurz aufleuchten). */
  lastTap: { hand: number; n: number } | null;
  onTap: (eventMs: number, input: TapInput, hand: number) => void;
}

function inputOf(event: PointerEvent): TapInput {
  return event.pointerType === 'mouse' ? 'mouse' : 'touch';
}

/** Große Tipp-Fläche (eine oder zwei Hälften). Reagiert auf den ersten Kontakt, nicht aufs Loslassen. */
export function TapPad({ hands, active, lastTap, onTap }: TapPadProps) {
  const pads = hands === 2 ? [0, 1] : [0];
  const midiReady = useMidiStore((s) => s.status === 'ready');
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={cx('grid w-full gap-3', hands === 2 ? 'grid-cols-2' : 'grid-cols-1')}>
        {pads.map((hand) => (
          <button
            key={hand}
            type="button"
            disabled={!active}
            onPointerDown={(event) => {
              if (!active) return;
              event.preventDefault();
              onTap(event.timeStamp, inputOf(event), hand);
            }}
            className={cx(
              'relative flex h-40 touch-none items-center justify-center overflow-hidden rounded-card text-lg font-medium select-none sm:h-48',
              active
                ? 'bg-accent-soft text-fg shadow-[inset_0_0_0_2px_var(--accent)]'
                : 'bg-[var(--fill)] text-muted',
            )}
          >
            {active && lastTap?.hand === hand ? (
              <span
                key={lastTap.n}
                aria-hidden="true"
                className="ohrwerk-tap-flash pointer-events-none absolute inset-0 bg-accent"
              />
            ) : null}
            <span className="relative">
              {hands === 2
                ? hand === 0
                  ? t('session.tap.padLeft')
                  : t('session.tap.padRight')
                : t('session.tap.pad')}
            </span>
          </button>
        ))}
      </div>
      {midiReady ? (
        <p className="text-sm text-muted" data-tap-midi>
          {hands === 2 ? t('session.tap.midiTwo') : t('session.tap.midiOne')}
        </p>
      ) : null}
      <p className="hidden text-sm text-muted [@media(pointer:fine)]:block">
        {hands === 2 ? (
          <>
            {t('session.tap.keysTwo')} <Kbd>F</Kbd> <Kbd>J</Kbd>
          </>
        ) : (
          <>
            {t('session.tap.keysOne')} <Kbd>{t('session.spaceKey')}</Kbd>
          </>
        )}
      </p>
    </div>
  );
}
