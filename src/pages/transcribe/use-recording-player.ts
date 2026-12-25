import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  clampRate,
  clampTime,
  gapMs,
  playFrom,
  SKIP,
  type LoopGap,
  type RecordingLoop,
} from '@/audio/recording/loop';

/**
 * Heraushören (D-142): spielt eine eigene Aufnahme über ein Audio-Element des Browsers. Der
 * Browser verlangsamt dabei ohne Tonhöhenänderung (`preservesPitch`), und das Element läuft am
 * iPhone auch bei gesperrtem Bildschirm weiter. Die Schleife prüft jedes Bild (und zur Sicherheit
 * bei `timeupdate`, das auch im Hintergrund kommt).
 */

export type PlayerStatus = 'loading' | 'ready' | 'error';

export interface PlayerSettings {
  loop: RecordingLoop | null;
  looping: boolean;
  gap: LoopGap;
  rate: number;
}

export interface RecordingPlayer {
  status: PlayerStatus;
  duration: number;
  /** Musik läuft. */
  playing: boolean;
  /** Lücke zum Nachspielen läuft: bis wann (Date.now) und wie lang in ms. */
  gap: { until: number; ms: number } | null;
  /** Spielt oder wartet in der Lücke: Der Knopf zeigt dann „Pause“. */
  active: boolean;
  /** Stelle in ganzen Sekunden für die Anzeige (ändert sich höchstens einmal je Sekunde). */
  second: number;
  /** Genaue Stelle jetzt. */
  now: () => number;
  /** Abspielen; mit `at` von genau dieser Stelle (z. B. Anfang eines Abschnitts). */
  play: (at?: number) => void;
  pause: () => void;
  toggle: () => void;
  /** Springen; wartet die Musik in der Lücke, geht es an der neuen Stelle gleich weiter. */
  seek: (t: number) => void;
  skip: (delta: number) => void;
  /** Beim Ziehen über die Wellenform: nur anzeigen, noch nicht springen. */
  preview: (t: number | null) => void;
  /** Lücke vorzeitig beenden und weiterspielen (z. B. wenn die Schleife ausgeschaltet wird). */
  endGap: () => void;
  /** Für `ref`: Elemente, deren CSS-Variable `--p` (0–1) mit der Musik läuft. */
  bindProgress: (el: HTMLElement | null) => (() => void) | undefined;
}

type PitchAudio = HTMLAudioElement & {
  preservesPitch?: boolean;
  webkitPreservesPitch?: boolean;
  mozPreservesPitch?: boolean;
};

function keepPitch(audio: PitchAudio): void {
  audio.preservesPitch = true;
  audio.webkitPreservesPitch = true;
  audio.mozPreservesPitch = true;
}

function createAudio(): PitchAudio {
  const element = new Audio() as PitchAudio;
  element.preload = 'auto';
  keepPitch(element);
  return element;
}

function start(audio: HTMLAudioElement): void {
  void audio.play().catch(() => undefined);
}

export function useRecordingPlayer({
  blob,
  knownDuration,
  initialPosition,
  settings,
  title,
  onPause,
}: {
  blob: Blob | null;
  /** Länge aus der Datenbank, falls der Browser sie nicht meldet (manche WebM-Dateien). */
  knownDuration: number;
  initialPosition: number;
  settings: PlayerSettings;
  title: string;
  /** Nach dem Anhalten mit der Stelle (zum Merken). */
  onPause?: (position: number) => void;
}): RecordingPlayer {
  // Das Element lebt in einer Ref: Es wird ständig verändert, gehört also nicht in den Zustand.
  const audioRef = useRef<PitchAudio | null>(null);
  const element = useCallback((): PitchAudio => {
    audioRef.current ??= createAudio();
    return audioRef.current;
  }, []);

  const [status, setStatus] = useState<PlayerStatus>('loading');
  const [duration, setDuration] = useState(knownDuration);
  const [playing, setPlaying] = useState(false);
  const [gap, setGap] = useState<{ until: number; ms: number } | null>(null);
  const [second, setSecond] = useState(Math.floor(initialPosition));

  const settingsRef = useRef(settings);
  const durationRef = useRef(knownDuration);
  const onPauseRef = useRef(onPause);
  const startAt = useRef(initialPosition);
  const active = playing || gap !== null;
  const activeRef = useRef(active);
  useLayoutEffect(() => {
    settingsRef.current = settings;
    durationRef.current = duration;
    onPauseRef.current = onPause;
    activeRef.current = active;
  });
  const gapTimer = useRef<number | null>(null);
  const frame = useRef(0);
  const previewAt = useRef<number | null>(null);
  const bars = useRef(new Set<HTMLElement>());
  const secondRef = useRef(Math.floor(initialPosition));

  const paint = useCallback((t: number) => {
    const d = durationRef.current;
    const fraction = d > 0 ? Math.min(1, Math.max(0, t / d)) : 0;
    for (const el of bars.current) el.style.setProperty('--p', fraction.toFixed(5));
    const s = Math.floor(t + 1e-6);
    if (s !== secondRef.current) {
      secondRef.current = s;
      setSecond(s);
    }
  }, []);

  const bindProgress = useCallback(
    (el: HTMLElement | null) => {
      if (!el) return undefined;
      const set = bars.current;
      set.add(el);
      paint(previewAt.current ?? element().currentTime);
      return () => {
        set.delete(el);
      };
    },
    [element, paint],
  );

  const clearGap = useCallback(() => {
    if (gapTimer.current !== null) window.clearTimeout(gapTimer.current);
    gapTimer.current = null;
    setGap(null);
  }, []);

  /** Ende der Schleife erreicht: zurück an den Anfang, je nach Einstellung mit Lücke. */
  const loopBack = useCallback(() => {
    const audio = element();
    const { loop, gap: mode, rate } = settingsRef.current;
    if (!loop) return;
    audio.currentTime = loop.start;
    paint(loop.start);
    const ms = gapMs(mode, loop, rate);
    if (ms === 0) {
      if (audio.paused) start(audio);
      return;
    }
    if (gapTimer.current !== null) window.clearTimeout(gapTimer.current);
    // Erst die Uhr stellen, dann anhalten: Das Anhalten in der Lücke ist kein Ende.
    gapTimer.current = window.setTimeout(() => {
      gapTimer.current = null;
      setGap(null);
      start(audio);
    }, ms);
    setGap({ until: Date.now() + ms, ms });
    audio.pause();
  }, [element, paint]);

  const atLoopEnd = useCallback(() => {
    const { loop, looping } = settingsRef.current;
    return looping && loop !== null && element().currentTime >= loop.end - 0.01;
  }, [element]);

  // Datei laden.
  useEffect(() => {
    if (!blob) return;
    const audio = element();
    const url = URL.createObjectURL(blob);
    let first = true;
    const onMeta = () => {
      const d = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : null;
      if (d !== null) {
        durationRef.current = d;
        setDuration(d);
      }
      if (!first) return;
      first = false;
      const from = clampTime(startAt.current, durationRef.current);
      if (from > 0) audio.currentTime = from;
      paint(from);
      setStatus('ready');
    };
    const onError = () => {
      if (first) setStatus('error');
    };
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('durationchange', onMeta);
    audio.addEventListener('error', onError);
    audio.src = url;
    keepPitch(audio);
    audio.load();
    // In eine andere App gewechselt: Stelle merken (die Musik darf weiterlaufen).
    const onHidden = () => {
      if (document.visibilityState === 'hidden' && !first) onPauseRef.current?.(audio.currentTime);
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('durationchange', onMeta);
      audio.removeEventListener('error', onError);
      // Beim Verlassen die Stelle merken, bevor das Element geleert wird.
      if (!first) onPauseRef.current?.(audio.currentTime);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      URL.revokeObjectURL(url);
    };
  }, [blob, element, paint]);

  // Tempo: sofort und auch für spätere Ladevorgänge (Safari setzt es sonst zurück).
  useEffect(() => {
    const audio = element();
    const rate = clampRate(settings.rate);
    audio.defaultPlaybackRate = rate;
    audio.playbackRate = rate;
    keepPitch(audio);
  }, [element, settings.rate]);

  // Wiedergabe-Zustand und die Prüfung am Schleifenende.
  useEffect(() => {
    const audio = element();
    const tick = () => {
      if (atLoopEnd()) loopBack();
      if (previewAt.current === null) paint(audio.currentTime);
      if (!audio.paused) frame.current = requestAnimationFrame(tick);
    };
    const onPlay = () => {
      setPlaying(true);
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(tick);
    };
    const onPauseEvent = () => {
      setPlaying(false);
      cancelAnimationFrame(frame.current);
      paint(audio.currentTime);
      if (gapTimer.current === null) onPauseRef.current?.(audio.currentTime);
    };
    const onTime = () => {
      if (atLoopEnd()) loopBack();
      if (document.visibilityState === 'hidden' || audio.paused) paint(audio.currentTime);
    };
    const onEnded = () => {
      const { loop, looping } = settingsRef.current;
      if (looping && loop) loopBack();
    };
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPauseEvent);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPauseEvent);
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('ended', onEnded);
      cancelAnimationFrame(frame.current);
    };
  }, [element, atLoopEnd, loopBack, paint]);

  // Beim Verlassen: alles aus.
  useEffect(
    () => () => {
      if (gapTimer.current !== null) window.clearTimeout(gapTimer.current);
      gapTimer.current = null;
      audioRef.current?.pause();
    },
    [],
  );

  const play = useCallback(
    (at?: number) => {
      if (status !== 'ready') return;
      const audio = element();
      clearGap();
      const { loop, looping, rate } = settingsRef.current;
      const from =
        at === undefined
          ? playFrom(audio.currentTime, durationRef.current, loop, looping)
          : clampTime(at, durationRef.current);
      if (Math.abs(from - audio.currentTime) > 0.001) audio.currentTime = from;
      paint(from);
      audio.playbackRate = clampRate(rate);
      start(audio);
    },
    [element, status, clearGap, paint],
  );

  const pause = useCallback(() => {
    const audio = element();
    const inGap = gapTimer.current !== null;
    clearGap();
    audio.pause();
    if (inGap) onPauseRef.current?.(audio.currentTime);
  }, [element, clearGap]);

  const toggle = useCallback(() => {
    if (activeRef.current) pause();
    else play();
  }, [play, pause]);

  const endGap = useCallback(() => {
    if (gapTimer.current === null) return;
    clearGap();
    start(element());
  }, [element, clearGap]);

  const seek = useCallback(
    (t: number) => {
      const audio = element();
      const to = clampTime(t, durationRef.current);
      const resume = gapTimer.current !== null;
      clearGap();
      audio.currentTime = to;
      paint(to);
      if (resume) start(audio);
      else if (audio.paused) onPauseRef.current?.(to);
    },
    [element, clearGap, paint],
  );

  const skip = useCallback(
    (delta: number) => {
      seek(element().currentTime + delta);
    },
    [element, seek],
  );

  const preview = useCallback(
    (t: number | null) => {
      previewAt.current = t === null ? null : clampTime(t, durationRef.current);
      paint(previewAt.current ?? element().currentTime);
    },
    [element, paint],
  );

  const now = useCallback(() => element().currentTime, [element]);

  // Sperrbildschirm und Kopfhörertasten (Media Session).
  useEffect(() => {
    if (status !== 'ready' || !('mediaSession' in navigator)) return;
    const session = navigator.mediaSession;
    try {
      session.metadata = new MediaMetadata({ title, artist: 'Ohrwerk' });
    } catch {
      // Ältere Browser ohne MediaMetadata: dann eben ohne Titel.
    }
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => play()],
      ['pause', () => pause()],
      ['seekbackward', () => skip(-SKIP)],
      ['seekforward', () => skip(SKIP)],
      [
        'seekto',
        (details) => {
          if (typeof details.seekTime === 'number') seek(details.seekTime);
        },
      ],
    ];
    for (const [action, handler] of handlers) {
      try {
        session.setActionHandler(action, handler);
      } catch {
        // Nicht jede Aktion gibt es überall.
      }
    }
    return () => {
      for (const [action] of handlers) {
        try {
          session.setActionHandler(action, null);
        } catch {
          // Siehe oben.
        }
      }
      session.metadata = null;
    };
  }, [status, title, play, pause, skip, seek]);

  return {
    status,
    duration,
    playing,
    gap,
    active,
    second,
    now,
    play,
    pause,
    toggle,
    seek,
    skip,
    preview,
    endGap,
    bindProgress,
  };
}
