import { useCallback, useEffect, useRef, useState } from 'react';
import type { AudioEngine, PlaybackHandle } from '@/audio/engine';
import { render, type Musical, type MusicalNote } from '@/audio/plan';
import {
  EARLY,
  JAM_BEATS,
  jamBarAt,
  jamBars,
  jamCycle,
  jamSlice,
  type JamNote,
  type JamPlan,
} from '@/exercises/by-ear/jam';
import { getEngine } from '@/state/audio-store';
import { useSettings } from '@/state/settings-store';
import type { TapInput } from '@/theory/timing';
import { ensureEngine } from '@/ui/audio/use-audio';
import { isDebug } from '@/ui/session/keys';

/** Wo die Band gerade ist, so wie man sie hört. */
export interface BandClock {
  /** Takt der Folge (ab 0). */
  bar: number;
  /** Schlag im Takt (0–3). */
  beat: number;
  /** Takt, dessen Töne die Klaviatur zeigt: knapp vor dem Taktstrich schon der nächste. */
  markBar: number;
  /** Runde der Folge (ab 1). */
  round: number;
  /** Takt seit dem Start, über die Runden weiterzählend (ab 0). */
  absolute: number;
}

/** Was nach dem Anhalten von einer Runde bleibt. */
export interface BandTake {
  plan: JamPlan;
  notes: JamNote[];
}

/** Was die Band über die Begleitung hinaus spielt, etwa die Vorlage bei Echo (D-156). */
export interface BandOptions {
  /** Zusätzliche Töne für einen Takt (über die Runden weiterzählend), Schläge ab Taktanfang. */
  extra?: (bar: number) => MusicalNote[];
}

interface Band {
  plan: JamPlan;
  cycles: { drums: Musical; quiet: Musical };
  drums: boolean;
  extra: BandOptions['extra'];
  /** Sekunden je Schlag. */
  spb: number;
  /** Audio-Zeit des ersten Taktes. */
  start: number;
  /** Nächster Takt (über die Runden weiterzählend), der noch nicht geplant ist. */
  next: number;
  handles: Set<PlaybackHandle>;
  notes: JamNote[];
  timer: number;
  frame: number;
  stopped: boolean;
}

/** So weit im Voraus plant die Band ihre Takte (Sekunden). */
const LOOKAHEAD = 1.2;
/** So oft schaut sie nach, ob der nächste Takt dran ist. */
const FILL_MS = 200;
/** Abstand vom Druck auf „Band starten“ bis zum ersten Ton. */
const START_LEAD = 0.12;

declare global {
  interface Window {
    /** Testmodus: Wann (performance.now) ein Ton kommen muss, um auf Schlag x zu liegen. */
    __ohrwerkJamAt?: (beat: number) => number;
    /** Testmodus: Wie viele Takte die Band bisher geplant hat. */
    __ohrwerkJamPlanned?: () => number;
  }
}

/**
 * Plant die Begleitung Takt für Takt kurz im Voraus, lückenlos und ohne Ende. Ein Takt, für den es
 * schon zu spät ist (etwa nach einem Ruckler), fällt aus, statt verspätet nachzuklingen.
 */
function fill(band: Band, engine: AudioEngine): void {
  if (band.stopped) return;
  const barLength = JAM_BEATS * band.spb;
  const now = engine.now();
  while (band.start + band.next * barLength < now + LOOKAHEAD) {
    const at = band.start + band.next * barLength;
    if (at >= now) {
      const cycle = band.drums ? band.cycles.drums : band.cycles.quiet;
      const slice = jamSlice(cycle, band.next % jamBars(band.plan));
      const extra = band.extra?.(band.next) ?? [];
      const music = extra.length > 0 ? { ...slice, notes: [...slice.notes, ...extra] } : slice;
      const handle = engine.play(render(music, { tempo: band.plan.tempo }), { at });
      band.handles.add(handle);
      void handle.finished.then(() => band.handles.delete(handle));
    }
    band.next++;
  }
}

/**
 * Die kleine Band fürs Improvisieren (D-155) und für Echo (D-156): Start, Anhalten, die Uhr fürs
 * Akkordblatt und die gespielten Töne für die Auswertung. Das Schlagzeug lässt sich während des
 * Spielens umschalten und gilt ab dem nächsten geplanten Takt.
 */
export function useBand(drums: boolean) {
  const band = useRef<Band | null>(null);
  const [clock, setClock] = useState<BandClock | null>(null);

  useEffect(() => {
    if (band.current) band.current.drums = drums;
  }, [drums]);

  const halt = useCallback((): BandTake | null => {
    const current = band.current;
    if (!current) return null;
    band.current = null;
    current.stopped = true;
    window.clearInterval(current.timer);
    cancelAnimationFrame(current.frame);
    for (const handle of current.handles) handle.cancel();
    current.handles.clear();
    if (isDebug()) {
      delete window.__ohrwerkJamAt;
      delete window.__ohrwerkJamPlanned;
    }
    return { plan: current.plan, notes: current.notes };
  }, []);

  const stop = useCallback((): BandTake | null => {
    const take = halt();
    setClock(null);
    return take;
  }, [halt]);

  const start = useCallback(
    (plan: JamPlan, withDrums: boolean, options: BandOptions = {}): boolean => {
      halt();
      const engine = ensureEngine();
      if (!engine) return false;
      const current: Band = {
        plan,
        cycles: { drums: jamCycle(plan, { drums: true }), quiet: jamCycle(plan, { drums: false }) },
        drums: withDrums,
        extra: options.extra,
        spb: 60 / plan.tempo,
        start: engine.now() + START_LEAD,
        next: 0,
        handles: new Set(),
        notes: [],
        timer: 0,
        frame: 0,
        stopped: false,
      };
      band.current = current;
      fill(current, engine);
      current.timer = window.setInterval(() => {
        fill(current, engine);
      }, FILL_MS);
      if (isDebug()) {
        window.__ohrwerkJamAt = (beat: number) =>
          engine.eventMsFor(current.start + beat * current.spb);
        window.__ohrwerkJamPlanned = () => current.next;
      }

      const bars = jamBars(plan);
      let shown = '';
      const tick = () => {
        if (current.stopped) return;
        const beats = (engine.heardTime(performance.now()) - current.start) / current.spb;
        const whole = Math.max(0, beats);
        const absolute = Math.floor(whole / JAM_BEATS);
        const next: BandClock = {
          bar: absolute % bars,
          beat: Math.min(JAM_BEATS - 1, Math.floor(whole - absolute * JAM_BEATS)),
          markBar: jamBarAt(plan, beats + EARLY),
          round: Math.floor(absolute / bars) + 1,
          absolute,
        };
        const key = `${String(next.bar)}|${String(next.beat)}|${String(next.markBar)}`;
        if (key !== shown) {
          shown = key;
          setClock(next);
        }
        current.frame = requestAnimationFrame(tick);
      };
      setClock({ bar: 0, beat: 0, markBar: 0, round: 1, absolute: 0 });
      current.frame = requestAnimationFrame(tick);
      return true;
    },
    [halt],
  );

  /** Ein eigener Ton, mit der Zeit des Anschlags (performance.now) und der Art der Eingabe. */
  const note = useCallback((pitch: number, eventMs: number, kind: TapInput) => {
    const current = band.current;
    const engine = getEngine();
    if (!current || current.stopped || !engine) return;
    const latency = (useSettings.getState().tapLatency[kind] ?? 0) / 1000;
    const beat = (engine.heardTime(eventMs) - latency - current.start) / current.spb;
    if (beat >= -EARLY) current.notes.push({ beat, pitch });
  }, []);

  /** Die eigenen Töne bisher (für Bewertungen während des Spielens). */
  const peek = useCallback((): readonly JamNote[] => band.current?.notes ?? [], []);

  /** Wo die Band gerade ist, in Schlägen seit dem ersten Takt, so wie man sie hört. */
  const beatNow = useCallback((): number | null => {
    const current = band.current;
    const engine = getEngine();
    if (!current || !engine) return null;
    return (engine.heardTime(performance.now()) - current.start) / current.spb;
  }, []);

  // Beim Verlassen der Seite verstummt die Band.
  useEffect(
    () => () => {
      halt();
    },
    [halt],
  );

  return { clock, start, stop, note, peek, beatNow };
}
