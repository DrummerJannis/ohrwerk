import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlaybackHandle } from '@/audio/engine';
import { render, type Musical, type RenderOptions } from '@/audio/plan';
import { ensureEngine } from '@/ui/audio/use-audio';

export interface Player {
  /** Spielt Musik; bricht Laufendes ab. Gibt den Handle zurück (null ohne Audio). */
  play: (musical: Musical, options: RenderOptions) => PlaybackHandle | null;
  stop: () => void;
  playing: boolean;
}

/** Ein Abspieler pro Bildschirm: Es klingt immer nur eine Sache. */
export function usePlayer(): Player {
  const current = useRef<PlaybackHandle | null>(null);
  const [playing, setPlaying] = useState(false);

  const stop = useCallback(() => {
    current.current?.cancel();
    current.current = null;
    setPlaying(false);
  }, []);

  const play = useCallback((musical: Musical, options: RenderOptions) => {
    const engine = ensureEngine();
    if (!engine) return null;
    current.current?.cancel();
    const handle = engine.play(render(musical, options));
    current.current = handle;
    setPlaying(true);
    void handle.finished.then(() => {
      if (current.current === handle) {
        current.current = null;
        setPlaying(false);
      }
    });
    return handle;
  }, []);

  useEffect(() => () => current.current?.cancel(), []);

  return { play, stop, playing };
}
