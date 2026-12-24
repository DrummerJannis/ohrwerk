import { useCallback, useEffect, useRef, useState } from 'react';
import type { AbSide, AbTask } from '@/audio/effects';
import type { PitchedVoice } from '@/audio/types';
import type { ItemKey } from '@/exercises/types';
import { createRng, type Rng } from '@/generators/rng';
import { usePlayer } from '@/ui/session/use-player';
import type { LibraryGroup } from './areas';
import { compareSounds, librarySound, type LibraryEntry, type LibrarySound } from './sound';

/** Pause zwischen zwei Klängen beim Durchhören einer Gruppe. */
export const SEQUENCE_GAP_MS = 900;
/** Pause zwischen den beiden Klängen beim Vergleichen. */
export const COMPARE_GAP_MS = 600;

/** Was gerade klingt: ein Klang, eine Gruppe am Stück oder ein Vergleich. */
export type LibraryNow =
  | { kind: 'item'; item: ItemKey }
  | { kind: 'sequence'; group: string; item: ItemKey }
  | { kind: 'compare'; step: 'a' | 'b' }
  | null;

/** Zuletzt gespielter A/B-Vergleich: Sein Umschalter bleibt da, bis ein anderer Klang startet. */
export interface LastAb {
  item: ItemKey;
  task: AbTask;
}

/**
 * Abspielen in der Klangbibliothek. Es klingt immer nur eine Sache; jeder neue Start bricht
 * Laufendes ab (auch eine Gruppe am Stück oder einen Vergleich).
 */
export function useLibraryPlayer(voice: PitchedVoice) {
  const player = usePlayer();
  const [now, setNow] = useState<LibraryNow>(null);
  const [lastAb, setLastAb] = useState<LastAb | null>(null);
  const rng = useRef<Rng | null>(null);
  /** Zählt Starts: Ein Folgeklang spielt nur, wenn nichts Neues dazwischenkam. */
  const generation = useRef(0);
  const timer = useRef(0);
  const wake = useRef<((go: boolean) => void) | null>(null);
  /** Ende des zuletzt gestarteten Klangs. */
  const finished = useRef<Promise<'ended' | 'cancelled'> | null>(null);
  const { play: playMusical, playAB, switchSide, stop: stopPlayer } = player;

  const cancel = useCallback(() => {
    generation.current += 1;
    window.clearTimeout(timer.current);
    wake.current?.(false);
    wake.current = null;
  }, []);

  useEffect(() => cancel, [cancel]);

  const random = useCallback(() => {
    rng.current ??= createRng(Date.now() >>> 0);
    return rng.current;
  }, []);

  /** Wartet `ms`; `false`, wenn inzwischen abgebrochen wurde. */
  const wait = useCallback(
    (ms: number) =>
      new Promise<boolean>((resolve) => {
        wake.current = resolve;
        timer.current = window.setTimeout(() => {
          wake.current = null;
          resolve(true);
        }, ms);
      }),
    [],
  );

  /** Startet einen Klang; liefert, wie er endete (null: kein Audio). */
  const start = useCallback(
    async (sound: LibrarySound, item: ItemKey | null): Promise<'ended' | 'cancelled' | null> => {
      if (sound.kind === 'ab') {
        if (item) setLastAb({ item, task: sound.task });
        const handle = await playAB(sound.task);
        if (handle) finished.current = handle.finished;
        return handle ? handle.finished : null;
      }
      setLastAb(null);
      const handle = playMusical(sound.musical, { voice: sound.voice, tempo: sound.tempo });
      if (handle) finished.current = handle.finished;
      return handle ? handle.finished : null;
    },
    [playAB, playMusical],
  );

  const stop = useCallback(() => {
    cancel();
    stopPlayer();
    setNow(null);
  }, [cancel, stopPlayer]);

  /** Einen Klang spielen. */
  const playEntry = useCallback(
    (entry: LibraryEntry) => {
      cancel();
      const id = generation.current;
      setNow({ kind: 'item', item: entry.item });
      void start(librarySound(entry, voice, random()), entry.item).then(() => {
        if (id === generation.current) setNow(null);
      });
    },
    [cancel, random, start, voice],
  );

  /** Alle Klänge einer Gruppe nacheinander, mit kurzer Pause dazwischen. */
  const playGroup = useCallback(
    async (group: LibraryGroup) => {
      cancel();
      const id = generation.current;
      for (const [index, item] of group.items.entries()) {
        setNow({ kind: 'sequence', group: group.key, item });
        const sound = librarySound({ exercise: group.exercise, item }, voice, random());
        const end = await start(sound, item);
        if (id !== generation.current) return;
        if (end !== 'ended') break;
        if (index < group.items.length - 1 && !(await wait(SEQUENCE_GAP_MS))) return;
        if (id !== generation.current) return;
      }
      setNow(null);
    },
    [cancel, random, start, voice, wait],
  );

  /** Zwei Klänge direkt nacheinander. */
  const compare = useCallback(
    async (first: LibraryEntry, second: LibraryEntry) => {
      cancel();
      const id = generation.current;
      const [a, b] = compareSounds(first, second, voice, random());
      setNow({ kind: 'compare', step: 'a' });
      const end = await start(a, null);
      if (id !== generation.current) return;
      if (end === 'ended' && (await wait(COMPARE_GAP_MS)) && id === generation.current) {
        setNow({ kind: 'compare', step: 'b' });
        await start(b, null);
        if (id !== generation.current) return;
      }
      setNow(null);
    },
    [cancel, random, start, voice, wait],
  );

  /**
   * A/B umschalten: im laufenden Vergleich sofort, sonst freies Hören ab dieser Seite
   * (höchstens 30 Sekunden).
   */
  const chooseSide = useCallback(
    (side: AbSide) => {
      if (switchSide(side)) {
        // Wer selbst umschaltet, will diesen Klang hören: Die Gruppe läuft nicht weiter.
        if (now?.kind === 'sequence') {
          cancel();
          const id = generation.current;
          setNow({ kind: 'item', item: now.item });
          void finished.current?.then(() => {
            if (id === generation.current) setNow(null);
          });
        }
        return;
      }
      if (!lastAb) return;
      cancel();
      const id = generation.current;
      setNow({ kind: 'item', item: lastAb.item });
      void playAB(lastAb.task, { side }).then(async (handle) => {
        if (handle) finished.current = handle.finished;
        await handle?.finished;
        if (id === generation.current) setNow(null);
      });
    },
    [cancel, lastAb, now, playAB, switchSide],
  );

  return {
    now,
    lastAb,
    playEntry,
    playGroup,
    compare,
    chooseSide,
    stop,
    playing: player.playing,
    preparing: player.preparing,
    abSide: player.abSide,
  };
}
