import type { Musical } from '@/audio/plan';
import { MELODY_TAG, progressionMusical } from '@/audio/plan';
import {
  isTemplateId,
  progressionTemplate,
  voiceTokens,
  type ProgressionTemplateId,
} from '@/generators/progression';
import { chordVoices } from '@/generators/cadence';
import { createRng, type Rng } from '@/generators/rng';
import { keysUpTo, type KeyRef, type Mode } from '@/theory/keys';
import { midiOf, nearestNote, parsePitchClass } from '@/theory/pitch';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import {
  accompaniment,
  chordMatches,
  chordShape,
  placeAtOrAbove,
  shiftTo,
  songAccompaniment,
  type ChordShape,
} from './accompany';
import { accompaniedSongs, chordChanges, requireSong, songById, type SongChord } from './songs';

/** Folgen zum Nachspielen: Pop-Folgen, Moll-Folgen und Jazz-Kadenzen. */
export const PLAY_TEMPLATES = [
  'basic',
  'axis',
  'fifties',
  'sensitive',
  'minor-pop',
  'andalusian',
  'two-five-one',
  'two-five-one-minor',
  'turnaround',
] as const satisfies readonly ProgressionTemplateId[];
export type PlayTemplate = (typeof PLAY_TEMPLATES)[number];

/** Karten: `bychords:song:entchen` (Lied begleiten) oder `bychords:prog:axis` (Folge greifen). */
export type ChordsItem = { kind: 'song'; song: string } | { kind: 'prog'; template: PlayTemplate };

export function chordsSongItem(song: string): ItemKey {
  return `bychords:song:${song}`;
}

export function chordsProgItem(template: PlayTemplate): ItemKey {
  return `bychords:prog:${template}`;
}

export function parseChordsItem(item: ItemKey): ChordsItem | null {
  const [prefix, kind, id, rest] = item.split(':');
  if (prefix !== 'bychords' || rest !== undefined || id === undefined) return null;
  if (kind === 'song') {
    return songById(id) && accompaniedSongs().some((s) => s.id === id) ? { kind, song: id } : null;
  }
  if (kind === 'prog' && isTemplateId(id) && (PLAY_TEMPLATES as readonly string[]).includes(id)) {
    return { kind, template: id as PlayTemplate };
  }
  return null;
}

function requireItem(item: ItemKey): ChordsItem {
  const parsed = parseChordsItem(item);
  if (!parsed) throw new Error(`Keine Akkord-Karte: ${item}`);
  return parsed;
}

export interface ChordsQuestion extends BaseQuestion {
  key: KeyRef;
  /** Grundton in Mittellage (Klaviatur und Lösung). */
  tonic: number;
  /** Stufen der Akkordwechsel. */
  tokens: string[];
  /** Was erklingt. */
  music: Musical;
  tempo: number;
  /** Lied aus der Sammlung (sonst eine Folge). */
  song?: string;
}

function maxAccidentals(config: ExerciseConfig): number {
  const value = config.params?.keys;
  return typeof value === 'number' ? value : 1;
}

function tonicNear(key: KeyRef, target: number): number {
  return midiOf(nearestNote(parsePitchClass(key.tonic).pc, target));
}

function fromSong(rng: Rng, id: string, keys: number) {
  const song = requireSong(id);
  const key = rng.pick(keysUpTo(keys, song.def.mode));
  const shift = shiftTo(song.tonic, key);
  const tonic = song.tonic + shift;
  const melody = song.notes.map((n) => ({
    beat: n.beat,
    beats: n.beats,
    pitch: n.pitch + shift,
    vel: 0.7,
    tag: MELODY_TAG,
  }));
  const backing = songAccompaniment(song, song.def.meter, key, tonic, 0.5);
  const changes: SongChord[] = chordChanges(song);
  return {
    key,
    tonic: tonicNear(key, 61),
    tokens: changes.map((c) => c.token ?? 'I'),
    music: { notes: [...melody, ...backing.notes], length: song.length },
    tempo: song.def.tempo,
    song: id,
  };
}

function fromTemplate(rng: Rng, template: PlayTemplate, key: KeyRef) {
  const def = progressionTemplate(template);
  const tonic = tonicNear(key, 61);
  const voiced = voiceTokens(rng, key, def.tokens, {
    center: tonic + 2,
    style: def.style,
    beats: () => Math.max(def.beats, 4),
  });
  const music = progressionMusical(
    voiced.map((c) => ({ pitches: chordVoices(c).map(midiOf), beats: c.beats })),
  );
  return { key, tonic, tokens: [...def.tokens], music, tempo: Math.min(def.tempo, 100) };
}

function build(rng: Rng, item: ChordsItem, keys: number) {
  if (item.kind === 'song') return fromSong(rng, item.song, keys);
  const mode: Mode = progressionTemplate(item.template).mode;
  return fromTemplate(rng, item.template, rng.pick(keysUpTo(keys, mode)));
}

export function chordShapes(q: Pick<ChordsQuestion, 'key' | 'tokens'>): ChordShape[] {
  return q.tokens.map((t) => chordShape(q.key, t));
}

/** Ein bequemer Griff je Akkord: Grundstellung ab der Quarte unter dem Grundton. */
export function chordGrip(shape: ChordShape, tonic: number): number[] {
  const out: number[] = [];
  let low = tonic - 5;
  for (const tone of shape.tones) {
    const pitch = placeAtOrAbove(tone, low);
    out.push(pitch);
    low = pitch + 1;
  }
  return out;
}

function isChordList(value: unknown): value is number[][] {
  return Array.isArray(value) && value.every((c) => Array.isArray(c));
}

/**
 * Akkorde nach Gehör greifen: Ein Lied mit Begleitung oder eine Akkordfolge erklingt, du greifst
 * die Akkorde der Reihe nach. Lage und Umkehrung sind egal; bei Vierklängen genügen Terz und
 * Septime (Jazz-Griffe ohne Grundton zählen).
 */
export const byEarChords: ExerciseLogic<ChordsQuestion, number[][]> = {
  id: 'byEar.chords',
  answerMode: 'chords',
  supportsHearing: false,

  allItems: () => [
    ...accompaniedSongs().map((s) => chordsSongItem(s.id)),
    ...PLAY_TEMPLATES.map(chordsProgItem),
  ],
  isItem: (item) => parseChordsItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const voice = pickVoice(config, rng);
    return { item, voice, ...build(rng, requireItem(item), maxAccidentals(config)) };
  },

  example(item) {
    const parsed = requireItem(item);
    const rng = createRng(8);
    if (parsed.kind === 'song') return { item, voice: 'piano', ...fromSong(rng, parsed.song, 0) };
    const mode = progressionTemplate(parsed.template).mode;
    const key: KeyRef = { tonic: mode === 'major' ? 'C' : 'A', mode };
    return { item, voice: 'piano', ...fromTemplate(rng, parsed.template, key) };
  },

  choices: () => [],

  solution: (q) => chordShapes(q).map((s) => chordGrip(s, q.tonic)),

  evaluate(q, answer) {
    const shapes = chordShapes(q);
    const given = isChordList(answer) ? answer : [];
    const right = shapes.filter((s, i) => chordMatches(s, given[i] ?? [])).length;
    return {
      correct: right === shapes.length && given.length === shapes.length,
      score: shapes.length > 0 ? right / shapes.length : 1,
    };
  },

  playback(q) {
    const first = q.tokens[0] ?? (q.key.mode === 'major' ? 'I' : 'i');
    const tonicToken = q.key.mode === 'major' ? 'I' : 'i';
    const reference = accompaniment(
      { chords: [{ token: first === tonicToken ? first : tonicToken, beat: 0, beats: 2 }], bar: 4 },
      q.key,
      q.tonic,
      0.55,
    );
    return {
      main: q.music,
      reference: { ...reference, length: 2 },
      canArpeggiate: false,
      tempo: q.tempo,
    };
  },

  answerPlayback(_q, answer) {
    if (!isChordList(answer) || answer.length === 0) return null;
    return progressionMusical(answer.map((pitches) => ({ pitches, beats: 2 })));
  },

  similarity(a, b) {
    if (a === b) return 1;
    const x = parseChordsItem(a);
    const y = parseChordsItem(b);
    if (!x || !y) return 0;
    if (x.kind === 'song' && y.kind === 'song') return 0.6;
    if (x.kind === 'prog' && y.kind === 'prog') {
      const mx = progressionTemplate(x.template);
      const my = progressionTemplate(y.template);
      return mx.style === my.style ? 0.6 : mx.mode === my.mode ? 0.4 : 0.2;
    }
    return 0.2;
  },

  rtThresholdMs: (q) => 4000 + 3000 * q.tokens.length,
};
