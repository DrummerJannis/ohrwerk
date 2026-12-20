import { chordMusical } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import { chordNotes, type ChordTypeId } from '@/theory/chords';
import { midiOf } from '@/theory/pitch';
import { pickItem, pickVoice } from '../shared';
import type {
  BaseQuestion,
  ExerciseConfig,
  ExerciseLogic,
  GenContext,
  ItemKey,
  SingAnswer,
} from '../types';
import {
  freeTask,
  itemParts,
  notesMusical,
  placeInSpan,
  SING_TEMPO,
  singBase,
  voiceSpanOf,
} from './shared';

/** Akkordtöne singen: Grundton, Terz, Quinte und (bei Septakkorden) Septime. */
export const CHORD_TONES = ['root', 'third', 'fifth', 'seventh'] as const;
export type ChordTone = (typeof CHORD_TONES)[number];

export const SING_CHORD_TYPES = [
  'dur',
  'moll',
  'dom7',
  'verm',
  'uebm',
  'maj7',
  'm7',
  'm7b5',
] as const satisfies readonly ChordTypeId[];
export type SingChordType = (typeof SING_CHORD_TYPES)[number];

const TRIAD_TONES: readonly ChordTone[] = ['root', 'third', 'fifth'];
const SEVENTH_TONES: readonly ChordTone[] = ['root', 'third', 'fifth', 'seventh'];

const TONES_OF: Record<SingChordType, readonly ChordTone[]> = {
  dur: TRIAD_TONES,
  moll: TRIAD_TONES,
  dom7: SEVENTH_TONES,
  verm: TRIAD_TONES,
  uebm: TRIAD_TONES,
  maj7: SEVENTH_TONES,
  m7: SEVENTH_TONES,
  m7b5: SEVENTH_TONES,
};

export function chordToneItem(type: SingChordType, tone: ChordTone): ItemKey {
  return `cst:${type}:${tone}`;
}

export function parseChordToneItem(item: ItemKey): { type: SingChordType; tone: ChordTone } | null {
  const parts = itemParts(item, 'cst');
  if (parts?.length !== 2) return null;
  const [type, tone] = parts;
  if (!(SING_CHORD_TYPES as readonly string[]).includes(type ?? '')) return null;
  const t = type as SingChordType;
  return TONES_OF[t].includes(tone as ChordTone) ? { type: t, tone: tone as ChordTone } : null;
}

/** Halbtöne der Akkordtöne über dem Grundton in Grundstellung. */
export function chordOffsets(type: SingChordType): number[] {
  return chordNotes('C4', type).map((note) => midiOf(note) - 60);
}

export interface ChordToneQuestion extends BaseQuestion {
  type: SingChordType;
  tone: ChordTone;
  /** Akkord in Grundstellung (MIDI, Grundton zuerst). */
  pitches: number[];
  target: number;
}

function build(
  item: ItemKey,
  rng: Rng,
  config: ExerciseConfig | null,
  ctx?: GenContext,
): ChordToneQuestion {
  const parsed = parseChordToneItem(item);
  if (!parsed) throw new Error(`Keine Akkordton-Karte: ${item}`);
  const offsets = chordOffsets(parsed.type);
  const root = placeInSpan(rng, offsets, voiceSpanOf(ctx));
  const pitches = offsets.map((o) => root + o);
  const index = CHORD_TONES.indexOf(parsed.tone);
  return {
    item,
    voice: config ? pickVoice(config, rng) : 'piano',
    type: parsed.type,
    tone: parsed.tone,
    pitches,
    target: pitches[index] ?? root,
  };
}

const task = (q: ChordToneQuestion) => freeTask([q.target]);

export const chordSingTones: ExerciseLogic<ChordToneQuestion, SingAnswer> = {
  id: 'chord.singTones',
  ...singBase(task),
  allItems: () =>
    SING_CHORD_TYPES.flatMap((type) => TONES_OF[type].map((tone) => chordToneItem(type, tone))),
  isItem: (item) => parseChordToneItem(item) !== null,
  generate: (config, rng, ctx) => build(pickItem(config, rng, ctx), rng, config, ctx),
  example: (item) => build(item, createRng(1501), null),
  playback: (q) => ({
    main: chordMusical(q.pitches, 2.5),
    solution: {
      notes: [
        ...chordMusical(q.pitches, 2).notes,
        ...notesMusical([q.target], 2).notes.map((n) => ({ ...n, beat: n.beat + 2.5 })),
      ],
    },
    canArpeggiate: true,
    tempo: SING_TEMPO,
  }),
  similarity: (a, b) => {
    const x = parseChordToneItem(a);
    const y = parseChordToneItem(b);
    if (!x || !y) return 0;
    if (a === b) return 1;
    if (x.tone === y.tone) return 0.6;
    return x.type === y.type ? 0.4 : 0.2;
  },
};
