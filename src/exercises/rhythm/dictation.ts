import { generateRhythm } from '@/generators/rhythm';
import { createRng, type Rng } from '@/generators/rng';
import { rhythmScore, type Score } from '@/theory/notation';
import type { MusicalNote } from '@/audio/plan';
import {
  barTicks,
  CELLS,
  cellDef,
  cellMarks,
  isCompound,
  meterDef,
  meterSlots,
  rhythmLength,
  sameSound,
  slotAgreement,
  soundEvents,
  splitBars,
  TPQ,
  type Rhythm,
} from '@/theory/rhythm';
import { listParam, pickItem, pickVoice, stringParam } from '../shared';
import type {
  BaseQuestion,
  ExerciseConfig,
  ExerciseLogic,
  ItemKey,
  TapAnswer,
  TapTask,
} from '../types';
import { DICTATION_LEVELS, dictationLevel, type DictationLevel } from './levels';
import { pulseMusical, pulseNotes, RHYTHM_PITCH, rhythmMusical } from './shared';
import {
  beatSeconds,
  gradeLane,
  isTapAnswer,
  laneScore,
  perfectTaps,
  tapReview,
  type LaneGrade,
} from './tapping';

/**
 * Rhythmusdiktat (Kurs „Rhythmus“): Rhythmus hören und aus Bausteinen nachbauen oder
 * nach einem Einzähler zum leisen Puls nachtappen (Lektions-Parameter `input: 'tap'`).
 * Karten `rdict:<Stufe>`; Taktart, Taktzahl und Tempo kommen aus der Stufe.
 */
export type RhythmInput = 'build' | 'tap';

export interface RhythmDictationQuestion extends BaseQuestion {
  level: string;
  rhythm: Rhythm;
  /** Viertel pro Minute. */
  tempo: number;
  input: RhythmInput;
  /** Bausteine zur Auswahl (Reihenfolge wie im Katalog). */
  palette: string[];
}

export function dictationItem(level: string): ItemKey {
  return `rdict:${level}`;
}

export function parseDictationItem(item: ItemKey): DictationLevel | null {
  const [prefix, id, extra] = item.split(':');
  if (prefix !== 'rdict' || id === undefined || extra !== undefined) return null;
  return dictationLevel(id);
}

function requireLevel(item: ItemKey): DictationLevel {
  const level = parseDictationItem(item);
  if (!level) throw new Error(`Keine Diktat-Karte: ${item}`);
  return level;
}

/** Bausteine der Stufe, die in die Taktart passen. */
export function paletteFor(level: DictationLevel, meterId: string): string[] {
  const kinds = new Set(meterSlots(meterDef(meterId)));
  const allowed = new Set(level.vocab.cells.map((c) => c.id));
  return CELLS.filter((c) => allowed.has(c.id) && kinds.has(c.slot)).map((c) => c.id);
}

function build(
  item: ItemKey,
  level: DictationLevel,
  rng: Rng,
  config: ExerciseConfig | null,
): RhythmDictationQuestion {
  const meters = (config ? listParam(config, 'meters') : undefined)?.filter((m) =>
    level.meters.includes(m),
  );
  const pool = meters && meters.length > 0 ? meters : level.meters;
  // Die erste Taktart der Stufe kommt am häufigsten.
  const meter = rng.weighted(
    pool,
    pool.map((_, i) => (i === 0 ? 3 : 1)),
  );
  const barsParam = config?.params?.bars;
  const bars = typeof barsParam === 'number' ? barsParam : level.bars;
  const rhythm = generateRhythm(rng, { meter, bars, vocab: level.vocab });
  const compound = meterDef(meter).groups.every((g) => g === 3) && meterDef(meter).den === 8;
  const base = rng.int(level.tempo[0], level.tempo[1]);
  return {
    item,
    voice: config ? pickVoice(config, rng) : 'piano',
    level: level.id,
    rhythm,
    // Zusammengesetzte Takte: Tempo gilt für die punktierte Viertel.
    tempo: compound ? Math.round(base * 1.5) : base,
    input: config && stringParam(config, 'input', 'build') === 'tap' ? 'tap' : 'build',
    palette: paletteFor(level, meter),
  };
}

/** Schläge (Viertel) des Einzählers vor dem Rhythmus: ein Takt. */
function countInBeats(q: RhythmDictationQuestion): number {
  return barTicks(meterDef(q.rhythm.meter)) / TPQ;
}

/** Einsätze des Rhythmus in Schlägen ab dem Einzähler. */
export function dictationTargets(q: RhythmDictationQuestion): number[] {
  const offset = countInBeats(q);
  return soundEvents(q.rhythm).map((e) => offset + e.at / TPQ);
}

/**
 * Toleranz beim Nachtappen: ein Drittel des kürzesten Abstands zweier Einsätze,
 * mindestens 50 ms, höchstens 100 ms.
 */
export function dictationTolerance(q: RhythmDictationQuestion): number {
  const sec = beatSeconds(q.tempo);
  const targets = dictationTargets(q);
  let shortest = Infinity;
  for (let k = 1; k < targets.length; k++) {
    shortest = Math.min(shortest, ((targets[k] ?? 0) - (targets[k - 1] ?? 0)) * sec);
  }
  return Math.min(0.1, Math.max(0.05, shortest / 3));
}

/** Tappen: Einzähler und leiser Puls, der Rhythmus selbst klingt nicht mit. */
export function dictationTapTask(q: RhythmDictationQuestion): TapTask {
  const meter = meterDef(q.rhythm.meter);
  const offset = barTicks(meter);
  const notes: MusicalNote[] = [
    ...pulseNotes(q.rhythm.meter, 1),
    ...pulseNotes(q.rhythm.meter, q.rhythm.bars.length, offset, 0.5),
  ];
  const length = (offset + rhythmLength(q.rhythm)) / TPQ;
  return {
    backing: { notes, length },
    tempo: q.tempo,
    from: countInBeats(q) - 0.5,
    until: length,
    hands: 1,
    countIn: notes.filter((n) => n.beat < offset / TPQ).length,
    ...(isCompound(meter) ? { countStep: 1.5 } : {}),
  };
}

function gradeDictationTaps(q: RhythmDictationQuestion, answer: TapAnswer): LaneGrade {
  const sec = beatSeconds(q.tempo);
  return gradeLane(
    dictationTargets(q).map((b) => b * sec),
    answer.taps,
    dictationTolerance(q),
  );
}

/** Rasterweite der Tapp-Grafik in Schlägen: Zählzeiten der Taktart. */
function beatStep(meterId: string): number {
  const meter = meterDef(meterId);
  if (meter.den === 4) return 1;
  return meter.groups.every((g) => g === 3) ? 1.5 : 0.5;
}

/** Gegebene Bausteine als Rhythmus (null, wenn sie nicht genau passen). */
export function answerRhythm(q: RhythmDictationQuestion, answer: unknown): Rhythm | null {
  if (!Array.isArray(answer) || !answer.every((a) => typeof a === 'string')) return null;
  return splitBars(q.rhythm.meter, answer, q.rhythm.bars.length);
}

export const rhythmDictation: ExerciseLogic<RhythmDictationQuestion, string[] | TapAnswer> = {
  id: 'rhythm.dictation',
  answerMode: 'rhythm',
  answerModeFor: (q) => (q.input === 'tap' ? 'tap' : 'rhythm'),
  supportsHearing: false,

  allItems: () => DICTATION_LEVELS.map((l) => dictationItem(l.id)),
  isItem: (item) => parseDictationItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    return build(item, requireLevel(item), rng, config);
  },

  example(item) {
    return build(item, requireLevel(item), createRng(11), null);
  },

  choices: (_config, q) => [...q.palette],

  solution: (q) =>
    q.input === 'tap'
      ? perfectTaps(dictationTargets(q).map((b) => b * beatSeconds(q.tempo)))
      : q.rhythm.bars.flat(),

  evaluate(q, answer) {
    if (isTapAnswer(answer)) {
      const grade = gradeDictationTaps(q, answer);
      const correct = grade.within === grade.total && grade.extra === 0;
      return { correct, score: correct ? 1 : laneScore([grade]) };
    }
    const given = answerRhythm(q, answer);
    if (!given) return { correct: false, score: 0 };
    if (sameSound(q.rhythm, given)) return { correct: true, score: 1 };
    return { correct: false, score: slotAgreement(q.rhythm, given) };
  },

  playback(q) {
    const main = rhythmMusical(q.rhythm, { voice: q.voice });
    return {
      main,
      reference: pulseMusical(q.rhythm.meter),
      canArpeggiate: false,
      tempo: q.tempo,
    };
  },

  answerPlayback(q, answer) {
    if (isTapAnswer(answer)) {
      const sec = beatSeconds(q.tempo);
      const notes: MusicalNote[] = pulseNotes(q.rhythm.meter, 1);
      for (const t of answer.taps) {
        if (t >= 0) notes.push({ beat: t / sec, beats: 0.2, pitch: RHYTHM_PITCH, vel: 0.8 });
      }
      return { notes, length: Math.max(...notes.map((n) => n.beat)) + 0.5 };
    }
    const given = answerRhythm(q, answer);
    return given ? rhythmMusical(given, { voice: q.voice }) : null;
  },

  similarity(a, b) {
    const x = DICTATION_LEVELS.findIndex((l) => dictationItem(l.id) === a);
    const y = DICTATION_LEVELS.findIndex((l) => dictationItem(l.id) === b);
    if (x < 0 || y < 0) return 0;
    return Math.max(0, 1 - Math.abs(x - y) / 6);
  },

  rtThresholdMs: (q) => 6000 + 4000 * q.rhythm.bars.length,

  review: (q, answer) => dictationReview(q, answer),

  tapTask: (q) => (q.input === 'tap' ? dictationTapTask(q) : null),

  tapReview(q, answer) {
    if (!isTapAnswer(answer)) return null;
    const task = dictationTapTask(q);
    return tapReview(
      {
        tempo: q.tempo,
        from: countInBeats(q),
        until: task.until,
        beatStep: beatStep(q.rhythm.meter),
        barLength: countInBeats(q),
      },
      [gradeDictationTaps(q, answer)],
      dictationTolerance(q),
    );
  },
};

/** Notenbild der Lösung und der gegebenen Antwort mit Markierungen je Baustein. */
export function dictationReview(
  q: RhythmDictationQuestion,
  answer: unknown,
): { solution: Score; answer: Score | null } {
  const given = answerRhythm(q, answer);
  return {
    solution: rhythmScore(q.rhythm),
    answer: given ? rhythmScore(given, { marks: cellMarks(q.rhythm, given) }) : null,
  };
}

/** Passt ein Baustein an die aktuelle Stelle (Platzart, Länge, nicht über den Taktstrich)? */
export function cellFitsAt(meterId: string, index: number, id: string): boolean {
  const slots = meterSlots(meterDef(meterId));
  const cell = cellDef(id);
  if (index + cell.span > slots.length) return false;
  for (let k = 0; k < cell.span; k++) if (slots[index + k] !== cell.slot) return false;
  return true;
}

/** Bausteine der Reihe nach in Takte gruppieren; der letzte Takt darf unvollständig sein. */
export function groupBars(meterId: string, cells: readonly string[]): string[][] {
  const slots = meterSlots(meterDef(meterId)).length;
  const bars: string[][] = [];
  let bar: string[] = [];
  let used = 0;
  for (const id of cells) {
    bar.push(id);
    used += cellDef(id).span;
    if (used >= slots) {
      bars.push(bar);
      bar = [];
      used = 0;
    }
  }
  if (bar.length > 0) bars.push(bar);
  return bars;
}
