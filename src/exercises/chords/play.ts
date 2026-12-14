import { chordMusical, toneMusical } from '@/audio/plan';
import { placeAt, placeVoicing, voicingShape } from '@/generators/voicing';
import { chordType, isChordTypeId, type ChordTypeId } from '@/theory/chords';
import type { NoteName } from '@/theory/pitch';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseLogic, ItemKey } from '../types';
import { ALL_CHORD_TYPES, chordSimilarity, chromaSet, placementRanges } from './items';
import { chordBeats } from './quality';

/** Karte „Akkord nachspielen“, z. B. `chordplay:moll`. */
export function chordPlayItem(type: ChordTypeId): ItemKey {
  return `chordplay:${type}`;
}

export function chordPlayItems(types: readonly ChordTypeId[]): ItemKey[] {
  return types.map(chordPlayItem);
}

export function parseChordPlayItem(item: ItemKey): ChordTypeId | null {
  const [kind, type, rest] = item.split(':');
  if (kind !== 'chordplay' || type === undefined || rest !== undefined) return null;
  return isChordTypeId(type) && chordType(type).family !== 'extended' ? type : null;
}

/** Nur Drei- und Vierklänge: Akkorde mit None passen schlecht auf einen kleinen Ausschnitt. */
const PLAYABLE: readonly ChordTypeId[] = ALL_CHORD_TYPES.filter(
  (t) => chordType(t).family !== 'extended',
);

export interface ChordPlayQuestion extends BaseQuestion {
  type: ChordTypeId;
  /** Vorgegebener Grundton (auf der Klaviatur markiert). */
  root: number;
  rootName: NoteName;
  pitches: number[];
}

function requireType(item: ItemKey): ChordTypeId {
  const type = parseChordPlayItem(item);
  if (type === null) throw new Error(`Keine Nachspiel-Karte: ${item}`);
  return type;
}

function chromaOfMidi(midi: number): number {
  return ((midi % 12) + 12) % 12;
}

/** Alle Tonklassen der Antwort; der vorgegebene Grundton zählt immer mit. */
export function answerChromas(q: ChordPlayQuestion, answer: readonly number[]): Set<number> {
  return new Set([q.root, ...answer].map(chromaOfMidi));
}

/** Tonklassen des gesuchten Akkords. */
export function targetChromas(q: ChordPlayQuestion): Set<number> {
  return new Set(q.pitches.map(chromaOfMidi));
}

/** Welche Akkordart hat der Spieler gegriffen (für die Verwechslungsmatrix)? */
function playedType(q: ChordPlayQuestion, chromas: Set<number>): ChordTypeId | null {
  const relative = new Set([...chromas].map((c) => chromaOfMidi(c - q.root)));
  for (const type of PLAYABLE) {
    const set = chromaSet(type);
    if (set.size === relative.size && [...set].every((c) => relative.has(c))) return type;
  }
  return null;
}

function isMidiList(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((v) => typeof v === 'number');
}

/**
 * Akkord nachspielen: Der Grundton ist vorgegeben, die übrigen Töne greift man auf der
 * Klaviatur. Richtig ist es, wenn genau die Töne des Akkords gewählt sind (Oktave egal).
 */
export const chordPlay: ExerciseLogic<ChordPlayQuestion, number[]> = {
  id: 'chord.play',
  answerMode: 'chord',
  supportsHearing: true,

  allItems: () => chordPlayItems(PLAYABLE),
  isItem: (item) => parseChordPlayItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const type = requireType(item);
    const voice = pickVoice(config, rng);
    const placed = placeVoicing(
      rng,
      placementRanges(config.register, voice),
      voicingShape(type, 'close', 0),
    );
    const root = placed.pitches[0] ?? 60;
    return { item, voice, type, root, rootName: placed.root, pitches: placed.pitches };
  },

  example(item) {
    const type = requireType(item);
    const placed = placeAt('C4', voicingShape(type, 'close', 0));
    return { item, voice: 'piano', type, root: 60, rootName: 'C4', pitches: placed.pitches };
  },

  choices: () => [],

  solution: (q) => q.pitches,

  evaluate(q, answer) {
    const given = answerChromas(q, isMidiList(answer) ? answer : []);
    const target = targetChromas(q);
    let shared = 0;
    for (const c of given) if (target.has(c)) shared++;
    const score = shared / (given.size + target.size - shared);
    const correct = score === 1;
    if (correct) return { correct, score };
    const type = playedType(q, given);
    return type !== null && type !== q.type
      ? { correct, score, confusion: { expected: q.item, given: chordPlayItem(type) } }
      : { correct, score };
  },

  playback(q) {
    return {
      main: chordMusical(q.pitches, chordBeats(q.type)),
      reference: toneMusical(q.root),
      canArpeggiate: true,
      tempo: 90,
    };
  },

  answerPlayback(q, answer) {
    if (!isMidiList(answer)) return null;
    const pitches = [...new Set([q.root, ...answer])].sort((a, b) => a - b);
    return chordMusical(pitches, chordBeats(q.type));
  },

  similarity(a, b) {
    const x = parseChordPlayItem(a);
    const y = parseChordPlayItem(b);
    return x === null || y === null ? 0 : chordSimilarity(x, y);
  },

  rtThresholdMs: (q) => (chordType(q.type).family === 'triad' ? 8000 : 11000),
};
