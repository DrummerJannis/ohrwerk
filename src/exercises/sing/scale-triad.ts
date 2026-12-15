import { progressionMusical } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import { keysUpTo, type KeyRef, type Mode } from '@/theory/keys';
import { chromaOf, nearestNote, type NoteName } from '@/theory/pitch';
import type { ContextChord } from '../degrees/context';
import { degreeSemitones, DIATONIC, isDegreeId, type DegreeId } from '../degrees/items';
import { joinMusical, pickItem, pickVoice } from '../shared';
import type {
  BaseQuestion,
  ExerciseConfig,
  ExerciseLogic,
  GenContext,
  ItemKey,
  SingAnswer,
} from '../types';
import {
  cadenceFor,
  chromaFits,
  freeTask,
  itemParts,
  notesMusical,
  placeChroma,
  SING_TEMPO,
  singBase,
  voiceSpanOf,
} from './shared';
import type { SingDirection } from './interval';

/**
 * Tonleitern und Dreiklänge (Dur, natürliches Moll; auf und ab) ab einem gehörten Ton singen,
 * oder nach einer Kadenz eine angezeigte Stufe.
 */
export type ScaleTriadKind = 'scale' | 'triad' | 'degree';

export type ScaleTriadItem =
  | { kind: 'scale' | 'triad'; mode: Mode; direction: SingDirection }
  | { kind: 'degree'; mode: Mode; degree: DegreeId };

const SCALE: Record<Mode, readonly number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11, 12],
  minor: [0, 2, 3, 5, 7, 8, 10, 12],
};
const TRIAD: Record<Mode, readonly number[]> = { major: [0, 4, 7, 12], minor: [0, 3, 7, 12] };

export function scaleTriadItem(item: ScaleTriadItem): ItemKey {
  return item.kind === 'degree'
    ? `sst:degree:${item.mode}:${item.degree}`
    : `sst:${item.kind}:${item.mode}:${item.direction}`;
}

export function parseScaleTriadItem(item: ItemKey): ScaleTriadItem | null {
  const parts = itemParts(item, 'sst');
  if (parts?.length !== 3) return null;
  const [kind, mode, last] = parts;
  if (mode !== 'major' && mode !== 'minor') return null;
  if (kind === 'degree') {
    return isDegreeId(last) && DIATONIC[mode].includes(last) ? { kind, mode, degree: last } : null;
  }
  if ((kind === 'scale' || kind === 'triad') && (last === 'up' || last === 'down')) {
    return { kind, mode, direction: last };
  }
  return null;
}

const MODES: readonly Mode[] = ['major', 'minor'];
const ALL_ITEMS: ItemKey[] = [
  ...(['scale', 'triad'] as const).flatMap((kind) =>
    MODES.flatMap((mode) =>
      (['up', 'down'] as const).map((direction) => scaleTriadItem({ kind, mode, direction })),
    ),
  ),
  ...MODES.flatMap((mode) =>
    DIATONIC[mode].map((degree) => scaleTriadItem({ kind: 'degree', mode, degree })),
  ),
];

export interface ScaleTriadQuestion extends BaseQuestion {
  spec: ScaleTriadItem;
  key: KeyRef;
  /** Grundton mit Oktave. */
  tonic: NoteName;
  tonicMidi: number;
  /** Zu singende Töne (MIDI). */
  notes: number[];
  /** Nur bei Stufen: die Kadenz vorweg. */
  cadence: ContextChord[] | null;
}

function build(
  item: ItemKey,
  rng: Rng,
  config: ExerciseConfig | null,
  ctx?: GenContext,
): ScaleTriadQuestion {
  const spec = parseScaleTriadItem(item);
  if (!spec) throw new Error(`Keine Tonleiter-Singkarte: ${item}`);
  const span = voiceSpanOf(ctx);
  let offsets: number[];
  if (spec.kind === 'degree') offsets = [degreeSemitones(spec.degree)];
  else {
    const up = (spec.kind === 'scale' ? SCALE : TRIAD)[spec.mode];
    offsets = spec.direction === 'up' ? [...up] : [...up].reverse();
  }
  // Nur Tonarten, deren Grundton die ganze Aufgabe in den Umfang legt (wenn es welche gibt).
  const keys = keysUpTo(4, spec.mode);
  const fitting = keys.filter((k) => chromaFits(chromaOf(k.tonic), [0, ...offsets], span));
  const key = rng.pick(fitting.length > 0 ? fitting : keys);
  // Bei Stufen liegt auch der Grundton im Umfang (zum Mitsummen nach der Kadenz).
  const tonicMidi = placeChroma(rng, chromaOf(key.tonic), [0, ...offsets], span);
  return {
    item,
    voice: config ? pickVoice(config, rng) : 'piano',
    spec,
    key,
    tonic: nearestNote(key.tonic, tonicMidi),
    tonicMidi,
    notes: offsets.map((o) => tonicMidi + o),
    cadence: spec.kind === 'degree' ? cadenceFor(rng, key, tonicMidi) : null,
  };
}

const task = (q: ScaleTriadQuestion) => freeTask(q.notes);

export const singScaleTriad: ExerciseLogic<ScaleTriadQuestion, SingAnswer> = {
  id: 'sing.scaleTriad',
  ...singBase(task),
  allItems: () => [...ALL_ITEMS],
  isItem: (item) => parseScaleTriadItem(item) !== null,
  generate: (config, rng, ctx) => build(pickItem(config, rng, ctx), rng, config, ctx),
  example: (item) => build(item, createRng(1401), null),
  playback: (q) => {
    const first = q.notes[0] ?? q.tonicMidi;
    if (q.cadence) {
      return {
        main: progressionMusical(q.cadence),
        reference: notesMusical([q.tonicMidi], 2),
        solution: joinMusical([progressionMusical(q.cadence), notesMusical(q.notes, 2)]),
        canArpeggiate: false,
        tempo: SING_TEMPO,
      };
    }
    return {
      main: notesMusical([first], 2),
      reference: notesMusical([first], 2),
      solution: notesMusical(q.notes, 1),
      canArpeggiate: false,
      tempo: SING_TEMPO,
    };
  },
  similarity: (a, b) => {
    const x = parseScaleTriadItem(a);
    const y = parseScaleTriadItem(b);
    if (!x || !y) return 0;
    if (a === b) return 1;
    if (x.kind !== y.kind) return 0.1;
    if (x.kind === 'degree' && y.kind === 'degree') {
      const d = Math.abs(degreeSemitones(x.degree) - degreeSemitones(y.degree));
      return x.mode === y.mode ? Math.max(0.2, 1 - d / 6) * 0.9 : 0.3;
    }
    return x.mode === y.mode ? 0.6 : 0.5;
  },
};
