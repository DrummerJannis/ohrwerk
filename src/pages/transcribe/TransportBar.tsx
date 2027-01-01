import { Pause, Play, Repeat, RotateCcw, RotateCw, SkipForward } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatClock, SKIP } from '@/audio/recording/loop';
import { t } from '@/content/i18n';
import { IconButton, VisuallyHidden } from '@/ui/components';
import { cx } from '@/ui/cx';
import type { RecordingPlayer } from './use-recording-player';

/** Kreispfeil mit der Zahl der Sekunden, wie in Hörbuch-Apps. */
function SkipIcon({ forward }: { forward: boolean }) {
  const Icon = forward ? RotateCw : RotateCcw;
  return (
    <span className="relative flex items-center justify-center">
      <Icon className="size-6!" strokeWidth={1.75} />
      <span className="absolute pt-px text-[0.5625rem] leading-none font-bold tabular-nums">
        {SKIP}
      </span>
    </span>
  );
}

/*
 * Schmale Leiste: Ist die Leiste in `rem` gemessen schmaler als 19,5rem (kleines Handy mit großer
 * Schrift), rückt die Zeit in eine eigene Zeile über die Knöpfe. Weil `rem` mit der
 * Schriftgröße wächst, greift das genau dann, wenn der Platz nicht mehr reicht.
 */

/** „Jetzt du“ in der Lücke zum Nachspielen, mit den Sekunden, die noch bleiben. */
function GapStatus({ until }: { until: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);
  const left = Math.max(1, Math.ceil((until - now) / 1000));
  return (
    <span
      className="flex min-w-0 flex-col leading-tight @max-[19.5rem]:flex-row @max-[19.5rem]:gap-1.5"
      data-your-turn=""
    >
      <span className="truncate font-semibold text-accent">{t('transcribe.loop.yourTurn')}</span>
      <span aria-hidden="true" className="hidden text-muted @max-[19.5rem]:inline">
        ·
      </span>
      <span className="truncate text-muted tabular-nums">
        {t('transcribe.loop.yourTurnLeft', { seconds: left })}
      </span>
    </span>
  );
}

/**
 * Bedienleiste am unteren Rand (D-142): immer erreichbar, auch wenn man unten auf der Klaviatur
 * mitspielt. Die feine Linie oben läuft mit der Musik.
 */
export function TransportBar({
  player,
  bindProgress,
  looping,
  canLoop,
  onToggleLoop,
}: {
  player: RecordingPlayer;
  /** Eigens übergeben: Was an `ref` geht, darf beim Rendern nicht gelesen werden. */
  bindProgress: RecordingPlayer['bindProgress'];
  looping: boolean;
  canLoop: boolean;
  onToggleLoop: () => void;
}) {
  const ready = player.status === 'ready';
  return (
    <div
      data-transport=""
      className="fixed inset-x-0 bottom-0 z-30 border-t-[0.5px] border-[var(--glass-edge)] bg-[var(--glass)] pb-[env(safe-area-inset-bottom)] shadow-[var(--glass-shadow)] backdrop-blur-2xl backdrop-saturate-150"
    >
      <div ref={bindProgress} aria-hidden="true" className="h-0.5 bg-border/60">
        <div className="h-full bg-accent" style={{ width: 'calc(var(--p, 0) * 100%)' }} />
      </div>
      <div className="pl-safe pr-safe @container">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-1.5 gap-y-0.5 px-3 py-2 sm:gap-x-3 sm:px-6 lg:px-10">
          <IconButton
            label={t('transcribe.back', { seconds: SKIP })}
            icon={<SkipIcon forward={false} />}
            disabled={!ready}
            onClick={() => player.skip(-SKIP)}
          />
          <IconButton
            label={player.active ? t('transcribe.pause') : t('transcribe.play')}
            icon={player.active ? <Pause /> : <Play className="translate-x-0.5" />}
            variant="primary"
            size="lg"
            disabled={!ready}
            onClick={() => player.toggle()}
            data-play=""
          />
          <IconButton
            label={t('transcribe.forward', { seconds: SKIP })}
            icon={<SkipIcon forward />}
            disabled={!ready}
            onClick={() => player.skip(SKIP)}
          />
          <div className="ml-1 min-w-0 flex-1 text-sm @max-[19.5rem]:order-first @max-[19.5rem]:ml-0 @max-[19.5rem]:basis-full">
            {player.gap ? (
              <GapStatus until={player.gap.until} />
            ) : (
              <span
                className="flex flex-col leading-tight tabular-nums @max-[19.5rem]:flex-row @max-[19.5rem]:gap-1"
                data-clock=""
              >
                <span aria-hidden="true" className="font-semibold text-fg">
                  {formatClock(player.second)}
                </span>
                <span aria-hidden="true" className="hidden text-muted @max-[19.5rem]:inline">
                  /
                </span>
                <span aria-hidden="true" className="text-muted">
                  {formatClock(player.duration)}
                </span>
                <VisuallyHidden>
                  {t('transcribe.time', {
                    current: formatClock(player.second),
                    total: formatClock(player.duration),
                  })}
                </VisuallyHidden>
              </span>
            )}
          </div>
          {player.gap ? (
            <IconButton
              label={t('transcribe.loop.yourTurnSkip')}
              icon={<SkipForward />}
              variant="secondary"
              onClick={() => player.endGap()}
              className="@max-[19.5rem]:ml-auto"
            />
          ) : (
            <button
              type="button"
              aria-pressed={looping}
              aria-label={t('transcribe.loop.repeat')}
              title={t('transcribe.loop.repeat')}
              disabled={!canLoop}
              onClick={onToggleLoop}
              data-loop-toggle=""
              className={cx(
                'inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45 @max-[19.5rem]:ml-auto',
                looping && canLoop
                  ? 'bg-accent-soft text-accent shadow-[inset_0_0_0_1.5px_var(--accent)]'
                  : 'text-muted hover:bg-surface-2 hover:text-fg',
              )}
            >
              <Repeat aria-hidden="true" className="size-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
