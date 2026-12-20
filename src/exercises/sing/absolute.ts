import { toneMusical } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import { circularDistance } from '../pitch/shared';
import { pickItem, pickVoice } from '../shared';
import type {
  BaseQuestion,
  ExerciseLogic,
  GenContext,
  ItemKey,
  SingAnswer,
  SingTask,
} from '../types';
import { itemParts, placeChroma, SING_TEMPO, singBase, voiceSpanOf } from './shared';

/**
 * Absolutes Singen (D-128): Ein Ton wird nur mit Namen genannt („Sing ein A“) und ohne Vorgabeton
 * gesungen. Jede Oktave zählt. Erst nach der Antwort erklingt der richtige Ton.
 */
export function singAbsoluteItem(pc: number): ItemKey {
  return `sabs:${String(pc)}`;
}

export function parseSingAbsoluteItem(item: ItemKey): number | null {
  const parts = itemParts(item, 'sabs');
  const pc = Number(parts?.[0]);
  return parts?.length === 1 && Number.isInteger(pc) && pc >= 0 && pc <= 11 ? pc : null;
}

export interface SingAbsoluteQuestion extends BaseQuestion {
  pc: number;
  /** Ein passender Ton im Stimmumfang (für die Lösung; gesungen werden darf jede Oktave). */
  target: number;
}

function build(item: ItemKey, rng: Rng, ctx?: GenContext): SingAbsoluteQuestion {
  const pc = parseSingAbsoluteItem(item);
  if (pc === null) throw new Error(`Keine Karte fürs absolute Singen: ${item}`);
  return { item, voice: 'piano', pc, target: placeChroma(rng, pc, [0], voiceSpanOf(ctx)) };
}

const task = (q: SingAbsoluteQuestion): SingTask => ({
  targets: [{ midi: q.target }],
  timed: null,
  showTarget: false,
  strongHeadphones: false,
  anyOctave: true,
});

export const singAbsolute: ExerciseLogic<SingAbsoluteQuestion, SingAnswer> = {
  id: 'sing.absolute',
  ...singBase(task),
  allItems: () => Array.from({ length: 12 }, (_, pc) => singAbsoluteItem(pc)),
  isItem: (item) => parseSingAbsoluteItem(item) !== null,
  generate: (config, rng, ctx) => ({
    ...build(pickItem(config, rng, ctx), rng, ctx),
    voice: pickVoice(config, rng),
  }),
  example: (item) => build(item, createRng(1801)),
  // Vorher erklingt nichts: Der Ton kommt allein aus dem Gedächtnis.
  playback: (q) => ({
    main: toneMusical(q.target, 2),
    solution: toneMusical(q.target, 2),
    autoPlay: false,
    canArpeggiate: false,
    tempo: SING_TEMPO,
  }),
  similarity: (a, b) => {
    const x = parseSingAbsoluteItem(a);
    const y = parseSingAbsoluteItem(b);
    if (x === null || y === null) return 0;
    return 1 - circularDistance(x, y) / 7;
  },
};
