import {
  appendMusical,
  chordMusical,
  MELODY_TAG,
  sequenceMusical,
  type Musical,
} from '@/audio/plan';
import { generateMelody, type HarmonyFn, type MelodyMeter } from '@/generators/melody';
import { createRng, type Rng } from '@/generators/rng';
import { keysUpTo, type KeyRef, type Mode } from '@/theory/keys';
import { melodySound } from '@/theory/melody';
import { nearestNote, midiOf, parsePitchClass } from '@/theory/pitch';
import { barTicks, meterDef, TPQ } from '@/theory/rhythm';
import { pickItem, pickVoice } from '../shared';
import type { AnswerMode, BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import { chroma, rootsInBass, shiftTo, songAccompaniment } from './accompany';
import {
  accompaniedSongs,
  chordChanges,
  requireSong,
  SONGS,
  songById,
  songExcerpt,
  type SongChord,
  type SongDef,
} from './songs';

/** Tonräume der kurzen Melodien: der Fünftonraum in Dur (Stufen 1–5). */
export const MELODY_RANGES = ['penta'] as const;
export type MelodyRange = (typeof MELODY_RANGES)[number];

export const MELODY_LENGTHS = [2, 3, 4, 5, 6] as const;
export type MelodyLength = (typeof MELODY_LENGTHS)[number];

/** Takte der erfundenen Melodien (Dur, Moll, Transponieren). */
export const MELODY_BARS = [2, 4] as const;
export type MelodyBars = (typeof MELODY_BARS)[number];

/** Halbtöne der Stufen 1–5 über dem Grundton. */
const PENTACHORD = [0, 2, 4, 5, 7] as const;

/** „Melodie und Grundtöne“: die erste Phrase (4 Takte); die lange Fassung hat 8 Takte. */
export const HANDS_BARS = 4;
export const HANDS_LONG_BARS = 8;

/**
 * Karten:
 * - `bymel:penta:3` – drei Töne im Fünftonraum (der erste ist vorgegeben)
 * - `bymel:major:2`, `bymel:minor:4` – erfundene Melodie über die ganze Tonleiter
 * - `bymel:transpose:2` – in einer Tonart hören, in einer anderen spielen
 * - `bymel:song:entchen` – Anfang eines Volkslieds, `bymel:songfull:…` – ganzes Lied mit Begleitung
 * - `bymel:hands:…` – Melodie rechts und Grundtöne links (4 Takte), `bymel:handslong:…` (8 Takte)
 * - `bymel:lead:4` – neues Stück, beide Hände; `bymel:leadminor:4` – dasselbe in Moll
 */
export type ByEarItem =
  | { kind: 'penta'; length: MelodyLength }
  | { kind: 'major' | 'minor' | 'transpose'; bars: MelodyBars }
  | { kind: SongItemKind; song: string }
  | { kind: LeadKind; bars: 4 };

/** Neue Stücke mit beiden Händen, in Dur oder in Moll (D-172). */
export type LeadKind = 'lead' | 'leadminor';

export function melodyItem(range: MelodyRange, length: MelodyLength): ItemKey {
  return `bymel:${range}:${String(length)}`;
}

export function scaleMelodyItem(kind: 'major' | 'minor' | 'transpose', bars: MelodyBars): ItemKey {
  return `bymel:${kind}:${String(bars)}`;
}

export type SongItemKind = 'song' | 'songfull' | 'hands' | 'handslong';

export function songItem(kind: SongItemKind, song: string): ItemKey {
  return `bymel:${kind}:${song}`;
}

export const LEAD_ITEM: ItemKey = 'bymel:lead:4';
export const LEAD_MINOR_ITEM: ItemKey = 'bymel:leadminor:4';

function songAllowed(kind: SongItemKind, id: string): boolean {
  const song = songById(id);
  if (!song) return false;
  if (kind === 'song') return true;
  if (kind === 'songfull') return song.chords.length > 0;
  if (kind === 'handslong') return accompaniedSongs().some((s) => s.id === id);
  // Kurze Fassung nur, wenn schon die erste Phrase mindestens zwei Akkorde hat.
  return changeTokens(songExcerpt(song, HANDS_BARS).chords).length >= 2;
}

export function parseMelodyItem(item: ItemKey): ByEarItem | null {
  const [prefix, kind, raw, rest] = item.split(':');
  if (prefix !== 'bymel' || rest !== undefined || raw === undefined) return null;
  switch (kind) {
    case 'penta': {
      const length = Number(raw);
      return (MELODY_LENGTHS as readonly number[]).includes(length)
        ? { kind, length: length as MelodyLength }
        : null;
    }
    case 'major':
    case 'minor':
    case 'transpose': {
      const bars = Number(raw);
      return (MELODY_BARS as readonly number[]).includes(bars)
        ? { kind, bars: bars as MelodyBars }
        : null;
    }
    case 'song':
    case 'songfull':
    case 'hands':
    case 'handslong':
      return songAllowed(kind, raw) ? { kind, song: raw } : null;
    case 'lead':
    case 'leadminor':
      return raw === '4' ? { kind, bars: 4 } : null;
    default:
      return null;
  }
}

function requireItem(item: ItemKey): ByEarItem {
  const parsed = parseMelodyItem(item);
  if (!parsed) throw new Error(`Keine Melodie-Karte: ${item}`);
  return parsed;
}

/**
 * Stufen (0–4 = 1–5) einer Melodie. Zwei Töne: vom Grundton zu einer anderen Stufe.
 * Drei Töne: Schritte und Terzen, Start und Ende auf 1, 3 oder 5. Ab vier Tönen auch
 * Quartsprünge. Nie zweimal derselbe Ton hintereinander.
 */
export function melodyDegrees(rng: Rng, length: MelodyLength): number[] {
  if (length === 2) return [0, rng.pick([1, 2, 3, 4])];
  const moves = length === 3 ? [-2, -1, -1, 1, 1, 2] : [-3, -2, -1, -1, 1, 1, 2, 3];
  for (let attempt = 0; attempt < 200; attempt++) {
    const degrees = [rng.pick([0, 0, 2, 4])];
    while (degrees.length < length) {
      const prev = degrees.at(-1) ?? 0;
      const options = moves.map((m) => prev + m).filter((d) => d >= 0 && d <= 4);
      degrees.push(rng.pick(options));
    }
    const last = degrees.at(-1) ?? 0;
    if ([0, 2, 4].includes(last)) return degrees;
  }
  throw new Error(`Keine Melodie mit ${String(length)} Tönen`);
}

/** Zeitpunkt und Dauer eines Tons in Vierteln. */
export interface NoteTiming {
  beat: number;
  beats: number;
}

export interface MelodyQuestion extends BaseQuestion {
  /** Tonart, in der gespielt wird. */
  key: KeyRef;
  /** Grundton als MIDI (in der Lage der Melodie). */
  tonic: number;
  /** Stufen 1–5 (nur im Fünftonraum, sonst leer). */
  degrees: number[];
  /** Alle Töne in der Tonart zum Spielen; der erste ist vorgegeben. */
  notes: number[];
  /** Rhythmus je Ton (fehlt: Viertel, der letzte Ton lang). */
  timing?: NoteTiming[];
  /** Tempo in BPM (fehlt: 84). */
  tempo?: number;
  /** Takt in Vierteln (für die Begleitung). */
  bar?: number;
  /** Begleitakkorde (Stufen mit Zeit). */
  chords?: SongChord[];
  /** Transponieren: so klingt die Melodie (Tonart, Grundton, Töne). */
  heard?: { key: KeyRef; tonic: number; notes: number[] };
  /** Zwei Hände: Grundtöne der linken Hand; der erste ist vorgegeben. */
  bass?: number[];
  /** Lied aus der Sammlung. */
  song?: string;
}

/** Antwort mit zwei Händen: Melodie (rechts) und Grundtöne (links), jeweils ohne den ersten Ton. */
export interface HandsAnswer {
  melody: number[];
  bass: number[];
}

export function isHandsAnswer(value: unknown): value is HandsAnswer {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<HandsAnswer>;
  return Array.isArray(v.melody) && Array.isArray(v.bass);
}

export type MelodyAnswer = number[] | HandsAnswer;

/** Tonarten bis zu `keys` Vorzeichen (Parameter `keys`, Standard 1: C, G, F bzw. a, e, d). */
function maxAccidentals(config: ExerciseConfig): number {
  const value = config.params?.keys;
  return typeof value === 'number' ? value : 1;
}

const DEFAULT_TEMPO = 84;

function pentaQuestion(rng: Rng, key: KeyRef, length: MelodyLength) {
  // Grundton zwischen f und e¹, damit die Quinte darüber bequem liegt.
  const tonic = midiOf(nearestNote(parsePitchClass(key.tonic).pc, 58.5));
  const degrees = melodyDegrees(rng, length);
  return {
    key,
    tonic,
    degrees: degrees.map((d) => d + 1),
    notes: degrees.map((d) => tonic + (PENTACHORD[d] ?? 0)),
  };
}

interface Generated {
  tonic: number;
  notes: number[];
  timing: NoteTiming[];
  bar: number;
  harmony: { fn: HarmonyFn; beat: number; beats: number }[];
}

/** Erfundene Melodie über die ganze Tonleiter, Sprünge im Dreiklang. */
function inventMelody(
  rng: Rng,
  key: KeyRef,
  bars: number,
  rich: boolean,
  plan?: readonly HarmonyFn[],
): Generated {
  // Kurze Melodien im 4/4 (sieben Töne), längere auch im 3/4.
  const meter: MelodyMeter = rich ? rng.pick(['4/4', '4/4', '3/4']) : '4/4';
  const generated = generateMelody(rng, {
    key,
    meter,
    bars,
    rhythm: rich ? 'basic' : 'fixed',
    range: 'octave',
    maxLeap: 4,
    stepShare: 0.6,
    arpeggio: true,
    // Mit eigener Harmoniefolge (neue Stücke) bleibt im letzten Takt Platz für die Dominante.
    ...(plan ? { plan, cadenceBar: true } : {}),
  });
  const sound = melodySound(generated.melody).filter((n) => n.midi !== null);
  return {
    tonic: midiOf(generated.tonic),
    notes: sound.map((n) => n.midi ?? 60),
    timing: sound.map((n) => ({ beat: n.at / TPQ, beats: n.ticks / TPQ })),
    bar: barTicks(meterDef(meter)) / TPQ,
    harmony: generated.harmony.map((h) => ({ fn: h.fn, beat: h.at / TPQ, beats: h.ticks / TPQ })),
  };
}

/**
 * Akkorde der Funktionen. In Moll ist die Dominante ein Dur-Akkord mit Leitton (harmonisch Moll,
 * wie die Melodie), die Tonikaparallele heißt hier VI (D-172).
 */
const FN_TOKENS: Record<Mode, Record<HarmonyFn, string>> = {
  major: { T: 'I', S: 'IV', D: 'V', Tp: 'vi' },
  minor: { T: 'i', S: 'iv', D: 'V', Tp: 'VI' },
};

/**
 * Harmoniefolgen der neuen Stücke, eine Funktion je Takt (D-171). Sie beginnen auf der Tonika und
 * enden mit der Dominante, unter dem Schlusston klingt dann I (D-170). Dazwischen wechseln IV, I,
 * vi und V: Die linke Hand muss hinhören, statt immer I – IV – V – I zu spielen. In Moll gelten
 * dieselben Folgen mit i, iv, V und VI (D-172).
 */
export const LEAD_PLANS: readonly (readonly HarmonyFn[])[] = [
  ['T', 'S', 'D', 'D'],
  ['T', 'S', 'T', 'D'],
  ['T', 'S', 'Tp', 'D'],
  ['T', 'Tp', 'S', 'D'],
  ['T', 'D', 'T', 'D'],
];

/**
 * Akkorde zur erfundenen Melodie, je Takt einer. Der Schlusston ist der Grundton: Unter ihm klingt
 * die Tonika, nicht mehr die Dominante des letzten Takts, sonst endete das Stück offen (D-170).
 */
function leadChords(g: Generated, mode: Mode): SongChord[] {
  const tokens = FN_TOKENS[mode];
  const chords: SongChord[] = g.harmony.map((h) => ({
    token: tokens[h.fn],
    beat: h.beat,
    beats: h.beats,
  }));
  const last = chords.at(-1);
  const final = g.timing.at(-1);
  const pitch = g.notes.at(-1);
  if (!last || !final || pitch === undefined || last.token !== 'V') return chords;
  if (chroma(pitch - g.tonic) !== 0 || final.beat < last.beat - 1e-9) return chords;
  if (final.beat <= last.beat + 1e-9) {
    last.token = tokens.T;
    return chords;
  }
  const end = last.beat + last.beats;
  last.beats = final.beat - last.beat;
  chords.push({ token: tokens.T, beat: final.beat, beats: end - final.beat });
  return chords;
}

function changeTokens(chords: readonly SongChord[]): string[] {
  return chordChanges({ chords }).map((c) => c.token ?? 'I');
}

function build(rng: Rng, item: ByEarItem, keys: number): Omit<MelodyQuestion, 'item' | 'voice'> {
  switch (item.kind) {
    case 'penta':
      return pentaQuestion(rng, rng.pick(keysUpTo(keys, 'major')), item.length);
    case 'major':
    case 'minor': {
      const mode: Mode = item.kind;
      const key = rng.pick(keysUpTo(keys, mode));
      const g = inventMelody(rng, key, item.bars, item.bars === 4);
      return { key, tonic: g.tonic, degrees: [], notes: g.notes, timing: g.timing, tempo: 88 };
    }
    case 'transpose': {
      const choices = keysUpTo(Math.max(keys, 1), 'major');
      const from = rng.pick(choices);
      const to = rng.pick(choices.filter((k) => k.tonic !== from.tonic));
      return transposed(inventMelody(rng, from, item.bars, item.bars === 4), from, to);
    }
    case 'song':
    case 'songfull':
    case 'hands':
    case 'handslong': {
      const full = requireSong(item.song);
      const song =
        item.kind === 'hands'
          ? songExcerpt(full, HANDS_BARS)
          : item.kind === 'handslong'
            ? songExcerpt(full, HANDS_LONG_BARS)
            : full;
      const key = rng.pick(keysUpTo(keys, song.def.mode));
      const shift = shiftTo(song.tonic, key);
      const count = item.kind === 'song' ? song.def.phrase : song.notes.length;
      const tonic = song.tonic + shift;
      const notes = song.notes.slice(0, count);
      const base = {
        key,
        tonic,
        degrees: [],
        notes: notes.map((n) => n.pitch + shift),
        timing: notes.map((n) => ({ beat: n.beat, beats: n.beats })),
        tempo: song.def.tempo,
        bar: song.bar,
        song: song.def.id,
      };
      if (item.kind === 'song') return base;
      if (item.kind === 'songfull') return { ...base, chords: song.chords };
      return {
        ...base,
        chords: song.chords,
        bass: rootsInBass(key, changeTokens(song.chords), tonic),
      };
    }
    case 'lead':
    case 'leadminor': {
      const mode: Mode = item.kind === 'leadminor' ? 'minor' : 'major';
      const key = rng.pick(keysUpTo(keys, mode));
      const g = inventMelody(rng, key, item.bars, true, rng.pick(LEAD_PLANS));
      const chords = leadChords(g, mode);
      return {
        key,
        tonic: g.tonic,
        degrees: [],
        notes: g.notes,
        timing: g.timing,
        tempo: 92,
        bar: g.bar,
        chords,
        bass: rootsInBass(key, changeTokens(chords), g.tonic),
      };
    }
  }
}

function transposed(
  g: Generated,
  from: KeyRef,
  to: KeyRef,
): Omit<MelodyQuestion, 'item' | 'voice'> {
  const shift = shiftTo(g.tonic, to);
  return {
    key: to,
    tonic: g.tonic + shift,
    degrees: [],
    notes: g.notes.map((n) => n + shift),
    timing: g.timing,
    tempo: 88,
    heard: { key: from, tonic: g.tonic, notes: g.notes },
  };
}

/** Tonika-Dreiklang als kurzer Vorspann: so steht die Tonart fest. */
export function tonicChord(tonic: number, mode: Mode = 'major'): Musical {
  const third = mode === 'major' ? 4 : 3;
  const chord = chordMusical([tonic - 12, tonic, tonic + third, tonic + 7], 1.5);
  return { notes: chord.notes.map((n) => ({ ...n, vel: 0.55 })), length: 2.5 };
}

/** Töne im Rhythmus der Frage (ohne Rhythmus: Viertel, der letzte Ton lang). */
function lineMusical(notes: readonly number[], timing?: readonly NoteTiming[]): Musical {
  if (!timing) {
    const melody = sequenceMusical(notes, 1);
    const last = melody.notes.at(-1);
    if (last) last.beats = 2;
    return melody;
  }
  const last = timing[notes.length - 1];
  return {
    notes: notes.map((pitch, i) => ({
      beat: timing[i]?.beat ?? i,
      beats: timing[i]?.beats ?? 1,
      pitch,
      vel: 0.8,
      tag: MELODY_TAG,
    })),
    length: last ? last.beat + last.beats : notes.length,
  };
}

/** Taktart der Begleitung: die des Liedes, bei erfundenen Melodien 4/4 oder 3/4. */
function backingMeter(q: MelodyQuestion): SongDef['meter'] {
  if (q.song !== undefined) return requireSong(q.song).def.meter;
  return q.bar === 3 ? '3/4' : '4/4';
}

/** Melodie mit Begleitung (falls vorhanden), im Takt wie im Liederbuch (D-168). */
function withChords(q: MelodyQuestion, melody: Musical, key = q.key, tonic = q.tonic): Musical {
  if (!q.chords || q.chords.length === 0) return melody;
  const bar = q.bar ?? 4;
  const backing = songAccompaniment({ chords: q.chords, bar }, backingMeter(q), key, tonic);
  const end = Math.max(melody.length ?? 0, ...q.chords.map((c) => c.beat + c.beats));
  return { notes: [...melody.notes, ...backing.notes], length: end };
}

/** Was erklingt: beim Transponieren die gehörte Fassung. */
export function questionMusical(q: MelodyQuestion): Musical {
  if (q.heard) {
    return withChords(q, lineMusical(q.heard.notes, q.timing), q.heard.key, q.heard.tonic);
  }
  return withChords(q, lineMusical(q.notes, q.timing));
}

/** Für Tests und Lernhefte: Musik inklusive Vorspann. */
export function melodyWithChord(q: MelodyQuestion): Musical {
  const tonic = q.heard?.tonic ?? q.tonic;
  const mode = (q.heard?.key ?? q.key).mode;
  return appendMusical(tonicChord(tonic, mode), questionMusical(q));
}

function answerLists(q: MelodyQuestion, answer: unknown): HandsAnswer | null {
  if (q.bass) return isHandsAnswer(answer) ? answer : null;
  return Array.isArray(answer) ? { melody: answer as number[], bass: [] } : null;
}

/**
 * Nach Gehör spielen: Eine Melodie erklingt (beim ersten Mal nach dem Tonika-Dreiklang).
 * Der erste Ton ist auf der Klaviatur markiert, die übrigen spielst du der Reihe nach nach.
 * Bei zwei Händen kommen die Grundtöne der Akkorde in der linken Hand dazu (Oktave egal).
 */
export const byEarMelody: ExerciseLogic<MelodyQuestion, MelodyAnswer> = {
  id: 'byEar.melody',
  answerMode: 'melody',
  answerModeFor: (q): AnswerMode => (q.bass ? 'hands' : 'melody'),
  supportsHearing: false,

  allItems: () => [
    ...MELODY_RANGES.flatMap((r) => MELODY_LENGTHS.map((n) => melodyItem(r, n))),
    ...(['major', 'minor', 'transpose'] as const).flatMap((k) =>
      MELODY_BARS.map((b) => scaleMelodyItem(k, b)),
    ),
    ...SONGS.map((s) => songItem('song', s.id)),
    ...SONGS.filter((s) => s.chords !== undefined).map((s) => songItem('songfull', s.id)),
    ...SONGS.map((s) => songItem('hands', s.id)).filter((i) => parseMelodyItem(i) !== null),
    ...accompaniedSongs().map((s) => songItem('handslong', s.id)),
    LEAD_ITEM,
    LEAD_MINOR_ITEM,
  ],
  isItem: (item) => parseMelodyItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const voice = pickVoice(config, rng);
    return { item, voice, ...build(rng, requireItem(item), maxAccidentals(config)) };
  },

  example(item) {
    const parsed = requireItem(item);
    if (parsed.kind === 'transpose') {
      // Lernheft: von C-Dur nach G-Dur.
      const from: KeyRef = { tonic: 'C', mode: 'major' };
      const g = inventMelody(createRng(4), from, parsed.bars, parsed.bars === 4);
      return { item, voice: 'piano', ...transposed(g, from, { tonic: 'G', mode: 'major' }) };
    }
    return { item, voice: 'piano', ...build(createRng(4), parsed, 0) };
  },

  choices: () => [],

  solution: (q) =>
    q.bass ? { melody: q.notes.slice(1), bass: q.bass.slice(1) } : q.notes.slice(1),

  evaluate(q, answer) {
    const given = answerLists(q, answer);
    const melody = q.notes.slice(1);
    const bass = q.bass?.slice(1) ?? [];
    if (!given) return { correct: false, score: 0 };
    const rightMelody = melody.filter((n, i) => given.melody[i] === n).length;
    const rightBass = bass.filter((n, i) => {
      const g = given.bass[i];
      return g !== undefined && chroma(g) === chroma(n);
    }).length;
    const total = melody.length + bass.length;
    const correct =
      rightMelody === melody.length &&
      rightBass === bass.length &&
      given.melody.length === melody.length &&
      given.bass.length === bass.length;
    return { correct, score: total > 0 ? (rightMelody + rightBass) / total : 1 };
  },

  playback(q) {
    const tonic = q.heard?.tonic ?? q.tonic;
    const mode = (q.heard?.key ?? q.key).mode;
    const prelude = tonicChord(tonic, mode);
    return {
      main: questionMusical(q),
      prelude,
      // Beim Transponieren: die Zieltonart zum Nachhören.
      reference: q.heard ? tonicChord(q.tonic, q.key.mode) : prelude,
      canArpeggiate: false,
      tempo: q.tempo ?? DEFAULT_TEMPO,
      ...(q.heard ? { solution: withChords(q, lineMusical(q.notes, q.timing)) } : {}),
    };
  },

  answerPlayback(q, answer) {
    const given = answerLists(q, answer);
    if (!given || given.melody.length + given.bass.length === 0) return null;
    const first = q.notes[0] ?? q.tonic;
    const melody = lineMusical([first, ...given.melody], q.timing);
    if (!q.bass || !q.chords) return melody;
    const changes = chordChanges({ chords: q.chords });
    const roots = [q.bass[0] ?? q.tonic - 12, ...given.bass];
    const bassNotes = changes.flatMap((c, i) => {
      const pitch = roots[i];
      return pitch === undefined ? [] : [{ beat: c.beat, beats: c.beats, pitch, vel: 0.6 }];
    });
    return { notes: [...melody.notes, ...bassNotes], length: melody.length ?? 0 };
  },

  similarity(a, b) {
    if (a === b) return 1;
    const x = parseMelodyItem(a);
    const y = parseMelodyItem(b);
    if (!x || !y) return 0;
    if (x.kind === 'penta' && y.kind === 'penta') {
      return Math.max(0, 1 - Math.abs(x.length - y.length) * 0.25);
    }
    if (x.kind === y.kind) return 0.6;
    const family = (i: ByEarItem) =>
      i.kind === 'song' || i.kind === 'songfull'
        ? 'song'
        : i.kind === 'lead' || i.kind === 'leadminor' || i.kind === 'handslong'
          ? 'hands'
          : i.kind;
    return family(x) === family(y) ? 0.5 : 0.1;
  },

  rtThresholdMs: (q) => 2000 + 1500 * (q.notes.length - 1 + Math.max(0, (q.bass?.length ?? 1) - 1)),
};
