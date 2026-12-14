import { toneMusical } from '@/audio/plan';
import { keysUpTo } from '@/theory/keys';
import { chromaOf } from '@/theory/pitch';
import { twoTones, circularDistance, parseIntPart } from '../pitch/shared';
import { pickItem, pickVoice } from '../shared';
import type { AnswerMode, BaseQuestion, ExerciseLogic, ItemKey } from '../types';

/**
 * Musiklehre an der Klaviatur (Kurs „Musiklehre“, Einheiten 1–3 und 7):
 * - `keys:find:<pc>`: Taste zu einem Namen zeigen (Klaviatur)
 * - `keys:name:<pc>`: markierte Taste benennen (Auswahl)
 * - `keys:step:<half|whole>`: Halb- oder Ganzton zwischen zwei markierten Tasten (Auswahl)
 * - `keys:above:<half|whole>`: Halb- oder Ganzton über einer Taste zeigen (Klaviatur)
 * - `keys:degree:<2–7>`: Stufe einer Durtonleiter zeigen (Klaviatur)
 * - `keys:plan:<1–7>`: Bauplan der Durtonleiter – Halb- oder Ganzton von Stufe n zu n+1 (Auswahl)
 */
export type KeysKind = 'find' | 'name' | 'step' | 'above' | 'degree' | 'plan';
export type StepSize = 'half' | 'whole';

export const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11, 12] as const;
export const WHITE_PCS = [0, 2, 4, 5, 7, 9, 11] as const;
export const BLACK_PCS = [1, 3, 6, 8, 10] as const;
const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const STEP_SIZES: readonly StepSize[] = ['half', 'whole'];
/** Tonarten für Stufen und Bauplan: bis zu drei Vorzeichen. */
const SCALE_KEYS = keysUpTo(3, 'major');

export interface KeysKey {
  kind: KeysKind;
  /** Tonklasse, Schritt oder Stufe je nach Art. */
  value: number | StepSize;
}

export function keysItem(kind: KeysKind, value: number | StepSize): ItemKey {
  return `keys:${kind}:${String(value)}`;
}

export function parseKeysItem(item: ItemKey): KeysKey | null {
  const [prefix, kind, raw] = item.split(':');
  if (prefix !== 'keys' || raw === undefined) return null;
  switch (kind) {
    case 'find':
    case 'name': {
      const pc = parseIntPart(raw);
      return pc !== null && pc >= 0 && pc <= 11 ? { kind, value: pc } : null;
    }
    case 'step':
    case 'above':
      return raw === 'half' || raw === 'whole' ? { kind, value: raw } : null;
    case 'degree': {
      const n = parseIntPart(raw);
      return n !== null && n >= 2 && n <= 7 ? { kind, value: n } : null;
    }
    case 'plan': {
      const n = parseIntPart(raw);
      return n !== null && n >= 1 && n <= 7 ? { kind, value: n } : null;
    }
    default:
      return null;
  }
}

export interface KeysQuestion extends BaseQuestion {
  kind: KeysKind;
  /** Sichtbarer Ausschnitt der Klaviatur (MIDI, inklusive). */
  low: number;
  high: number;
  /** Bezugstaste (Startton, Grundton der Tonart) oder null. */
  root: number | null;
  /** Hervorgehobene Tasten (zu benennen oder zu vergleichen). */
  marked: number[];
  /** Gesuchte Taste bei Klaviatur-Antworten. */
  target: number | null;
  /** Richtige Auswahl bei Auswahl-Antworten. */
  answer: string | null;
  /** Geschriebene Tonklasse für die Frage (z. B. „C#“ oder „Db“). */
  spelling: string | null;
  /** Grundton der Durtonleiter (z. B. „D“). */
  tonic: string | null;
  degree: number | null;
  step: StepSize | null;
}

function requireKeys(item: ItemKey): KeysKey {
  const key = parseKeysItem(item);
  if (!key) throw new Error(`Keine Klaviatur-Karte: ${item}`);
  return key;
}

function stepSemitones(step: StepSize): number {
  return step === 'half' ? 1 : 2;
}

const VIEW_LOW = 60;
const VIEW_HIGH = 83;

function base(item: ItemKey, voice: KeysQuestion['voice'], kind: KeysKind): KeysQuestion {
  return {
    item,
    voice,
    kind,
    low: VIEW_LOW,
    high: VIEW_HIGH,
    root: null,
    marked: [],
    target: null,
    answer: null,
    spelling: null,
    tonic: null,
    degree: null,
    step: null,
  };
}

function scaleView(tonicMidi: number): { low: number; high: number } {
  return { low: tonicMidi - 5, high: tonicMidi + 16 };
}

export const KEYBOARD_KINDS: readonly KeysKind[] = ['find', 'above', 'degree'];

export const theoryKeys: ExerciseLogic<KeysQuestion, number | string> = {
  id: 'theory.keys',
  answerMode: 'keyboard',
  answerModeFor: (q): AnswerMode => (KEYBOARD_KINDS.includes(q.kind) ? 'keyboard' : 'choice'),
  supportsHearing: false,

  allItems: () => [
    ...Array.from({ length: 12 }, (_, pc) => keysItem('find', pc)),
    ...Array.from({ length: 12 }, (_, pc) => keysItem('name', pc)),
    ...STEP_SIZES.map((s) => keysItem('step', s)),
    ...STEP_SIZES.map((s) => keysItem('above', s)),
    ...[2, 3, 4, 5, 6, 7].map((n) => keysItem('degree', n)),
    ...[1, 2, 3, 4, 5, 6, 7].map((n) => keysItem('plan', n)),
  ],
  isItem: (item) => parseKeysItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const key = requireKeys(item);
    const voice = pickVoice(config, rng);
    const q = base(item, voice, key.kind);
    switch (key.kind) {
      case 'find': {
        const pc = key.value as number;
        const spelling = (rng.chance(0.5) ? SHARP : FLAT)[pc] ?? 'C';
        return { ...q, target: VIEW_LOW + pc, spelling };
      }
      case 'name': {
        const pc = key.value as number;
        return { ...q, marked: [VIEW_LOW + pc + (rng.chance(0.5) ? 0 : 12)], answer: String(pc) };
      }
      case 'step': {
        const step = key.value as StepSize;
        const root = rng.int(VIEW_LOW, VIEW_HIGH - 2);
        return { ...q, root, marked: [root, root + stepSemitones(step)], answer: step, step };
      }
      case 'above': {
        const step = key.value as StepSize;
        const root = rng.int(VIEW_LOW, VIEW_HIGH - 4);
        return { ...q, root, marked: [root], target: root + stepSemitones(step), step };
      }
      case 'degree':
      case 'plan': {
        const degree = key.value as number;
        const scaleKey = rng.pick(SCALE_KEYS);
        const tonicMidi = VIEW_LOW + chromaOf(scaleKey.tonic);
        const view = scaleView(tonicMidi);
        if (key.kind === 'degree') {
          return {
            ...q,
            ...view,
            root: tonicMidi,
            marked: [tonicMidi],
            target: tonicMidi + (MAJOR_STEPS[degree - 1] ?? 0),
            tonic: scaleKey.tonic,
            degree,
          };
        }
        const from = tonicMidi + (MAJOR_STEPS[degree - 1] ?? 0);
        const to = tonicMidi + (MAJOR_STEPS[degree] ?? 12);
        const step: StepSize = to - from === 1 ? 'half' : 'whole';
        return {
          ...q,
          ...view,
          root: tonicMidi,
          marked: [from, to],
          answer: step,
          tonic: scaleKey.tonic,
          degree,
          step,
        };
      }
    }
  },

  example(item) {
    const key = requireKeys(item);
    const q = base(item, 'piano', key.kind);
    switch (key.kind) {
      case 'find':
        return {
          ...q,
          target: VIEW_LOW + (key.value as number),
          spelling: SHARP[key.value as number] ?? 'C',
        };
      case 'name':
        return { ...q, marked: [VIEW_LOW + (key.value as number)], answer: String(key.value) };
      case 'step':
        return {
          ...q,
          root: 64,
          marked: [64, 64 + stepSemitones(key.value as StepSize)],
          answer: key.value as StepSize,
          step: key.value as StepSize,
        };
      case 'above':
        return {
          ...q,
          root: 64,
          marked: [64],
          target: 64 + stepSemitones(key.value as StepSize),
          step: key.value as StepSize,
        };
      case 'degree':
        return {
          ...q,
          ...scaleView(60),
          root: 60,
          marked: [60],
          target: 60 + (MAJOR_STEPS[(key.value as number) - 1] ?? 0),
          tonic: 'C',
          degree: key.value as number,
        };
      case 'plan': {
        const n = key.value as number;
        const from = 60 + (MAJOR_STEPS[n - 1] ?? 0);
        const to = 60 + (MAJOR_STEPS[n] ?? 12);
        const step: StepSize = to - from === 1 ? 'half' : 'whole';
        return {
          ...q,
          ...scaleView(60),
          root: 60,
          marked: [from, to],
          answer: step,
          tonic: 'C',
          degree: n,
          step,
        };
      }
    }
  },

  choices(config, q) {
    if (q.kind === 'name') {
      const pcs = new Set(
        (config.answerItems ?? config.items)
          .map(parseKeysItem)
          .filter((k) => k?.kind === 'name')
          .map((k) => k?.value as number),
      );
      if (q.answer !== null) pcs.add(Number(q.answer));
      return [...pcs].sort((a, b) => a - b).map(String);
    }
    return [...STEP_SIZES];
  },

  solution: (q) => q.target ?? q.answer ?? '',

  evaluate(q, answer) {
    let correct: boolean;
    if (q.target !== null) {
      if (typeof answer !== 'number') return { correct: false, score: 0 };
      // Taste finden und Stufe zeigen: jede Oktave zählt; Halb-/Ganzton darüber: genau.
      correct =
        q.kind === 'above' ? answer === q.target : ((answer % 12) + 12) % 12 === q.target % 12;
    } else {
      correct = answer === q.answer;
    }
    if (correct) return { correct, score: 1 };
    if (q.kind === 'name' && typeof answer === 'string') {
      const given = keysItem('name', Number(answer));
      if (parseKeysItem(given))
        return { correct, score: 0, confusion: { expected: q.item, given } };
    }
    return { correct, score: 0 };
  },

  playback(q) {
    let main;
    if (q.target !== null) {
      main = q.root !== null ? twoTones(q.root, q.target, 1.25, 0.5) : toneMusical(q.target, 2);
    } else if (q.marked.length >= 2) {
      main = twoTones(q.marked[0] ?? 60, q.marked[1] ?? 60, 1.25, 0.5);
    } else {
      main = toneMusical(q.marked[0] ?? 60, 2);
    }
    return { main, canArpeggiate: false, tempo: 90, autoPlay: false };
  },

  answerPlayback(q, answer) {
    if (typeof answer !== 'number') return null;
    return q.root !== null ? twoTones(q.root, answer, 1.25, 0.5) : toneMusical(answer, 2);
  },

  similarity(a, b) {
    const x = parseKeysItem(a);
    const y = parseKeysItem(b);
    if (!x || !y) return 0;
    if (a === b) return 1;
    if (x.kind !== y.kind) return 0.1;
    if (typeof x.value === 'string' || typeof y.value === 'string') return 0.6;
    if (x.kind === 'find' || x.kind === 'name') return 1 - circularDistance(x.value, y.value) / 7;
    return Math.max(0, 1 - Math.abs(x.value - y.value) / 7);
  },

  rtThresholdMs: (q) => (KEYBOARD_KINDS.includes(q.kind) ? 8000 : 5000),
};
