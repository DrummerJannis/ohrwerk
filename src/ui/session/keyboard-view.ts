import { t } from '@/content/i18n';
import { BASS_DROP } from '@/exercises/by-ear/accompany';
import type { BassQuestion } from '@/exercises/by-ear/bass';
import type { ChordsQuestion } from '@/exercises/by-ear/chords';
import type { MelodyQuestion } from '@/exercises/by-ear/melody';
import type { ChordPlayQuestion } from '@/exercises/chords/play';
import type { PlayQuestion } from '@/exercises/intervals/play';
import { dictationLevel, type MelodyDictationQuestion } from '@/exercises/melody/dictation';
import { parseFindItem, type FindNoteQuestion } from '@/exercises/pitch/find-note';
import type { KeysQuestion } from '@/exercises/theory/keys';
import type { BaseQuestion, ExerciseId } from '@/exercises/types';
import { melodySpans } from '@/generators/melody';
import { midiOf } from '@/theory/pitch';
import { fitCore, melodyCore, whiteAbove, whiteBelow } from '@/ui/components/keyboard-core';
import type { NoteNames } from '@/ui/hooks/useNoteNames';
import { questionSpeller } from './spelling';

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
   * Kernbereich (D-158, D-160): Bräuchte die Klaviatur am Handy mehrere Reihen, zeigt sie nur
   * ihn, meist in einer Reihe. Dann liegt jeder höhere Ton rechts vom tieferen.
   */
  core?: readonly [number, number];
}

/** Ausschnitt, der alle Töne mit etwas Luft zeigt (mindestens eine None). */
function around(notes: readonly number[], padLow = 3, padHigh = 3, minSpan = 14) {
  const low = Math.min(...notes) - padLow;
  const high = Math.max(Math.max(...notes) + padHigh, low + minSpan);
  return { low, high };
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
  return { low, high, core: view.core ? fitCore(view.core, low, high) : null };
}

/** Zwei Hände: Bass links (bis zur Quinte unter dem Grundton), Melodie rechts darüber. */
export function handsViews(q: MelodyQuestion): { melody: KeyboardView; bass: KeyboardView } {
  const split = q.tonic - 7;
  const melody = around([...q.notes, split + 1], 1, 2);
  const bassNotes = q.bass ?? [q.tonic - 12];
  // Links die ganze Basslage, gleich für jede Basslinie: Der Rand verrät keinen Grundton (D-160).
  const bass = { low: q.tonic - BASS_DROP, high: split - 1 };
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
/**
 * Kernbereich beim Nachspielen und Tonfinden (D-160): die Oktave in Spielrichtung und ein
 * Halbton mehr, damit die Oktave nicht am Rand liegt. Das sind immer neun weiße Tasten.
 */
const PLAY_CORE = 13;

/**
 * Eine Oktave um eine Taste (fünf Halbtöne darunter, sieben darüber), in die Klaviatur von
 * `low` bis `high` geschoben statt abgeschnitten.
 */
function octaveAround(key: number, low: number, high: number): readonly [number, number] {
  const from = key - 5;
  const to = key + 7;
  const shift = Math.max(0, low - from) + Math.min(0, high - to);
  return [from + shift, to + shift];
}

/**
 * Musiklehre am Handy in einer Reihe (D-160): Taste finden zwischen c¹ und c², Stufen und
 * Bauplan vom Grundton bis zur Oktave, sonst eine Oktave um die markierte Taste.
 */
function keysCore(kq: KeysQuestion): readonly [number, number] {
  if (kq.kind === 'find') return [kq.low, kq.low + 12];
  if (kq.kind === 'degree' || kq.kind === 'plan') {
    const tonic = kq.root ?? kq.low;
    return [tonic, tonic + 12];
  }
  return octaveAround(kq.root ?? kq.marked[0] ?? kq.low, kq.low, kq.high);
}

/**
 * Kernbereich beim Melodiediktat (D-162), nur aus dem, was die Frage vorgibt: Tonart, Umfang der
 * Stufe, Schlüssel und Anfangston. Er umfasst jede Lage, in die der Erzeuger eine solche Melodie
 * legen kann und in der der Anfangston liegt, mindestens eine Oktave. Erhöhte Töne (Wechselnoten,
 * Leitton nach einer Modulation) liegen stets unter dem nächsthöheren Ton der Lage, also darin.
 * Die gehörte Melodie spielt keine Rolle, also verrät die Klaviatur nichts über sie.
 * Nur für die Oberstimme: Die Unterstimme richtet sich nach ihr und behält die ganze Klaviatur.
 */
export function dictationCore(
  q: MelodyDictationQuestion,
  voice: number,
): readonly [number, number] | undefined {
  const level = dictationLevel(q.level);
  const start = q.starts[voice];
  if (voice !== 0 || !level || start === undefined) return undefined;
  const first = midiOf(start);
  const spans = melodySpans(q.key, level.range, level.register ?? 'treble').filter(
    (span) => span.low <= first && first <= span.high,
  );
  if (spans.length === 0) return undefined;
  const low = Math.min(...spans.map((span) => span.low));
  const high = Math.max(...spans.map((span) => span.high));
  return [low, Math.max(high, low + 12)];
}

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
        hint: t('session.startNote', { note: names.note(pq.startName) }),
        labels: 'c',
        // Am Handy nur die gefragte Richtung: Start und Ziel stehen in einer Reihe (D-160).
        core:
          pq.direction === 'up'
            ? [pq.start, pq.start + PLAY_CORE]
            : [pq.start - PLAY_CORE, pq.start],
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
        // Sonst liegt das Ziel bis eine Oktave über dem C: am Handy in einer Reihe (D-160).
        ...(free ? {} : { core: [fq.reference, fq.reference + PLAY_CORE] as const }),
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
        core: keysCore(kq),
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
        // Grundton wie in der Lösung: des¹ für Des-Dur (D-173).
        hint: t('session.rootNote', { note: names.note(questionSpeller(exercise, q)(cq.root)) }),
        labels: 'c',
        // Am Handy Grundton bis Oktave in einer Reihe: Es zählt nur die Tonklasse (D-160).
        core: [cq.root, cq.root + 12],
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
      // Alle Grundtöne liegen in der Oktave ab der Basslage. Klaviatur und Kernbereich hängen
      // nur von ihr ab, nicht von der Basslinie, und verraten so keinen Grundton (D-160).
      const floor = bq.tonic - BASS_DROP;
      return {
        ...around([floor, floor + 12], 3, 4, 17),
        root: bq.bass[0] ?? null,
        marked: [],
        targets: bq.bass.slice(1),
        matchBy: 'pitchClass',
        hint: null,
        labels: 'c',
        core: [floor, floor + 12],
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
        // Am Handy eine Oktave in einer Reihe: Lage und Umkehrung sind egal (D-160).
        core: [cq.tonic - 5, cq.tonic + 7],
      };
    }
    default:
      return null;
  }
}
