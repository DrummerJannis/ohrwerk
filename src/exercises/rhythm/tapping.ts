import type { TapAnswer, TapLane, TapReview } from '@/exercises/types';
import { alignTaps, alignWindow, TAP_INPUTS, timingStats, type TapInput } from '@/theory/timing';

/** Sekunden pro Schlag (Viertel) bei `tempo` BPM. */
export function beatSeconds(tempo: number): number {
  return 60 / tempo;
}

/** Prüft, ob eine gespeicherte Antwort eine Tapp-Antwort ist. */
export function isTapAnswer(a: unknown): a is TapAnswer {
  if (typeof a !== 'object' || a === null) return false;
  const x = a as Partial<Record<keyof TapAnswer, unknown>>;
  return (
    Array.isArray(x.taps) &&
    x.taps.every((t) => typeof t === 'number' && Number.isFinite(t)) &&
    Array.isArray(x.hands) &&
    x.hands.length === x.taps.length &&
    x.hands.every((h) => h === 0 || h === 1) &&
    typeof x.input === 'string' &&
    (TAP_INPUTS as readonly string[]).includes(x.input) &&
    typeof x.latencyMs === 'number'
  );
}

/** Die ideale Antwort: jeder Tipp genau auf dem Ziel (Lösung, Debug-Modus). */
export function perfectTaps(targets: readonly number[], hands?: readonly number[]): TapAnswer {
  const order = targets.map((t, i) => ({ t, h: hands?.[i] ?? 0 })).sort((a, b) => a.t - b.t);
  return {
    taps: order.map((o) => o.t),
    hands: order.map((o) => o.h),
    input: 'keyboard',
    latencyMs: 0,
  };
}

/** Tipps einer Hand (ohne Angabe: alle). */
export function tapsOf(answer: TapAnswer, hand?: number): number[] {
  return answer.taps.filter((_, i) => hand === undefined || answer.hands[i] === hand);
}

export interface LaneGrade {
  lane: TapLane;
  /** Treffer innerhalb der Toleranz. */
  within: number;
  /** Ziele insgesamt. */
  total: number;
  /** Tipps ohne Ziel. */
  extra: number;
}

/**
 * Ordnet Tipps den Zielen zu (Fenster: höchstens 200 ms, unter dem halben kürzesten Abstand)
 * und zählt, wie viele innerhalb der Toleranz liegen.
 */
export function gradeLane(
  targets: readonly number[],
  taps: readonly number[],
  tolerance: number,
): LaneGrade {
  const window = Math.max(tolerance, alignWindow(targets));
  const alignment = alignTaps(targets, taps, window);
  return {
    lane: { targets: [...targets], taps: [...taps], alignment },
    within: alignment.pairs.filter((p) => Math.abs(p.offset) <= tolerance).length,
    total: targets.length,
    extra: alignment.extra.length,
  };
}

/** Anteil: Treffer innerhalb der Toleranz, geteilt durch Ziele plus überzählige Tipps. */
export function laneScore(grades: readonly LaneGrade[]): number {
  const within = grades.reduce((n, g) => n + g.within, 0);
  const total = grades.reduce((n, g) => n + g.total + g.extra, 0);
  return total > 0 ? within / total : 0;
}

export interface ReviewFrame {
  tempo: number;
  /** Sichtbarer Bereich in Schlägen. */
  from: number;
  until: number;
  /** Abstand der Rasterlinien in Schlägen (z. B. 1 oder 1,5 bei 6/8). */
  beatStep: number;
  /** Taktlänge in Schlägen. */
  barLength: number;
}

/** Grafik-Daten aus den bewerteten Spuren. */
export function tapReview(
  frame: ReviewFrame,
  grades: readonly LaneGrade[],
  tolerance: number,
): TapReview {
  const sec = beatSeconds(frame.tempo);
  const beats: number[] = [];
  const bars: number[] = [];
  for (let b = 0; b <= frame.until + 1e-9; b += frame.beatStep) {
    if (b >= frame.from - 1e-9) beats.push(b * sec);
  }
  for (let b = 0; b <= frame.until + 1e-9; b += frame.barLength) {
    if (b >= frame.from - 1e-9) bars.push(b * sec);
  }
  const offsets = grades.flatMap((g) => g.lane.alignment.pairs.map((p) => p.offset));
  return {
    lanes: grades.map((g) => g.lane),
    from: frame.from * sec,
    until: frame.until * sec,
    beats,
    bars,
    tolerance,
    stats: timingStats(offsets),
  };
}

/** Ein Tipp, wie er ankommt: Sekunden ab Schlag 0 (ohne Latenz-Abzug), Hand, Eingabeart. */
export interface RawTap {
  time: number;
  hand: number;
  input: TapInput;
}

/** Häufigste Eingabeart (bei Gleichstand die zuerst benutzte). */
export function mainInput(taps: readonly RawTap[]): TapInput {
  const counts = new Map<TapInput, number>();
  for (const tap of taps) counts.set(tap.input, (counts.get(tap.input) ?? 0) + 1);
  let best: TapInput = taps[0]?.input ?? 'keyboard';
  for (const [input, count] of counts) if (count > (counts.get(best) ?? 0)) best = input;
  return best;
}

/**
 * Rohe Tipps → Antwort: Latenz je Eingabeart abziehen, Tipps außerhalb des Aufnahmefensters
 * (Einzähler, Nachklang) verwerfen.
 */
export function buildTapAnswer(
  raw: readonly RawTap[],
  frame: { tempo: number; from: number; until: number },
  latencyMs: Partial<Record<TapInput, number>>,
): TapAnswer {
  const sec = beatSeconds(frame.tempo);
  const kept = raw
    .map((r) => ({ t: r.time - (latencyMs[r.input] ?? 0) / 1000, h: r.hand === 1 ? 1 : 0 }))
    .filter((x) => x.t >= frame.from * sec && x.t <= frame.until * sec + 0.3)
    .sort((a, b) => a.t - b.t);
  const input = mainInput(raw);
  return {
    taps: kept.map((x) => Math.round(x.t * 10000) / 10000),
    hands: kept.map((x) => x.h),
    input,
    latencyMs: latencyMs[input] ?? 0,
  };
}

/** Latenz-Assistent: 100 BPM, vier Klicks Einzähler, zwölf zum Mittappen. */
export const LATENCY_TEST = { tempo: 100, countIn: 4, clicks: 12 } as const;

export type LatencyMeasurement =
  | { ok: true; input: TapInput; medianMs: number; sdMs: number; hits: number }
  | { ok: false; reason: 'tooFew' | 'unsteady'; hits: number; sdMs: number };

/**
 * Wertet den Latenz-Test aus: Tipps den Klicks zuordnen (großes Fenster, weil die Latenz noch
 * unbekannt ist), Median der Abweichung = Latenz. Mindestens 8 Treffer, Streuung höchstens 60 ms.
 */
export function measureLatency(raw: readonly RawTap[]): LatencyMeasurement {
  const sec = beatSeconds(LATENCY_TEST.tempo);
  const targets = Array.from(
    { length: LATENCY_TEST.clicks },
    (_, i) => (LATENCY_TEST.countIn + i) * sec,
  );
  const alignment = alignTaps(
    targets,
    raw.map((r) => r.time),
    sec * 0.45,
  );
  const offsets = alignment.pairs.map((p) => p.offset);
  const stats = timingStats(offsets);
  const hits = offsets.length;
  if (!stats || hits < 8) return { ok: false, reason: 'tooFew', hits, sdMs: stats?.sdMs ?? 0 };
  if (stats.sdMs > 60) return { ok: false, reason: 'unsteady', hits, sdMs: stats.sdMs };
  return {
    ok: true,
    input: mainInput(raw),
    medianMs: Math.round(stats.medianMs),
    sdMs: stats.sdMs,
    hits,
  };
}
