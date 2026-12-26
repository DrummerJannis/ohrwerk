import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlaybackHandle } from '@/audio/engine';
import type { Musical, RenderOptions } from '@/audio/plan';
import type { RawTap } from '@/exercises/rhythm/tapping';
import type { TapTask } from '@/exercises/types';
import { getEngine } from '@/state/audio-store';
import type { TapInput } from '@/theory/timing';
import { onMidiNote } from '@/ui/midi/midi-store';
import { isDebug } from '@/ui/session/keys';

declare global {
  interface Window {
    /** Nur im Testmodus: Ereigniszeit, zu der ein Tipp bei `seconds` nach dem Start liegt. */
    __ohrwerkTapAt?: (seconds: number) => number;
  }
}

export type RecorderState = 'idle' | 'countIn' | 'recording' | 'done';

/** Nach dem Ende der Begleitung noch so lange auf späte Tipps warten (ms). */
const GRACE_MS = 350;

/** Tasten zum Tappen: Leertaste (eine Hand), F/D links und J/K rechts. */
const TAP_KEYS: Record<string, number> = { Space: 0, KeyF: 0, KeyD: 0, KeyJ: 1, KeyK: 1 };

export interface TapRecorder {
  state: RecorderState;
  /** Aktueller Schlag des Einzählers (1-basiert), 0 außerhalb. */
  countBeat: number;
  /** Bisher angekommene Tipps. */
  count: number;
  /** Zuletzt getippte Hand (für das Aufleuchten), mit Zähler. */
  lastTap: { hand: number; n: number } | null;
  start: (task: TapTask, onDone: (taps: RawTap[]) => void) => boolean;
  tap: (eventMs: number, input: TapInput, hand: number) => void;
  cancel: () => void;
  reset: () => void;
}

type Play = (musical: Musical, options: RenderOptions) => PlaybackHandle | null;

/**
 * Nimmt Tipps zu einer Begleitung auf. Zeiten in Sekunden ab Schlag 0 der Begleitung,
 * umgerechnet auf die Audio-Uhr (was in dem Moment zu hören war). Tastatur: Leertaste, F/J.
 */
export function useTapRecorder(play: Play, voice: RenderOptions['voice']): TapRecorder {
  const [state, setState] = useState<RecorderState>('idle');
  const [countBeat, setCountBeat] = useState(0);
  const [count, setCount] = useState(0);
  const [lastTap, setLastTap] = useState<{ hand: number; n: number } | null>(null);
  const run = useRef<{
    start: number;
    task: TapTask;
    taps: RawTap[];
    handle: PlaybackHandle;
    frame: number;
    /** Tipp-Limit erreicht: Abbruch der Begleitung zählt als Ende. */
    full: boolean;
  } | null>(null);
  const stateRef = useRef<RecorderState>('idle');

  const setBoth = useCallback((next: RecorderState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const stopFrame = () => {
    if (run.current) cancelAnimationFrame(run.current.frame);
  };

  const start = useCallback(
    (task: TapTask, onDone: (taps: RawTap[]) => void) => {
      const handle = play(
        task.backing,
        voice ? { voice, tempo: task.tempo } : { tempo: task.tempo },
      );
      const engine = getEngine();
      if (!handle || !engine) return false;
      const sec = 60 / task.tempo;
      const current = {
        start: handle.startTime,
        task,
        taps: [] as RawTap[],
        handle,
        frame: 0,
        full: false,
      };
      run.current = current;
      // Testmodus: Browser-Tests fragen, wann ein Tipp kommen muss, um bei Sekunde x zu liegen.
      if (isDebug()) {
        window.__ohrwerkTapAt = (seconds: number) => engine.eventMsFor(current.start + seconds);
      }
      setCount(0);
      setLastTap(null);
      setCountBeat(task.countIn > 0 ? 1 : 0);
      setBoth(task.countIn > 0 ? 'countIn' : 'recording');

      // Einzähler mitzählen (nur beim Wechsel der Zählzeit neu zeichnen; bei 6/8 punktierte Viertel).
      const step = sec * (task.countStep ?? 1);
      let shown = -1;
      const tick = () => {
        const beat = Math.floor((engine.now() - current.start) / step);
        if (beat !== shown) {
          shown = beat;
          if (beat < task.countIn) setCountBeat(Math.max(1, beat + 1));
          else {
            setCountBeat(0);
            if (stateRef.current === 'countIn') setBoth('recording');
          }
        }
        if (run.current === current) current.frame = requestAnimationFrame(tick);
      };
      current.frame = requestAnimationFrame(tick);

      void handle.finished.then((reason) => {
        if (run.current !== current) return;
        if (reason === 'cancelled' && !current.full) {
          cancelAnimationFrame(current.frame);
          run.current = null;
          setCountBeat(0);
          setBoth('idle');
          return;
        }
        window.setTimeout(
          () => {
            if (run.current !== current) return;
            cancelAnimationFrame(current.frame);
            run.current = null;
            setCountBeat(0);
            setBoth('done');
            onDone(current.taps);
          },
          current.full ? 0 : GRACE_MS,
        );
      });
      return true;
    },
    [play, voice, setBoth],
  );

  const tap = useCallback((eventMs: number, input: TapInput, hand: number) => {
    const current = run.current;
    const engine = getEngine();
    if (!current || !engine) return;
    const time = engine.heardTime(eventMs) - current.start;
    if (current.full) return;
    current.taps.push({ time, hand, input });
    setCount(current.taps.length);
    setLastTap({ hand, n: current.taps.length });
    const max = current.task.maxTaps;
    if (max !== undefined && current.taps.length >= max) {
      current.full = true;
      current.handle.cancel();
    }
  }, []);

  const cancel = useCallback(() => {
    run.current?.handle.cancel();
  }, []);

  const reset = useCallback(() => {
    stopFrame();
    run.current = null;
    setCount(0);
    setCountBeat(0);
    setLastTap(null);
    setBoth('idle');
  }, [setBoth]);

  // Tastatur: nur während Einzähler und Aufnahme, vor allen anderen Tastenkürzeln.
  useEffect(() => {
    if (state !== 'countIn' && state !== 'recording') return;
    const onKeyDown = (event: KeyboardEvent) => {
      const hand = TAP_KEYS[event.code];
      if (hand === undefined) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.repeat) return;
      tap(event.timeStamp, 'keyboard', hand);
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [state, tap]);

  // MIDI-Keyboard oder -Pad: jeder Anschlag ist ein Tipp (tiefe Töne linke, hohe rechte Hand).
  useEffect(() => {
    if (state !== 'countIn' && state !== 'recording') return;
    return onMidiNote((event) => {
      if (event.type === 'on') tap(event.time, 'midi', event.note < 60 ? 0 : 1);
    });
  }, [state, tap]);

  useEffect(
    () => () => {
      stopFrame();
      run.current?.handle.cancel();
    },
    [],
  );

  return { state, countBeat, count, lastTap, start, tap, cancel, reset };
}
