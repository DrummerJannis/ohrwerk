import type { Musical } from '@/audio/plan';
import { generateRhythm, type RhythmVocab } from '@/generators/rhythm';
import { createRng, type Rng } from '@/generators/rng';
import { rhythmScore, valueScore, type Score, type ScoreNote } from '@/theory/notation';
import {
  barTicks,
  meterDef,
  noteTicks,
  parseRhythm,
  TPQ,
  type NoteValue,
  type Rhythm,
} from '@/theory/rhythm';
import { pulseNotes, rhythmMusical, RHYTHM_PITCH, ticksToBeats } from '../rhythm/shared';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';

/**
 * Notenwerte und Takt (Kurs „Musiklehre“, Einheiten 4 und 5). Jede Frage zeigt ein Notenbild:
 * - `trhy:value:<Wert>`: Notenwert benennen (`w h q 8 16 h. q. 8.`)
 * - `trhy:rest:<Wert>`: Pause benennen (`w h q 8 16`)
 * - `trhy:ratio:<groß>:<klein>`: Wie viele kleine Werte passen in den großen?
 * - `trhy:meter:<Taktart>`: Welche Taktart passt zu diesem Takt? (2/4, 3/4, 4/4, 6/8)
 * - `trhy:missing:<Wert>`: Welcher Notenwert fehlt, damit der Takt voll ist?
 */
export type TheoryRhythmKind = 'value' | 'rest' | 'ratio' | 'meter' | 'missing';

export const NOTE_CODES = ['w', 'h', 'q', '8', '16', 'h.', 'q.', '8.'] as const;
export const REST_CODES = ['w', 'h', 'q', '8', '16'] as const;
export const RATIOS = [
  'w:h',
  'h:q',
  'q:8',
  '8:16',
  'w:q',
  'h:8',
  'q:16',
  'w:8',
  'h.:q',
  'q.:8',
  '8.:16',
  'h:16',
] as const;
export const THEORY_METERS = ['2/4', '3/4', '4/4', '6/8'] as const;
export const MISSING_CODES = ['h', 'q', '8', 'q.', '16'] as const;
const RATIO_ANSWERS = ['2', '3', '4', '6', '8', '16'];

export interface TheoryRhythmQuestion extends BaseQuestion {
  kind: TheoryRhythmKind;
  /** Notenwert-Code (Wert, Pause, fehlender Wert) oder großer Wert beim Verhältnis. */
  code: string;
  /** Kleiner Wert beim Verhältnis. */
  small: string | null;
  /** Taktart bei `meter` und `missing`. */
  meter: string | null;
  /** Gezeigter Rhythmus bei `meter`. */
  rhythm: Rhythm | null;
  /** Bausteine vor der Lücke bei `missing`. */
  prefix: string[];
  answer: string;
}

export function theoryRhythmItem(kind: TheoryRhythmKind, ...parts: string[]): ItemKey {
  return ['trhy', kind, ...parts].join(':');
}

export function parseTheoryRhythmItem(
  item: ItemKey,
): { kind: TheoryRhythmKind; code: string; small: string | null } | null {
  const [prefix, kind, code, small, extra] = item.split(':');
  if (prefix !== 'trhy' || code === undefined || extra !== undefined) return null;
  switch (kind) {
    case 'value':
      return (NOTE_CODES as readonly string[]).includes(code) && small === undefined
        ? { kind, code, small: null }
        : null;
    case 'rest':
      return (REST_CODES as readonly string[]).includes(code) && small === undefined
        ? { kind, code, small: null }
        : null;
    case 'ratio':
      return small !== undefined && (RATIOS as readonly string[]).includes(`${code}:${small}`)
        ? { kind, code, small }
        : null;
    case 'missing':
      return (MISSING_CODES as readonly string[]).includes(code) && small === undefined
        ? { kind, code, small: null }
        : null;
    default:
      return null;
  }
}

/** `trhy:meter:6/8` enthält einen Schrägstrich, aber keinen weiteren Doppelpunkt. */
function parseItem(item: ItemKey) {
  const [prefix, kind, meter, extra] = item.split(':');
  if (prefix === 'trhy' && kind === 'meter' && meter !== undefined && extra === undefined) {
    return (THEORY_METERS as readonly string[]).includes(meter)
      ? { kind: 'meter' as const, code: meter, small: null }
      : null;
  }
  return parseTheoryRhythmItem(item);
}

/** Notenwert-Code → Wert und Punkt. */
export function codeValue(code: string): { value: NoteValue; dots: 0 | 1 } {
  const note = parseRhythm(code)[0];
  if (!note) throw new Error(`Unbekannter Notenwert: ${code}`);
  return { value: note.value, dots: note.dots };
}

export function codeTicks(code: string): number {
  return noteTicks({ ...codeValue(code), tuplet: null });
}

function ratioAnswer(big: string, small: string): string {
  return String(codeTicks(big) / codeTicks(small));
}

const SIMPLE_VOCAB: RhythmVocab = {
  cells: [
    { id: 'q', weight: 3 },
    { id: '88', weight: 3 },
    { id: 'h', weight: 1 },
    { id: 'q.8', weight: 1 },
    { id: 'qr', weight: 1 },
  ],
};
const COMPOUND_VOCAB: RhythmVocab = {
  cells: [
    { id: 'c.q.', weight: 2 },
    { id: 'c.q8', weight: 3 },
    { id: 'c.888', weight: 3 },
    { id: 'c.8q', weight: 1 },
  ],
};

/** Bausteine vor einer Lücke: der Takt ist bis auf den fehlenden Wert voll. */
function missingPrefix(rng: Rng, meterId: string, code: string): string[] {
  const meter = meterDef(meterId);
  const gap = codeTicks(code);
  const cells = ['q', '88', 'q', 'h'];
  // Volle Viertel vor der Lücke, ggf. mit einer Achtel (bzw. punktierten Achtel) davor.
  const fullQuarters = Math.floor((barTicks(meter) - gap) / TPQ);
  const prefix: string[] = [];
  let left = fullQuarters;
  while (left > 0) {
    const pick = left >= 2 && rng.chance(0.25) ? 'h' : rng.pick(cells.filter((c) => c !== 'h'));
    prefix.push(pick);
    left -= pick === 'h' ? 2 : 1;
  }
  const rest = barTicks(meter) - gap - fullQuarters * TPQ;
  if (rest === TPQ / 2) prefix.push('+8');
  if (rest === (TPQ * 3) / 4) prefix.push('+8.');
  return prefix;
}

/** Taktarten, in denen ein fehlender Wert sinnvoll ist. */
function missingMeters(code: string): string[] {
  return code === 'h' || code === 'q.' ? ['3/4', '4/4'] : ['2/4', '3/4', '4/4'];
}

function build(item: ItemKey, rng: Rng, config: ExerciseConfig | null): TheoryRhythmQuestion {
  const key = parseItem(item);
  if (!key) throw new Error(`Keine Notenwert-Karte: ${item}`);
  const base: TheoryRhythmQuestion = {
    item,
    voice: config ? pickVoice(config, rng) : 'piano',
    kind: key.kind,
    code: key.code,
    small: key.small,
    meter: null,
    rhythm: null,
    prefix: [],
    answer: key.code,
  };
  switch (key.kind) {
    case 'value':
    case 'rest':
      return base;
    case 'ratio':
      return { ...base, answer: ratioAnswer(key.code, key.small ?? 'q') };
    case 'meter': {
      const compound = key.code === '6/8';
      const rhythm = generateRhythm(rng, {
        meter: key.code,
        bars: 1,
        vocab: compound ? COMPOUND_VOCAB : SIMPLE_VOCAB,
      });
      return { ...base, meter: key.code, rhythm };
    }
    case 'missing': {
      const meter = rng.pick(missingMeters(key.code));
      return { ...base, meter, prefix: missingPrefix(rng, meter, key.code) };
    }
  }
}

function plainNote(code: string, rest = false): ScoreNote {
  const { value, dots } = codeValue(code);
  return {
    pitches: [],
    value,
    dots,
    rest,
    tie: false,
    tuplet: null,
    tupletGroup: null,
    beam: null,
  };
}

/** Notenbild der Lücken-Frage: Bausteine und Einzelnoten (`+8`). */
function missingScore(q: TheoryRhythmQuestion): Score {
  const cells = q.prefix.filter((c) => !c.startsWith('+'));
  const score = rhythmScore({ meter: q.meter ?? '4/4', bars: [cells] });
  const bar = score.bars[0];
  if (bar) {
    for (const extra of q.prefix.filter((c) => c.startsWith('+')))
      bar.notes.push(plainNote(extra.slice(1)));
  }
  return { ...score, end: 'single' };
}

function questionMusical(q: TheoryRhythmQuestion): Musical {
  switch (q.kind) {
    case 'value':
    case 'rest': {
      // Ein Takt Puls, dann der Wert (Pausen: Stille zwischen zwei Tönen).
      const ticks = codeTicks(q.code);
      const notes = pulseNotes('4/4', 1);
      const start = 4 * TPQ;
      if (q.kind === 'value') {
        notes.push({
          beat: ticksToBeats(start),
          beats: ticksToBeats(ticks) * 0.9,
          pitch: RHYTHM_PITCH,
          tag: 'value',
        });
        return { notes, length: ticksToBeats(start + ticks) };
      }
      notes.push(
        { beat: ticksToBeats(start), beats: 0.9, pitch: RHYTHM_PITCH, tag: 'before' },
        {
          beat: ticksToBeats(start + TPQ + ticks),
          beats: 0.9,
          pitch: RHYTHM_PITCH,
          tag: 'after',
        },
      );
      return { notes, length: ticksToBeats(start + 2 * TPQ + ticks) };
    }
    case 'ratio': {
      // Erst der große Wert, dann die kleinen, die hineinpassen.
      const big = codeTicks(q.code);
      const small = codeTicks(q.small ?? 'q');
      const count = Math.round(big / small);
      const notes: Musical['notes'] = [
        { beat: 0, beats: ticksToBeats(big) * 0.92, pitch: RHYTHM_PITCH, tag: 'big' },
      ];
      for (let i = 0; i < count; i++) {
        notes.push({
          beat: ticksToBeats(big + TPQ + i * small),
          beats: ticksToBeats(small) * 0.85,
          pitch: RHYTHM_PITCH + 7,
          tag: `s${String(i)}`,
        });
      }
      return { notes, length: ticksToBeats(2 * big + TPQ) };
    }
    case 'meter':
      return rhythmMusical(q.rhythm ?? { meter: '4/4', bars: [['q', 'q', 'q', 'q']] }, {
        voice: q.voice,
      });
    case 'missing': {
      const meter = q.meter ?? '4/4';
      const prefixCells = q.prefix.filter((c) => !c.startsWith('+'));
      const extras = q.prefix.filter((c) => c.startsWith('+')).map((c) => c.slice(1));
      const musical = rhythmMusical({ meter, bars: [prefixCells] }, { voice: q.voice });
      // Einzelnoten und die gesuchte Note anhängen, damit der volle Takt erklingt.
      let at = barTicks(meterDef(meter)) + prefixCells.reduce((s, c) => s + cellLength(c), 0);
      for (const code of [...extras, q.code]) {
        musical.notes.push({
          beat: ticksToBeats(at),
          beats: ticksToBeats(codeTicks(code)) * 0.88,
          pitch: code === q.code ? RHYTHM_PITCH + 7 : RHYTHM_PITCH,
          tag: code === q.code ? 'missing' : 'extra',
        });
        at += codeTicks(code);
      }
      musical.length = ticksToBeats(at);
      return musical;
    }
  }
}

function cellLength(id: string): number {
  return id === 'h' ? 2 * TPQ : TPQ;
}

export const theoryRhythm: ExerciseLogic<TheoryRhythmQuestion, string> = {
  id: 'theory.rhythm',
  answerMode: 'choice',
  supportsHearing: false,

  allItems: () => [
    ...NOTE_CODES.map((c) => theoryRhythmItem('value', c)),
    ...REST_CODES.map((c) => theoryRhythmItem('rest', c)),
    ...RATIOS.map((r) => theoryRhythmItem('ratio', r)),
    ...THEORY_METERS.map((m) => theoryRhythmItem('meter', m)),
    ...MISSING_CODES.map((c) => theoryRhythmItem('missing', c)),
  ],
  isItem: (item) => parseItem(item) !== null,

  generate(config, rng, ctx) {
    return build(pickItem(config, rng, ctx), rng, config);
  },

  example(item) {
    return build(item, createRng(5), null);
  },

  choices(config, q) {
    switch (q.kind) {
      case 'value':
      case 'rest':
      case 'missing': {
        const codes = new Set<string>([q.answer]);
        for (const item of config.answerItems ?? config.items) {
          const key = parseItem(item);
          if (key?.kind === q.kind) codes.add(key.code);
        }
        const order: readonly string[] = q.kind === 'rest' ? REST_CODES : NOTE_CODES;
        return order.filter((c) => codes.has(c));
      }
      case 'ratio':
        return [...RATIO_ANSWERS];
      case 'meter':
        return [...THEORY_METERS];
    }
  },

  solution: (q) => q.answer,

  evaluate(q, answer) {
    const correct = answer === q.answer;
    if (correct || (q.kind !== 'value' && q.kind !== 'rest' && q.kind !== 'meter'))
      return { correct, score: correct ? 1 : 0 };
    const given = theoryRhythmItem(q.kind, answer);
    return parseItem(given)
      ? { correct, score: 0, confusion: { expected: q.item, given } }
      : { correct, score: 0 };
  },

  playback: (q) => ({
    main: questionMusical(q),
    canArpeggiate: false,
    tempo: 80,
    autoPlay: false,
  }),

  answerPlayback: () => null,

  notation(q) {
    switch (q.kind) {
      case 'value':
        return valueScore(codeValue(q.code).value, codeValue(q.code).dots, false);
      case 'rest':
        return valueScore(codeValue(q.code).value, 0, true);
      case 'ratio':
        return valueScore(codeValue(q.code).value, codeValue(q.code).dots, false);
      case 'meter':
        return q.rhythm ? { ...rhythmScore(q.rhythm, { time: false }), end: 'single' } : null;
      case 'missing':
        return missingScore(q);
    }
  },

  similarity(a, b) {
    if (a === b) return 1;
    const x = parseItem(a);
    const y = parseItem(b);
    if (!x || !y) return 0;
    if (x.kind !== y.kind) return 0.1;
    if (x.kind === 'meter') {
      const pair = [x.code, y.code].sort().join();
      return pair === '3/4,6/8' || pair === '2/4,4/4' ? 0.8 : 0.5;
    }
    const tx = codeTicks(x.code);
    const ty = codeTicks(y.code);
    return Math.max(0.2, 1 - Math.abs(Math.log2(tx / ty)) / 4);
  },

  rtThresholdMs: (q) => (q.kind === 'value' || q.kind === 'rest' ? 3500 : 6000),
};
