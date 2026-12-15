import type { MusicalNote } from '@/audio/plan';
import type { DrumVoice, PitchedVoice } from '@/audio/types';

/** Metronom-Klick (Metronom-Bus), betont auf der Eins. */
export function clickNote(beat: number, accent: boolean, vel = 1): MusicalNote {
  return {
    beat,
    beats: 0.1,
    pitch: 60,
    voice: accent ? 'clickAccent' : 'click',
    bus: 'metronome',
    vel: (accent ? 0.9 : 0.65) * vel,
    tag: 'pulse',
  };
}

/** Schlagzeugklang (ohne Tonhöhe). */
export function drumNote(beat: number, voice: DrumVoice, vel: number, tag = 'groove'): MusicalNote {
  return { beat, beats: 0.2, pitch: 60, voice, vel, tag };
}

/** Ton mit Tonhöhe; ohne `voice` klingt die Klangfarbe der Frage. */
export function toneNote(
  beat: number,
  beats: number,
  pitch: number,
  vel: number,
  voice?: PitchedVoice,
  tag?: string,
): MusicalNote {
  const note: MusicalNote = { beat, beats, pitch, vel };
  if (voice) note.voice = voice;
  if (tag) note.tag = tag;
  return note;
}

/** Ein Rock-Groove (Bassdrum 1 und 3, Snare 2 und 4, Hi-Hat in Achteln) über `beats` Schläge. */
export function rockGroove(
  beats: number,
  options: { start?: number; hats?: 4 | 8 | 16; vel?: number } = {},
): MusicalNote[] {
  const start = options.start ?? 0;
  const hats = options.hats ?? 8;
  const vel = options.vel ?? 1;
  const notes: MusicalNote[] = [];
  for (let b = 0; b < beats; b++) {
    const beat = start + b;
    notes.push(drumNote(beat, b % 2 === 0 ? 'kick' : 'snare', (b % 2 === 0 ? 0.85 : 0.75) * vel));
    const perBeat = hats / 4;
    for (let k = 0; k < perBeat; k++) {
      notes.push(drumNote(beat + k / perBeat, 'hihat', (k === 0 ? 0.45 : 0.3) * vel));
    }
  }
  return notes;
}

/** Notenlängen auf ein neues Tempo strecken, ohne das Abspieltempo zu ändern. */
export function stretchNotes(notes: readonly MusicalNote[], factor: number): MusicalNote[] {
  return notes.map((n) => ({ ...n, beat: n.beat * factor, beats: n.beats * factor }));
}
