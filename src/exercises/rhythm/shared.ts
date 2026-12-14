import type { Musical, MusicalNote } from '@/audio/plan';
import type { PitchedVoice } from '@/audio/types';
import {
  barTicks,
  meterDef,
  meterPulses,
  rhythmLength,
  soundEvents,
  TPQ,
  type Rhythm,
} from '@/theory/rhythm';

/** Tonhöhe, auf der Rhythmen erklingen (c²): hell genug, um über dem Klick zu liegen. */
export const RHYTHM_PITCH = 72;

/** Anteil der Notenlänge, der klingt: Pausen und Dauern bleiben hörbar. */
const ARTICULATION = 0.88;

/** Ticks → Schläge (Viertel), wie `render` sie erwartet. */
export function ticksToBeats(ticks: number): number {
  return ticks / TPQ;
}

/** Klicks auf den Zählzeiten über `bars` Takte ab `offset` Ticks. */
export function pulseNotes(meterId: string, bars: number, offset = 0, velocity = 1): MusicalNote[] {
  const meter = meterDef(meterId);
  const bar = barTicks(meter);
  const notes: MusicalNote[] = [];
  for (let b = 0; b < bars; b++) {
    for (const pulse of meterPulses(meter)) {
      const accent = pulse.kind === 'accent';
      notes.push({
        beat: ticksToBeats(offset + b * bar + pulse.at),
        beats: 0.1,
        pitch: 60,
        voice: accent ? 'clickAccent' : 'click',
        bus: 'metronome',
        vel: (accent ? 0.9 : pulse.kind === 'group' ? 0.75 : 0.6) * velocity,
        tag: 'pulse',
      });
    }
  }
  return notes;
}

export interface RhythmSoundOptions {
  voice?: PitchedVoice;
  /** Ein Takt Einzähler vorweg (Standard: ja). */
  countIn?: boolean;
  /** Leise Klicks auf den Zählzeiten während des Rhythmus (Standard: ja). */
  pulse?: boolean;
  pitch?: number;
}

/** Rhythmus als Musik: Einzähler, Töne auf einer Tonhöhe, leiser Puls. */
export function rhythmMusical(rhythm: Rhythm, options: RhythmSoundOptions = {}): Musical {
  const meter = meterDef(rhythm.meter);
  const countIn = options.countIn ?? true;
  const offset = countIn ? barTicks(meter) : 0;
  const notes: MusicalNote[] = [];
  if (countIn) notes.push(...pulseNotes(rhythm.meter, 1));
  if (options.pulse ?? true)
    notes.push(...pulseNotes(rhythm.meter, rhythm.bars.length, offset, 0.45));
  soundEvents(rhythm).forEach((event, i) => {
    const note: MusicalNote = {
      beat: ticksToBeats(offset + event.at),
      beats: ticksToBeats(event.dur) * ARTICULATION,
      pitch: options.pitch ?? RHYTHM_PITCH,
      vel: 0.8,
      tag: `r${String(i)}`,
    };
    if (options.voice) note.voice = options.voice;
    notes.push(note);
  });
  return { notes, length: ticksToBeats(offset + rhythmLength(rhythm)) };
}

/** Nur der Puls (Referenz): zwei Takte Klicks. */
export function pulseMusical(meterId: string, bars = 2): Musical {
  const meter = meterDef(meterId);
  return { notes: pulseNotes(meterId, bars), length: ticksToBeats(barTicks(meter) * bars) };
}
