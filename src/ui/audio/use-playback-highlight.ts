import { useEffect, useState } from 'react';
import type { AudioEngine, PlaybackHandle } from '@/audio/engine';

export interface PlaybackHighlight {
  /** Gerade klingende Tonhöhen (gerundet auf Halbtöne). */
  pitches: ReadonlySet<number>;
  /** Tags der gerade klingenden Töne (z. B. „c2“ = dritter Akkord). */
  tags: ReadonlySet<string>;
}

const EMPTY: PlaybackHighlight = { pitches: new Set(), tags: new Set() };

function sameSet<T>(a: ReadonlySet<T>, b: ReadonlySet<T>): boolean {
  if (a.size !== b.size) return false;
  for (const x of a) if (!b.has(x)) return false;
  return true;
}

/** Verfolgt, was ein Abspielvorgang gerade spielt – synchron zur Audio-Uhr (inkl. Ausgabelatenz). */
export function usePlaybackHighlight(
  engine: AudioEngine | null,
  handle: PlaybackHandle | null,
): PlaybackHighlight {
  const [state, setState] = useState<{ handle: PlaybackHandle | null; value: PlaybackHighlight }>({
    handle: null,
    value: EMPTY,
  });

  useEffect(() => {
    if (!engine || !handle) return;
    let frame = 0;
    let cancelled = false;
    const latency = engine.latency();
    const delay = (latency.output || latency.base) + latency.processing;
    void handle.finished.then((reason) => {
      if (reason === 'cancelled') cancelled = true;
    });

    const tick = () => {
      const now = engine.now() - delay;
      const pitches = new Set<number>();
      const tags = new Set<string>();
      for (const n of handle.notes) {
        if (now >= n.time && now < n.time + n.dur) {
          pitches.add(Math.round(n.pitch));
          if (n.tag !== undefined) tags.add(n.tag);
        }
      }
      const running = !cancelled && now < handle.endTime + 0.1;
      const value = running ? { pitches, tags } : EMPTY;
      setState((prev) =>
        prev.handle === handle &&
        sameSet(prev.value.pitches, value.pitches) &&
        sameSet(prev.value.tags, value.tags)
          ? prev
          : { handle, value },
      );
      if (running) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [engine, handle]);

  return handle !== null && state.handle === handle ? state.value : EMPTY;
}
