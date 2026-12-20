import type { Musical } from '@/audio/plan';
import { pickItem, pickVoice, rangeFor } from '../shared';
import type { BaseQuestion, ExerciseLogic, ItemKey } from '../types';
import { parseIntPart, pickLow, twoTones } from './shared';

/**
 * Sauber oder verstimmt?
 * - `inton:ref:<cent>`: erst ein Referenzton, dann derselbe Ton – sauber, zu tief oder zu hoch.
 * - `inton:drone:<cent>`: über einem liegenden Grundton (Drone) erklingt Oktave, Quinte oder
 *   Duodezime – sauber oder verstimmt. Schwebungen verraten die Verstimmung.
 */
export type IntonationMode = 'ref' | 'drone';
export type Tuning = 'flat' | 'in' | 'sharp';

export const REF_CENTS = [50, 35, 25, 15, 10] as const;
export const DRONE_CENTS = [25, 15, 10, 5, 3] as const;
const CENTS: Record<IntonationMode, readonly number[]> = { ref: REF_CENTS, drone: DRONE_CENTS };
const TUNINGS: readonly Tuning[] = ['flat', 'in', 'sharp'];
/** Intervalle über der Drone: Quinte, Oktave, Duodezime. */
const DRONE_INTERVALS = [7, 12, 19] as const;

export function intonationItem(mode: IntonationMode, cents: number): ItemKey {
  return `inton:${mode}:${String(cents)}`;
}

export function parseIntonationItem(item: ItemKey): { mode: IntonationMode; cents: number } | null {
  const [kind, mode, value] = item.split(':');
  if (kind !== 'inton' || (mode !== 'ref' && mode !== 'drone')) return null;
  const cents = parseIntPart(value);
  return cents !== null && CENTS[mode].includes(cents) ? { mode, cents } : null;
}

export interface IntonationQuestion extends BaseQuestion {
  mode: IntonationMode;
  /** Grundton der Drone bzw. der Referenzton. */
  root: number;
  /** Gemeinter Ton (sauber). */
  target: number;
  /** Abweichung in Cent (negativ = zu tief). */
  deviation: number;
  tuning: Tuning;
}

function requireIntonation(item: ItemKey) {
  const key = parseIntonationItem(item);
  if (!key) throw new Error(`Keine Intonations-Karte: ${item}`);
  return key;
}

const DRONE_VOICE = 'organ';

function deviationFor(tuning: Tuning, cents: number): number {
  return tuning === 'in' ? 0 : tuning === 'sharp' ? cents : -cents;
}

function droneMusical(root: number, beats: number): Musical {
  return {
    notes: [
      { beat: 0, beats, pitch: root, voice: DRONE_VOICE, vel: 0.45, tag: 'drone' },
      { beat: 0, beats, pitch: root - 12, voice: DRONE_VOICE, vel: 0.3, tag: 'drone' },
    ],
    length: beats,
  };
}

function questionMusical(q: IntonationQuestion, deviation: number): Musical {
  const tone = q.target + deviation / 100;
  if (q.mode === 'ref') return twoTones(q.root, tone, 1.75, 0.5);
  const drone = droneMusical(q.root, 6);
  return {
    notes: [...drone.notes, { beat: 1.5, beats: 4, pitch: tone, tag: 'tone' }],
    markers: [{ beat: 1.5, id: 'tone' }],
    length: 6,
  };
}

export const pitchIntonation: ExerciseLogic<IntonationQuestion, Tuning> = {
  id: 'pitch.intonation',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => [
    ...REF_CENTS.map((c) => intonationItem('ref', c)),
    ...DRONE_CENTS.map((c) => intonationItem('drone', c)),
  ],
  isItem: (item) => parseIntonationItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const { mode, cents } = requireIntonation(item);
    const voice = pickVoice(config, rng);
    const tuning = rng.pick(TUNINGS);
    const range = rangeFor(config.register, voice);
    if (mode === 'ref') {
      const root = pickLow(rng, { low: range.low + 1, high: range.high - 1 }, 0);
      return {
        item,
        voice,
        mode,
        root,
        target: root,
        deviation: deviationFor(tuning, cents),
        tuning,
      };
    }
    const interval = rng.pick(DRONE_INTERVALS);
    // Drone in der kleinen Oktave, der Ton darüber in der Lage der Klangfarbe.
    const low = Math.max(43, range.low - interval);
    const root = rng.int(low, Math.max(low, Math.min(55, range.high - interval)));
    return {
      item,
      voice,
      mode,
      root,
      target: root + interval,
      deviation: deviationFor(tuning, cents),
      tuning,
    };
  },

  example(item) {
    const { mode, cents } = requireIntonation(item);
    return mode === 'ref'
      ? { item, voice: 'organ', mode, root: 64, target: 64, deviation: cents, tuning: 'sharp' }
      : { item, voice: 'organ', mode, root: 48, target: 60, deviation: cents, tuning: 'sharp' };
  },

  choices: () => [...TUNINGS],

  solution: (q) => q.tuning,

  evaluate(q, answer) {
    const correct = answer === q.tuning;
    return { correct, score: correct ? 1 : 0 };
  },

  playback: (q) => ({
    main: questionMusical(q, q.deviation),
    reference: q.mode === 'ref' ? twoTones(q.root, q.root, 1.75, 0.5) : droneMusical(q.root, 3),
    canArpeggiate: false,
    tempo: 80,
  }),

  /** „Deine Antwort“: so hätte es geklungen, wenn deine Antwort gestimmt hätte. */
  answerPlayback(q, answer) {
    if (!TUNINGS.includes(answer)) return null;
    return questionMusical(q, deviationFor(answer, requireIntonation(q.item).cents));
  },

  similarity(a, b) {
    const x = parseIntonationItem(a);
    const y = parseIntonationItem(b);
    if (!x || !y) return 0;
    if (a === b) return 1;
    const closeness = 1 - Math.abs(Math.log(x.cents / y.cents)) / Math.log(10);
    return Math.max(0, x.mode === y.mode ? closeness : closeness * 0.5);
  },

  rtThresholdMs: (q) => (q.mode === 'drone' ? 5000 : 4000),
};
