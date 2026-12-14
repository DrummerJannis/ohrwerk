import { t } from '@/content/i18n';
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
  /** Gesuchte Taste bei Klaviatur-Antworten. */
  target: number | null;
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
        target: pq.target,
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
        target: fq.target,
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
        target: kq.target,
        hint: null,
        labels: 'none',
      };
    }
    default:
      return null;
  }
}
