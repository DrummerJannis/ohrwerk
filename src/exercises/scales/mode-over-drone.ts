import type { Musical } from '@/audio/plan';
import { midiOf, type NoteName } from '@/theory/pitch';
import { isScaleId, type ScaleId } from '@/theory/scales';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import { MODES, placeTonic, scaleMusical, scaleRanges, scaleSimilarity } from './items';
import { scaleRun } from './identify';

/** Karte „Kirchentonart über Orgelpunkt“, z. B. `mode:dorisch`. */
export function modeItem(id: ScaleId): ItemKey {
  return `mode:${id}`;
}

export function modeItems(ids: readonly ScaleId[]): ItemKey[] {
  return ids.map(modeItem);
}

export function parseModeItem(item: ItemKey): ScaleId | null {
  const [kind, id, rest] = item.split(':');
  if (kind !== 'mode' || id === undefined || rest !== undefined) return null;
  return isScaleId(id) && MODES.includes(id) ? id : null;
}

export interface ModeQuestion extends BaseQuestion {
  mode: ScaleId;
  tonic: NoteName;
  pitches: number[];
}

/** Schläge, die der Orgelpunkt allein klingt, bevor die Tonleiter einsetzt. */
const DRONE_LEAD = 2;

/** Orgelpunkt (Grundton und Quinte eine Oktave tiefer, leise Fläche) unter einer Tonleiter. */
export function droneMusical(tonic: number, melody: readonly number[]): Musical {
  const line = scaleMusical(melody);
  const length = DRONE_LEAD + (line.length ?? 0);
  const drone = [tonic - 12, tonic - 5].map((pitch) => ({
    beat: 0,
    beats: length,
    pitch,
    vel: 0.45,
    voice: 'pad' as const,
    tag: 'drone',
  }));
  return {
    notes: [...drone, ...line.notes.map((n) => ({ ...n, beat: n.beat + DRONE_LEAD }))],
    length,
  };
}

function requireMode(item: ItemKey): ScaleId {
  const id = parseModeItem(item);
  if (id === null) throw new Error(`Keine Modus-Karte: ${item}`);
  return id;
}

/**
 * Kirchentonart erkennen: Über einem gleichbleibenden Grundton (Drone) erklingt die Tonleiter
 * auf und ab. Gehört wird der Charakter: große Sexte (dorisch), kleine Sekunde (phrygisch) …
 */
export const scaleModeOverDrone: ExerciseLogic<ModeQuestion, ScaleId> = {
  id: 'scale.modeOverDrone',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => modeItems(MODES),
  isItem: (item) => parseModeItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const mode = requireMode(item);
    const voice = pickVoice(config, rng);
    // Platz für die Drone eine Oktave darunter und die Tonleiter darüber.
    const tonic = placeTonic(rng, scaleRanges(config.register, voice), { below: 12, above: 12 });
    return { item, voice, mode, tonic, pitches: scaleRun(tonic, mode, 'both') };
  },

  example(item) {
    const mode = requireMode(item);
    return { item, voice: 'piano', mode, tonic: 'D4', pitches: scaleRun('D4', mode, 'both') };
  },

  choices(config: ExerciseConfig) {
    const ids = new Set(
      (config.answerItems ?? config.items)
        .map(parseModeItem)
        .filter((id): id is ScaleId => id !== null),
    );
    return MODES.filter((m) => ids.has(m));
  },

  solution: (q) => q.mode,

  evaluate(q, answer) {
    const correct = answer === q.mode;
    if (correct) return { correct, score: 1 };
    if (!isScaleId(answer) || !MODES.includes(answer)) return { correct, score: 0 };
    return { correct, score: 0, confusion: { expected: q.item, given: modeItem(answer) } };
  },

  playback(q) {
    const tonic = midiOf(q.tonic);
    return {
      main: droneMusical(tonic, q.pitches),
      reference: droneMusical(tonic, [tonic]),
      canArpeggiate: false,
      tempo: 100,
    };
  },

  answerPlayback(q, answer) {
    if (!isScaleId(answer) || !MODES.includes(answer)) return null;
    return droneMusical(midiOf(q.tonic), scaleRun(q.tonic, answer, 'both'));
  },

  similarity(a, b) {
    const x = parseModeItem(a);
    const y = parseModeItem(b);
    return x === null || y === null ? 0 : scaleSimilarity(x, y);
  },

  rtThresholdMs: () => 4000,
};
