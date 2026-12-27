/**
 * Messung der Tonhöhen-Unterscheidungsschwelle (PLAN.md, Abschnitt 7.6, D-019):
 * 2-down-1-up (konvergiert auf ca. 71 % richtig), Start bei 100 Cent, Schrittfaktor 2 bis zur
 * ersten Umkehr, dann √2, nach 4 Umkehrungen ⁴√2. Ende nach 12 Umkehrungen oder 80 Durchgängen.
 * Schwelle = geometrisches Mittel der letzten 6 Umkehrpunkte, Untergrenze 1 Cent.
 */

export const STAIRCASE_START_CENTS = 100;
export const STAIRCASE_MIN_CENTS = 1;
export const STAIRCASE_MAX_CENTS = 400;
export const STAIRCASE_MAX_REVERSALS = 12;
export const STAIRCASE_MAX_TRIALS = 80;
const THRESHOLD_REVERSALS = 6;

/** Tiefster und höchster Grundton der Messung (MIDI, a bis a¹). */
export const THRESHOLD_BASE_LOW = 57;
export const THRESHOLD_BASE_HIGH = 69;

export interface StaircaseTrial {
  cents: number;
  correct: boolean;
}

export interface StaircaseState {
  /** Abstand für den nächsten Durchgang. */
  cents: number;
  /** Richtige Antworten in Folge auf der aktuellen Stufe. */
  streak: number;
  /** Letzte Bewegung: kleiner (down) oder größer (up). */
  direction: 'down' | 'up' | null;
  /** Abstände, an denen die Richtung gewechselt hat. */
  reversals: number[];
  trials: StaircaseTrial[];
  done: boolean;
}

export function createStaircase(start = STAIRCASE_START_CENTS): StaircaseState {
  return { cents: start, streak: 0, direction: null, reversals: [], trials: [], done: false };
}

export function stepFactor(reversals: number): number {
  if (reversals === 0) return 2;
  if (reversals < 4) return Math.SQRT2;
  return 2 ** 0.25;
}

function clampCents(cents: number): number {
  return Math.min(STAIRCASE_MAX_CENTS, Math.max(STAIRCASE_MIN_CENTS, cents));
}

/** Wertet einen Durchgang aus und bestimmt den nächsten Abstand. */
export function stepStaircase(state: StaircaseState, correct: boolean): StaircaseState {
  if (state.done) return state;
  const trials = [...state.trials, { cents: state.cents, correct }];
  let { streak, direction, cents } = state;
  const reversals = [...state.reversals];

  let move: 'down' | 'up' | null = null;
  if (correct) {
    streak += 1;
    if (streak >= 2) {
      move = 'down';
      streak = 0;
    }
  } else {
    move = 'up';
    streak = 0;
  }

  if (move) {
    if (direction !== null && move !== direction) reversals.push(cents);
    const factor = stepFactor(reversals.length);
    cents = clampCents(move === 'down' ? cents / factor : cents * factor);
    direction = move;
  }

  const done = reversals.length >= STAIRCASE_MAX_REVERSALS || trials.length >= STAIRCASE_MAX_TRIALS;
  return { cents, streak, direction, reversals, trials, done };
}

/** Geometrisches Mittel der letzten 6 Umkehrpunkte (oder aller, wenn es weniger sind). */
export function staircaseThreshold(state: StaircaseState): number | null {
  const points = state.reversals.slice(-THRESHOLD_REVERSALS);
  if (points.length === 0) return null;
  const logMean = points.reduce((sum, c) => sum + Math.log(c), 0) / points.length;
  return Math.max(STAIRCASE_MIN_CENTS, Math.exp(logMean));
}

/** Fortschritt 0–1 für die Anzeige. */
export function staircaseProgress(state: StaircaseState): number {
  if (state.done) return 1;
  return Math.max(
    state.reversals.length / STAIRCASE_MAX_REVERSALS,
    state.trials.length / STAIRCASE_MAX_TRIALS,
  );
}
