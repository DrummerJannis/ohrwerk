import type { PitchedVoice } from '@/audio/types';
import type { SequenceEntry, SessionPart, SessionSpec } from '@/exercises/runner/session';
import type { ExerciseId, ItemKey, ParamValue, Register } from '@/exercises/types';
import type { DailyBlock, DailyPlan } from './daily';

/** Gruppe gleicher Übungsangaben: Übung plus Zusatzangaben (Karten derselben Gruppe mischen sich). */
export function cardGroup(
  exercise: ExerciseId,
  params: Readonly<Record<string, ParamValue>> | null | undefined,
): string {
  if (!params) return exercise;
  const keys = Object.keys(params).sort();
  if (keys.length === 0) return exercise;
  return `${exercise}|${JSON.stringify(keys.map((k) => [k, params[k]]))}`;
}

/** Wie eine Gruppe im Tagestraining gefragt wird. */
export interface DailyGroupConfig {
  exercise: ExerciseId;
  voices: readonly PitchedVoice[];
  register: Register;
  params: Readonly<Record<string, ParamValue>> | null;
  /** Alle gelernten Karten der Gruppe: Sie stehen als Antworten zur Auswahl. */
  known: readonly ItemKey[];
}

/** Gruppe, aus der ein Block seine Einstellungen nimmt (bei Kontrast: die der ersten Karte). */
export type DailyGroupLookup = (block: DailyBlock) => DailyGroupConfig | null;

/**
 * Baut aus dem Tagesplan die Sitzung: ein Teil je Gruppe (Antworten: alles Gelernte der
 * Gruppe), ein eigener Teil je Kontrast-Paar (nur die beiden Antworten), feste Reihenfolge.
 */
export function dailySessionSpec(
  plan: DailyPlan,
  lookup: DailyGroupLookup,
  seed: number,
): SessionSpec | null {
  const parts: SessionPart[] = [];
  const partIndex = new Map<string, number>();
  const sequence: SequenceEntry[] = [];

  for (const block of plan.blocks) {
    const group = lookup(block);
    if (!group) continue;
    let index = partIndex.get(block.group);
    if (index === undefined) {
      const answers = block.pair ? [...block.pair] : [...group.known];
      parts.push({
        exercise: block.exercise,
        config: {
          items: [],
          answerItems: answers,
          voices: group.voices,
          register: group.register,
          ...(group.params ? { params: group.params } : {}),
        },
      });
      index = parts.length - 1;
      partIndex.set(block.group, index);
    }
    const part = parts[index];
    if (!part) continue;
    const items = new Set(part.config.items);
    for (const item of block.items) {
      items.add(item);
      sequence.push({ item, part: index });
    }
    parts[index] = { ...part, config: { ...part.config, items: [...items] } };
  }

  if (sequence.length === 0) return null;
  return {
    parts,
    sequence,
    count: sequence.length,
    seed,
    retryWrong: true,
    passAt: 0,
    tempo: false,
    rtGoalMs: null,
    maxReplays: null,
    allowSlower: true,
  };
}
