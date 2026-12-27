/**
 * Tempo einer Aufnahme mittippen (D-179): aus den Abständen der Tipps die Schläge pro Minute.
 * Reine Rechnung ohne Oberfläche, damit sie sich genau prüfen lässt.
 */

/** Nach so langer Pause beginnt das Tippen von vorn (Millisekunden). */
export const TAP_RESET_MS = 2000;
/** Ab so vielen Tipps steht ein Tempo da (drei Abstände). */
export const TAP_MIN = 4;
/** So viele der letzten Tipps zählen: Das Tempo folgt, wenn man nachbessert. */
export const TAP_WINDOW = 8;
/** Bereich, in dem ein getipptes Tempo als gemessen gilt. */
export const BPM_MIN = 30;
export const BPM_MAX = 300;
/** Gespeichert wird das Original: bei halbem Tempo getippt bis doppelt so schnell. */
const SAVED_MAX = 2 * BPM_MAX;
/** Weicht ein Abstand mehr als so viel vom mittleren ab, heißt das Tippen ungleichmäßig. */
const UNEVEN = 0.12;

/** Neuer Tipp zur Zeit `at` (ms). Nach langer Pause oder rückwärts laufender Zeit: neu. */
export function addTap(taps: readonly number[], at: number): number[] {
  const last = taps.at(-1);
  if (last === undefined || at - last > TAP_RESET_MS || at <= last) return [at];
  return [...taps, at].slice(-TAP_WINDOW);
}

function intervals(taps: readonly number[]): number[] {
  return taps.slice(1).map((t, i) => t - (taps[i] ?? t));
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? (sorted[mid] ?? 0)
    : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

export interface TapReading {
  /** Gehörtes Tempo in Schlägen pro Minute, gerundet. */
  bpm: number;
  /** Alle Abstände nah beieinander? Sonst lohnt es sich weiterzutippen. */
  steady: boolean;
}

/** Tempo aus den Tipps: Median der Abstände, so stört ein einzelner Ausrutscher kaum. */
export function readTaps(taps: readonly number[]): TapReading | null {
  if (taps.length < TAP_MIN) return null;
  const gaps = intervals(taps);
  const mid = median(gaps);
  if (mid <= 0) return null;
  const bpm = Math.round(60000 / mid);
  if (bpm < BPM_MIN || bpm > BPM_MAX) return null;
  const steady = gaps.every((g) => Math.abs(g - mid) <= mid * UNEVEN);
  return { bpm, steady };
}

/** Getippt bei langsamerem Abspielen: Das Original ist entsprechend schneller. */
export function originalBpm(heard: number, rate: number): number {
  return Math.round(heard / rate);
}

/** Gespeichertes Tempo prüfen: nur ganze Zahlen im gültigen Bereich. */
export function savedBpm(value: unknown): number | null {
  return typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= BPM_MIN &&
    value <= SAVED_MAX
    ? value
    : null;
}
