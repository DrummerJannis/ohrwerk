/**
 * Gemeinsame Bausteine für „Nach Gehör spielen“: Lieder transponieren, Begleitung setzen und
 * gegriffene Akkorde bewerten.
 */

import type { Musical, MusicalNote } from '@/audio/plan';
import { tokenChord } from '@/generators/progression';
import { chordPitchClasses, type ChordTypeId } from '@/theory/chords';
import type { KeyRef } from '@/theory/keys';
import { chromaOf, parsePitchClass } from '@/theory/pitch';
import type { SongChord } from './songs';

export function chroma(midi: number): number {
  return ((midi % 12) + 12) % 12;
}

/**
 * Verschiebung in Halbtönen, die einen Grundton in die Tonart `key` bringt (−5 bis +6),
 * damit Lieder ungefähr in ihrer Lage bleiben.
 */
export function shiftTo(tonic: number, key: KeyRef): number {
  const diff = chroma(chromaOf(parsePitchClass(key.tonic).pc) - tonic);
  return diff > 6 ? diff - 12 : diff;
}

/** Töne eines Akkords als Tonklassen (0–11), Grundton zuerst. */
export interface ChordShape {
  type: ChordTypeId;
  /** Tonklassen in Terzschichtung: Grundton, Terz, Quinte, (Septime). */
  tones: number[];
}

export function chordShape(key: KeyRef, token: string): ChordShape {
  const chord = tokenChord(key, token);
  return { type: chord.type, tones: chordPitchClasses(chord.root, chord.type).map(chromaOf) };
}

/**
 * Ist der gegriffene Akkord richtig? Lage, Umkehrung und Verdopplungen sind egal.
 * Dreiklänge: genau die drei Tonklassen. Vierklänge: Terz und Septime müssen klingen
 * (verminderte oder übermäßige Quinte auch), Grundton und reine Quinte dürfen fehlen,
 * None und Tredezime sind erlaubt – so zählen auch die Jazz-Griffe ohne Grundton.
 */
export function chordMatches(shape: ChordShape, played: readonly number[]): boolean {
  const given = new Set(played.map(chroma));
  if (given.size === 0) return false;
  const [root = 0, third = 0, fifth = 0, seventh] = shape.tones;
  if (seventh === undefined) {
    return given.size === 3 && shape.tones.every((t) => given.has(t));
  }
  const required = [third, seventh];
  if (chroma(fifth - root) !== 7) required.push(fifth);
  const allowed = new Set([...shape.tones, chroma(root + 2), chroma(root + 9)]);
  return required.every((t) => given.has(t)) && [...given].every((t) => allowed.has(t));
}

/** Ton der Tonklasse `pc` im Bereich [low, low + 11]. */
export function placeAtOrAbove(pc: number, low: number): number {
  return low + chroma(pc - low);
}

/**
 * Basslage: Grundtöne im Bass liegen in der Oktave ab einer Duodezime (19 Halbtöne) unter dem
 * Grundton der Melodie.
 */
export const BASS_DROP = 19;

/**
 * Begleitung zu Liedakkorden: Grundton im Bass, Dreiklang in enger Lage darüber, zu jedem
 * Takt neu angeschlagen. `tonic` ist der Grundton der Melodie (nach dem Transponieren).
 */
export function accompaniment(
  song: { chords: readonly SongChord[]; bar: number },
  key: KeyRef,
  tonic: number,
  vel = 0.42,
  bassVel = vel + 0.05,
): Musical {
  const notes: MusicalNote[] = [];
  const bassLow = tonic - BASS_DROP;
  const chordLow = tonic - 8;
  for (const chord of song.chords) {
    if (chord.token === null) continue;
    const shape = chordShape(key, chord.token);
    const bass = placeAtOrAbove(shape.tones[0] ?? 0, bassLow);
    const upper = shape.tones.slice(1).map((t) => placeAtOrAbove(t, chordLow));
    const triad = [placeAtOrAbove(shape.tones[0] ?? 0, chordLow), ...upper];
    const pitches = [...new Set(shape.tones.length > 3 ? upper : triad)];
    // Zu jedem Taktanfang innerhalb des Akkords neu anschlagen.
    const end = chord.beat + chord.beats;
    let at = chord.beat;
    while (at < end - 1e-9) {
      const nextBar = (Math.floor(at / song.bar + 1e-9) + 1) * song.bar;
      const beats = Math.min(end, nextBar) - at;
      notes.push({ beat: at, beats, pitch: bass, vel: bassVel, tag: 'bass' });
      for (const pitch of pitches) notes.push({ beat: at, beats, pitch, vel, tag: 'chord' });
      at += beats;
    }
  }
  return { notes };
}

/** Grundtöne der Akkordwechsel in der Basslage (für „Linke Hand“). */
export function rootsInBass(key: KeyRef, tokens: readonly string[], tonic: number): number[] {
  return tokens.map((token) =>
    placeAtOrAbove(chordShape(key, token).tones[0] ?? 0, tonic - BASS_DROP),
  );
}
