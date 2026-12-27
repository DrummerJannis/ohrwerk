import type { BassQuestion } from '@/exercises/by-ear/bass';
import type { ChordsQuestion } from '@/exercises/by-ear/chords';
import { melodyNames } from '@/exercises/by-ear/lead-sheet';
import type { MelodyQuestion } from '@/exercises/by-ear/melody';
import type { ChordPlayQuestion } from '@/exercises/chords/play';
import type { PlayQuestion } from '@/exercises/intervals/play';
import type { ScaleFixQuestion } from '@/exercises/scales/wrong-note';
import type { ChordToneQuestion } from '@/exercises/sing/chord-tones';
import type { SingIntervalQuestion } from '@/exercises/sing/interval';
import type { ScaleTriadQuestion } from '@/exercises/sing/scale-triad';
import type { KeysQuestion } from '@/exercises/theory/keys';
import type { BaseQuestion, ExerciseId } from '@/exercises/types';
import { tokenChord } from '@/generators/progression';
import {
  alterPitchClass,
  chordPitchClasses,
  midiToNote,
  pitchClassOf,
  scalePitchClasses,
  spellInterval,
  type KeyRef,
  type NoteName,
  type PitchClass,
} from '@/theory';
import { chordSpelling, keySpeller, spellingOf, spellMidi } from '@/theory/spelling';

/** Schreibt einen MIDI-Ton als Notennamen. */
export type Speller = (midi: number) => NoteName;

/**
 * Feste Namen der zwölf Tonklassen, wo es keine Tonart gibt (Absolutes Gehör): cis, es, fis,
 * gis, b. So heißen dort auch die Knöpfe.
 */
export const PITCH_CLASS_NAMES: readonly PitchClass[] = [
  'C',
  'C#',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'Bb',
  'B',
];

/** Ohne Tonart und Akkord: die übliche Schreibweise (cis, es, fis, as, b). */
const usual: Speller = (midi) => midiToNote(midi);

/** Feste Tonmenge; was nicht darin vorkommt, heißt in ihrer Richtung (D-173). */
function fixed(pcs: readonly PitchClass[]): Speller {
  const fallback = spellingOf(pcs);
  return (midi) => spellMidi(midi, pcs, fallback);
}

/** Alle Tonklassen der Akkorde einer Folge, etwa fis in G-Dur bei D-Dur als V/V. */
function chordTones(key: KeyRef, tokens: readonly string[]): PitchClass[] {
  return tokens.flatMap((token) => {
    const chord = tokenChord(key, token);
    return chordPitchClasses(chord.root, chord.type);
  });
}

/** Der falsche Ton einer Tonleiter: derselbe Buchstabe, erhöht oder erniedrigt (dis statt d). */
function wrongTone(fq: ScaleFixQuestion, scale: readonly PitchClass[]): PitchClass[] {
  const index = fq.degree - 1;
  const correct = fq.correct[index];
  const played = fq.pitches[index];
  const pc = scale[index];
  if (fq.kind !== 'wrong' || correct === undefined || played === undefined || pc === undefined)
    return [];
  if (played === correct) return [];
  return [alterPitchClass(pc, played > correct ? 1 : -1)];
}

/**
 * Wie eine Frage ihre Töne schreibt (D-173): in der Tonart (gis in a-Moll, dis in E-Dur, des in
 * As-Dur), im Akkord (eis in Cis-Dur), in der Tonleiter oder im Intervall. Gilt für Lösung,
 * eigene Antwort und gewählte Töne, damit beide gleich heißen. Ohne Bezug: die übliche Schreibweise.
 */
export function questionSpeller(exercise: ExerciseId, q: BaseQuestion): Speller {
  switch (exercise) {
    case 'byEar.melody': {
      const mq = q as MelodyQuestion;
      // Liedtöne zuerst: Ein Lied behält seine eigene Schreibweise, auch leiterfremd.
      return keySpeller(mq.key, melodyNames(mq).map(pitchClassOf));
    }
    case 'byEar.bass': {
      const bq = q as BassQuestion;
      return keySpeller(bq.key, chordTones(bq.key, bq.tokens));
    }
    case 'byEar.chords': {
      const cq = q as ChordsQuestion;
      return keySpeller(cq.key, chordTones(cq.key, cq.tokens));
    }
    case 'chord.play': {
      const pq = q as ChordPlayQuestion;
      return fixed(chordSpelling(pq.root, pq.type));
    }
    case 'chord.singTones': {
      const cq = q as ChordToneQuestion;
      return fixed(chordSpelling(cq.pitches[0] ?? cq.target, cq.type));
    }
    case 'scale.wrongNote': {
      const fq = q as ScaleFixQuestion;
      const scale = scalePitchClasses(pitchClassOf(fq.tonic), fq.scale);
      return fixed([...wrongTone(fq, scale), ...scale]);
    }
    case 'sing.scaleTriad':
      return keySpeller((q as ScaleTriadQuestion).key);
    case 'interval.play': {
      const pq = q as PlayQuestion;
      return fixed([pitchClassOf(pq.targetName), pitchClassOf(pq.startName)]);
    }
    case 'sing.interval':
    case 'interval.sing': {
      const sq = q as SingIntervalQuestion;
      const spelled = spellInterval(midiToNote(sq.start), sq.interval, sq.direction);
      return fixed([pitchClassOf(spelled.first), pitchClassOf(spelled.second)]);
    }
    case 'pitch.absolute':
    case 'sing.absolute':
      return fixed(PITCH_CLASS_NAMES);
    case 'theory.keys': {
      const kq = q as KeysQuestion;
      return (kq.kind === 'degree' || kq.kind === 'plan') && kq.tonic
        ? keySpeller({ tonic: kq.tonic, mode: 'major' })
        : usual;
    }
    default:
      return usual;
  }
}
