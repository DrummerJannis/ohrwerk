import type { AbSide, AbSource, AbTask, EffectSpec } from '@/audio/effects';
import type { Musical } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import { stringParam } from '../shared';
import type { BaseQuestion, Evaluation, ExerciseConfig, ItemKey, Playback } from '../types';
import { LOOP_BEATS, mixLoop } from './loop';

/** Tontechnisches Hören (Phase 11): gemeinsame Bausteine der `eng.*`-Übungen. */

export type SourceChoice = 'noise' | 'loop' | 'mixed';

/** Jede Frage trägt ihren Vergleich und die richtige Antwort als Daten. */
export interface EngQuestion extends BaseQuestion {
  task: AbTask;
  /** Richtige Antwort (Auswahl-Wert). */
  answer: string;
  /** Feste Antwortmöglichkeiten dieser Frage (z. B. ein Ausschnitt der Terzbänder). */
  options?: string[];
}

export const SIDES: readonly AbSide[] = ['a', 'b'];

export function sourceParam(config: ExerciseConfig, fallback: SourceChoice): SourceChoice {
  const value = stringParam(config, 'source', fallback);
  return value === 'noise' || value === 'loop' || value === 'mixed' ? value : fallback;
}

/** Quelle nach Einstellung: Rauschen, ein neuer Loop oder zufällig eins von beiden. */
export function pickSource(rng: Rng, config: ExerciseConfig, fallback: SourceChoice): AbSource {
  const choice = sourceParam(config, fallback);
  const kind = choice === 'mixed' ? (rng.chance(0.5) ? 'noise' : 'loop') : choice;
  if (kind === 'noise') return { kind: 'noise' };
  const loop = mixLoop(rng);
  return { kind: 'loop', music: loop.music, tempo: loop.tempo };
}

/**
 * Feste Quelle für Lernheft-Beispiele: nach der Einstellung der Einheit (`source`), sonst
 * `fallback`. „Gemischt“ wird im Beispiel zum Rauschen.
 */
export function exampleSource(
  fallback: 'noise' | 'loop',
  params?: ExerciseConfig['params'],
): AbSource {
  const wanted = params?.source;
  const kind =
    wanted === 'loop' || wanted === 'noise' ? wanted : wanted === 'mixed' ? 'noise' : fallback;
  if (kind === 'noise') return { kind: 'noise' };
  const loop = mixLoop(createRng(1));
  return { kind: 'loop', music: loop.music, tempo: loop.tempo };
}

/** Die unbearbeitete Quelle als Musik (zum Abspielen ohne Vergleich). */
export function sourceMusical(source: AbSource): { music: Musical; tempo: number } {
  if (source.kind === 'loop') return { music: source.music, tempo: source.tempo };
  return {
    music: { notes: [{ beat: 0, beats: LOOP_BEATS, pitch: 60, voice: 'noisePink', vel: 0.5 }] },
    tempo: 120,
  };
}

export function task(
  source: AbSource,
  a: EffectSpec[],
  b: EffectSpec[],
  matchLoudness = false,
): AbTask {
  return { source, a, b, matchLoudness };
}

/** Ein Effekt auf Seite `side`, die andere bleibt unbearbeitet. */
export function onSide(
  source: AbSource,
  side: AbSide,
  effect: EffectSpec[],
  matchLoudness: boolean,
): AbTask {
  return side === 'a'
    ? task(source, effect, [], matchLoudness)
    : task(source, [], effect, matchLoudness);
}

export function engPlayback(q: EngQuestion): Playback {
  const { music, tempo } = sourceMusical(q.task.source);
  return { main: music, ab: q.task, canArpeggiate: false, tempo };
}

/** Richtig, wenn die Antwort stimmt; Verwechslung nur, wenn Antworten Karten sind. */
export function evaluateAnswer(
  q: EngQuestion,
  answer: unknown,
  isItem: (value: ItemKey) => boolean,
): Evaluation {
  const correct = answer === q.answer;
  if (correct) return { correct, score: 1 };
  if (typeof answer === 'string' && isItem(answer) && isItem(q.answer)) {
    return { correct, score: 0, confusion: { expected: q.answer, given: answer } };
  }
  return { correct, score: 0 };
}

/** Lange Antwortzeit: Vor der Antwort läuft der Vergleich A, B, A, B (10 s). */
export const ENG_RT_MS = 6000;
