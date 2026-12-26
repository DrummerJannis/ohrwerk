import { t } from '@/content/i18n';
import type { BassQuestion } from '@/exercises/by-ear/bass';
import type { ChordsQuestion } from '@/exercises/by-ear/chords';
import type { MelodyQuestion } from '@/exercises/by-ear/melody';
import type { ChordPlayQuestion } from '@/exercises/chords/play';
import type { PlayQuestion } from '@/exercises/intervals/play';
import { parseFindItem, type FindNoteQuestion } from '@/exercises/pitch/find-note';
import type { KeysQuestion } from '@/exercises/theory/keys';
import type { BaseQuestion, ExerciseId } from '@/exercises/types';
import { isBlackKey } from '@/theory/pitch';
import type { NoteNames } from '@/ui/hooks/useNoteNames';

/** Was die Klaviatur zu einer Frage zeigt. */
export interface KeyboardView {
  low: number;
  high: number;
  /** Bezugstaste (Startton, Grundton), farbig hinterlegt. */
  root: number | null;
  /** Zusätzlich markierte Tasten (z. B. „Wie heißt diese Taste?“). */
  marked: readonly number[];
  /** Gesuchte Taste(n) bei Klaviatur-Antworten. */
  targets: readonly number[];
  /** Ob nur die Tonklasse zählt (Akkord greifen) oder die genaue Taste. */
  matchBy: 'pitch' | 'pitchClass';
  /** Kurzer Hinweis über der Klaviatur, z. B. „Startton: c¹“. */
  hint: string | null;
  /** C-Beschriftungen zeigen? Bei Tastennamen-Fragen nicht, sonst wäre C verraten. */
  labels: 'none' | 'c';
  /** Nur diese Töne vom MIDI-Keyboard annehmen (zwei Hände: Bass links, Melodie rechts). */
  midiRange?: readonly [number, number];
  /**
   * Kernbereich (D-158): Bräuchte die Klaviatur am Handy mehrere Reihen, zeigt sie nur ihn,
   * meist in einer Reihe. Dann liegt jeder höhere Ton einer Melodie rechts vom tieferen.
   */
  core?: readonly [number, number];
}

/** Ausschnitt, der alle Töne mit etwas Luft zeigt (mindestens eine None). */
function around(notes: readonly number[], padLow = 3, padHigh = 3, minSpan = 14) {
  const low = Math.min(...notes) - padLow;
  const high = Math.max(Math.max(...notes) + padHigh, low + minSpan);
  return { low, high };
}

function whiteBelow(midi: number): number {
  let m = midi;
  while (isBlackKey(m)) m -= 1;
  return m;
}

function whiteAbove(midi: number): number {
  let m = midi;
  while (isBlackKey(m)) m += 1;
  return m;
}

/**
 * Die Tasten der Klaviatur zu einer Ansicht: auf weiße Tasten gerundet, innerhalb der 88 Tasten
 * (MIDI 21 bis 108), der Kernbereich ebenso gerundet und innerhalb der Klaviatur.
 */
export function keyboardSpan(view: KeyboardView): {
  low: number;
  high: number;
  core: readonly [number, number] | null;
} {
  const low = whiteBelow(Math.max(21, view.low));
  const high = whiteAbove(Math.min(108, view.high));
  const core = view.core
    ? ([Math.max(low, whiteBelow(view.core[0])), Math.min(high, whiteAbove(view.core[1]))] as const)
    : null;
  return { low, high, core };
}

/**
 * Kernbereich einer Melodie: alle ihre Töne und die Oktave über dem Grundton, ohne Luft. Die
 * Oktave gehört immer dazu, damit die Ränder bei Melodien darin nichts über die Töne verraten.
 */
export function melodyCore(
  notes: readonly number[],
  tonic: number,
  floor = 21,
): readonly [number, number] {
  const all = [...notes, tonic, tonic + 12];
  return [Math.max(floor, Math.min(...all)), Math.max(...all)];
}

/** Zwei Hände: Bass links (bis zur Quinte unter dem Grundton), Melodie rechts darüber. */
export function handsViews(q: MelodyQuestion): { melody: KeyboardView; bass: KeyboardView } {
  const split = q.tonic - 7;
  const melody = around([...q.notes, split + 1], 1, 2);
  const bassNotes = q.bass ?? [q.tonic - 12];
  const bass = { low: Math.min(...bassNotes) - 2, high: split - 1 };
  return {
    melody: {
      ...melody,
      low: Math.max(melody.low, split),
      root: q.notes[0] ?? q.tonic,
      marked: [],
      targets: q.notes.slice(1),
      matchBy: 'pitch',
      hint: null,
      labels: 'c',
      midiRange: [split, 127],
      core: melodyCore(q.notes, q.tonic, split),
    },
    bass: {
      ...bass,
      root: bassNotes[0] ?? null,
      marked: [],
      targets: bassNotes.slice(1),
      matchBy: 'pitchClass',
      hint: null,
      labels: 'c',
      midiRange: [0, split - 1],
    },
  };
}

const PLAY_SPAN = 14;

/** Ausschnitt der Klaviatur für eine Frage. Gibt null zurück, wenn die Übung keine zeigt. */
export function keyboardViewOf(
  exercise: ExerciseId,
  q: BaseQuestion,
  names: NoteNames,
): KeyboardView | null {
  switch (exercise) {
    case 'interval.play': {
      const pq = q as PlayQuestion;
      return {
        low: pq.start - PLAY_SPAN,
        high: pq.start + PLAY_SPAN,
        root: pq.start,
        marked: [],
        targets: [pq.target],
        matchBy: 'pitch',
        hint: t('session.startNote', { note: names.midi(pq.start) }),
        labels: 'c',
      };
    }
    case 'pitch.findNote': {
      const fq = q as FindNoteQuestion;
      // Freier Bezugston: Ziel bis eine Oktave darüber oder darunter, also symmetrisch zeigen.
      const free = parseFindItem(fq.item)?.kind === 'free';
      return {
        low: fq.reference - (free ? 14 : 5),
        high: fq.reference + (free ? 14 : 16),
        root: fq.reference,
        marked: [],
        targets: [fq.target],
        matchBy: 'pitch',
        hint: t('session.referenceNote', { note: names.midi(fq.reference) }),
        labels: 'c',
      };
    }
    case 'theory.keys': {
      const kq = q as KeysQuestion;
      return {
        low: kq.low,
        high: kq.high,
        root: kq.root,
        marked: kq.marked.filter((m) => m !== kq.root || kq.kind === 'step'),
        targets: kq.target === null ? [] : [kq.target],
        matchBy: 'pitch',
        hint: null,
        labels: 'none',
      };
    }
    case 'chord.play': {
      const cq = q as ChordPlayQuestion;
      return {
        low: cq.root - 5,
        high: cq.root + 19,
        root: cq.root,
        marked: [],
        targets: cq.pitches,
        matchBy: 'pitchClass',
        hint: t('session.rootNote', { note: names.midi(cq.root) }),
        labels: 'c',
      };
    }
    case 'byEar.melody': {
      const mq = q as MelodyQuestion;
      if (mq.bass) return handsViews(mq).melody;
      const start = mq.notes[0] ?? mq.tonic;
      return {
        ...around([...mq.notes, mq.tonic, mq.tonic + 12], 3, 2, 17),
        root: start,
        marked: [],
        targets: mq.notes.slice(1),
        matchBy: 'pitch',
        // Der Startton steht schon im ersten Feld über der Klaviatur.
        hint: null,
        labels: 'c',
        core: melodyCore(mq.notes, mq.tonic),
      };
    }
    case 'byEar.bass': {
      const bq = q as BassQuestion;
      return {
        ...around(bq.bass, 3, 4, 17),
        root: bq.bass[0] ?? null,
        marked: [],
        targets: bq.bass.slice(1),
        matchBy: 'pitchClass',
        hint: null,
        labels: 'c',
      };
    }
    case 'byEar.chords': {
      const cq = q as ChordsQuestion;
      return {
        low: cq.tonic - 7,
        high: cq.tonic + 19,
        root: null,
        marked: [],
        targets: [],
        matchBy: 'pitchClass',
        hint: t('session.keyHint', { key: names.key(cq.key) }),
        labels: 'c',
      };
    }
    default:
      return null;
  }
}
