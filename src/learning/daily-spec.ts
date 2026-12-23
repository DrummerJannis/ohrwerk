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

/** Übungen, bei denen die Klangfarbe frei wechseln darf: Der Name hängt nicht am Instrument. */
const VARIETY_EXERCISES: ReadonlySet<ExerciseId> = new Set<ExerciseId>([
  'interval.identify',
  'chord.quality',
  'chord.inversion',
  'scale.identify',
  'degree.single',
  'harmony.cadenceType',
]);
/** Weitere Klangfarben für sichere Karten (beide klar im Anschlag, ohne Ladezeit). */
const VARIETY_VOICES: readonly PitchedVoice[] = ['epiano', 'organ'];
/** Ab dieser Stabilität (Tage) gilt eine Karte als sicher. */
export const VARIETY_STABLE_DAYS = 21;
/** So viele Karten einer Gruppe müssen sicher sitzen. */
const VARIETY_SHARE = 0.6;

/**
 * Klangfarben im Tagestraining (D-135): Sitzt eine Gruppe sicher, klingt sie auch mal nach
 * E-Piano oder Orgel; in der Hälfte der Fragen bleibt die gewohnte Stimme. Wechselnde
 * Klangfarben lösen das Erkennen vom Instrument – wer eine Quinte nur am Klavier erkennt,
 * kennt sie noch nicht ganz.
 */
export function dailyVoices(
  exercise: ExerciseId,
  stabilities: readonly number[],
  defaultVoice: PitchedVoice,
): PitchedVoice[] {
  if (!VARIETY_EXERCISES.has(exercise) || stabilities.length === 0) return [defaultVoice];
  const stable = stabilities.filter((s) => s >= VARIETY_STABLE_DAYS).length;
  if (stable < stabilities.length * VARIETY_SHARE) return [defaultVoice];
  const others = VARIETY_VOICES.filter((v) => v !== defaultVoice);
  return [...others.map(() => defaultVoice), ...others];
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
