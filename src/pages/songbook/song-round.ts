/**
 * Gemeinsames der Runden mit Liedstellen („Falscher Ton im Lied“, D-144; „Stufen im Lied“,
 * D-145; „Grundton im Lied“, D-146; „Rhythmus im Lied“, D-147): die Sitzung im Liederbuch, der
 * Mitlauf, welcher Ton der Stelle gerade klingt, die Namen der Stufen in der Tonart einer Stelle
 * und was beim letzten Mal danebenlag (D-148).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlaybackHandle } from '@/audio/engine';
import { t } from '@/content/i18n';
import { finishSession, finishSongRound, noteSongLine, startSession } from '@/data/repos';
import { contextOf } from '@/exercises/by-ear/song-degrees';
import type { SongLine, SongTool } from '@/exercises/by-ear/song-misses';
import { degreeNumber, type DegreeId } from '@/exercises/degrees/items';
import { getEngine } from '@/state/audio-store';
import { useSettings } from '@/state/settings-store';
import type { KeyRef } from '@/theory/keys';
import { useLabeler } from '@/ui/session/labels';

const NO_OUTCOME = { questions: 0, correct: 0, accuracy: null, passed: null };

/** Eine Runde ist eine Sitzung im Liederbuch: Abbrechen zählt nur die Übungszeit. */
export function useRoundSession() {
  const current = useRef<{ id: Promise<number>; done: boolean } | null>(null);
  const close = useCallback(() => {
    const s = current.current;
    if (!s || s.done) return;
    s.done = true;
    void s.id.then((id) => finishSession(id, NO_OUTCOME)).catch(() => undefined);
  }, []);
  useEffect(() => close, [close]);
  const begin = useCallback(() => {
    close();
    const id = startSession({ type: 'songbook' });
    id.catch(() => undefined);
    current.current = { id, done: false };
  }, [close]);
  const finish = useCallback(async (questions: number, correct: number) => {
    const s = current.current;
    if (!s || s.done) return;
    s.done = true;
    await finishSongRound(await s.id, { questions, correct });
  }, []);
  return { begin, finish };
}

/**
 * Merkt sich das Ergebnis des ersten Versuchs einer Stelle (D-148): Daneben kommt wieder,
 * Geschafftes fällt weg. Klappt das Speichern nicht, geht die Runde trotzdem weiter.
 */
export function useNoteLine(tool: SongTool) {
  return useCallback(
    (line: SongLine, passed: boolean) => {
      void noteSongLine(tool, line, passed).catch(() => undefined);
    },
    [tool],
  );
}

/** Zusatz in der Rückschau der Runde: Eine gemerkte Stelle sitzt jetzt oder kam wieder. */
export function againReviewText(again: boolean | undefined, right: boolean): string | null {
  if (!again) return null;
  return right ? t('songbook.again.reviewSettled') : t('songbook.again.reviewAgain');
}

/** Was gerade klingt: Ton der Stelle (ab 0) und, bei zwei Fassungen hintereinander, welche. */
export interface SoundingNote {
  index: number;
  pass: number;
}

/**
 * Hebt im Takt der Wiedergabe hervor, welcher Ton der Melodie (Töne mit `tag: 'melody'`) gerade
 * klingt. `perPass`: Töne je Durchgang, wenn die Stelle mehrmals hintereinander klingt.
 */
export function useMelodyFollow() {
  const [sounding, setSounding] = useState<SoundingNote | null>(null);
  const follow = useRef({ token: 0, frame: 0 });

  useEffect(
    () => () => {
      follow.current.token += 1;
      cancelAnimationFrame(follow.current.frame);
    },
    [],
  );

  const clear = useCallback(() => {
    follow.current.token += 1;
    cancelAnimationFrame(follow.current.frame);
    setSounding(null);
  }, []);

  /** `onEnd` läuft, wenn die Wiedergabe endet (nicht nach `clear` oder einer neuen Wiedergabe). */
  const track = useCallback((handle: PlaybackHandle, perPass: number, onEnd?: () => void) => {
    const engine = getEngine();
    const state = follow.current;
    state.token += 1;
    const token = state.token;
    cancelAnimationFrame(state.frame);
    setSounding(null);
    void handle.finished.then(() => {
      if (state.token !== token) return;
      state.token += 1;
      cancelAnimationFrame(state.frame);
      setSounding(null);
      onEnd?.();
    });
    if (!engine || perPass === 0) return;
    const melody = handle.notes.filter((n) => n.tag === 'melody').sort((a, b) => a.time - b.time);
    let shown = -1;
    const tick = () => {
      if (state.token !== token) return;
      const heard = engine.heardTime(performance.now());
      let at = -1;
      for (let i = 0; i < melody.length; i++) {
        if ((melody[i]?.time ?? Infinity) <= heard) at = i;
        else break;
      }
      const last = melody[melody.length - 1];
      const over = at === melody.length - 1 && last !== undefined && heard >= last.time + last.dur;
      const index = over ? -1 : at;
      if (index !== shown) {
        shown = index;
        setSounding(
          index < 0 ? null : { index: index % perPass, pass: Math.floor(index / perPass) },
        );
      }
      state.frame = requestAnimationFrame(tick);
    };
    state.frame = requestAnimationFrame(tick);
  }, []);

  return { sounding, track, clear };
}

/** Töne (ab 0) je Zeile der Anzeige. */
export function lineRows(lines: readonly number[]): number[][] {
  const rows: number[][] = [];
  let start = 0;
  for (const count of lines) {
    rows.push(Array.from({ length: count }, (_, i) => start + i));
    start += count;
  }
  return rows;
}

/** Tonart einer Stelle für die Namen der Stufen (Silben in Moll, Tonnamen in der Tonart). */
export function keyQuestion(key: KeyRef) {
  return { context: contextOf(key.mode), tonic: `${key.tonic}4` };
}

/** Stufe als Satzteil: immer die Zahl, mit Silben die Silbe dazu („5 (sol)“). */
export function useDegreeWords() {
  const labeler = useLabeler();
  const naming = useSettings((s) => s.degreeNames);
  return useCallback(
    (id: DegreeId, key: KeyRef) =>
      naming === 'solfege'
        ? `${degreeNumber(id)} (${labeler.degree(id, keyQuestion(key))})`
        : degreeNumber(id),
    [labeler, naming],
  );
}
