/**
 * Gemeinsame Bausteine für „Nach Gehör spielen“: Lieder transponieren, Begleitung setzen und
 * gegriffene Akkorde bewerten.
 */

import type { Musical, MusicalNote } from '@/audio/plan';
import { tokenChord } from '@/generators/progression';
import { chordPitchClasses, type ChordTypeId } from '@/theory/chords';
import type { KeyRef } from '@/theory/keys';
import { chromaOf, parsePitchClass } from '@/theory/pitch';
import type { SongChord, SongDef } from './songs';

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
 * Lage der Begleitung: Grundton im Bass (ab einer Duodezime unter dem Grundton der Melodie),
 * darüber der Dreiklang in enger Lage, bei Vierklängen Terz, Quinte und Septime.
 */
function backingVoicing(
  key: KeyRef,
  token: string,
  tonic: number,
): { bass: number; pitches: number[] } {
  const chordLow = tonic - 8;
  const shape = chordShape(key, token);
  const bass = placeAtOrAbove(shape.tones[0] ?? 0, tonic - BASS_DROP);
  const upper = shape.tones.slice(1).map((t) => placeAtOrAbove(t, chordLow));
  const triad = [placeAtOrAbove(shape.tones[0] ?? 0, chordLow), ...upper];
  return { bass, pitches: [...new Set(shape.tones.length > 3 ? upper : triad)] };
}

/**
 * Begleitung zu Liedakkorden: Grundton im Bass, Dreiklang in enger Lage darüber, zu jedem
 * Takt neu angeschlagen und liegend. `tonic` ist der Grundton der Melodie (nach dem
 * Transponieren). Für Bezugsklänge und Akkordfolgen; Lieder klingen mit `songAccompaniment`.
 */
export function accompaniment(
  song: { chords: readonly SongChord[]; bar: number },
  key: KeyRef,
  tonic: number,
  vel = 0.42,
  bassVel = vel + 0.05,
): Musical {
  const notes: MusicalNote[] = [];
  for (const chord of song.chords) {
    if (chord.token === null) continue;
    const { bass, pitches } = backingVoicing(key, chord.token, tonic);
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

type BackingPart = 'bass' | 'chord' | 'both';

/**
 * Begleitschema je Taktart, in Vierteln ab Taktanfang (D-168): 4/4 Bass auf 1 und 3, Akkord auf
 * 2 und 4; 3/4 Bass auf 1, Akkord auf 2 und 3; 6/8 Bass auf der ersten, Akkord auf der zweiten
 * punktierten Viertel. So spielt die linke Hand den Grundton und die rechte den Akkord im Takt.
 */
const PATTERNS: Record<SongDef['meter'], readonly { at: number; part: BackingPart }[]> = {
  '4/4': [
    { at: 0, part: 'bass' },
    { at: 1, part: 'chord' },
    { at: 2, part: 'bass' },
    { at: 3, part: 'chord' },
  ],
  '3/4': [
    { at: 0, part: 'bass' },
    { at: 1, part: 'chord' },
    { at: 2, part: 'chord' },
  ],
  '6/8': [
    { at: 0, part: 'bass' },
    { at: 1.5, part: 'chord' },
  ],
};

const EPS = 1e-9;

/**
 * Begleitung eines Liedes im Takt (D-168): Grundton und Akkord nach dem Schema der Taktart, in
 * derselben Lage wie `accompaniment`. Ein Wechsel auf einen Akkordschlag oder zwischen die
 * Schläge beginnt mit Bass und Akkord zusammen, und jeder Akkord klingt mindestens einmal ganz.
 * Wie mit Pedal klingt der Bass bis zum nächsten Bass und der Akkord bis zum nächsten Akkord,
 * längstens bis zum Akkordwechsel. Jeder Ton behält den Pegel, den er im ganzen Griff aus
 * Grundton und Akkord hätte: Der Griff wird auf die Schläge verteilt, nicht lauter.
 */
export function songAccompaniment(
  song: { chords: readonly SongChord[]; bar: number },
  meter: SongDef['meter'],
  key: KeyRef,
  tonic: number,
  vel = 0.42,
  bassVel = vel + 0.05,
): Musical {
  const notes: MusicalNote[] = [];
  for (const chord of song.chords) {
    if (chord.token === null) continue;
    const { bass, pitches } = backingVoicing(key, chord.token, tonic);
    const gain = 1 / Math.sqrt(pitches.length + 1);
    const start = chord.beat;
    const end = chord.beat + chord.beats;
    const hits: { at: number; part: BackingPart }[] = [];
    for (
      let bar = Math.floor(start / song.bar + EPS) * song.bar;
      bar < end - EPS;
      bar += song.bar
    ) {
      for (const p of PATTERNS[meter]) {
        const at = bar + p.at;
        if (at > start - EPS && at < end - EPS) hits.push({ at, part: p.part });
      }
    }
    const head = hits[0];
    if (!head || head.at > start + EPS) hits.unshift({ at: start, part: 'both' });
    else if (head.part === 'chord') head.part = 'both';
    if (hits.every((h) => h.part === 'bass')) hits[0] = { at: start, part: 'both' };
    hits.forEach((hit, i) => {
      const later = hits.slice(i + 1);
      if (hit.part !== 'chord') {
        const next = later.find((h) => h.part !== 'chord')?.at ?? end;
        notes.push({
          beat: hit.at,
          beats: next - hit.at,
          pitch: bass,
          vel: bassVel,
          gain,
          tag: 'bass',
        });
      }
      if (hit.part !== 'bass') {
        const next = later.find((h) => h.part !== 'bass')?.at ?? end;
        for (const pitch of pitches) {
          notes.push({ beat: hit.at, beats: next - hit.at, pitch, vel, gain, tag: 'chord' });
        }
      }
    });
  }
  return { notes };
}

/** Grundtöne der Akkordwechsel in der Basslage (für „Linke Hand“). */
export function rootsInBass(key: KeyRef, tokens: readonly string[], tonic: number): number[] {
  return tokens.map((token) =>
    placeAtOrAbove(chordShape(key, token).tones[0] ?? 0, tonic - BASS_DROP),
  );
}
