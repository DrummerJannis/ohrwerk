import type { Musical, MusicalNote } from '@/audio/plan';
import type { SungNote } from '@/audio/pitch/analysis';
import {
  matchFree,
  matchFreeJoined,
  matchTimed,
  toneGroups,
  type SingMatch,
} from '@/audio/pitch/match';
import type { Rng } from '@/generators/rng';
import type { KeyRef } from '@/theory/keys';
import { melodySound, type Melody } from '@/theory/melody';
import { TPQ } from '@/theory/rhythm';
import { cadenceChords, type ContextChord } from '../degrees/context';
import type {
  BaseQuestion,
  Evaluation,
  GenContext,
  ItemKey,
  SingAnswer,
  SingTask,
  VoiceSpan,
} from '../types';

/**
 * Ohne gemessenen Stimmumfang: mittlere Lage (f bis a¹). Mit „Oktave egal“ passt das für alle
 * Stimmen, tiefe Stimmen singen eine Oktave tiefer.
 */
export const DEFAULT_VOICE_SPAN: VoiceSpan = { low: 53, high: 69 };

/** Tempo, in dem Vorgaben zum Nachsingen erklingen. */
export const SING_TEMPO = 76;

export function voiceSpanOf(ctx?: GenContext): VoiceSpan {
  return ctx?.voiceRange ?? DEFAULT_VOICE_SPAN;
}

/**
 * Startton so, dass alle Töne (Abstände in Halbtönen zum Start) im Umfang liegen: zufällig
 * unter den passenden Lagen, sonst mittig.
 */
export function placeInSpan(rng: Rng, offsets: readonly number[], span: VoiceSpan): number {
  const min = Math.min(0, ...offsets);
  const max = Math.max(0, ...offsets);
  const low = span.low - min;
  const high = span.high - max;
  if (high >= low) return rng.int(low, high);
  return Math.round((span.low + span.high - min - max) / 2);
}

/**
 * Grundton einer festen Tonklasse (`chroma` 0–11) so, dass alle Töne im Umfang liegen; sonst die
 * Lage, die am wenigsten übersteht (bei Gleichstand die tiefere).
 */
export function placeChroma(
  rng: Rng,
  chroma: number,
  offsets: readonly number[],
  span: VoiceSpan,
): number {
  const min = Math.min(0, ...offsets);
  const max = Math.max(0, ...offsets);
  const candidates: number[] = [];
  for (let m = span.low - max - 12; m <= span.high - min + 12; m++) {
    if (((m % 12) + 12) % 12 === chroma) candidates.push(m);
  }
  const fitting = candidates.filter((m) => m + min >= span.low && m + max <= span.high);
  if (fitting.length > 0) return rng.pick(fitting);
  const overflow = (m: number) =>
    Math.max(0, span.low - (m + min)) + Math.max(0, m + max - span.high);
  return candidates.reduce((best, m) => (overflow(m) < overflow(best) ? m : best));
}

/** Passt eine Tonklasse mit diesen Abständen irgendwo ganz in den Umfang? */
export function chromaFits(chroma: number, offsets: readonly number[], span: VoiceSpan): boolean {
  const min = Math.min(0, ...offsets);
  const max = Math.max(0, ...offsets);
  for (let m = span.low - min; m <= span.high - max; m++) {
    if (((m % 12) + 12) % 12 === chroma) return true;
  }
  return false;
}

/** Halbtöne, die eine Tonfolge über den Umfang hinausragt (0 = passt). */
export function overflowOf(pitches: readonly number[], span: VoiceSpan): number {
  if (pitches.length === 0) return 0;
  return (
    Math.max(0, span.low - Math.min(...pitches)) + Math.max(0, Math.max(...pitches) - span.high)
  );
}

/** Oktavverschiebung (Vielfaches von 12), die eine Tonfolge am besten in den Umfang legt. */
export function octaveShiftInto(pitches: readonly number[], span: VoiceSpan): number {
  if (pitches.length === 0) return 0;
  const min = Math.min(...pitches);
  const max = Math.max(...pitches);
  const center = (span.low + span.high) / 2;
  let best = 0;
  let bestCost = Infinity;
  for (let k = -4; k <= 4; k++) {
    const shift = 12 * k;
    const overflow = Math.max(0, span.low - (min + shift)) + Math.max(0, max + shift - span.high);
    // Erst nichts überstehen lassen, dann möglichst mittig.
    const cost = overflow * 100 + Math.abs((min + max) / 2 + shift - center);
    if (cost < bestCost) {
      best = shift;
      bestCost = cost;
    }
  }
  return best;
}

/** Gespellten Ton um ganze Oktaven verschieben, z. B. `F#4` → `F#3`. */
export function shiftNoteOctave(note: string, octaves: number): string {
  const match = /^(.*?)(-?\d+)$/.exec(note);
  if (!match) return note;
  return `${match[1] ?? ''}${String(Number(match[2]) + octaves)}`;
}

/** Melodie um ganze Oktaven verschieben (Schreibweise bleibt). */
export function shiftMelody(melody: Melody, octaves: number): Melody {
  if (octaves === 0) return melody;
  return {
    ...melody,
    events: melody.events.map((e) =>
      e.pitch === null ? e : { ...e, pitch: shiftNoteOctave(e.pitch, octaves) },
    ),
  };
}

/** Klingende Töne einer Melodie (MIDI, ohne Pausen, gebundene Töne einmal). */
export function melodyPitches(melody: Melody): number[] {
  return melodySound(melody).flatMap((n) => (n.midi === null ? [] : [n.midi]));
}

/** Töne nacheinander, je `beats` Schläge, leicht abgesetzt. */
export function notesMusical(pitches: readonly number[], beats = 1, tag = 'cue'): Musical {
  const notes: MusicalNote[] = pitches.map((pitch, i) => ({
    beat: i * beats,
    beats: beats * 0.9,
    pitch,
    vel: 0.8,
    tag,
  }));
  return { notes, length: pitches.length * beats };
}

/** Freies Singen: Zieltöne der Reihe nach, ohne Metronom. */
export function freeTask(targets: readonly number[], showTarget = false): SingTask {
  return {
    targets: targets.map((midi) => ({ midi })),
    timed: null,
    showTarget,
    strongHeadphones: false,
  };
}

/**
 * Singen zum Metronom: Zieltöne einer Melodie mit Einsätzen. Der Einzähler dauert `countIn`
 * Schläge; ein Auftakt beginnt entsprechend früher.
 */
export function timedTargets(
  melody: Melody,
  tempo: number,
  countIn: number,
): { midi: number; start: number; duration: number }[] {
  const spb = 60 / tempo;
  const onset = countIn - melody.pickup / TPQ;
  return melodySound(melody).flatMap((n) =>
    n.midi === null
      ? []
      : [
          {
            midi: n.midi,
            start: round3((onset + n.at / TPQ) * spb),
            duration: round3((n.ticks / TPQ) * spb),
          },
        ],
  );
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function isSingAnswer(value: unknown): value is SingAnswer {
  if (typeof value !== 'object' || value === null) return false;
  const a = value as Partial<SingAnswer>;
  return (
    Array.isArray(a.notes) &&
    typeof a.tolerance === 'number' &&
    typeof a.octave === 'boolean' &&
    a.notes.every(
      (n: unknown) =>
        typeof n === 'object' &&
        n !== null &&
        typeof (n as SungNote).midi === 'number' &&
        typeof (n as SungNote).start === 'number' &&
        typeof (n as SungNote).end === 'number',
    )
  );
}

/**
 * Gesungenes mit den Zieltönen abgleichen (mit Metronom nach Zeit, sonst der Reihe nach, bei
 * Liedern mit zusammengefassten Tonwiederholungen).
 */
export function matchSing(task: SingTask, answer: SingAnswer): SingMatch {
  const options = { tolerance: answer.tolerance, octave: answer.octave || task.anyOctave === true };
  if (task.timed) return matchTimed(task.targets, answer.notes, options);
  const targets = task.targets.map((t) => t.midi);
  return task.joinRepeats
    ? matchFreeJoined(targets, answer.notes, options)
    : matchFree(targets, answer.notes, options);
}

/** So viele Töne braucht freies Singen mindestens, bevor eine Pause es beendet. */
export function tonesNeeded(task: SingTask): number {
  return task.joinRepeats
    ? toneGroups(task.targets.map((t) => t.midi)).length
    : task.targets.length;
}

/**
 * So viele Töne sind gesungen, gezählt wie bei `tonesNeeded`: Bei Liedern zählen gleiche Töne
 * hintereinander als einer, auch abgesetzt gesungen („Ent-chen“ auf einem Ton). Sonst endete eine
 * kurze Pause die Aufnahme, bevor die Zeile zu Ende ist.
 */
export function tonesSung(task: SingTask, notes: readonly { midi: number }[]): number {
  return task.joinRepeats ? toneGroups(notes.map((n) => Math.round(n.midi))).length : notes.length;
}

export function evaluateSing(task: SingTask, answer: unknown): Evaluation {
  if (!isSingAnswer(answer)) return { correct: false, score: 0 };
  const match = matchSing(task, answer);
  return { correct: match.correct, score: Math.round(match.score * 1000) / 1000 };
}

/** Ideale Antwort (Testmodus, Vertragstest): jeder Zielton genau, frei nacheinander. */
export function perfectAnswer(task: SingTask): SingAnswer {
  let t = 0.3;
  const notes = task.targets.map((target): SungNote => {
    const start = target.start ?? t;
    const end = start + (target.duration ?? 0.7) * 0.9;
    t = end + 0.2;
    return { start: round3(start), end: round3(end), midi: target.midi };
  });
  return { notes, tolerance: 50, octave: false };
}

/** Gemeinsame Teile aller Gesangsübungen. */
export function singBase<Q extends BaseQuestion>(task: (q: Q) => SingTask) {
  return {
    answerMode: 'sing' as const,
    choices: (): string[] => [],
    solution: (q: Q): SingAnswer => perfectAnswer(task(q)),
    evaluate: (q: Q, a: SingAnswer): Evaluation => evaluateSing(task(q), a),
    // Die eigene Aufnahme spielt die Oberfläche ab.
    answerPlayback: () => null,
    singTask: task,
    // Beim Singen zählt Genauigkeit, nicht Tempo.
    rtThresholdMs: () => 60_000,
    supportsHearing: false,
  };
}

/** Karten mit Präfix: `prefix:a:b` → ['a', 'b']; null bei fremden Karten. */
export function itemParts(item: ItemKey, prefix: string): string[] | null {
  const parts = item.split(':');
  return parts[0] === prefix ? parts.slice(1) : null;
}

/** Kadenz um den Grundton in mittlerer Lage (nicht zu hoch, nicht zu tief), egal wo gesungen wird. */
export function cadenceFor(rng: Rng, key: KeyRef, tonicMidi: number): ContextChord[] {
  let tonic = tonicMidi;
  while (tonic > 64) tonic -= 12;
  while (tonic < 48) tonic += 12;
  return cadenceChords(rng, key, tonic);
}
