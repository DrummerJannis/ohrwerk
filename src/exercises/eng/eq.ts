import { OCTAVE_BANDS, OCTAVE_Q, THIRD_BANDS, THIRD_Q, type EffectSpec } from '@/audio/effects';
import { pickItem, pickVoice, unique } from '../shared';
import type { ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import {
  ENG_RT_MS,
  engPlayback,
  evaluateAnswer,
  exampleSource,
  onSide,
  pickSource,
  type EngQuestion,
} from './shared';

/**
 * EQ: Welches Band ist auf B angehoben oder abgesenkt? A ist unbearbeitet.
 * Karten `eq:<oct|third>:<Hz>:<up|down>`.
 */
export type BandSet = 'oct' | 'third';
export type EqDirection = 'up' | 'down';

export interface EqKey {
  set: BandSet;
  freq: number;
  direction: EqDirection;
}

const BANDS: Record<BandSet, readonly number[]> = { oct: OCTAVE_BANDS, third: THIRD_BANDS };
const Q: Record<BandSet, number> = { oct: OCTAVE_Q, third: THIRD_Q };
const SETS: readonly BandSet[] = ['oct', 'third'];
const DIRECTIONS: readonly EqDirection[] = ['up', 'down'];

/**
 * Standard-Hub in dB: Absenkungen hört man schwerer als Anhebungen, schmale Bänder schwerer
 * als breite. Deshalb sind Absenkungen tiefer.
 */
export const EQ_GAIN: Record<BandSet, Record<EqDirection, number>> = {
  oct: { up: 10, down: -12 },
  third: { up: 12, down: -15 },
};

export function eqItem(set: BandSet, freq: number, direction: EqDirection): ItemKey {
  return `eq:${set}:${String(freq)}:${direction}`;
}

export function parseEqItem(item: ItemKey): EqKey | null {
  const [kind, set, freq, direction] = item.split(':');
  if (kind !== 'eq' || (set !== 'oct' && set !== 'third')) return null;
  if (direction !== 'up' && direction !== 'down') return null;
  const hz = Number(freq);
  if (!BANDS[set].includes(hz)) return null;
  return { set, freq: hz, direction };
}

function requireKey(item: ItemKey): EqKey {
  const key = parseEqItem(item);
  if (!key) throw new Error(`Keine EQ-Karte: ${item}`);
  return key;
}

/** Hub aus der Einstellung `gainDb` (Betrag), sonst Standard. */
function gainFor(params: ExerciseConfig['params'], key: EqKey): number {
  const value = params?.gainDb;
  const magnitude = typeof value === 'number' && value > 0 ? value : null;
  const fallback = EQ_GAIN[key.set][key.direction];
  if (magnitude === null) return fallback;
  return key.direction === 'up' ? magnitude : -magnitude;
}

/**
 * Höchstens so viele Bänder stehen zur Auswahl. Terzbänder: ein zufälliger Ausschnitt
 * benachbarter Bänder, in dem die Lösung an beliebiger Stelle liegt (verrät also nichts).
 */
export const EQ_MAX_CHOICES: Record<BandSet, number> = { oct: 9, third: 6 };

/** Erlaubte Bänder derselben Art und Richtung, nach Frequenz sortiert. */
function bandPool(config: ExerciseConfig, item: ItemKey, key: EqKey): ItemKey[] {
  const pool = unique([...(config.answerItems ?? config.items), item]);
  return pool
    .map((other) => ({ other, k: parseEqItem(other) }))
    .filter(({ k }) => k?.set === key.set && k.direction === key.direction)
    .sort((x, y) => (x.k?.freq ?? 0) - (y.k?.freq ?? 0))
    .map(({ other }) => other);
}

export function eqEffect(key: EqKey, gainDb: number): EffectSpec {
  return { type: 'eq', freq: key.freq, gainDb, q: Q[key.set] };
}

export const engEq: ExerciseLogic<EngQuestion, ItemKey> = {
  id: 'eng.eq',
  answerMode: 'choice',
  supportsHearing: false,

  allItems: () =>
    SETS.flatMap((set) =>
      DIRECTIONS.flatMap((direction) => BANDS[set].map((freq) => eqItem(set, freq, direction))),
    ),
  isItem: (item) => parseEqItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const key = requireKey(item);
    const voice = pickVoice(config, rng);
    const source = pickSource(rng, config, 'noise');
    // Lautheitsausgleich: Sonst verrät die Gesamtlautstärke, ob angehoben oder abgesenkt wurde.
    const task = onSide(source, 'b', [eqEffect(key, gainFor(config.params, key))], true);
    const pool = bandPool(config, item, key);
    const max = EQ_MAX_CHOICES[key.set];
    if (pool.length <= max) return { item, voice, task, answer: item };
    const index = pool.indexOf(item);
    const start = rng.int(Math.max(0, index - max + 1), Math.min(index, pool.length - max));
    return { item, voice, task, answer: item, options: pool.slice(start, start + max) };
  },

  example(item, params) {
    const key = requireKey(item);
    const task = onSide(
      exampleSource('noise', params),
      'b',
      [eqEffect(key, gainFor(params, key))],
      true,
    );
    return { item, voice: 'piano', task, answer: item };
  },

  /** Bänder derselben Art und Richtung, nach Frequenz sortiert (bei Terzen ein Ausschnitt). */
  choices: (config, q) => q.options ?? bandPool(config, q.item, requireKey(q.item)),

  solution: (q) => q.answer,
  evaluate: (q, answer) => evaluateAnswer(q, answer, (item) => parseEqItem(item) !== null),
  playback: engPlayback,
  answerPlayback: () => null,

  /** Nah beieinander liegende Bänder ähneln sich; andere Richtung zählt halb. */
  similarity(a, b) {
    const x = parseEqItem(a);
    const y = parseEqItem(b);
    if (!x || !y) return 0;
    if (a === b) return 1;
    const distance = Math.abs(Math.log2(x.freq / y.freq));
    const near = Math.max(0, 1 - distance / 4);
    return x.direction === y.direction ? near : near / 2;
  },

  rtThresholdMs: (q) => ENG_RT_MS + (parseEqItem(q.item)?.set === 'third' ? 2000 : 0),
};
