import { useCallback, useEffect, useRef, useState } from 'react';
import { AB_DEMO, type AbSide, type AbTask } from '@/audio/effects';
import type { AbHandle, AudioEngine, PlaybackHandle, PreparedAB } from '@/audio/engine';
import { render, type Musical, type RenderOptions } from '@/audio/plan';
import { getEngine } from '@/state/audio-store';
import { ensureEngine } from '@/ui/audio/use-audio';
import type { PlatePulses } from '@/ui/figures/SoundPlate';
import { onsetTimes } from './plate-waves';

export interface AbOptions {
  /** Freies Hören ab dieser Seite statt des Vorspiels A, B, A, B. */
  side?: AbSide;
}

export interface Player {
  /** Spielt Musik; bricht Laufendes ab. Gibt den Handle zurück (null ohne Audio). */
  play: (musical: Musical, options: RenderOptions) => PlaybackHandle | null;
  /**
   * Tontechnik: spielt einen A/B-Vergleich (zuerst wird die Quelle vorbereitet). Bricht
   * Laufendes ab. null ohne Audio oder wenn inzwischen etwas anderes gestartet wurde.
   */
  playAB: (task: AbTask, options?: AbOptions) => Promise<AbHandle | null>;
  /**
   * Schaltet einen laufenden Vergleich um. `false`, wenn keiner (mehr) läuft: Dann mit
   * `playAB(task, { side })` neu starten.
   */
  switchSide: (side: AbSide) => boolean;
  /** Bereitet einen Vergleich im Voraus vor, falls Audio schon läuft (entsperrt nichts). */
  prepare: (task: AbTask) => void;
  stop: () => void;
  playing: boolean;
  /** Ein Vergleich wird vorbereitet (Loop rendern, Lautheit messen). */
  preparing: boolean;
  /** Hörbare Seite eines laufenden Vergleichs, sonst null. */
  abSide: AbSide | null;
  /** Toneinsätze des laufenden Abspielens für die Klangplatte (null beim A/B-Vergleich). */
  pulses: PlatePulses | null;
}

/** Vorbereitete Vergleiche je Aufgabe (dieselbe Frage → dasselbe Objekt). */
const prepared = new WeakMap<AbTask, Promise<PreparedAB>>();

function prepareTask(engine: AudioEngine, task: AbTask): Promise<PreparedAB> {
  let pending = prepared.get(task);
  if (!pending) {
    pending = engine.prepareAB(task);
    prepared.set(task, pending);
    // Fehlschläge nicht behalten: Beim nächsten Versuch neu vorbereiten.
    pending.catch(() => prepared.delete(task));
  }
  return pending;
}

function isAb(handle: PlaybackHandle | AbHandle | null): handle is AbHandle {
  return handle !== null && 'setSide' in handle;
}

/** Ein Abspieler pro Bildschirm: Es klingt immer nur eine Sache. */
export function usePlayer(): Player {
  const current = useRef<PlaybackHandle | AbHandle | null>(null);
  /** Zählt Startversuche: Ein später fertig vorbereiteter Vergleich startet nicht mehr. */
  const request = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [abSide, setAbSide] = useState<AbSide | null>(null);
  const [pulses, setPulses] = useState<PlatePulses | null>(null);

  const stop = useCallback(() => {
    request.current++;
    current.current?.cancel();
    current.current = null;
    setPlaying(false);
    setPreparing(false);
    setAbSide(null);
    setPulses(null);
  }, []);

  const track = useCallback((handle: PlaybackHandle | AbHandle) => {
    current.current = handle;
    setPlaying(true);
    void handle.finished.then(() => {
      if (current.current === handle) {
        current.current = null;
        setPlaying(false);
        setAbSide(null);
      }
    });
  }, []);

  const play = useCallback(
    (musical: Musical, options: RenderOptions) => {
      const engine = ensureEngine();
      if (!engine) return null;
      request.current++;
      current.current?.cancel();
      setPreparing(false);
      setAbSide(null);
      const handle = engine.play(render(musical, options));
      track(handle);
      setPulses({
        onsets: onsetTimes(handle.notes),
        heard: () => engine.heardTime(performance.now()),
      });
      return handle;
    },
    [track],
  );

  const playAB = useCallback(
    async (task: AbTask, options: AbOptions = {}) => {
      // Synchron in der Geste entsperren; das Vorbereiten danach darf dauern.
      const engine = ensureEngine();
      if (!engine) return null;
      const id = ++request.current;
      current.current?.cancel();
      current.current = null;
      setPlaying(false);
      setAbSide(null);
      setPulses(null);
      setPreparing(true);
      let ready: PreparedAB;
      try {
        ready = await prepareTask(engine, task);
      } catch {
        if (id === request.current) setPreparing(false);
        return null;
      }
      if (id !== request.current) return null;
      setPreparing(false);
      const handle =
        options.side !== undefined
          ? engine.playAB(ready, task, { side: options.side })
          : engine.playAB(ready, task, { steps: AB_DEMO });
      track(handle);
      setAbSide(handle.switches[0]?.side ?? 'a');
      return handle;
    },
    [track],
  );

  const switchSide = useCallback((side: AbSide) => {
    const handle = current.current;
    if (!isAb(handle) || !handle.setSide(side)) return false;
    setAbSide(side);
    return true;
  }, []);

  const prepare = useCallback((task: AbTask) => {
    const engine = getEngine();
    if (engine) void prepareTask(engine, task).catch(() => undefined);
  }, []);

  // Während des Vorspiels (A, B, A, B) die hörbare Seite nachführen.
  const comparing = playing && abSide !== null;
  useEffect(() => {
    if (!comparing) return;
    const id = window.setInterval(() => {
      const handle = current.current;
      if (isAb(handle)) setAbSide(handle.side());
    }, 50);
    return () => window.clearInterval(id);
  }, [comparing]);

  useEffect(
    () => () => {
      request.current++;
      current.current?.cancel();
    },
    [],
  );

  return { play, playAB, switchSide, prepare, stop, playing, preparing, abSide, pulses };
}
