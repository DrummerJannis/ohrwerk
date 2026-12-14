import type { Rng } from '@/generators/rng';
import type { ExerciseId, ItemKey } from '@/exercises/types';
import type { ConfusionPair } from './confusion';

/**
 * Tagestraining (PLAN.md, Abschnitt 7.3): ein Zeitbudget, davon 75 % fällige Karten
 * (geringste Abrufwahrscheinlichkeit zuerst) und 25 % Schwachstellen samt Kontrast-Block.
 * Was dann noch Zeit hat, festigt die zuletzt gelernten Karten. Die Fragen werden zu
 * Blöcken von 4–8 Fragen je Übung gruppiert, die Blöcke gemischt.
 */

export const DAILY_MINUTES = [10, 15, 20] as const;
export type DailyMinutes = (typeof DAILY_MINUTES)[number];
export const DEFAULT_SECONDS_PER_QUESTION = 12;
export const DUE_SHARE = 0.75;
export const BLOCK_MAX = 8;
export const BLOCK_MIN = 4;
/** Fragen im Kontrast-Block (6–10). */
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

/** Teilt n Fragen in möglichst gleich große Blöcke von höchstens 8. */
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

/** Ordnet Blöcke so, dass möglichst nie zwei Blöcke derselben Übung aufeinander folgen. */
export function interleaveBlocks(blocks: readonly DailyBlock[], rng: Rng): DailyBlock[] {
  const rest = rng.shuffle([...blocks]);
  const out: DailyBlock[] = [];
  while (rest.length > 0) {
    const last = out.at(-1);
    const index = rest.findIndex((b) => b.exercise !== last?.exercise);
    const [next] = rest.splice(index >= 0 ? index : 0, 1);
    if (next) out.push(next);
  }
  return out;
}

export function planDaily(input: DailyInput): DailyPlan {
  const { now, rng } = input;
  const budget = Math.max(0, input.minutes) * 60;
  const secs = (exercise: ExerciseId) =>
    input.secondsPerQuestion[exercise] ?? DEFAULT_SECONDS_PER_QUESTION;
  const active = input.cards.filter((c) => !c.paused);
  const planned: Planned[] = [];
  const asked = new Map<ItemKey, number>();
  let used = 0;

  const add = (card: PlannerCard, kind: DailyKind, limit: number): boolean => {
    const cost = secs(card.exercise);
    if (used + cost > limit) return false;
    if ((asked.get(card.item) ?? 0) >= MAX_PER_ITEM) return false;
    planned.push({ card, kind });
    asked.set(card.item, (asked.get(card.item) ?? 0) + 1);
    used += cost;
    return true;
  };

  // 1. Fällige Karten, unsicherste zuerst.
  const due = active
    .filter((c) => c.due <= now)
    .sort((a, b) => a.retrievability - b.retrievability || a.due - b.due);
  for (const card of due) add(card, 'due', budget * DUE_SHARE);

  // 2. Schwachstellen: ein Kontrast-Block für die stärkste Verwechslung, dann die
  //    niedrigsten Trefferquoten.
  const byItem = new Map(active.map((c) => [c.item, c]));
  const blocks: DailyBlock[] = [];
  const pair = input.contrast.find((p) => byItem.has(p.a) && byItem.has(p.b));
  if (pair) {
    const cost = secs(pair.exercise) * CONTRAST_QUESTIONS;
    if (used + cost <= budget) {
      const half = CONTRAST_QUESTIONS / 2;
      const items = spreadOut(
        rng.shuffle([
          ...Array.from({ length: half }, () => pair.a),
          ...Array.from({ length: CONTRAST_QUESTIONS - half }, () => pair.b),
        ]),
      );
      blocks.push({
        group: `contrast|${pair.exercise}|${pair.a}|${pair.b}`,
        exercise: pair.exercise,
        kind: 'contrast',
        items,
        pair: [pair.a, pair.b],
      });
      used += cost;
    }
  }
  const weak = [...active].sort(
    (a, b) =>
      smoothedAccuracy(input.history.get(a.item)) - smoothedAccuracy(input.history.get(b.item)) ||
      b.introducedAt - a.introducedAt,
  );
  const fresh = weak.filter((c) => !asked.has(c.item));
  for (const card of fresh) add(card, 'weak', budget);

  // 3. Auffüllen mit den zuletzt gelernten Karten.
  const recent = [...active].sort((a, b) => b.introducedAt - a.introducedAt);
  for (let round = 0; round < MAX_PER_ITEM && used < budget; round++) {
    let added = false;
    for (const card of recent) added = add(card, 'fill', budget) || added;
    if (!added) break;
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
