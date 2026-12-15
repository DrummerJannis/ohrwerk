import { createRng, type Rng } from '@/generators/rng';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, GenContext, ItemKey } from '../types';
import { pickItem, pickVoice } from '../shared';
import type { SingAnswer } from '../types';
import {
  freeTask,
  itemParts,
  notesMusical,
  placeInSpan,
  SING_TEMPO,
  singBase,
  voiceSpanOf,
} from './shared';

/** Nachsingen: ein Ton oder kurze Tonfolgen im Fünftonraum. */
export const MATCH_COUNTS = [1, 3, 5] as const;
export type MatchCount = (typeof MATCH_COUNTS)[number];

export function singMatchItem(count: MatchCount): ItemKey {
  return `smatch:${String(count)}`;
}

export function parseSingMatchItem(item: ItemKey): MatchCount | null {
  const parts = itemParts(item, 'smatch');
  const count = Number(parts?.[0]);
  return parts?.length === 1 && (MATCH_COUNTS as readonly number[]).includes(count)
    ? (count as MatchCount)
    : null;
}

export interface SingMatchQuestion extends BaseQuestion {
  /** Die Töne zum Nachsingen (MIDI). */
  notes: number[];
  /** Zielton in der Live-Anzeige zeigen (nur bei einem Ton; Parameter `guide: false` blendet ihn aus). */
  guide: boolean;
}

/** Durfünftonraum: do re mi fa sol. */
const PENTACHORD = [0, 2, 4, 5, 7] as const;

/** Kurze Folge im Fünftonraum: Beginn auf do, meist Schritte, ab und zu eine Terz. */
function pentachordWalk(rng: Rng, count: number): number[] {
  const steps = [0];
  while (steps.length < count) {
    const last = steps.at(-1) ?? 0;
    const options = [-2, -1, 1, 2].filter((d) => last + d >= 0 && last + d <= 4);
    const weights = options.map((d) => (Math.abs(d) === 1 ? 3 : 1));
    steps.push(last + rng.weighted(options, weights));
  }
  return steps.map((s) => PENTACHORD[s] ?? 0);
}

function build(item: ItemKey, rng: Rng, config: ExerciseConfig | null, ctx?: GenContext) {
  const count = parseSingMatchItem(item);
  if (count === null) throw new Error(`Keine Nachsing-Karte: ${item}`);
  const span = voiceSpanOf(ctx);
  // Einzelne Töne nicht ganz am Rand des Umfangs.
  const inner = span.high - span.low >= 9 ? { low: span.low + 1, high: span.high - 1 } : span;
  const offsets = count === 1 ? [0] : pentachordWalk(rng, count);
  const start = placeInSpan(rng, offsets, count === 1 ? inner : span);
  return {
    item,
    voice: config ? pickVoice(config, rng) : 'piano',
    notes: offsets.map((o) => start + o),
    guide: count === 1 && config?.params?.guide !== false,
  } satisfies SingMatchQuestion;
}

const task = (q: SingMatchQuestion) => freeTask(q.notes, q.guide);

export const singMatch: ExerciseLogic<SingMatchQuestion, SingAnswer> = {
  id: 'sing.match',
  ...singBase(task),
  allItems: () => MATCH_COUNTS.map(singMatchItem),
  isItem: (item) => parseSingMatchItem(item) !== null,
  generate: (config, rng, ctx) => build(pickItem(config, rng, ctx), rng, config, ctx),
  example: (item) => build(item, createRng(1201), null),
  playback: (q) => ({
    main: notesMusical(q.notes, q.notes.length === 1 ? 2 : 1),
    ...(q.notes.length > 1 ? { reference: notesMusical(q.notes.slice(0, 1), 2) } : {}),
    canArpeggiate: false,
    tempo: SING_TEMPO,
  }),
  similarity: (a, b) => {
    const x = parseSingMatchItem(a);
    const y = parseSingMatchItem(b);
    if (x === null || y === null) return 0;
    return x === y ? 1 : Math.max(0, 1 - Math.abs(x - y) / 4);
  },
};
