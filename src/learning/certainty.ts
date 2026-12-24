import type { Evaluation, ItemKey } from '@/exercises/types';

/**
 * Sicherheit beim Antworten (D-137). Bei Aufgaben mit Auswählen und „Prüfen“ (Klaviatur, Folgen,
 * Melodien, Rhythmus-Bausteine, Noten) zählt Ohrwerk, wie oft man vor dem Bestätigen etwas schon
 * Eingegebenes wieder zurücknimmt oder austauscht. Wer zwischen zwei Tasten hin- und herwechselt,
 * weiß die Antwort noch nicht sicher, auch wenn sie am Ende stimmt. Antworten per Antippen werden
 * sofort gewertet, dort gibt es nichts umzuentscheiden; Reaktionszeit und „Nochmal“ zeigen dort,
 * wie sicher man ist.
 */

/** Gleich sicher gewählt, kurz umentschieden, viel Hin und Her. */
export type Certainty = 'sure' | 'hesitant' | 'unsure';

/** Was vor „Prüfen“ passiert ist. */
export interface Decision {
  /** Zurückgenommene oder ausgetauschte Eingaben (Taste, Ton, Baustein, Note). */
  changes: number;
  /** Teile der fertigen Antwort (Tasten, Töne, Schritte, Bausteine, Noten), mindestens 1. */
  parts: number;
  /** Vorher gewählte, wieder verworfene vollständige Antworten (nur bei einer einzelnen Taste). */
  abandoned: readonly unknown[];
}

export type Confusion = NonNullable<Evaluation['confusion']>;

/** Die Auswertung einer Entscheidung, gespeichert mit dem Versuch. */
export interface DecisionResult {
  changes: number;
  certainty: Certainty;
  /** Verworfene falsche Antworten: Zwischen diesen Karten hat man geschwankt. */
  wavered: Confusion[];
  /** Falsch geantwortet, obwohl vorher schon die richtige Antwort gewählt war. */
  hadRight: boolean;
}

/**
 * Bei langen Antworten gehört Korrigieren dazu: Je vier Teile gilt eine Umentscheidung mehr
 * noch als „kurz“ (eine Taste: eine; acht Töne: zwei; sechzehn Bausteine: vier).
 */
export const PARTS_PER_ALLOWANCE = 4;

/** So viele Umentscheidungen gelten noch als „kurz umentschieden“. */
export function hesitationAllowance(parts: number): number {
  return Math.max(1, Math.round(parts / PARTS_PER_ALLOWANCE));
}

export function certaintyOf(changes: number, parts: number): Certainty {
  if (changes <= 0) return 'sure';
  return changes <= hesitationAllowance(parts) ? 'hesitant' : 'unsure';
}

/**
 * Wertet die verworfenen Antworten aus: Wer von einer falschen Taste zur richtigen wechselt, hat
 * zwischen beiden geschwankt (eine leichte Verwechslung). Wer von der richtigen zu einer falschen
 * wechselt, hatte sie schon.
 */
export function judgeDecision(
  decision: Decision,
  evaluation: Evaluation,
  evaluate: (answer: unknown) => Evaluation,
): DecisionResult {
  const wavered = new Map<ItemKey, Confusion>();
  let hadRight = false;
  for (const candidate of decision.abandoned) {
    const result = evaluate(candidate);
    if (result.correct) hadRight = true;
    else if (result.confusion && result.confusion.given !== result.confusion.expected) {
      wavered.set(result.confusion.given, result.confusion);
    }
  }
  // Die endgültige falsche Antwort ist schon eine echte Verwechslung.
  const given = evaluation.confusion?.given;
  if (given !== undefined) wavered.delete(given);
  return {
    changes: decision.changes,
    certainty: certaintyOf(decision.changes, decision.parts),
    wavered: [...wavered.values()],
    hadRight: !evaluation.correct && hadRight,
  };
}

/** Gewicht eines Schwankens gegenüber einer echten Verwechslung (für Kontrast-Drills). */
export const WAVER_WEIGHT = 0.5;

/** Anteil sicherer Treffer: richtige Antworten ohne Umentscheiden unter allen richtigen. */
export interface CertaintyShare {
  /** Richtige Antworten mit gemessener Sicherheit. */
  correct: number;
  /** Davon ohne Umentscheiden. */
  sure: number;
}

export function certaintyShare(
  attempts: readonly { correct: boolean; retry: boolean; certainty?: Certainty | undefined }[],
): CertaintyShare {
  const share: CertaintyShare = { correct: 0, sure: 0 };
  for (const a of attempts) {
    if (!a.correct || a.retry || a.certainty === undefined) continue;
    share.correct += 1;
    if (a.certainty === 'sure') share.sure += 1;
  }
  return share;
}
