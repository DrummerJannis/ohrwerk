import { progressionMusical, sequenceMusical, type Musical } from '@/audio/plan';
import { chordVoices, generateCadence } from '@/generators/cadence';
import type { Rng } from '@/generators/rng';
import { keysUpTo, type KeyRef } from '@/theory/keys';
import { midiOf, nearestNote, parsePitchClass, pitchClassOf, transpose } from '@/theory/pitch';
import type { NoteName } from '@/theory/pitch';
import type { Register } from '../types';
import { musicalLength, shiftMusical } from '../shared';
import {
  DEGREE_IDS,
  DEGREE_INTERVALS,
  DIATONIC,
  degreeSemitones,
  keyModeOf,
  type DegreeContext,
  type DegreeId,
} from './items';

/** Wie die Tonart vor der Frage hörbar wird. */
export type Frame = 'cadence' | 'drone';

/** Ein Akkord der Kadenz als reine Daten (MIDI, Bass zuerst). */
export interface ContextChord {
  pitches: number[];
  beats: number;
}

/** Tonart einer Frage: Grundton mit Oktave und, bei Kadenz, die gesetzten Akkorde. */
export interface KeyContext {
  context: DegreeContext;
  frame: Frame;
  /** Grundton mit Oktave, z. B. `Eb4`. */
  tonic: NoteName;
  cadence: ContextChord[] | null;
}

/** Schläge, die der Drone allein klingt, bevor die Töne einsetzen. */
const DRONE_LEAD = 2;
/** Pause zwischen Kadenz und Frage in Schlägen. */
const CADENCE_GAP = 1;

export function keyOf(ctx: Pick<KeyContext, 'context' | 'tonic'>): KeyRef {
  return { tonic: pitchClassOf(ctx.tonic), mode: keyModeOf(ctx.context) };
}

/** Kirchentonarten haben keine Kadenz: dort immer Drone. */
export function frameFor(context: DegreeContext, wanted: Frame): Frame {
  return context === 'major' || context === 'minor' ? wanted : 'drone';
}

/** Zufällige Tonart (bis 6 Vorzeichen), Grundton zwischen g und fis¹. */
export function pickKeyContext(rng: Rng, context: DegreeContext, wanted: Frame): KeyContext {
  const key = rng.pick(keysUpTo(6, keyModeOf(context)));
  const tonic = nearestNote(parsePitchClass(key.tonic).pc, 60.5);
  const frame = frameFor(context, wanted);
  return {
    context,
    frame,
    tonic,
    cadence: frame === 'cadence' ? cadenceChords(rng, key, midiOf(tonic)) : null,
  };
}

/**
 * Tiefste Mitte der Oberstimmen einer Kadenz. Der Bass liegt bis 31 Halbtöne darunter: So bleibt
 * er auch bei tiefem Grundton (Basslinien, tiefe Stimme) im Klavierumfang, nicht unter MIDI 24.
 */
export const CADENCE_CENTER_MIN = 55;

/** Kadenz in wechselnder Lage, Oberstimmen um die Quinte über dem Grundton (nicht unter G3). */
export function cadenceChords(rng: Rng, key: KeyRef, tonicMidi: number): ContextChord[] {
  const cadence = generateCadence(rng, key, {
    center: Math.max(tonicMidi + 7, CADENCE_CENTER_MIN),
  });
  return cadence.chords.map((c) => ({ pitches: chordVoices(c).map(midiOf), beats: c.beats }));
}

/** Grundton und Quinte eine Oktave tiefer als leise Fläche. */
function droneNotes(tonicMidi: number, beats: number): Musical['notes'] {
  return [tonicMidi - 12, tonicMidi - 5].map((pitch) => ({
    beat: 0,
    beats,
    pitch,
    vel: 0.45,
    voice: 'pad' as const,
    tag: 'drone',
  }));
}

/** Nur die Tonart: Kadenz oder Drone („Nur Referenz“). */
export function contextMusical(ctx: KeyContext): Musical {
  if (ctx.frame === 'cadence' && ctx.cadence) return progressionMusical(ctx.cadence);
  return { notes: droneNotes(midiOf(ctx.tonic), 3), length: 3 };
}

/** Musik nach der Tonart: nach der Kadenz mit kurzer Pause, über dem Drone mit Vorlauf. */
export function inContext(ctx: KeyContext, melody: Musical): Musical {
  if (ctx.frame === 'cadence' && ctx.cadence) {
    const cadence = progressionMusical(ctx.cadence);
    const offset = musicalLength(cadence) + CADENCE_GAP;
    const shifted = shiftMusical(melody, offset);
    const joined: Musical = {
      notes: [...cadence.notes, ...shifted.notes],
      length: offset + musicalLength(melody),
    };
    if (shifted.markers) joined.markers = shifted.markers;
    return joined;
  }
  return overDrone(midiOf(ctx.tonic), melody);
}

/** Melodie über einem Drone (ohne Kadenz). */
export function overDrone(tonicMidi: number, melody: Musical): Musical {
  const shifted = shiftMusical(melody, DRONE_LEAD);
  const length = DRONE_LEAD + musicalLength(melody) + 0.5;
  const result: Musical = { notes: [...droneNotes(tonicMidi, length), ...shifted.notes], length };
  if (shifted.markers) result.markers = shifted.markers;
  return result;
}

// ── Töne einer Stufe ─────────────────────────────────────────────────────────

/** Tonumfang um den Grundton je Lage (Halbtöne relativ zum Grundton, inklusive). */
export function degreeSpan(register: Register): { low: number; high: number } {
  switch (register) {
    case 'narrow':
      return { low: 0, high: 12 };
    case 'normal':
      return { low: -5, high: 12 };
    case 'wide':
      return { low: -12, high: 24 };
  }
}

/** Alle Lagen einer Stufe im Umfang (MIDI). */
export function degreePlacements(
  tonicMidi: number,
  id: DegreeId,
  span: { low: number; high: number },
): number[] {
  const semis = degreeSemitones(id);
  const result: number[] = [];
  for (let oct = -2; oct <= 2; oct++) {
    const offset = semis + oct * 12;
    if (offset >= span.low && offset <= span.high) result.push(tonicMidi + offset);
  }
  return result;
}

/** Richtig geschriebener Ton einer Stufe in der Lage `midi`, z. B. Stufe ♭3 in Es → Ges. */
export function spellDegree(tonic: NoteName, id: DegreeId, midi: number): NoteName {
  const pc = pitchClassOf(transpose(tonic, DEGREE_INTERVALS[id]));
  return nearestNote(pc, midi);
}

/** Stufe eines Tons relativ zum Grundton. */
export function degreeOfPitch(tonicMidi: number, pitch: number): DegreeId {
  const semis = (((pitch - tonicMidi) % 12) + 12) % 12;
  return DEGREE_IDS[semis] ?? '1';
}

/**
 * Auflösung zum Grundton: Stufen bis zur Quarte gehen stufenweise abwärts,
 * ab dem Tritonus aufwärts zum oberen Grundton (wie 7 → 1). In Moll führen
 * die erhöhte 6 und 7 über die melodische Leiter nach oben.
 */
export function resolutionPitches(
  context: DegreeContext,
  tonicMidi: number,
  pitch: number,
): number[] {
  const semis = (((pitch - tonicMidi) % 12) + 12) % 12;
  if (semis === 0) return [pitch];
  const base = pitch - semis;
  let scale = DIATONIC[context].map(degreeSemitones);
  if (keyModeOf(context) === 'minor' && (semis === 9 || semis === 11)) {
    scale = [...scale.filter((s) => s < 8), 9, 11];
  }
  if (semis < 6) {
    const down = scale.filter((s) => s < semis).sort((a, b) => b - a);
    return [pitch, ...down.map((s) => base + s)];
  }
  const up = scale.filter((s) => s > semis).sort((a, b) => a - b);
  return [pitch, ...up.map((s) => base + s), base + 12];
}

/** Auflösung als Musik: erster Ton etwas länger, Schlusston lang. */
export function resolutionMusical(pitches: readonly number[]): Musical {
  if (pitches.length <= 1) return sequenceMusical(pitches, 2);
  const notes: Musical['notes'] = [];
  let beat = 0;
  pitches.forEach((pitch, i) => {
    const beats = i === 0 ? 1 : i === pitches.length - 1 ? 2 : 0.5;
    notes.push({ beat, beats, pitch, tag: `r${String(i)}` });
    beat += beats;
  });
  return { notes, length: beat };
}

/** Auflösung in der Tonart: über dem Drone mit Fläche, nach einer Kadenz nur die Linie. */
export function resolutionInContext(ctx: KeyContext, pitch: number): Musical {
  const tonicMidi = midiOf(ctx.tonic);
  const line = resolutionMusical(resolutionPitches(ctx.context, tonicMidi, pitch));
  return ctx.frame === 'drone' ? overDrone(tonicMidi, line) : line;
}
