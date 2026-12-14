import { db, type AttemptRecord } from '@/data/db';
import { markGold } from '@/data/repos';
import { exerciseLogic, hasExercise } from '@/exercises/registry';
import type { BaseQuestion, ItemKey } from '@/exercises/types';
import { unitItems } from '@/learning/courses/lessons';
import { MASTERY_WINDOW, masteryOf, unitIsGold, type MasteryAttempt } from '@/learning/srs/mastery';
import { isDue } from '@/learning/srs/srs';
import { availableUnits, courseById } from './catalog';

/** Die letzten Versuche einer Karte (neueste zuerst, ohne Wiederholungen) für die Meisterung. */
function recentForMastery(attempts: readonly AttemptRecord[]): MasteryAttempt[] {
  return attempts
    .filter((a) => !a.retry && hasExercise(a.exercise))
    .sort((a, b) => b.at - a.at)
    .slice(0, MASTERY_WINDOW)
    .map((a) => ({
      correct: a.correct,
      rtMs: a.rtMs,
      thresholdMs: exerciseLogic(a.exercise).rtThresholdMs(a.question as BaseQuestion),
    }));
}

/** Ist eine Karte gemeistert? (Karte und die letzten Versuche aus der Datenbank.) */
export async function itemMastered(item: ItemKey): Promise<boolean> {
  const card = await db.cards.get(item);
  if (!card) return false;
  const attempts = await db.attempts.where('item').equals(item).toArray();
  return masteryOf(card, recentForMastery(attempts)).mastered;
}

export interface CardOverview {
  total: number;
  due: number;
  mastered: number;
  paused: number;
}

/** Überblick über alle Lernkarten (für die Statistik). */
export async function cardOverview(now = Date.now()): Promise<CardOverview> {
  const [cards, attempts] = await Promise.all([db.cards.toArray(), db.attempts.toArray()]);
  const byItem = new Map<ItemKey, AttemptRecord[]>();
  for (const a of attempts) {
    const list = byItem.get(a.item);
    if (list) list.push(a);
    else byItem.set(a.item, [a]);
  }
  let due = 0;
  let mastered = 0;
  let paused = 0;
  for (const card of cards) {
    if (card.paused) paused += 1;
    if (isDue(card, now)) due += 1;
    if (masteryOf(card, recentForMastery(byItem.get(card.item) ?? [])).mastered) mastered += 1;
  }
  return { total: cards.length, due, mastered, paused };
}

/**
 * Prüft alle abgeschlossenen Einheiten ohne Gold und vergibt Gold, wenn jede Karte der
 * Einheit gemeistert ist. Gibt die neu vergoldeten Einheiten zurück.
 */
export async function refreshGold(now = Date.now()): Promise<string[]> {
  const rows = await db.unitProgress.toArray();
  const candidates = rows.filter((r) => r.completedAt !== null && r.goldAt === null);
  if (candidates.length === 0) return [];
  const cache = new Map<ItemKey, boolean>();
  const mastered = async (item: ItemKey) => {
    const known = cache.get(item);
    if (known !== undefined) return known;
    const value = await itemMastered(item);
    cache.set(item, value);
    return value;
  };
  const golden: string[] = [];
  for (const row of candidates) {
    const course = courseById(row.courseId);
    const slug = row.unitId.slice(row.courseId.length + 1);
    const unit = course ? availableUnits(course).find((u) => u.slug === slug) : undefined;
    if (!unit) continue;
    const items = unitItems(unit);
    const flags = new Map<ItemKey, boolean>();
    for (const item of items) flags.set(item, await mastered(item));
    if (unitIsGold(items, (item) => flags.get(item) === true)) golden.push(row.unitId);
  }
  await markGold(golden, now);
  return golden;
}

let started = false;

/** Einmal beim App-Start (vergibt Gold auch nachträglich, z. B. für Phase-3-Fortschritt). */
export function refreshGoldOnce(): void {
  if (started) return;
  started = true;
  void refreshGold().catch(() => undefined);
}
