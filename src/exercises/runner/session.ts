import { createRng, type Rng } from '@/generators/rng';
import type {
  AnyExercise,
  BaseQuestion,
  Evaluation,
  ExerciseConfig,
  ExerciseId,
  GenContext,
  ItemKey,
  VoiceSpan,
} from '../types';
import { judgeDecision, type Decision, type DecisionResult } from '@/learning/certainty';

/** Gezählte Hilfen pro Frage. */
export interface Helps {
  replays: number;
  slower: number;
  arpeggio: number;
  reference: number;
}

export const NO_HELPS: Helps = { replays: 0, slower: 0, arpeggio: 0, reference: 0 };

export function totalHelps(h: Helps): number {
  return h.replays + h.slower + h.arpeggio + h.reference;
}

/** Ein Teil einer Sitzung: eine Übung mit ihrer Config. Prüfungen mischen mehrere Teile. */
export interface SessionPart {
  exercise: ExerciseId;
  config: ExerciseConfig;
  /** Gewicht je Karte (Standard 1), z. B. neue Karten häufiger. */
  weights?: Readonly<Record<ItemKey, number>>;
  /** Name des Teils in Prüfungen, z. B. „Melodiediktat“. */
  label?: string;
  /** Eigene Höchstzahl „Nochmal“ für diesen Teil (sonst die der Sitzung). */
  maxReplays?: number | null;
  /** Vorbereitungszeit in Sekunden, bevor gesungen wird (Vom-Blatt-Singen). */
  prepSeconds?: number;
}

/** Höchstzahl „Nochmal“ für eine Frage aus diesem Teil. */
export function partMaxReplays(spec: SessionSpec, part: SessionPart): number | null {
  return part.maxReplays !== undefined ? part.maxReplays : spec.maxReplays;
}

/** Feste Frage im Ablauf: Karte und Teil der Sitzung (Tagestraining). */
export interface SequenceEntry {
  item: ItemKey;
  part: number;
}

export interface SessionSpec {
  parts: readonly SessionPart[];
  /** Feste Reihenfolge statt Zufallsplanung; `count` wird dann ignoriert. */
  sequence?: readonly SequenceEntry[];
  /** Anzahl Fragen (ohne Wiederholungen falscher Antworten). */
  count: number;
  seed: number;
  /** Falsch beantwortete Fragen 3–5 Fragen später noch einmal stellen. */
  retryWrong: boolean;
  /** Bestehensgrenze 0–1. */
  passAt: number;
  /** Tempo-Lektion: richtig, aber langsamer als das Zeitziel zählt nur halb. */
  tempo: boolean;
  /** Zeitziel in ms; null = Schwelle der Übung. Bestimmt, was als „schnell“ gilt. */
  rtGoalMs: number | null;
  /** Höchstzahl „Nochmal“ pro Frage; null = unbegrenzt. */
  maxReplays: number | null;
  allowSlower: boolean;
  /** Stimmumfang für Gesangsübungen (aus den Einstellungen). */
  voiceRange?: VoiceSpan;
}

function genContext(spec: SessionSpec, target: ItemKey): GenContext {
  return spec.voiceRange ? { target, voiceRange: spec.voiceRange } : { target };
}

export interface Slot {
  exercise: ExerciseId;
  /** Index des Teils in `spec.parts`. */
  part: number;
  q: BaseQuestion;
  /** Index der ursprünglichen Frage, wenn dies eine Wiederholung ist. */
  retryOf: number | null;
}

export interface SlotResult {
  answer: unknown;
  evaluation: Evaluation;
  /** Reaktionszeit ab Ende des ersten Abspielens; null, wenn unbekannt. */
  rtMs: number | null;
  helps: Helps;
  /** Schnell genug (unter dem Zeitziel bzw. der Schwelle der Übung)? */
  fast: boolean;
  /** Umentscheidungen vor „Prüfen“ (D-137); null bei Antworten per Antippen. */
  decision: DecisionResult | null;
}

export type SessionPhase = 'question' | 'feedback' | 'done';

export interface SessionState {
  spec: SessionSpec;
  slots: Slot[];
  results: (SlotResult | null)[];
  pos: number;
  phase: SessionPhase;
}

export type LogicLookup = (id: ExerciseId) => AnyExercise;

interface Weighted {
  item: ItemKey;
  weight: number;
  /** Teil der Sitzung: Reichen die Fragen nicht für alle Karten, kommt jeder Teil dran. */
  group?: number;
}

/**
 * Plant, welche Karte an welcher Stelle gefragt wird: Jede Karte kommt mindestens einmal
 * dran (wenn genug Fragen), der Rest nach Gewicht. Reichen die Fragen nicht für alle Karten,
 * kommt trotzdem jeder Teil (`group`) mindestens einmal dran: Ein Springen-Test prüft so jede
 * Übungsart, die er überspringt (D-138). Gleiche Karten direkt hintereinander werden nach
 * Möglichkeit vermieden.
 */
export function planTargets(items: readonly Weighted[], count: number, rng: Rng): ItemKey[] {
  const pool = items.filter((i) => i.weight > 0);
  if (pool.length === 0 || count <= 0) return [];
  const picked: ItemKey[] = [];
  if (count >= pool.length) {
    picked.push(...pool.map((i) => i.item));
    const weights = pool.map((i) => i.weight);
    while (picked.length < count) picked.push(rng.weighted(pool, weights).item);
  } else {
    const rest = [...pool];
    const take = (from: readonly Weighted[]) => {
      const choice = rng.weighted(
        from,
        from.map((i) => i.weight),
      );
      picked.push(choice.item);
      rest.splice(rest.indexOf(choice), 1);
    };
    const groups = [...new Set(pool.map((i) => i.group ?? 0))];
    if (groups.length > 1 && groups.length <= count) {
      for (const group of groups) take(rest.filter((i) => (i.group ?? 0) === group));
    }
    while (picked.length < count && rest.length > 0) take(rest);
  }
  return spreadOut(rng.shuffle(picked));
}

/** Tauscht direkt aufeinanderfolgende gleiche Einträge mit späteren, wo es geht. */
export function spreadOut<T>(seq: readonly T[]): T[] {
  const out = [...seq];
  for (let i = 1; i < out.length; i++) {
    if (out[i] !== out[i - 1]) continue;
    for (let j = i + 1; j < out.length; j++) {
      if (out[j] !== out[i - 1]) {
        [out[i], out[j]] = [out[j] as T, out[i] as T];
        break;
      }
    }
  }
  return out;
}

function partIndexFor(spec: SessionSpec, lookup: LogicLookup): Map<ItemKey, number> {
  const map = new Map<ItemKey, number>();
  spec.parts.forEach((part, index) => {
    const logic = lookup(part.exercise);
    for (const item of part.config.items) {
      if (!logic.isItem(item)) throw new Error(`${item} gehört nicht zu ${part.exercise}`);
      if (!map.has(item)) map.set(item, index);
    }
  });
  return map;
}

/** Erzeugt alle Fragen im Voraus, deterministisch aus dem Seed. */
export function createSession(spec: SessionSpec, lookup: LogicLookup): SessionState {
  const rng = createRng(spec.seed);
  const partOf = partIndexFor(spec, lookup);
  let planned: SequenceEntry[];
  if (spec.sequence) {
    planned = [...spec.sequence];
  } else {
    const weighted: Weighted[] = spec.parts.flatMap((part, group) =>
      part.config.items.map((item) => ({ item, weight: part.weights?.[item] ?? 1, group })),
    );
    planned = planTargets(weighted, spec.count, rng).map((item) => ({
      item,
      part: partOf.get(item) ?? 0,
    }));
  }
  const slots: Slot[] = planned.map(({ item, part: index }) => {
    const part = spec.parts[index];
    if (!part) throw new Error('Sitzung ohne Teile');
    if (!part.config.items.includes(item))
      throw new Error(`${item} fehlt in Teil ${String(index)}`);
    const q = lookup(part.exercise).generate(part.config, rng.fork(), genContext(spec, item));
    return { exercise: part.exercise, part: index, q, retryOf: null };
  });
  return {
    spec,
    slots,
    results: slots.map(() => null),
    pos: 0,
    phase: slots.length > 0 ? 'question' : 'done',
  };
}

export function currentSlot(state: SessionState): Slot | null {
  return state.phase === 'done' ? null : (state.slots[state.pos] ?? null);
}

export function currentResult(state: SessionState): SlotResult | null {
  return state.results[state.pos] ?? null;
}

/** Der Teil der Sitzung, aus dem eine Frage stammt (für Antwortmöglichkeiten). */
export function partFor(state: SessionState, slot: Slot): SessionPart {
  const part = state.spec.parts[slot.part];
  if (!part) throw new Error(`Kein Teil für ${slot.exercise}`);
  return part;
}

/** Wertet die Antwort auf die aktuelle Frage aus und plant ggf. eine Wiederholung ein. */
export function answerCurrent(
  state: SessionState,
  lookup: LogicLookup,
  answer: unknown,
  rtMs: number | null,
  helps: Helps,
  decision: Decision | null = null,
): SessionState {
  const slot = currentSlot(state);
  if (!slot || state.phase !== 'question') return state;
  const logic = lookup(slot.exercise);
  const evaluation = logic.evaluate(slot.q, answer);
  const goal = state.spec.rtGoalMs ?? logic.rtThresholdMs(slot.q);
  const fast = rtMs !== null && rtMs <= goal;
  const judged = decision
    ? judgeDecision(decision, evaluation, (candidate) => logic.evaluate(slot.q, candidate))
    : null;
  const result: SlotResult = { answer, evaluation, rtMs, helps, fast, decision: judged };

  const slots = [...state.slots];
  const results = [...state.results];
  results[state.pos] = result;

  if (!evaluation.correct && state.spec.retryWrong && slot.retryOf === null) {
    const rng = createRng((state.spec.seed + 7919 * (state.pos + 1)) >>> 0);
    const offset = rng.int(3, 5);
    const at = Math.min(state.pos + 1 + offset, slots.length);
    const q = logic.generate(partFor(state, slot).config, rng, genContext(state.spec, slot.q.item));
    slots.splice(at, 0, { exercise: slot.exercise, part: slot.part, q, retryOf: state.pos });
    results.splice(at, 0, null);
  }

  return { ...state, slots, results, phase: 'feedback' };
}

/** Zur nächsten Frage oder zum Ende. */
export function advance(state: SessionState): SessionState {
  if (state.phase !== 'feedback') return state;
  const pos = state.pos + 1;
  return pos >= state.slots.length
    ? { ...state, pos: state.slots.length, phase: 'done' }
    : { ...state, pos, phase: 'question' };
}

/**
 * Nimmt alle noch offenen Fragen einer Übung aus der Sitzung (Tagestraining: „Nicht mehr
 * im Tagestraining“). Steht gerade eine Frage dieser Übung offen, fällt sie mit weg und die
 * nächste kommt dran; nach einer Antwort bleibt die beantwortete stehen.
 */
export function dropExercise(state: SessionState, exercise: ExerciseId): SessionState {
  if (state.phase === 'done') return state;
  const from = state.phase === 'question' ? state.pos : state.pos + 1;
  const keep = state.slots.map((slot, i) => i < from || slot.exercise !== exercise);
  const removed = state.slots.filter((slot, i) => !keep[i] && slot.retryOf === null).length;
  if (keep.every(Boolean)) return state;
  const slots = state.slots.filter((_, i) => keep[i]);
  const results = state.results.filter((_, i) => keep[i]);

  // Die geplante Reihenfolge um die weggefallenen ersten Versuche kürzen (von hinten).
  let sequence = state.spec.sequence;
  if (sequence) {
    const out = [...sequence];
    let left = removed;
    for (let i = out.length - 1; i >= 0 && left > 0; i--) {
      const entry = out[i];
      if (entry && state.spec.parts[entry.part]?.exercise === exercise) {
        out.splice(i, 1);
        left -= 1;
      }
    }
    sequence = out;
  }
  const spec: SessionSpec = {
    ...state.spec,
    count: Math.max(0, state.spec.count - removed),
    ...(sequence ? { sequence } : {}),
  };
  if (state.phase === 'question' && state.pos >= slots.length) {
    return { spec, slots, results, pos: slots.length, phase: 'done' };
  }
  return { ...state, spec, slots, results };
}

/** Fortschritt für die Anzeige: beantwortete und gesamte Fragen (mit Wiederholungen). */
export function progress(state: SessionState): { done: number; total: number } {
  const done = state.results.filter((r) => r !== null).length;
  return { done, total: state.slots.length };
}

export interface ItemStat {
  asked: number;
  correct: number;
}

/** Tempo-Lektionen: Mindestens dieser Anteil aller Fragen muss richtig und im Zeitziel sein. */
export const TEMPO_SHARE = 0.5;

export interface SessionSummary {
  /** Beantwortete erste Versuche (ohne Wiederholungen). */
  answered: number;
  correct: number;
  /** Anteil richtiger erster Versuche. */
  accuracy: number;
  /**
   * Ergebnis 0–1: Richtige Antworten zählen voll, falsche mit Teilpunkten (z. B. 3 von 4
   * Tönen). Entscheidet zusammen mit dem Tempo-Ziel über Bestehen.
   */
  score: number;
  /** Richtige Antworten innerhalb des Zeitziels. */
  fastCorrect: number;
  /** Nur Tempo-Lektionen: So viele Antworten müssen richtig und schnell sein. */
  tempoNeeded: number | null;
  passed: boolean;
  /** Median der Reaktionszeit richtiger Antworten. */
  medianRtMs: number | null;
  /** Anteil schneller unter den richtigen Antworten. */
  fastShare: number;
  retries: number;
  retriesCorrect: number;
  /** Längste Folge richtiger Antworten (Wiederholungen eingeschlossen, in Antwortreihenfolge). */
  bestStreak: number;
  perItem: Record<ItemKey, ItemStat>;
}

/**
 * Richtige Antworten in Folge bis einschließlich Position `upTo` (Standard: aktuelle Frage).
 * Gezählt wird in der Reihenfolge, in der geantwortet wurde; Wiederholungen zählen mit.
 */
export function streakAt(state: SessionState, upTo: number = state.pos): number {
  let count = 0;
  for (let i = Math.min(upTo, state.results.length - 1); i >= 0; i--) {
    if (!state.results[i]?.evaluation.correct) break;
    count += 1;
  }
  return count;
}

function longestStreak(results: readonly (SlotResult | null)[]): number {
  let best = 0;
  let run = 0;
  for (const result of results) {
    if (!result) continue;
    run = result.evaluation.correct ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? (sorted[mid] ?? 0)
    : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

export function summarize(state: SessionState): SessionSummary {
  let answered = 0;
  let correct = 0;
  let points = 0;
  let retries = 0;
  let retriesCorrect = 0;
  let fastCount = 0;
  const rts: number[] = [];
  const perItem: Record<ItemKey, ItemStat> = {};

  state.slots.forEach((slot, i) => {
    const result = state.results[i];
    if (!result) return;
    if (slot.retryOf !== null) {
      retries += 1;
      if (result.evaluation.correct) retriesCorrect += 1;
      return;
    }
    answered += 1;
    const stat = (perItem[slot.q.item] ??= { asked: 0, correct: 0 });
    stat.asked += 1;
    // Richtig ist immer voll richtig; Teilpunkte gibt es nur für knapp daneben.
    points += result.evaluation.correct ? 1 : Math.min(1, Math.max(0, result.evaluation.score));
    if (result.evaluation.correct) {
      correct += 1;
      stat.correct += 1;
      if (result.fast) fastCount += 1;
      if (result.rtMs !== null) rts.push(result.rtMs);
    }
  });

  const accuracy = answered > 0 ? correct / answered : 0;
  const score = answered > 0 ? points / answered : 0;
  const expected = state.spec.sequence?.length ?? state.spec.count;
  const complete = state.phase === 'done' && answered >= Math.min(expected, state.slots.length);
  const tempoNeeded = state.spec.tempo ? Math.ceil(answered * TEMPO_SHARE - 1e-9) : null;
  const tempoOk = tempoNeeded === null || fastCount >= tempoNeeded;
  return {
    answered,
    correct,
    accuracy,
    score,
    fastCorrect: fastCount,
    tempoNeeded,
    passed: complete && score >= state.spec.passAt - 1e-9 && tempoOk,
    medianRtMs: median(rts),
    fastShare: correct > 0 ? fastCount / correct : 0,
    retries,
    retriesCorrect,
    bestStreak: longestStreak(state.results),
    perItem,
  };
}
