import type { RhythmVocab } from '@/generators/rhythm';

/**
 * Stufen des Rhythmusdiktats (Kurs „Rhythmus“). Jede Stufe bringt neue Bausteine (`focus`),
 * die in jeder Frage mindestens einmal vorkommen, und nimmt Bekanntes mit.
 */
export interface DictationLevel {
  id: string;
  meters: readonly string[];
  bars: number;
  /** Tempo in Viertel-Schlägen pro Minute (bei 6/8: punktierte Viertel × 1,5). */
  tempo: readonly [number, number];
  vocab: RhythmVocab;
}

const w = (id: string, weight: number) => ({ id, weight });

const COMPOUND_EXAM = [
  w('c.q.', 2),
  w('c.q8', 3),
  w('c.8q', 1),
  w('c.888', 3),
  w('c.8r88', 1),
  w('c.8.168', 2),
  w('c.881616', 1),
  w('c.h.', 1),
  w('c.q.~', 1),
];

export const DICTATION_LEVELS: readonly DictationLevel[] = [
  {
    id: 'quarter',
    meters: ['4/4', '3/4', '2/4'],
    bars: 2,
    tempo: [72, 92],
    vocab: { cells: [w('q', 4), w('h', 2), w('h.', 1), w('w', 1)], focus: ['h', 'h.', 'w'] },
  },
  {
    id: 'eighth',
    meters: ['4/4', '3/4', '2/4'],
    bars: 2,
    tempo: [72, 88],
    vocab: { cells: [w('q', 3), w('88', 4), w('h', 1)], focus: ['88'] },
  },
  {
    id: 'rest',
    meters: ['4/4', '3/4', '2/4'],
    bars: 2,
    tempo: [72, 88],
    vocab: {
      cells: [w('q', 3), w('88', 2), w('h', 1), w('qr', 3), w('8r8', 2), w('88r', 2)],
      focus: ['qr', '8r8', '88r'],
    },
  },
  {
    id: 'dotted',
    meters: ['4/4', '3/4', '2/4'],
    bars: 2,
    tempo: [72, 88],
    vocab: {
      cells: [w('q', 3), w('88', 2), w('h', 1), w('qr', 1), w('q.8', 4)],
      focus: ['q.8'],
    },
  },
  {
    id: 'sixteenth',
    meters: ['4/4', '2/4', '3/4'],
    bars: 2,
    tempo: [60, 76],
    vocab: { cells: [w('q', 3), w('88', 2), w('h', 1), w('16x4', 4)], focus: ['16x4'] },
  },
  {
    id: 'mixed16',
    meters: ['4/4', '2/4', '3/4'],
    bars: 2,
    tempo: [60, 72],
    vocab: {
      cells: [w('q', 2), w('88', 2), w('16x4', 2), w('81616', 3), w('16168', 3), w('16816', 2)],
      focus: ['81616', '16168', '16816'],
    },
  },
  {
    id: 'dotted8',
    meters: ['4/4', '2/4', '3/4'],
    bars: 2,
    tempo: [60, 72],
    vocab: {
      cells: [w('q', 2), w('88', 2), w('16x4', 1), w('81616', 1), w('8.16', 4), w('168.', 2)],
      focus: ['8.16', '168.'],
    },
  },
  {
    id: 'syncope',
    meters: ['4/4', '2/4'],
    bars: 2,
    tempo: [66, 80],
    vocab: {
      cells: [w('q', 2), w('88', 2), w('h', 1), w('8q8', 4), w('16816', 2), w('8r8', 2)],
      focus: ['8q8', '16816'],
    },
  },
  {
    id: 'tie',
    meters: ['4/4', '3/4'],
    bars: 2,
    tempo: [66, 80],
    vocab: {
      cells: [w('q', 3), w('88', 2), w('h', 1), w('8q8', 1), w('q~', 2), w('88~', 3)],
      focus: ['q~', '88~'],
    },
  },
  {
    id: 'triplet',
    meters: ['4/4', '3/4', '2/4'],
    bars: 2,
    tempo: [66, 80],
    vocab: {
      cells: [w('q', 3), w('88', 2), w('h', 1), w('t888', 4), w('t8r88', 1), w('tq8', 2)],
      focus: ['t888', 'tq8', 't8r88'],
    },
  },
  {
    id: 'tuplets',
    meters: ['4/4', '2/4'],
    bars: 2,
    tempo: [60, 72],
    vocab: {
      cells: [
        w('q', 2),
        w('88', 1),
        w('16x4', 1),
        w('t888', 2),
        w('tqqq', 3),
        w('t16x6', 2),
        w('8t16', 2),
      ],
      focus: ['tqqq', 't16x6', '8t16'],
    },
  },
  {
    id: 'quint',
    meters: ['4/4', '2/4'],
    bars: 2,
    tempo: [52, 66],
    vocab: {
      cells: [w('q', 3), w('88', 1), w('16x4', 2), w('t888', 2), w('q5', 3), w('q7', 2)],
      focus: ['q5', 'q7'],
    },
  },
  {
    id: 'exam',
    meters: ['4/4', '3/4', '6/8'],
    bars: 4,
    tempo: [66, 84],
    vocab: {
      cells: [
        w('q', 3),
        w('88', 3),
        w('h', 1),
        w('qr', 1),
        w('8r8', 1),
        w('q.8', 2),
        w('16x4', 1),
        w('81616', 1),
        w('16168', 1),
        w('8.16', 2),
        w('8q8', 1),
        w('88~', 1),
        w('t888', 1),
        ...COMPOUND_EXAM,
      ],
      maxRestsPerBar: 1,
    },
  },
  // ── Meisterschaft (D-128) ─────────────────────────────────────────────────
  {
    id: 'compound',
    meters: ['6/8', '9/8', '12/8'],
    bars: 2,
    tempo: [54, 72],
    vocab: { cells: COMPOUND_EXAM, focus: ['c.8.168', 'c.881616', 'c.q.~'] },
  },
  {
    id: 'odd',
    meters: ['5/8', '7/8', '5/4'],
    bars: 2,
    tempo: [72, 96],
    vocab: {
      cells: [
        w('q', 3),
        w('88', 3),
        w('qr', 1),
        w('16x4', 1),
        w('8.16', 1),
        w('c.q.', 2),
        w('c.q8', 2),
        w('c.8q', 1),
        w('c.888', 2),
      ],
    },
  },
  {
    id: 'master',
    meters: ['4/4', '3/4', '6/8', '12/8', '5/8', '7/8'],
    bars: 4,
    tempo: [66, 92],
    vocab: {
      cells: [
        w('q', 3),
        w('88', 3),
        w('h', 1),
        w('qr', 1),
        w('8r8', 1),
        w('q.8', 2),
        w('16x4', 1),
        w('81616', 1),
        w('16168', 1),
        w('16816', 1),
        w('8.16', 2),
        w('168.', 1),
        w('8q8', 2),
        w('88~', 1),
        w('q~', 1),
        w('t888', 1),
        w('tq8', 1),
        ...COMPOUND_EXAM,
      ],
      maxRestsPerBar: 1,
    },
  },
];

const BY_ID = new Map(DICTATION_LEVELS.map((l) => [l.id, l]));

export function dictationLevel(id: string): DictationLevel | null {
  return BY_ID.get(id) ?? null;
}
