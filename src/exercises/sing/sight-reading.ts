import { progressionMusical, type Musical } from '@/audio/plan';
import {
  generateLowerVoice,
  generateMelody,
  type MelodyMeter,
  type MelodyOptions,
  type MelodyRange,
  type MelodyRhythm,
} from '@/generators/melody';
import { createRng, type Rng } from '@/generators/rng';
import { keySignature, keysUpTo, type KeyRef, type Mode } from '@/theory/keys';
import { melodyScore, type Melody } from '@/theory/melody';
import type { Score } from '@/theory/notation';
import { midiOf } from '@/theory/pitch';
import { barTicks, meterDef, TPQ } from '@/theory/rhythm';
import type { ContextChord } from '../degrees/context';
import { melodyMusical } from '../melody/dictation';
import { pulseNotes } from '../rhythm/shared';
import { joinMusical, pickItem, pickVoice, shiftMusical } from '../shared';
import type {
  BaseQuestion,
  ExerciseConfig,
  ExerciseLogic,
  GenContext,
  ItemKey,
  SingAnswer,
  SingTask,
  VoiceSpan,
} from '../types';
import {
  cadenceFor,
  freeTask,
  itemParts,
  melodyPitches,
  notesMusical,
  octaveShiftInto,
  overflowOf,
  shiftMelody,
  singBase,
  timedTargets,
  voiceSpanOf,
} from './shared';

/** Vom Blatt singen: Stufen von Schritten bis zur achttaktigen Meistermelodie. */
export interface SightLevel {
  id: string;
  modes: readonly Mode[];
  /** Höchstzahl Vorzeichen. */
  keys: number;
  bars: number;
  meters: readonly MelodyMeter[];
  rhythm: MelodyRhythm;
  range: MelodyRange;
  maxLeap: number;
  stepShare: number;
  arpeggio?: boolean;
  /** Chromatik oder Modulation (je Frage eins von beiden). */
  chromatic?: boolean;
  /** Periode oder Satz (acht Takte). */
  form?: boolean;
  /** Mit Einzähler und Metronom, Einsätze zählen. */
  timed: boolean;
  tempo: number;
}

export const SIGHT_LEVELS: readonly SightLevel[] = [
  {
    id: 'steps',
    modes: ['major'],
    keys: 1,
    bars: 2,
    meters: ['4/4', '3/4'],
    rhythm: 'fixed',
    range: 'penta',
    maxLeap: 2,
    stepShare: 0.9,
    timed: false,
    tempo: 72,
  },
  {
    id: 'leaps',
    modes: ['major'],
    keys: 2,
    bars: 2,
    meters: ['4/4', '3/4'],
    rhythm: 'fixed',
    range: 'octave',
    maxLeap: 4,
    stepShare: 0.55,
    arpeggio: true,
    timed: false,
    tempo: 72,
  },
  {
    id: 'minor',
    modes: ['major', 'minor'],
    keys: 2,
    bars: 2,
    meters: ['4/4', '3/4', '2/4'],
    rhythm: 'basic',
    range: 'octave',
    maxLeap: 3,
    stepShare: 0.75,
    timed: true,
    tempo: 72,
  },
  {
    id: 'chromatic',
    modes: ['major'],
    keys: 3,
    bars: 4,
    meters: ['4/4', '3/4'],
    rhythm: 'basic',
    range: 'octave',
    maxLeap: 4,
    stepShare: 0.7,
    chromatic: true,
    timed: true,
    tempo: 66,
  },
  {
    id: 'exam',
    modes: ['major', 'minor'],
    keys: 4,
    bars: 8,
    meters: ['4/4', '3/4'],
    rhythm: 'dotted',
    range: 'octave',
    maxLeap: 5,
    stepShare: 0.7,
    form: true,
    timed: true,
    tempo: 66,
  },
  {
    id: 'allKeys',
    modes: ['major', 'minor'],
    keys: 6,
    bars: 4,
    meters: ['4/4', '3/4', '2/4', '6/8'],
    rhythm: 'dotted',
    range: 'octave',
    maxLeap: 5,
    stepShare: 0.65,
    arpeggio: true,
    timed: true,
    tempo: 72,
  },
  {
    id: 'master',
    modes: ['major', 'minor'],
    keys: 5,
    bars: 8,
    meters: ['4/4', '3/4', '6/8'],
    rhythm: 'dotted',
    range: 'octave',
    maxLeap: 7,
    stepShare: 0.6,
    chromatic: true,
    form: true,
    timed: true,
    tempo: 72,
  },
];

/** Unterstimme zu einer gespielten Oberstimme: zwei, vier oder acht Takte. */
export const LOWER_VOICE_BARS = [2, 4, 8] as const;

export function sightItem(level: string): ItemKey {
  return `ssr:${level}`;
}

export function parseSightItem(item: ItemKey): SightLevel | null {
  const parts = itemParts(item, 'ssr');
  if (parts?.length !== 1) return null;
  return SIGHT_LEVELS.find((l) => l.id === parts[0]) ?? null;
}

export function lowerVoiceItem(bars: number): ItemKey {
  return `slv:${String(bars)}`;
}

export function parseLowerVoiceItem(item: ItemKey): number | null {
  const parts = itemParts(item, 'slv');
  const bars = Number(parts?.[0]);
  return parts?.length === 1 && (LOWER_VOICE_BARS as readonly number[]).includes(bars)
    ? bars
    : null;
}

export interface SightReadingQuestion extends BaseQuestion {
  level: string;
  key: KeyRef;
  signature: number;
  meter: MelodyMeter;
  bars: number;
  /** Die Melodie zum Singen, schon im Stimmumfang. */
  melody: Melody;
  clef: 'treble' | 'bass';
  /** Unterstimme: die Oberstimme, die das Klavier dazu spielt. */
  upper: Melody | null;
  cadence: ContextChord[];
  tempo: number;
  timed: boolean;
}

/** Schlüssel nach Stimmlage: tiefe Stimmen lesen im Bassschlüssel. */
export function clefFor(span: VoiceSpan): 'treble' | 'bass' {
  return (span.low + span.high) / 2 < 59 ? 'bass' : 'treble';
}

interface BuildInput {
  item: ItemKey;
  level: string;
  options: MelodyOptions;
  lowerVoice: boolean;
  timed: boolean;
  tempo: number;
}

/** Versuche, bis eine Melodie (über die Tonart) ganz in den Stimmumfang passt. */
const ATTEMPTS = 12;

function withoutChromatic(input: BuildInput): BuildInput {
  const options = { ...input.options };
  delete options.chromatic;
  delete options.modulate;
  return { ...input, options };
}

function buildQuestion(
  makeInput: (rng: Rng) => BuildInput,
  rng: Rng,
  config: ExerciseConfig | null,
  span: VoiceSpan,
): SightReadingQuestion {
  let best: { input: BuildInput; melody: Melody; upper: Melody | null; tonic: number } | null =
    null;
  let bestOverflow = Infinity;
  for (let attempt = 0; attempt < ATTEMPTS && bestOverflow > 0; attempt++) {
    const drawn = makeInput(rng);
    // Nicht jede Tonart erlaubt jede chromatische Wechselnote: Der letzte Versuch geht ohne.
    const input: BuildInput = attempt === ATTEMPTS - 1 && !best ? withoutChromatic(drawn) : drawn;
    let generated: ReturnType<typeof generateMelody>;
    try {
      generated = generateMelody(rng, input.options);
    } catch (error) {
      if (attempt === ATTEMPTS - 1 && !best) throw error;
      continue;
    }
    const lower = input.lowerVoice ? generateLowerVoice(rng, generated) : null;
    const sung = lower ?? generated.melody;
    const pitches = melodyPitches(sung);
    const shift = octaveShiftInto(pitches, span);
    const overflow = overflowOf(
      pitches.map((p) => p + shift),
      span,
    );
    if (overflow < bestOverflow) {
      bestOverflow = overflow;
      best = {
        input,
        melody: shiftMelody(sung, shift / 12),
        upper: lower ? shiftMelody(generated.melody, shift / 12) : null,
        tonic: midiOf(generated.tonic) + shift,
      };
    }
  }
  if (!best) throw new Error('Keine Melodie');
  const { input, melody, upper, tonic } = best;
  return {
    item: input.item,
    voice: config ? pickVoice(config, rng) : 'piano',
    level: input.level,
    key: input.options.key,
    signature: keySignature(input.options.key),
    meter: input.options.meter,
    bars: input.options.bars,
    melody,
    clef: clefFor(span),
    upper,
    cadence: cadenceFor(rng, input.options.key, tonic),
    tempo: input.tempo,
    timed: input.timed,
  };
}

function buildSight(
  item: ItemKey,
  rng: Rng,
  config: ExerciseConfig | null,
  ctx?: GenContext,
): SightReadingQuestion {
  const level = parseSightItem(item);
  if (!level) throw new Error(`Keine Vom-Blatt-Karte: ${item}`);
  const makeInput = (r: Rng): BuildInput => {
    const mode = r.pick(level.modes);
    const key = r.pick(keysUpTo(level.keys, mode));
    const meter = r.pick(level.meters);
    // Chromatik-Stufe: Wechselnoten oder Ausweichung zur Dominante (nur Dur).
    const modulate = level.chromatic === true && mode === 'major' && r.chance(0.5);
    const options: MelodyOptions = {
      key,
      meter,
      bars: level.bars,
      rhythm: level.rhythm,
      range: level.range,
      maxLeap: level.maxLeap,
      stepShare: level.stepShare,
      ...(level.arpeggio ? { arpeggio: true } : {}),
      ...(level.chromatic && !modulate ? { chromatic: true } : {}),
      ...(modulate ? { modulate: true } : {}),
      ...(level.form ? { form: r.pick(['period', 'sentence'] as const) } : {}),
    };
    return {
      item,
      level: level.id,
      options,
      lowerVoice: false,
      timed: level.timed,
      tempo: level.tempo,
    };
  };
  return buildQuestion(makeInput, rng, config, voiceSpanOf(ctx));
}

function buildLower(
  item: ItemKey,
  rng: Rng,
  config: ExerciseConfig | null,
  ctx?: GenContext,
): SightReadingQuestion {
  const bars = parseLowerVoiceItem(item);
  if (bars === null) throw new Error(`Keine Unterstimmen-Karte: ${item}`);
  const makeInput = (r: Rng): BuildInput => ({
    item,
    level: `lower${String(bars)}`,
    options: {
      key: r.pick(keysUpTo(2, 'major')),
      meter: r.pick(['4/4', '3/4'] as const),
      bars,
      rhythm: 'basic',
      range: 'octave',
      maxLeap: 3,
      stepShare: 0.8,
    },
    lowerVoice: true,
    timed: true,
    tempo: 66,
  });
  return buildQuestion(makeInput, rng, config, voiceSpanOf(ctx));
}

/** Schläge (Viertel) je Takt. */
function barBeats(meter: string): number {
  return barTicks(meterDef(meter)) / TPQ;
}

/** Begleitung beim Singen: ein Takt Einzähler, Metronom, bei der Unterstimme die Oberstimme. */
function backingOf(q: SightReadingQuestion): Musical {
  const bar = barTicks(meterDef(q.meter));
  const notes = [...pulseNotes(q.meter, 1, 0, 1), ...pulseNotes(q.meter, q.bars, bar, 0.7)];
  if (q.upper) notes.push(...shiftMusical(melodyMusical(q.upper, 'upper', 0.7), bar / TPQ).notes);
  return { notes, length: (bar / TPQ) * (q.bars + 1) };
}

export function sightTask(q: SightReadingQuestion): SingTask {
  if (!q.timed) return freeTask(melodyPitches(q.melody));
  const countIn = barBeats(q.meter);
  return {
    targets: timedTargets(q.melody, q.tempo, countIn),
    timed: {
      backing: backingOf(q),
      tempo: q.tempo,
      until: countIn + q.bars * countIn + 0.5,
      countIn,
    },
    showTarget: false,
    strongHeadphones: q.upper !== null,
  };
}

function sightScore(q: SightReadingQuestion): Score {
  return melodyScore(q.melody, { clef: q.clef, signature: q.signature, end: 'final' });
}

function sightPlayback(q: SightReadingQuestion) {
  const cadence = progressionMusical(q.cadence);
  const sung = melodyMusical(q.melody);
  const solution = q.upper
    ? { notes: [...sung.notes, ...melodyMusical(q.upper, 'upper', 0.7).notes], length: sung.length }
    : sung;
  const tonic = q.cadence.at(-1)?.pitches[0];
  return {
    main: cadence,
    ...(tonic !== undefined ? { reference: notesMusical([tonic], 2) } : {}),
    solution: joinMusical([cadence, solution]),
    canArpeggiate: false,
    tempo: q.tempo,
  };
}

const levelIndex = (item: ItemKey) => SIGHT_LEVELS.findIndex((l) => sightItem(l.id) === item);

export const singSightReading: ExerciseLogic<SightReadingQuestion, SingAnswer> = {
  id: 'sing.sightReading',
  ...singBase(sightTask),
  allItems: () => SIGHT_LEVELS.map((l) => sightItem(l.id)),
  isItem: (item) => parseSightItem(item) !== null,
  generate: (config, rng, ctx) => buildSight(pickItem(config, rng, ctx), rng, config, ctx),
  example: (item) => buildSight(item, createRng(1601), null),
  playback: sightPlayback,
  notation: sightScore,
  similarity: (a, b) => {
    const x = levelIndex(a);
    const y = levelIndex(b);
    if (x < 0 || y < 0) return 0;
    return x === y ? 1 : Math.max(0, 1 - Math.abs(x - y) / 3);
  },
};

export const singLowerVoice: ExerciseLogic<SightReadingQuestion, SingAnswer> = {
  id: 'sing.lowerVoice',
  ...singBase(sightTask),
  allItems: () => LOWER_VOICE_BARS.map(lowerVoiceItem),
  isItem: (item) => parseLowerVoiceItem(item) !== null,
  generate: (config, rng, ctx) => buildLower(pickItem(config, rng, ctx), rng, config, ctx),
  example: (item) => buildLower(item, createRng(1701), null),
  playback: sightPlayback,
  notation: sightScore,
  similarity: (a, b) => (a === b ? 1 : 0.7),
};
