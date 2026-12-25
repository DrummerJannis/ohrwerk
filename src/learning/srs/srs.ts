import { createEmptyCard, fsrs, Rating, State, type Card, type Grade } from 'ts-fsrs';
import type { ExerciseId, ItemKey, ParamValue } from '@/exercises/types';
import type { Certainty } from '../certainty';

/**
 * Wiederholungssystem (FSRS) für einzelne Karten. Rein: kein Speicher, keine Uhr.
 * Nur die erste Abfrage einer Karte pro Tag zählt als Wiederholung (D-010).
 */

/** Bewertung einer Antwort für FSRS (PLAN.md, Abschnitt 7.2). */
export type SrsRating = 'again' | 'hard' | 'good' | 'easy';

/** Ab so vielen Hilfen gilt eine richtige Antwort nur als „schwer“. */
export const HARD_HELPS = 3;

export interface RatingInput {
  correct: boolean;
  /** Reaktionszeit ab Ende des ersten Abspielens; null = unbekannt. */
  rtMs: number | null;
  /** Schwelle der Übung für diese Frage; null = unbekannt (z. B. bei alten Daten). */
  thresholdMs: number | null;
  /** Alle Hilfen zusammen (Nochmal, Langsamer, Arpeggiert, Referenz). */
  helps: number;
  /** Davon „Nochmal“, „Langsamer“, „Arpeggiert“. */
  replays: number;
  /** Sicherheit vor „Prüfen“ (D-137); fehlt bei sofort gewerteten Antworten und alten Daten. */
  certainty?: Certainty | undefined;
}

/**
 * - falsch → again
 * - richtig nach viel Hin und Her (D-137) → hard
 * - richtig, aber langsamer als die Schwelle oder mit 3+ Hilfen → hard
 * - richtig im normalen Tempo → good
 * - richtig, schneller als die halbe Schwelle, ohne Wiederholung und ohne Umentscheiden → easy
 */
export function ratingFor(input: RatingInput): SrsRating {
  if (!input.correct) return 'again';
  if (input.certainty === 'unsure') return 'hard';
  const slow = input.rtMs !== null && input.thresholdMs !== null && input.rtMs > input.thresholdMs;
  if (slow || input.helps >= HARD_HELPS) return 'hard';
  const quick =
    input.rtMs !== null && input.thresholdMs !== null && input.rtMs < input.thresholdMs / 2;
  if (quick && input.replays === 0 && input.certainty !== 'hesitant') return 'easy';
  return 'good';
}

const GRADES: Record<SrsRating, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

/** FSRS mit Tagesschritten: Kurzzeit-Lernschritte entfallen, weil nur ein Review pro Tag zählt. */
const scheduler = fsrs({
  request_retention: 0.9,
  maximum_interval: 365,
  enable_fuzz: false,
  enable_short_term: false,
});

export type CardState = 'new' | 'learning' | 'review' | 'relearning';

const STATE_NAMES: Record<State, CardState> = {
  [State.New]: 'new',
  [State.Learning]: 'learning',
  [State.Review]: 'review',
  [State.Relearning]: 'relearning',
};
const STATE_VALUES: Record<CardState, State> = {
  new: State.New,
  learning: State.Learning,
  review: State.Review,
  relearning: State.Relearning,
};

/**
 * Gedächtnisstand nach FSRS, wie er gespeichert wird (nur JSON-Werte). Lernkarten tragen ihn,
 * ebenso auswendig gespielte Lieder (D-143).
 */
export interface SrsMemory {
  due: number;
  stability: number;
  difficulty: number;
  scheduledDays: number;
  reps: number;
  lapses: number;
  state: CardState;
  lastReview: number | null;
  /** Tag der letzten gezählten Wiederholung ('JJJJ-MM-TT'). */
  lastReviewDay: string | null;
}

/** Eine Lernkarte, wie sie gespeichert wird (nur JSON-Werte). */
export interface SrsCard extends SrsMemory {
  item: ItemKey;
  exercise: ExerciseId;
  /** Kurs, in dem die Karte eingeführt wurde (null = unbekannt). */
  courseId: string | null;
  /** Zusatzangaben der Übung aus der Lektion, in der die Karte zuletzt dran war. */
  params: Readonly<Record<string, ParamValue>> | null;
  introducedAt: number;
  paused: boolean;
}

export interface NewCardInput {
  item: ItemKey;
  exercise: ExerciseId;
  courseId: string | null;
  params: Readonly<Record<string, ParamValue>> | null;
}

/** Noch nie wiederholt: der Ausgangsstand für FSRS. */
export function newMemory(now: number): SrsMemory {
  const empty = createEmptyCard(new Date(now));
  return {
    due: empty.due.getTime(),
    stability: empty.stability,
    difficulty: empty.difficulty,
    scheduledDays: empty.scheduled_days,
    reps: empty.reps,
    lapses: empty.lapses,
    state: STATE_NAMES[empty.state],
    lastReview: null,
    lastReviewDay: null,
  };
}

export function newCard(input: NewCardInput, now: number): SrsCard {
  return { ...input, introducedAt: now, ...newMemory(now), paused: false };
}

/**
 * FSRS bricht bei ungültigem Gedächtniszustand ab (z. B. Schwierigkeit 0 aus einer alten oder
 * von Hand bearbeiteten Sicherung). Werte außerhalb des Bereichs werden deshalb begrenzt.
 */
function safeMemory(card: SrsMemory): { stability: number; difficulty: number } {
  if (card.state === 'new') return { stability: card.stability, difficulty: card.difficulty };
  const stability =
    Number.isFinite(card.stability) && card.stability > 0.01 ? card.stability : 0.01;
  const difficulty = Number.isFinite(card.difficulty)
    ? Math.min(10, Math.max(1, card.difficulty))
    : 5;
  return { stability, difficulty };
}

function toFsrs(card: SrsMemory, now: number): Card {
  const fsrsCard: Card = {
    due: new Date(card.due),
    ...safeMemory(card),
    // Wird von ts-fsrs 5 noch im Typ verlangt (in 6 entfernt); wir speichern es nicht.
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    elapsed_days:
      card.lastReview === null ? 0 : Math.max(0, Math.floor((now - card.lastReview) / DAY_MS)),
    scheduled_days: card.scheduledDays,
    learning_steps: 0,
    reps: card.reps,
    lapses: card.lapses,
    state: STATE_VALUES[card.state],
  };
  if (card.lastReview !== null) fsrsCard.last_review = new Date(card.lastReview);
  return fsrsCard;
}

export const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Wertet eine Wiederholung. War der Stand heute schon dran, bleibt er unverändert (nur die erste
 * Abfrage pro Tag misst echtes Behalten). Gilt für Karten und Lieder gleich.
 */
export function reviewMemory<T extends SrsMemory>(
  memory: T,
  rating: SrsRating,
  now: number,
  day: string,
): T {
  if (memory.lastReviewDay === day) return memory;
  const { card: next } = scheduler.next(toFsrs(memory, now), new Date(now), GRADES[rating]);
  return {
    ...memory,
    due: next.due.getTime(),
    stability: next.stability,
    difficulty: next.difficulty,
    scheduledDays: next.scheduled_days,
    reps: next.reps,
    lapses: next.lapses,
    state: STATE_NAMES[next.state],
    lastReview: now,
    lastReviewDay: day,
  };
}

/** Wertet eine Antwort für die Karte (siehe {@link reviewMemory}). */
export function reviewCard(card: SrsCard, rating: SrsRating, now: number, day: string): SrsCard {
  return reviewMemory(card, rating, now, day);
}

/** Wahrscheinlichkeit (0–1), dass der Stand jetzt noch sitzt. Nie wiederholt: 0. */
export function retrievability(card: SrsMemory, now: number): number {
  if (card.state === 'new' || card.lastReview === null) return 0;
  return scheduler.get_retrievability(toFsrs(card, now), new Date(now), false);
}

/** Fällig, wenn der geplante Termin erreicht ist (auf den Tag genau). */
export function isDue(card: SrsCard, now: number): boolean {
  return !card.paused && card.due <= now;
}

export interface ReplayAttempt {
  at: number;
  day: string;
  exercise: ExerciseId;
  item: ItemKey;
  correct: boolean;
  rtMs: number | null;
  helps: number;
  replays: number;
  retry: boolean;
  certainty?: Certainty | undefined;
}

/**
 * Baut Karten aus gespeicherten Versuchen nach (Umstieg von Phase 3). Ohne Schwellen
 * zählt eine richtige Antwort als „gut“ oder, mit vielen Hilfen, als „schwer“.
 */
export function replayAttempts(attempts: readonly ReplayAttempt[]): Map<ItemKey, SrsCard> {
  const cards = new Map<ItemKey, SrsCard>();
  const sorted = [...attempts].sort((a, b) => a.at - b.at);
  for (const a of sorted) {
    if (a.retry) continue;
    const card =
      cards.get(a.item) ??
      newCard({ item: a.item, exercise: a.exercise, courseId: null, params: null }, a.at);
    const rating = ratingFor({ ...a, thresholdMs: null });
    cards.set(a.item, reviewCard(card, rating, a.at, a.day));
  }
  return cards;
}
