import { t } from '@/content/i18n';
import type { MelodyQuestion } from '@/exercises/by-ear/melody';
import type { ChordPlayQuestion } from '@/exercises/chords/play';
import type { PlayQuestion } from '@/exercises/intervals/play';
import type { FindNoteQuestion } from '@/exercises/pitch/find-note';
import type { KeysQuestion } from '@/exercises/theory/keys';
import type { BaseQuestion, ExerciseId } from '@/exercises/types';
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
      return {
        low: fq.reference - 5,
        high: fq.reference + 16,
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
      const start = mq.notes[0] ?? mq.tonic;
      return {
        low: mq.tonic - 5,
        high: mq.tonic + 12,
        root: start,
        marked: [],
        targets: mq.notes.slice(1),
        matchBy: 'pitch',
        // Der Startton steht schon im ersten Feld über der Klaviatur.
        hint: null,
        labels: 'c',
      };
    }
    default:
      return null;
  }
}
