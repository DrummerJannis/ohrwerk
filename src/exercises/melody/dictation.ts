import { progressionMusical, type Musical, type MusicalNote } from '@/audio/plan';
import {
  generateLowerVoice,
  generateMelody,
  type MelodyForm,
  type MelodyMeter,
  type MelodyRange,
  type MelodyRhythm,
} from '@/generators/melody';
import { createRng, type Rng } from '@/generators/rng';
import { keySignature, keysUpTo, type KeyRef, type Mode } from '@/theory/keys';
import {
  melodyScore,
  melodySound,
  paddingRests,
  melodyTicks,
  type Melody,
  type MelodyEvent,
} from '@/theory/melody';
import {
  compareMelodies,
  type DictationMode,
  type MelodyComparison,
} from '@/theory/melody-compare';
import type { Score } from '@/theory/notation';
import { midiOf, type NoteName } from '@/theory/pitch';
import { barTicks, meterDef, TPQ } from '@/theory/rhythm';
import { cadenceChords, type ContextChord } from '../degrees/context';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';

/**
 * Melodiediktat (Kurs „Melodiediktat“): Kadenz und Anfangston, dann die Melodie; aufschreiben
 * mit Notenwerten und Tonhöhen. Ausgewertet wird Ton für Ton, Tonhöhe und Rhythmus getrennt.
 * Stufen `mdict:<Stufe>`, jede mit festen Vorgaben für den Generator.
 */
export interface DictationLevelDef {
  id: string;
  mode: DictationMode;
  range: MelodyRange;
  rhythm: MelodyRhythm;
  bars: number;
  meters: readonly MelodyMeter[];
  /** Höchstens so viele Vorzeichen; 0 = nur C-Dur bzw. a-Moll. */
  keys: number;
  modes: readonly Mode[];
  maxLeap: number;
  stepShare: number;
  tempo: number;
  arpeggio?: boolean;
  chromatic?: boolean;
  modulate?: boolean;
  pickup?: boolean;
  register?: 'treble' | 'bass';
  bassLine?: boolean;
  twoVoices?: boolean;
  forms?: readonly MelodyForm[];
}

const MAJOR: readonly Mode[] = ['major'];
const BOTH: readonly Mode[] = ['major', 'minor'];

export const DICTATION_LEVELS: readonly DictationLevelDef[] = [
  {
    id: 'three',
    mode: 'pitch',
    range: 'three',
    rhythm: 'fixed',
    bars: 2,
    meters: ['4/4', '3/4'],
    keys: 0,
    modes: MAJOR,
    maxLeap: 2,
    stepShare: 0.85,
    tempo: 80,
  },
  {
    id: 'penta',
    mode: 'pitch',
    range: 'penta',
    rhythm: 'fixed',
    bars: 2,
    meters: ['4/4', '3/4', '2/4'],
    keys: 0,
    modes: MAJOR,
    maxLeap: 2,
    stepShare: 0.85,
    tempo: 84,
  },
  {
    id: 'triad',
    mode: 'pitch',
    range: 'octave',
    rhythm: 'fixed',
    bars: 2,
    meters: ['4/4', '3/4'],
    keys: 0,
    modes: MAJOR,
    maxLeap: 4,
    stepShare: 0.5,
    tempo: 80,
    arpeggio: true,
  },
  {
    id: 'scale',
    mode: 'pitch',
    range: 'octave',
    rhythm: 'fixed',
    bars: 2,
    meters: ['4/4'],
    keys: 0,
    modes: MAJOR,
    maxLeap: 3,
    stepShare: 0.75,
    tempo: 88,
  },
  {
    id: 'rhythm',
    mode: 'rhythm',
    range: 'penta',
    rhythm: 'basic',
    bars: 2,
    meters: ['4/4', '3/4', '2/4'],
    keys: 0,
    modes: MAJOR,
    maxLeap: 2,
    stepShare: 0.8,
    tempo: 84,
  },
  {
    id: 'both',
    mode: 'both',
    range: 'octave',
    rhythm: 'basic',
    bars: 2,
    meters: ['4/4', '3/4'],
    keys: 0,
    modes: MAJOR,
    maxLeap: 3,
    stepShare: 0.8,
    tempo: 84,
  },
  {
    id: 'keys',
    mode: 'both',
    range: 'octave',
    rhythm: 'basic',
    bars: 2,
    meters: ['4/4', '3/4', '2/4'],
    keys: 2,
    modes: MAJOR,
    maxLeap: 3,
    stepShare: 0.75,
    tempo: 88,
  },
  {
    id: 'minor',
    mode: 'both',
    range: 'octave',
    rhythm: 'basic',
    bars: 2,
    meters: ['4/4', '3/4'],
    keys: 2,
    modes: ['minor'],
    maxLeap: 3,
    stepShare: 0.75,
    tempo: 84,
  },
  {
    id: 'four',
    mode: 'both',
    range: 'octave',
    rhythm: 'basic',
    bars: 4,
    meters: ['4/4', '3/4', '2/4'],
    keys: 2,
    modes: BOTH,
    maxLeap: 4,
    stepShare: 0.75,
    tempo: 92,
  },
  {
    id: 'leaps',
    mode: 'both',
    range: 'wide',
    rhythm: 'basic',
    bars: 2,
    meters: ['4/4', '3/4'],
    keys: 2,
    modes: BOTH,
    maxLeap: 5,
    stepShare: 0.6,
    tempo: 84,
  },
  {
    id: 'bass',
    mode: 'both',
    range: 'octave',
    rhythm: 'basic',
    bars: 2,
    meters: ['4/4', '3/4'],
    keys: 2,
    modes: BOTH,
    maxLeap: 4,
    stepShare: 0.6,
    tempo: 84,
    register: 'bass',
    bassLine: true,
  },
  {
    id: 'pickup',
    mode: 'both',
    range: 'octave',
    rhythm: 'dotted',
    bars: 4,
    meters: ['4/4', '3/4', '6/8'],
    keys: 2,
    modes: BOTH,
    maxLeap: 4,
    stepShare: 0.7,
    tempo: 88,
    pickup: true,
  },
  {
    id: 'chromatic',
    mode: 'both',
    range: 'octave',
    rhythm: 'basic',
    bars: 4,
    meters: ['4/4', '3/4'],
    keys: 1,
    modes: MAJOR,
    maxLeap: 4,
    stepShare: 0.8,
    tempo: 88,
    chromatic: true,
  },
  {
    id: 'modulating',
    mode: 'both',
    range: 'wide',
    rhythm: 'basic',
    bars: 4,
    meters: ['4/4', '3/4'],
    keys: 2,
    modes: MAJOR,
    maxLeap: 4,
    stepShare: 0.75,
    tempo: 88,
    modulate: true,
  },
  {
    id: 'twoVoices',
    mode: 'both',
    range: 'octave',
    rhythm: 'basic',
    bars: 2,
    meters: ['4/4', '3/4'],
    keys: 1,
    modes: MAJOR,
    maxLeap: 3,
    stepShare: 0.8,
    tempo: 80,
    twoVoices: true,
  },
  {
    id: 'eight',
    mode: 'both',
    range: 'wide',
    rhythm: 'dotted',
    bars: 8,
    meters: ['4/4', '3/4', '6/8'],
    keys: 3,
    modes: BOTH,
    maxLeap: 5,
    stepShare: 0.7,
    tempo: 96,
    forms: ['period', 'sentence'],
  },
  // ── Meisterschaft (D-128) ─────────────────────────────────────────────────
  {
    id: 'allKeys',
    mode: 'both',
    range: 'wide',
    rhythm: 'dotted',
    bars: 4,
    meters: ['4/4', '3/4', '6/8'],
    keys: 6,
    modes: BOTH,
    maxLeap: 5,
    stepShare: 0.7,
    tempo: 92,
  },
  {
    id: 'minorChromatic',
    mode: 'both',
    range: 'octave',
    rhythm: 'basic',
    bars: 4,
    meters: ['4/4', '3/4'],
    keys: 3,
    modes: ['minor'],
    maxLeap: 4,
    stepShare: 0.8,
    tempo: 84,
    chromatic: true,
  },
  {
    id: 'bassLong',
    mode: 'both',
    range: 'octave',
    rhythm: 'dotted',
    bars: 4,
    meters: ['4/4', '3/4'],
    keys: 4,
    modes: BOTH,
    maxLeap: 5,
    stepShare: 0.55,
    tempo: 88,
    register: 'bass',
    bassLine: true,
  },
  {
    id: 'twoVoicesLong',
    mode: 'both',
    range: 'octave',
    rhythm: 'basic',
    bars: 4,
    meters: ['4/4', '3/4'],
    keys: 2,
    modes: BOTH,
    maxLeap: 3,
    stepShare: 0.8,
    tempo: 80,
    twoVoices: true,
  },
  {
    id: 'master',
    mode: 'both',
    range: 'wide',
    rhythm: 'dotted',
    bars: 8,
    meters: ['4/4', '3/4', '6/8'],
    keys: 4,
    modes: BOTH,
    maxLeap: 6,
    stepShare: 0.65,
    tempo: 100,
    chromatic: true,
    forms: ['period', 'sentence'],
  },
];

export function dictationLevel(id: string): DictationLevelDef | null {
  return DICTATION_LEVELS.find((l) => l.id === id) ?? null;
}

/**
 * Ob die Schreibweise eines Tons offen sein kann (D-162): mit chromatischen Wechselnoten, einer
 * Modulation oder in Moll (Leitton, in fis-Moll etwa Eis statt F). Sonst steht jeder richtige Ton
 * in der Tonart, die Vorzeichnung legt seine Schreibweise fest, und „Umdeuten“ machte aus einem
 * richtigen C höchstens ein His.
 */
export function spellingMatters(q: Pick<MelodyDictationQuestion, 'level' | 'key'>): boolean {
  const level = dictationLevel(q.level);
  return level?.chromatic === true || level?.modulate === true || q.key.mode === 'minor';
}

export function melodyDictationItem(level: string): ItemKey {
  return `mdict:${level}`;
}

export function parseMelodyDictationItem(item: ItemKey): DictationLevelDef | null {
  const [prefix, id, extra] = item.split(':');
  if (prefix !== 'mdict' || id === undefined || extra !== undefined) return null;
  return dictationLevel(id);
}

/** Eine Stimme des Diktats mit Schlüssel. */
/**
 * Ausschnitt der Klaviatur bei der Eingabe, je Schlüssel (MIDI). Jeder Ton eines Diktats liegt
 * darin, damit man ihn auch am Handy eingeben kann (ein Test prüft das für alle Stufen).
 */
export const DICTATION_KEYBOARD = {
  treble: { low: 55, high: 84 },
  bass: { low: 36, high: 67 },
} as const;

export interface DictationVoice {
  melody: Melody;
  clef: 'treble' | 'bass';
}

export interface MelodyDictationQuestion extends BaseQuestion {
  level: string;
  mode: DictationMode;
  key: KeyRef;
  signature: number;
  meter: MelodyMeter;
  /** Oberstimme zuerst. */
  voices: DictationVoice[];
  /** Erster Ton jeder Stimme (wird nach der Kadenz vorgespielt). */
  starts: NoteName[];
  cadence: ContextChord[];
  tempo: number;
  bars: number;
}

/** Antwort: Ereignisse je Stimme (Oberstimme zuerst). */
export interface MelodyAnswer {
  voices: MelodyEvent[][];
}

export function isMelodyAnswer(value: unknown): value is MelodyAnswer {
  if (typeof value !== 'object' || value === null) return false;
  const voices = (value as { voices?: unknown }).voices;
  return (
    Array.isArray(voices) &&
    voices.every(
      (v) =>
        Array.isArray(v) &&
        v.every(
          (e: unknown) =>
            typeof e === 'object' &&
            e !== null &&
            'value' in e &&
            'pitch' in e &&
            'dots' in e &&
            'tie' in e,
        ),
    )
  );
}

function requireLevel(item: ItemKey): DictationLevelDef {
  const level = parseMelodyDictationItem(item);
  if (!level) throw new Error(`Keine Melodiediktat-Karte: ${item}`);
  return level;
}

function numberParam(config: ExerciseConfig | null, name: string): number | null {
  const value = config?.params?.[name];
  return typeof value === 'number' ? value : null;
}

function modeParam(config: ExerciseConfig | null): DictationMode | null {
  const value = config?.params?.mode;
  return value === 'pitch' || value === 'rhythm' || value === 'both' ? value : null;
}

function build(
  item: ItemKey,
  level: DictationLevelDef,
  rng: Rng,
  config: ExerciseConfig | null,
): MelodyDictationQuestion {
  const bars = numberParam(config, 'bars') ?? level.bars;
  const keys = numberParam(config, 'keys') ?? level.keys;
  const mode = modeParam(config) ?? level.mode;
  const setup = (chromatic: boolean) => {
    const modeOfKey = rng.pick(level.modes);
    const key = rng.pick(keysUpTo(keys, modeOfKey));
    const meter = rng.pick(level.meters);
    const form = level.forms && bars === 8 ? rng.pick(level.forms) : undefined;
    return {
      key,
      meter,
      bars,
      rhythm: level.rhythm,
      range: level.range,
      maxLeap: level.maxLeap,
      stepShare: level.stepShare,
      register: level.register ?? 'treble',
      ...(level.arpeggio ? { arpeggio: true } : {}),
      ...(chromatic ? { chromatic: true } : {}),
      ...(level.modulate ? { modulate: true } : {}),
      ...(level.pickup && meter !== '6/8' ? { pickup: true } : {}),
      ...(level.bassLine ? { bassLine: true } : {}),
      ...(form ? { form } : {}),
    } as const;
  };
  // Nicht jede Vorgabe geht in jeder Tonart auf (chromatische Wechselnoten ohne Eis und His,
  // D-128): dann eine andere Tonart, im letzten Versuch ohne Chromatik. Nie eine leere Frage.
  const generated = (() => {
    for (let attempt = 0; attempt < 6; attempt++) {
      const options = setup(level.chromatic === true && attempt < 5);
      try {
        return { options, upper: generateMelody(rng, options) };
      } catch (error) {
        if (attempt === 5) throw error;
      }
    }
    throw new Error(`Kein Diktat für ${level.id}`);
  })();
  const { options, upper } = generated;
  const { key, meter } = options;
  const voices: DictationVoice[] = [
    { melody: upper.melody, clef: level.register === 'bass' ? 'bass' : 'treble' },
  ];
  if (level.twoVoices) {
    voices.push({ melody: generateLowerVoice(rng, upper, DICTATION_KEYBOARD.bass), clef: 'bass' });
  }
  const starts = voices.map((v) => v.melody.events.find((e) => e.pitch !== null)?.pitch ?? 'C4');
  return {
    item,
    voice: config ? pickVoice(config, rng) : 'piano',
    level: level.id,
    mode,
    key,
    signature: keySignature(key),
    meter,
    voices,
    starts,
    cadence: cadenceChords(
      rng,
      key,
      midiOf(upper.tonic) > 64 ? midiOf(upper.tonic) - 12 : midiOf(upper.tonic),
    ),
    tempo: meter === '6/8' ? Math.round(level.tempo * 1.4) : level.tempo,
    bars,
  };
}

/** Melodie als Musik (Viertel = Schlag), Haltebögen zusammengefasst. */
export function melodyMusical(melody: Pick<Melody, 'events'>, tag = 'mel', vel = 0.8): Musical {
  const notes: MusicalNote[] = [];
  for (const n of melodySound(melody)) {
    if (n.midi === null) continue;
    notes.push({ beat: n.at / TPQ, beats: n.ticks / TPQ, pitch: n.midi, vel, tag });
  }
  return { notes, length: melodyTicks(melody) / TPQ };
}

/** Alle Stimmen gleichzeitig. */
function voicesMusical(voices: readonly Pick<Melody, 'events'>[]): Musical {
  const parts = voices.map((v, i) => melodyMusical(v, `v${String(i)}`, i === 0 ? 0.82 : 0.68));
  return {
    notes: parts.flatMap((p) => p.notes),
    length: Math.max(0, ...parts.map((p) => p.length ?? 0)),
  };
}

/** Bezug: Kadenz, dann die Anfangstöne. */
function referenceMusical(q: MelodyDictationQuestion): Musical {
  const cadence = progressionMusical(q.cadence);
  const length = cadence.length ?? 0;
  const starts = q.starts.map((name) => ({
    beat: length + 1,
    beats: 2,
    pitch: midiOf(name),
    vel: 0.8,
    tag: 'start',
  }));
  return { notes: [...cadence.notes, ...starts], length: length + 4 };
}

function answerVoices(q: MelodyDictationQuestion, answer: unknown): MelodyEvent[][] {
  if (!isMelodyAnswer(answer)) return q.voices.map(() => []);
  return q.voices.map((_, i) => answer.voices[i] ?? []);
}

/** Vergleich je Stimme. */
export function compareDictation(q: MelodyDictationQuestion, answer: unknown): MelodyComparison[] {
  const given = answerVoices(q, answer);
  return q.voices.map((v, i) => compareMelodies(v.melody, { events: given[i] ?? [] }, q.mode));
}

/** Notenbild einer Stimme (bei „nur Rhythmus“ auf einer Linie). */
export function voiceScore(
  q: MelodyDictationQuestion,
  index: number,
  events: readonly MelodyEvent[],
  options: { marks?: readonly ('right' | 'wrong' | null)[]; partial?: boolean } = {},
): Score {
  const voice = q.voices[index] ?? q.voices[0];
  const clef = q.mode === 'rhythm' ? 'rhythm' : (voice?.clef ?? 'treble');
  const melody: Melody = { meter: q.meter, pickup: voice?.melody.pickup ?? 0, events: [...events] };
  // Unfertig: restliche Zählzeiten als unsichtbare Platzhalter, damit alle Takte zu sehen sind.
  const padding = options.partial ? paddingRests(melody, voiceTicks(q)) : [];
  return melodyScore(
    { ...melody, events: [...events, ...padding] },
    {
      clef,
      ...(clef === 'rhythm' ? {} : { signature: q.signature }),
      ...(options.marks ? { marks: options.marks } : {}),
      ...(padding.length > 0 ? { hiddenFrom: events.length } : {}),
      end: 'final',
    },
  );
}

/** Auswertung einer Stimme: Lösung und Antwort als Notenbild, Fehler markiert. */
export interface VoiceReview {
  solution: Score;
  answer: Score | null;
  comparison: MelodyComparison;
}

/** Nach der Antwort: Lösung und Antwort je Stimme, Fehler markiert. */
export function dictationReview(q: MelodyDictationQuestion, answer: unknown): VoiceReview[] {
  const given = answerVoices(q, answer);
  return compareDictation(q, answer).map((comparison, i) => ({
    solution: voiceScore(q, i, q.voices[i]?.melody.events ?? [], {
      marks: comparison.targetMarks,
    }),
    answer:
      (given[i]?.length ?? 0) > 0
        ? voiceScore(q, i, given[i] ?? [], { marks: comparison.givenMarks })
        : null,
    comparison,
  }));
}

/** Länge einer Stimme in Ticks (zum Prüfen, ob die Eingabe vollständig ist). */
export function voiceTicks(q: MelodyDictationQuestion): number {
  return q.bars * barTicks(meterDef(q.meter));
}

export const melodyDictation: ExerciseLogic<MelodyDictationQuestion, MelodyAnswer> = {
  id: 'melody.dictation',
  answerMode: 'notation',
  supportsHearing: false,

  allItems: () => DICTATION_LEVELS.map((l) => melodyDictationItem(l.id)),
  isItem: (item) => parseMelodyDictationItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    return build(item, requireLevel(item), rng, config);
  },

  example(item) {
    return build(item, requireLevel(item), createRng(21), null);
  },

  choices: () => [],

  solution: (q) => ({ voices: q.voices.map((v) => v.melody.events.map((e) => ({ ...e }))) }),

  evaluate(q, answer) {
    const results = compareDictation(q, answer);
    const correct = results.every((r) => r.correct);
    const score = results.reduce((sum, r) => sum + r.score, 0) / Math.max(1, results.length);
    return { correct, score: correct ? 1 : score };
  },

  playback(q) {
    const reference = referenceMusical(q);
    const main = voicesMusical(q.voices.map((v) => v.melody));
    return {
      main,
      prelude: reference,
      reference,
      canArpeggiate: false,
      tempo: q.tempo,
    };
  },

  answerPlayback(q, answer) {
    const given = answerVoices(q, answer);
    if (given.every((v) => v.length === 0)) return null;
    // Bei „nur Rhythmus“ klingt die Antwort mit den Tönen der Lösung der Reihe nach.
    if (q.mode === 'rhythm') {
      const pitches = melodySound(q.voices[0]?.melody ?? { events: [] })
        .filter((n) => n.midi !== null)
        .map((n) => n.midi ?? 71);
      let k = 0;
      const notes: MusicalNote[] = [];
      for (const n of melodySound({ events: given[0] ?? [] })) {
        if (n.midi === null) continue;
        notes.push({ beat: n.at / TPQ, beats: n.ticks / TPQ, pitch: pitches[k] ?? 71, vel: 0.8 });
        k += 1;
      }
      return { notes, length: melodyTicks({ events: given[0] ?? [] }) / TPQ };
    }
    return voicesMusical(given.map((events) => ({ events })));
  },

  similarity(a, b) {
    const x = DICTATION_LEVELS.findIndex((l) => melodyDictationItem(l.id) === a);
    const y = DICTATION_LEVELS.findIndex((l) => melodyDictationItem(l.id) === b);
    if (x < 0 || y < 0) return 0;
    return Math.max(0, 1 - Math.abs(x - y) / 5);
  },

  rtThresholdMs: (q) => 12000 + 5000 * q.bars * q.voices.length,
};
