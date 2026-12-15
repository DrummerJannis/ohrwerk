import { useCallback, useEffect, useRef, useState } from 'react';
import type { PitchFrame } from '@/audio/pitch/analysis';
import { trackMic, type LiveFrame } from '@/audio/pitch/mic';
import { useSettings } from '@/state/settings-store';
import { holdMic, useMicStore } from './mic-store';

export interface PitchRecorder {
  /** Zuletzt gemessener Punkt (auch außerhalb einer Aufnahme, für die Live-Anzeige). */
  live: LiveFrame | null;
  recording: boolean;
  /** Aufgenommene Punkte, Zeiten ab Aufnahmebeginn (für die Kurve). */
  frames: PitchFrame[];
  /** Aufnahme beginnt jetzt oder zum Zeitpunkt `at` (Sekunden auf der Audio-Uhr). */
  start: (at?: number) => void;
  /** Beendet die Aufnahme und gibt die Punkte zurück. */
  stop: () => PitchFrame[];
  /** Audio-Uhr des Mikrofon-Kontexts (Sekunden) oder null ohne Mikrofon. */
  now: () => number | null;
}

export interface PitchOptions {
  enabled?: boolean;
  /** Wird während einer Aufnahme bei jedem neuen Punkt mit allen bisherigen Punkten gerufen. */
  onTake?: (frames: PitchFrame[]) => void;
}

/**
 * Live-Tonhöhe vom Mikrofon (wenn es offen ist) und Aufnahme der Tonhöhenkurve. Hält das
 * Mikrofon, solange die Komponente es braucht.
 */
export function usePitch({ enabled = true, onTake }: PitchOptions = {}): PitchRecorder {
  const session = useMicStore((s) => s.session);
  const a4 = useSettings((s) => s.a4);
  const [live, setLive] = useState<LiveFrame | null>(null);
  const [frames, setFrames] = useState<PitchFrame[]>([]);
  const [recording, setRecording] = useState(false);
  const take = useRef<{ t0: number; frames: PitchFrame[] } | null>(null);
  const onTakeRef = useRef(onTake);
  useEffect(() => {
    onTakeRef.current = onTake;
  }, [onTake]);

  useEffect(() => {
    if (!enabled) return;
    return holdMic();
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !session) return;
    return trackMic(
      session,
      (frame) => {
        setLive(frame);
        const current = take.current;
        // Gemessen wird, was vor `delay` Sekunden gesungen wurde (Latenz, halbes Fenster).
        const t = frame.t - session.delay - (current?.t0 ?? 0);
        if (current && t >= 0) {
          current.frames.push({ t, midi: frame.midi });
          setFrames([...current.frames]);
          onTakeRef.current?.(current.frames);
        }
      },
      { a4 },
    );
  }, [enabled, session, a4]);

  const start = useCallback(
    (at?: number) => {
      const t0 = at ?? session?.ctx.currentTime ?? 0;
      take.current = { t0, frames: [] };
      setFrames([]);
      setRecording(true);
    },
    [session],
  );

  const stop = useCallback(() => {
    const result = take.current?.frames ?? [];
    take.current = null;
    setRecording(false);
    return result;
  }, []);

  const now = useCallback(() => session?.ctx.currentTime ?? null, [session]);

  return { live, recording, frames, start, stop, now };
}
