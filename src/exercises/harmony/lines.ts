import { sequenceMusical, type Musical } from '@/audio/plan';
import { generateProgression, parseToken, tokenChord } from '@/generators/progression';
import { createRng, type Rng } from '@/generators/rng';
import { chordPitchClasses } from '@/theory/chords';
import type { Mode } from '@/theory/keys';
import { chromaOf, midiOf, type NoteName } from '@/theory/pitch';
import { degreeOfPitch, type ContextChord, type KeyContext } from '../degrees/context';
import { DEGREE_IDS, isDegreeId, type DegreeId } from '../degrees/items';
import { nearestPlacement } from '../degrees/single';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseLogic, ItemKey } from '../types';
import {
  CHORD_SETS,
  LINE_LENGTHS,
  answerRng,
  chordSet,
  exampleKey,
  lineItem,
  lineAllowed,
  parseLineItem,
  pickHarmonyKey,
  toContextChords,
  voiceInKey,
  type ChordSetId,
  type LineKind,
  type LineLength,
} from './items';

/** Welche Stimme verfolgt wird; das Diktat schreibt ganze Akkorde auf. */
type Part = 'bass' | 'top' | 'chords';

export interface LineQuestion extends BaseQuestion, KeyContext {
  mode: Mode;
  set: ChordSetId;
  tokens: string[];
  chords: ContextChord[];
  /** Die verfolgte Stimme (Bass oder Oberstimme; im Diktat der Bass). */
  degrees: DegreeId[];
  pitches: number[];
  notes: NoteName[];
}

const beats = (i: number, n: number) => (i === n - 1 ? 2.5 : 1.5);

function build(
  rng: Rng,
  key: KeyContext,
  set: ChordSetId,
  length: LineLength,
  part: Part,
): Pick<LineQuestion, 'tokens' | 'chords' | 'degrees' | 'pitches' | 'notes'> {
  const def = chordSet(set);
  const tokens = generateProgression(rng, def.mode, def.tokens, {
    length,
    style: def.grammar,
    endOnTonic: def.endOnTonic,
    minChromatic: def.minChromatic ?? 0,
  });
  const voiced = voiceInKey(rng, key, tokens, 'classic', beats);
  const tonicMidi = midiOf(key.tonic);
  const notes = voiced.map((c) => (part === 'top' ? (c.upper.at(-1) ?? c.bass) : c.bass));
  const pitches = notes.map(midiOf);
  return {
    tokens,
    chords: toContextChords(voiced),
    notes,
    pitches,
    degrees: pitches.map((p) => degreeOfPitch(tonicMidi, p)),
  };
}

/** Akkorde mit hervorgehobener Stimme (Bass oder Oberstimme lauter, der Rest leiser). */
function emphasized(chords: readonly ContextChord[], part: Part): Musical {
  const notes: Musical['notes'] = [];
  const markers: NonNullable<Musical['markers']> = [];
  let beat = 0;
  chords.forEach((chord, i) => {
    markers.push({ beat, id: `c${String(i)}` });
    const last = chord.pitches.length - 1;
    chord.pitches.forEach((pitch, j) => {
      const lead = (part === 'bass' && j === 0) || (part === 'top' && j === last);
      const vel = part === 'chords' ? 0.8 : lead ? 0.95 : 0.5;
      notes.push({ beat, beats: chord.beats, pitch, vel, tag: `c${String(i)}` });
    });
    beat += chord.beats;
  });
  return { notes, markers, length: beat };
}

/** Halbtöne eines Akkordtons relativ zur Tonika als Stufe. */
function degreeOfChroma(chroma: number): DegreeId {
  return DEGREE_IDS[((chroma % 12) + 12) % 12] ?? '1';
}

/** Stufen, die die verfolgte Stimme in diesem Vorrat annehmen kann. */
export function lineChoices(set: ChordSetId, part: 'bass' | 'top'): DegreeId[] {
  const def = chordSet(set);
  const found = new Set<DegreeId>();
  for (const token of def.tokens) {
    const chord = tokenChord({ tonic: 'C', mode: def.mode }, token);
    const pcs = chordPitchClasses(chord.root, chord.type).map(chromaOf);
    if (part === 'bass') found.add(degreeOfChroma(pcs[chord.inversion ?? 0] ?? 0));
    else for (const pc of pcs) found.add(degreeOfChroma(pc));
  }
  return DEGREE_IDS.filter((id) => found.has(id));
}

function makeLineExercise(
  id: string,
  kind: LineKind,
  part: Part,
): ExerciseLogic<LineQuestion, string[]> {
  const requireItem = (item: ItemKey) => {
    const parsed = parseLineItem(item, kind);
    if (!parsed) throw new Error(`Keine Karte für ${id}: ${item}`);
    return parsed;
  };
  return {
    id,
    answerMode: 'sequence',
    supportsHearing: false,

    allItems: () =>
      (Object.keys(CHORD_SETS) as ChordSetId[]).flatMap((set) =>
        LINE_LENGTHS.filter((n) => lineAllowed(kind, set, n)).map((n) => lineItem(kind, set, n)),
      ),
    isItem: (item) => parseLineItem(item, kind) !== null,

    generate(config, rng, ctx) {
      const item = pickItem(config, rng, ctx);
      const { set, length } = requireItem(item);
      const voice = pickVoice(config, rng);
      const mode = chordSet(set).mode;
      const key = pickHarmonyKey(rng, mode);
      return { item, voice, ...key, mode, set, ...build(rng, key, set, length, part) };
    },

    example(item) {
      const { set, length } = requireItem(item);
      const mode = chordSet(set).mode;
      const key = exampleKey(mode);
      return {
        item,
        voice: 'piano',
        ...key,
        mode,
        set,
        ...build(createRng(5), key, set, length, part),
      };
    },

    choices(_config, q) {
      return part === 'chords' ? [...chordSet(q.set).tokens] : lineChoices(q.set, part);
    },

    solution: (q) => (part === 'chords' ? q.tokens : q.degrees),

    evaluate(q, answer) {
      const expected = part === 'chords' ? q.tokens : q.degrees;
      const hits = expected.filter((d, i) => answer[i] === d).length;
      const score = expected.length > 0 ? hits / expected.length : 0;
      return { correct: hits === expected.length && answer.length === expected.length, score };
    },

    playback(q) {
      return {
        main: emphasized(q.chords, part),
        reference: emphasized(q.chords.slice(0, 1), part),
        canArpeggiate: false,
        tempo: part === 'chords' ? 88 : 80,
      };
    },

    answerPlayback(q, answer) {
      if (!Array.isArray(answer) || answer.length === 0) return null;
      if (part === 'chords') {
        const tokens = answer.filter((t) => parseToken(q.mode, t) !== null);
        if (tokens.length === 0) return null;
        return emphasized(
          toContextChords(voiceInKey(answerRng(), q, tokens, 'classic', beats)),
          part,
        );
      }
      const tonicMidi = midiOf(q.tonic);
      const pitches: number[] = [];
      answer.forEach((d, i) => {
        if (isDegreeId(d)) pitches.push(nearestPlacement(tonicMidi, d, q.pitches[i] ?? tonicMidi));
      });
      return pitches.length > 0 ? sequenceMusical(pitches, 1) : null;
    },

    similarity(a, b) {
      if (a === b) return 1;
      const x = parseLineItem(a, kind);
      const y = parseLineItem(b, kind);
      if (!x || !y) return 0;
      const base = 1 - Math.abs(x.length - y.length) / 6;
      return x.set === y.set ? base : base * 0.5;
    },

    rtThresholdMs: (q) => (part === 'chords' ? 3000 : 2500) * Math.max(1, q.tokens.length),
  };
}

/** Basslinie: Stufe des Basstons jedes Akkords benennen. */
export const harmonyBassline = makeLineExercise('harmony.bassline', 'hbass', 'bass');
/** Oberstimme: Stufe des höchsten Tons jedes Akkords benennen. */
export const harmonyTopline = makeLineExercise('harmony.topline', 'htop', 'top');
/** Akkorddiktat: die Folge als Stufen aufschreiben. */
export const harmonyDictation = makeLineExercise('harmony.dictation', 'hdict', 'chords');
