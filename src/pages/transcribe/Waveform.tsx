import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { SKIP, spokenTime, type RecordingLoop } from '@/audio/recording/loop';
import { rebucket } from '@/audio/recording/peaks';
import { t } from '@/content/i18n';
import { cx } from '@/ui/cx';

/** Breite eines Balkens samt Lücke in px. */
const BAR = 3;
/** Bild auf/ab springt so weit. */
const PAGE_SKIP = 30;

/**
 * Wellenbild der Aufnahme (D-142): Antippen oder Ziehen springt an die Stelle, die Pfeiltasten
 * springen 5 Sekunden. Der gespielte Teil leuchtet in Messing; die Schleife liegt als heller
 * Streifen darüber. Die Stelle kommt als CSS-Variable `--p` vom Spieler, damit beim Abspielen
 * nichts neu gerendert werden muss. Ohne Wellenbild (zu lang, nicht lesbar) bleibt eine Leiste.
 */
export function Waveform({
  peaks,
  duration,
  loop,
  pending,
  second,
  now,
  bindProgress,
  onSeek,
  onPreview,
  disabled = false,
}: {
  peaks: readonly number[] | null;
  duration: number;
  loop: RecordingLoop | null;
  pending: number | null;
  second: number;
  now: () => number;
  bindProgress: (el: HTMLElement | null) => (() => void) | undefined;
  onSeek: (t: number) => void;
  onPreview: (t: number | null) => void;
  disabled?: boolean;
}) {
  const box = useRef<HTMLDivElement | null>(null);
  const track = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  const drag = useRef<{ id: number; moved: boolean } | null>(null);

  useEffect(() => {
    const el = track.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width ?? 0;
      setWidth(Math.round(w));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const setRef = useCallback(
    (el: HTMLDivElement | null) => {
      box.current = el;
      return bindProgress(el);
    },
    [bindProgress],
  );

  const bars = useMemo(() => {
    if (!peaks || peaks.length === 0 || width <= 0) return null;
    return rebucket(peaks, Math.max(16, Math.floor(width / BAR)));
  }, [peaks, width]);

  const path = useMemo(() => {
    if (!bars) return '';
    let d = '';
    for (let i = 0; i < bars.length; i++) {
      const h = Math.max(3, (bars[i] ?? 0) * 100);
      const y = (100 - h) / 2;
      d += `M${String(i * BAR)} ${y.toFixed(1)}h2v${h.toFixed(1)}h-2z`;
    }
    return d;
  }, [bars]);

  const timeAt = (event: PointerEvent<HTMLDivElement>): number => {
    const rect = (track.current ?? event.currentTarget).getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / Math.max(1, rect.width)));
    return x * duration;
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || duration <= 0 || event.button !== 0) return;
    drag.current = { id: event.pointerId, moved: false };
    // Maus und Stift ziehen sofort mit; am Finger erst, wenn er sich bewegt (sonst springt die
    // Stelle schon beim Scrollen der Seite).
    if (event.pointerType !== 'touch') {
      event.currentTarget.setPointerCapture(event.pointerId);
      onPreview(timeAt(event));
    }
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (current?.id !== event.pointerId) return;
    if (!current.moved && event.pointerType === 'touch') {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    current.moved = true;
    onPreview(timeAt(event));
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    onPreview(null);
    onSeek(timeAt(event));
  };
  const onPointerCancel = () => {
    drag.current = null;
    onPreview(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey) return;
    const at = now();
    let to: number | null = null;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') to = at - SKIP;
    else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') to = at + SKIP;
    else if (event.key === 'PageDown') to = at - PAGE_SKIP;
    else if (event.key === 'PageUp') to = at + PAGE_SKIP;
    else if (event.key === 'Home') to = 0;
    else if (event.key === 'End') to = duration;
    if (to === null) return;
    event.preventDefault();
    onSeek(to);
  };

  const pct = (value: number) => `${String(duration > 0 ? (value / duration) * 100 : 0)}%`;
  const total = Math.round(duration);

  return (
    <div
      ref={setRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={t('transcribe.position')}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={Math.min(second, total)}
      aria-valuetext={t('transcribe.time', {
        current: spokenTime(second),
        total: spokenTime(duration),
      })}
      aria-disabled={disabled || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onLostPointerCapture={onPointerCancel}
      onKeyDown={onKeyDown}
      data-waveform=""
      className={cx(
        'relative w-full touch-pan-y overflow-hidden rounded-control bg-surface-2 select-none',
        'shadow-[inset_0_0_0_1px_var(--border)] focus-visible:outline-offset-2',
        bars ? 'h-24 sm:h-28' : 'h-14',
        disabled ? 'opacity-60' : 'cursor-pointer',
      )}
    >
      <div ref={track} aria-hidden="true" className="absolute inset-x-2 inset-y-0">
        {loop ? (
          <div
            data-loop-band=""
            className="absolute inset-y-0 border-x-2 border-fg/60 bg-fg/[0.09]"
            style={{ left: pct(loop.start), width: pct(loop.end - loop.start) }}
          />
        ) : null}
        {pending !== null ? (
          <div
            className="absolute inset-y-0 border-l-2 border-dashed border-fg/60"
            style={{ left: pct(pending) }}
          />
        ) : null}
        {bars ? (
          <>
            <svg
              className="absolute inset-x-0 inset-y-3 h-[calc(100%-1.5rem)] w-full text-muted/55"
              viewBox={`0 0 ${String(bars.length * BAR)} 100`}
              preserveAspectRatio="none"
            >
              <path d={path} fill="currentColor" />
            </svg>
            <svg
              className="absolute inset-x-0 inset-y-3 h-[calc(100%-1.5rem)] w-full text-accent"
              style={{ clipPath: 'inset(0 calc(100% - var(--p, 0) * 100%) 0 0)' }}
              viewBox={`0 0 ${String(bars.length * BAR)} 100`}
              preserveAspectRatio="none"
            >
              <path d={path} fill="currentColor" />
            </svg>
          </>
        ) : (
          <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2">
            <div className="absolute inset-0 rounded-full bg-border" />
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-accent"
              style={{ width: 'calc(var(--p, 0) * 100%)' }}
            />
          </div>
        )}
        <div
          className="absolute inset-y-1 w-0.5 -translate-x-1/2 rounded-full bg-fg shadow-[0_0_0_1px_var(--surface-2)]"
          style={{ left: 'calc(var(--p, 0) * 100%)' }}
        />
      </div>
    </div>
  );
}
