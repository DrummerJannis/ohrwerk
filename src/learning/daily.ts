import type { Rng } from '@/generators/rng';
import type { ExerciseId, ItemKey } from '@/exercises/types';
import type { ConfusionPair } from './confusion';

/**
 * Tagestraining (PLAN.md, Abschnitt 7.3): ein Zeitbudget, davon 75 % fällige Karten
 * (geringste Abrufwahrscheinlichkeit zuerst) und 25 % Schwachstellen samt Kontrast-Block.
 * Was dann noch Zeit hat, festigt die zuletzt gelernten Karten.
 *
 * Kurze Häppchen (D-130): höchstens 4 Fragen am Stück zum selben Thema, und kein Thema
 * bekommt mehr als ein Viertel der Zeit (bei zwei oder drei Themen die Hälfte bzw. ein
 * Drittel). Erst wenn die anderen Themen nichts mehr hergeben, darf eins die Zeit füllen.
 */

export const DAILY_MINUTES = [10, 15, 20] as const;
export type DailyMinutes = (typeof DAILY_MINUTES)[number];
export const DEFAULT_SECONDS_PER_QUESTION = 12;
export const DUE_SHARE = 0.75;
/** Höchstens so viele Fragen am Stück zum selben Thema. */
export const BLOCK_MAX = 4;
/** Anteil der Zeit, den ein Thema höchstens bekommt (bei wenigen Themen 1/Anzahl). */
export const TOPIC_SHARE = 0.25;
/** Fragen zum stärksten Verwechslungspaar (in zwei Häppchen). */
export const CONTRAST_QUESTIONS = 6;
/** So viele letzte Versuche zählen für die Trefferquote. */
export const WEAK_WINDOW = 20;
/** Höchstens so oft dieselbe Karte im Tagestraining. */
export const MAX_PER_ITEM = 2;

export interface PlannerCard {
  item: ItemKey;
  exercise: ExerciseId;
  /** Gruppe gleicher Übungsangaben (Übung plus Zusatzangaben). */
  group: string;
  due: number;
  retrievability: number;
  introducedAt: number;
  paused: boolean;
}

export type DailyKind = 'due' | 'weak' | 'contrast' | 'fill';

export interface DailyBlock {
  /** Gruppe der Karten; bei Kontrast-Blöcken `contrast|…`. */
  group: string;
  exercise: ExerciseId;
  kind: DailyKind;
  items: ItemKey[];
  /** Nur bei Kontrast-Blöcken: die beiden Antworten. */
  pair?: readonly [ItemKey, ItemKey];
}

export interface DailyInput {
  now: number;
  minutes: number;
  cards: readonly PlannerCard[];
  /** Letzte Ergebnisse je Karte, neueste zuerst. */
  history: ReadonlyMap<ItemKey, readonly boolean[]>;
  contrast: readonly ConfusionPair[];
  secondsPerQuestion: Readonly<Record<ExerciseId, number>>;
  rng: Rng;
}

export interface DailyPlan {
  blocks: DailyBlock[];
  questions: number;
  budgetSeconds: number;
  plannedSeconds: number;
  counts: Record<DailyKind, number>;
  dueTotal: number;
}

/**
 * Geschätzte Dauer in ganzen Minuten (mindestens eine). Startseite und Tagestraining zeigen
 * dieselbe Zahl (D-138).
 */
export function plannedMinutes(plan: Pick<DailyPlan, 'plannedSeconds'>): number {
  return Math.max(1, Math.round(plan.plannedSeconds / 60));
}

/** Geglättete Trefferquote der letzten Versuche ((richtig + 1) / (n + 2)). */
export function smoothedAccuracy(recent: readonly boolean[] | undefined): number {
  const window = (recent ?? []).slice(0, WEAK_WINDOW);
  const correct = window.filter(Boolean).length;
  return (correct + 1) / (window.length + 2);
}

interface Planned {
  card: PlannerCard;
  kind: DailyKind;
}

/** Teilt n Fragen in möglichst gleich große Blöcke von höchstens BLOCK_MAX. */
export function blockSizes(n: number): number[] {
  if (n <= 0) return [];
  const count = Math.ceil(n / BLOCK_MAX);
  const base = Math.floor(n / count);
  const extra = n % count;
  return Array.from({ length: count }, (_, i) => base + (i < extra ? 1 : 0));
}

function spreadOut(items: ItemKey[]): ItemKey[] {
  const out = [...items];
  for (let i = 1; i < out.length; i++) {
    if (out[i] !== out[i - 1]) continue;
    for (let j = i + 1; j < out.length; j++) {
      const here = out[i];
      const there = out[j];
      if (there !== out[i - 1] && here !== undefined && there !== undefined) {
        out[i] = there;
        out[j] = here;
        break;
      }
    }
  }
  return out;
}

/**
 * Ordnet Blöcke so, dass nie zwei Blöcke derselben Übung aufeinander folgen. Geht das nicht
 * (ein Thema hat mehr Blöcke als alle anderen zusammen), werden seine Blöcke möglichst
 * gleichmäßig zwischen die anderen verteilt.
 */
export function interleaveBlocks(blocks: readonly DailyBlock[], rng: Rng): DailyBlock[] {
  const byExercise = new Map<ExerciseId, DailyBlock[]>();
  for (const block of rng.shuffle([...blocks])) {
    byExercise.set(block.exercise, [...(byExercise.get(block.exercise) ?? []), block]);
  }
  const lists = [...byExercise.values()];
  const biggest = lists.reduce<DailyBlock[]>((a, b) => (b.length > a.length ? b : a), []);
  const others = blocks.length - biggest.length;
  if (biggest.length > others + 1) {
    // Unvermeidlich: Das große Thema in (andere + 1) gleich lange Läufe teilen.
    const rest = interleaveBlocks(lists.filter((l) => l !== biggest).flat(), rng);
    const runs = others + 1;
    const out: DailyBlock[] = [];
    let taken = 0;
    for (let run = 0; run < runs; run++) {
      const size = Math.floor(biggest.length / runs) + (run < biggest.length % runs ? 1 : 0);
      out.push(...biggest.slice(taken, taken + size));
      taken += size;
      const between = rest[run];
      if (between) out.push(between);
    }
    return out;
  }
  const out: DailyBlock[] = [];
  let left = blocks.length;
  while (left > 0) {
    const last = out.at(-1)?.exercise;
    const open = lists.filter((l) => l.length > 0);
    // Muss ein Thema jetzt dran, damit es später nicht zweimal hintereinander kommt?
    const forced = open.find((l) => 2 * l.length === left + 1);
    const candidates = open.filter((l) => l[0]?.exercise !== last);
    const list =
      forced ??
      (candidates.length > 0
        ? rng.weighted(
            candidates,
            candidates.map((l) => l.length),
          )
        : open[0]);
    const next = list?.shift();
    if (!next) break;
    out.push(next);
    left -= 1;
  }
  return out;
}

/** Zeitanteil, den ein Thema bei `topics` verschiedenen Themen höchstens bekommt. */
export function topicShare(topics: number): number {
  return topics <= 1 ? 1 : Math.max(TOPIC_SHARE, 1 / topics);
}

export function planDaily(input: DailyInput): DailyPlan {
  const { now, rng } = input;
  const budget = Math.max(0, input.minutes) * 60;
  const secs = (exercise: ExerciseId) =>
    input.secondsPerQuestion[exercise] ?? DEFAULT_SECONDS_PER_QUESTION;
  const active = input.cards.filter((c) => !c.paused);
  const planned: Planned[] = [];
  const asked = new Map<ItemKey, number>();
  const perTopic = new Map<ExerciseId, number>();
  const topicCap = budget * topicShare(new Set(active.map((c) => c.exercise)).size);
  let capped = true;
  let used = 0;

  const add = (card: PlannerCard, kind: DailyKind, limit: number): boolean => {
    const cost = secs(card.exercise);
    if (used + cost > limit) return false;
    if ((asked.get(card.item) ?? 0) >= MAX_PER_ITEM) return false;
    const topic = perTopic.get(card.exercise) ?? 0;
    if (capped && topic + cost > topicCap) return false;
    planned.push({ card, kind });
    asked.set(card.item, (asked.get(card.item) ?? 0) + 1);
    perTopic.set(card.exercise, topic + cost);
    used += cost;
    return true;
  };

  const due = active
    .filter((c) => c.due <= now)
    .sort((a, b) => a.retrievability - b.retrievability || a.due - b.due);
  const weak = [...active].sort(
    (a, b) =>
      smoothedAccuracy(input.history.get(a.item)) - smoothedAccuracy(input.history.get(b.item)) ||
      b.introducedAt - a.introducedAt,
  );
  const recent = [...active].sort((a, b) => b.introducedAt - a.introducedAt);
  const byItem = new Map(active.map((c) => [c.item, c]));
  const blocks: DailyBlock[] = [];

  // Erst mit Themen-Deckel planen; was dann noch Zeit hat, ohne Deckel auffüllen
  // (nur wenn die anderen Themen nichts mehr hergeben).
  for (const pass of ['mixed', 'rest'] as const) {
    capped = pass === 'mixed';

    // 1. Fällige Karten, unsicherste zuerst.
    for (const card of due) {
      if (!asked.has(card.item)) add(card, 'due', budget * DUE_SHARE);
    }

    // 2. Schwachstellen: ein Kontrast-Block für die stärkste Verwechslung, dann die
    //    niedrigsten Trefferquoten.
    const pair =
      pass === 'mixed' ? input.contrast.find((p) => byItem.has(p.a) && byItem.has(p.b)) : undefined;
    if (pair) {
      const cost = secs(pair.exercise) * CONTRAST_QUESTIONS;
      const topic = perTopic.get(pair.exercise) ?? 0;
      if (used + cost <= budget && topic + cost <= Math.max(topicCap, cost)) {
        const half = CONTRAST_QUESTIONS / 2;
        const items = spreadOut(
          rng.shuffle([
            ...Array.from({ length: half }, () => pair.a),
            ...Array.from({ length: CONTRAST_QUESTIONS - half }, () => pair.b),
          ]),
        );
        let offset = 0;
        for (const size of blockSizes(items.length)) {
          blocks.push({
            group: `contrast|${pair.exercise}|${pair.a}|${pair.b}`,
            exercise: pair.exercise,
            kind: 'contrast',
            items: items.slice(offset, offset + size),
            pair: [pair.a, pair.b],
          });
          offset += size;
        }
        perTopic.set(pair.exercise, topic + cost);
        used += cost;
      }
    }
    for (const card of weak) {
      if (!asked.has(card.item)) add(card, 'weak', budget);
    }

    // 3. Auffüllen mit den zuletzt gelernten Karten.
    for (let round = 0; round < MAX_PER_ITEM && used < budget; round++) {
      let added = false;
      for (const card of recent) added = add(card, 'fill', budget) || added;
      if (!added) break;
    }
  }

  // Blöcke je Gruppe und Art (fällig/schwach/auffüllen zusammen; die Art des Blocks ist die häufigste).
  const groups = new Map<string, Planned[]>();
  for (const p of planned) {
    const list = groups.get(p.card.group) ?? [];
    list.push(p);
    groups.set(p.card.group, list);
  }
  for (const [group, list] of groups) {
    const items = spreadOut(rng.shuffle(list.map((p) => p.card.item)));
    const kinds = list.map((p) => p.kind);
    const kind = (['due', 'weak', 'fill'] as const).reduce((best, k) =>
      kinds.filter((x) => x === k).length > kinds.filter((x) => x === best).length ? k : best,
    );
    const exercise = list[0]?.card.exercise ?? '';
    let offset = 0;
    for (const size of blockSizes(items.length)) {
      blocks.push({ group, exercise, kind, items: items.slice(offset, offset + size) });
      offset += size;
    }
  }

  const ordered = interleaveBlocks(blocks, rng);
  const counts: Record<DailyKind, number> = { due: 0, weak: 0, contrast: 0, fill: 0 };
  for (const p of planned) counts[p.kind] += 1;
  counts.contrast = blocks
    .filter((b) => b.kind === 'contrast')
    .reduce((n, b) => n + b.items.length, 0);
  return {
    blocks: ordered,
    questions: ordered.reduce((n, b) => n + b.items.length, 0),
    budgetSeconds: budget,
    plannedSeconds: used,
    counts,
    dueTotal: due.length,
  };
}

/** Durchschnittliche Sekunden pro Frage je Übung aus den Abständen zwischen Versuchen. */
export function secondsPerQuestion(
  attempts: readonly { at: number; sessionId: number; exercise: ExerciseId }[],
): Record<ExerciseId, number> {
  const sorted = [...attempts].sort((a, b) => a.sessionId - b.sessionId || a.at - b.at);
  const gaps = new Map<ExerciseId, number[]>();
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const cur = sorted[i];
    if (!prev || cur?.sessionId !== prev.sessionId) continue;
    const seconds = (cur.at - prev.at) / 1000;
    if (seconds < 2 || seconds > 90) continue;
    const list = gaps.get(cur.exercise) ?? [];
    list.push(seconds);
    gaps.set(cur.exercise, list);
  }
  const out: Record<ExerciseId, number> = {};
  for (const [exercise, list] of gaps) {
    if (list.length < 5) continue;
    const recent = list.slice(-50).sort((a, b) => a - b);
    out[exercise] = Math.round(
      recent[Math.floor(recent.length / 2)] ?? DEFAULT_SECONDS_PER_QUESTION,
    );
  }
  return out;
}
