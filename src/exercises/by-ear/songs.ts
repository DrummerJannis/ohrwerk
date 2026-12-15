/**
 * Gemeinfreie Volkslieder und alte Melodien (eigene Übertragung, nur die Melodie, keine Texte).
 * Dur-Lieder stehen in C-Dur (Grundton c¹ = 60), Moll-Lieder auf a (Grundton a = 57); die Übung
 * transponiert sie in andere Tonarten.
 *
 * Melodie: `C4:1` = c¹ als Viertel (Dauer in Vierteln), `F#4:0.5` = fis¹ als Achtel, `R:2` = Pause.
 * Akkorde: `IV:2` = Subdominante für zwei Viertel; `N` = kein Akkord (Auftakt).
 */

import type { Mode } from '@/theory/keys';
import { midiOf } from '@/theory/pitch';

export type SongMeter = '3/4' | '4/4' | '6/8';

export interface SongDef {
  id: string;
  title: string;
  /** Herkunft für Lernheft und Lizenzseite. */
  origin: string;
  mode: Mode;
  meter: SongMeter;
  tempo: number;
  melody: string;
  /** Begleitakkorde (Stufen); fehlt bei Liedern, die nur als Melodie vorkommen. */
  chords?: string;
  /** Töne der ersten Phrase („Anfang“). */
  phrase: number;
}

export interface SongNote {
  /** MIDI in der Originallage (C-Dur bzw. a-Moll). */
  pitch: number;
  /** Beginn in Vierteln. */
  beat: number;
  beats: number;
}

export interface SongChord {
  /** Stufe wie in der Harmonik (`I`, `IV`, `V7`, `i` …) oder null = kein Akkord. */
  token: string | null;
  beat: number;
  beats: number;
}

export interface ParsedSong {
  def: SongDef;
  notes: SongNote[];
  chords: SongChord[];
  /** Länge in Vierteln. */
  length: number;
  /** Takt in Vierteln. */
  bar: number;
  /** Grundton in der Originallage. */
  tonic: number;
}

export const SONGS: readonly SongDef[] = [
  {
    id: 'entchen',
    title: 'Alle meine Entchen',
    origin: 'Volkslied',
    mode: 'major',
    meter: '4/4',
    tempo: 104,
    melody:
      'C4:1 D4:1 E4:1 F4:1 G4:2 G4:2 A4:1 A4:1 A4:1 A4:1 G4:4 A4:1 A4:1 A4:1 A4:1 G4:4 ' +
      'F4:1 F4:1 F4:1 F4:1 E4:2 E4:2 D4:1 D4:1 D4:1 D4:1 C4:4',
    chords: 'I:8 IV:4 I:4 IV:4 I:4 IV:4 I:4 V:4 I:4',
    phrase: 11,
  },
  {
    id: 'haenschen',
    title: 'Hänschen klein',
    origin: 'Volkslied',
    mode: 'major',
    meter: '4/4',
    tempo: 108,
    melody:
      'G4:1 E4:1 E4:2 F4:1 D4:1 D4:2 C4:1 D4:1 E4:1 F4:1 G4:1 G4:1 G4:2 ' +
      'G4:1 E4:1 E4:2 F4:1 D4:1 D4:2 C4:1 E4:1 G4:1 G4:1 C4:4 ' +
      'D4:1 D4:1 D4:1 D4:1 D4:1 E4:1 F4:2 E4:1 E4:1 E4:1 E4:1 E4:1 F4:1 G4:2 ' +
      'G4:1 E4:1 E4:2 F4:1 D4:1 D4:2 C4:1 E4:1 G4:1 G4:1 C4:4',
    chords: 'I:4 V:4 I:12 V:4 I:8 V:8 I:12 V:4 I:8',
    phrase: 13,
  },
  {
    id: 'jakob',
    title: 'Bruder Jakob',
    origin: 'Volkslied (Kanon)',
    mode: 'major',
    meter: '4/4',
    tempo: 108,
    melody:
      'C4:1 D4:1 E4:1 C4:1 C4:1 D4:1 E4:1 C4:1 E4:1 F4:1 G4:2 E4:1 F4:1 G4:2 ' +
      'G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:1 C4:1 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:1 C4:1 ' +
      'C4:1 G3:1 C4:2 C4:1 G3:1 C4:2',
    chords: 'I:32',
    phrase: 8,
  },
  {
    id: 'morgen',
    title: 'Morgen kommt der Weihnachtsmann',
    origin: 'Volkslied (Melodie aus Frankreich, 18. Jh.)',
    mode: 'major',
    meter: '4/4',
    tempo: 100,
    melody:
      'C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2 F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2 ' +
      'G4:1 G4:1 F4:1 F4:1 E4:1 E4:1 D4:2 G4:1 G4:1 F4:1 F4:1 E4:1 E4:1 D4:2 ' +
      'C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2 F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2',
    chords:
      'I:4 IV:2 I:2 IV:2 I:2 V:2 I:2 I:2 IV:2 I:2 V:2 I:2 IV:2 I:2 V:2 ' +
      'I:4 IV:2 I:2 IV:2 I:2 V:2 I:2',
    phrase: 14,
  },
  {
    id: 'mary',
    title: 'Mary Had a Little Lamb',
    origin: 'Lowell Mason, um 1830',
    mode: 'major',
    meter: '4/4',
    tempo: 108,
    melody:
      'E4:1 D4:1 C4:1 D4:1 E4:1 E4:1 E4:2 D4:1 D4:1 D4:2 E4:1 G4:1 G4:2 ' +
      'E4:1 D4:1 C4:1 D4:1 E4:1 E4:1 E4:1 E4:1 D4:1 D4:1 E4:1 D4:1 C4:4',
    chords: 'I:8 V:4 I:12 V:4 I:4',
    phrase: 13,
  },
  {
    id: 'london',
    title: 'London Bridge',
    origin: 'Volkslied aus England',
    mode: 'major',
    meter: '4/4',
    tempo: 104,
    melody:
      'G4:1.5 A4:0.5 G4:1 F4:1 E4:1 F4:1 G4:2 D4:1 E4:1 F4:2 E4:1 F4:1 G4:2 ' +
      'G4:1.5 A4:0.5 G4:1 F4:1 E4:1 F4:1 G4:2 D4:2 G4:2 E4:1 C4:3',
    chords: 'I:8 V:4 I:12 V:4 I:4',
    phrase: 13,
  },
  {
    id: 'macdonald',
    title: 'Old MacDonald',
    origin: 'Volkslied aus Amerika',
    mode: 'major',
    meter: '4/4',
    tempo: 112,
    melody:
      'C4:1 C4:1 C4:1 G3:1 A3:1 A3:1 G3:2 E4:1 E4:1 D4:1 D4:1 C4:3 G3:1 ' +
      'C4:1 C4:1 C4:1 G3:1 A3:1 A3:1 G3:2 E4:1 E4:1 D4:1 D4:1 C4:4',
    chords: 'I:4 IV:2 I:4 V:2 I:8 IV:2 I:4 V:2 I:4',
    phrase: 12,
  },
  {
    id: 'yankee',
    title: 'Yankee Doodle',
    origin: 'Volkslied aus Amerika',
    mode: 'major',
    meter: '4/4',
    tempo: 120,
    melody:
      'C4:1 C4:1 D4:1 E4:1 C4:1 E4:1 D4:1 G3:1 C4:1 C4:1 D4:1 E4:1 C4:2 B3:2 ' +
      'C4:1 C4:1 D4:1 E4:1 F4:1 E4:1 D4:1 C4:1 B3:1 G3:1 A3:1 B3:1 C4:2 C4:2',
    chords: 'I:6 V:2 I:6 V:2 I:4 IV:4 V:4 I:4',
    phrase: 14,
  },
  {
    id: 'ode',
    title: 'Ode an die Freude',
    origin: 'Ludwig van Beethoven, 1824',
    mode: 'major',
    meter: '4/4',
    tempo: 104,
    melody:
      'E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 E4:1.5 D4:0.5 D4:2 ' +
      'E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 D4:1.5 C4:0.5 C4:2 ' +
      'D4:1 D4:1 E4:1 C4:1 D4:1 E4:0.5 F4:0.5 E4:1 C4:1 D4:1 E4:0.5 F4:0.5 E4:1 D4:1 ' +
      'C4:1 D4:1 G3:2 ' +
      'E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 D4:1.5 C4:0.5 C4:2',
    chords:
      'I:4 V:4 I:6 V:2 I:4 V:4 I:4 V:2 I:2 V:2 I:2 V:2 I:2 V:2 I:2 I:2 V:2 ' +
      'I:4 V:4 I:4 V:2 I:2',
    phrase: 15,
  },
  {
    id: 'jingle',
    title: 'Jingle Bells',
    origin: 'James Lord Pierpont, 1857',
    mode: 'major',
    meter: '4/4',
    tempo: 120,
    melody:
      'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:0.5 E4:4 ' +
      'F4:1 F4:1 F4:1.5 F4:0.5 F4:1 E4:1 E4:1 E4:0.5 E4:0.5 E4:1 D4:1 D4:1 E4:1 D4:2 G4:2 ' +
      'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:0.5 E4:4 ' +
      'F4:1 F4:1 F4:1.5 F4:0.5 F4:1 E4:1 E4:1 E4:0.5 E4:0.5 G4:1 G4:1 F4:1 D4:1 C4:4',
    chords: 'I:16 IV:4 I:4 V:8 I:16 IV:4 I:4 V:4 I:4',
    phrase: 11,
  },
  {
    id: 'stille-nacht',
    title: 'Stille Nacht',
    origin: 'Franz Xaver Gruber, 1818',
    mode: 'major',
    meter: '6/8',
    tempo: 120,
    melody:
      'G4:1.5 A4:0.5 G4:1 E4:3 G4:1.5 A4:0.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 ' +
      'A4:2 A4:1 C5:1.5 B4:0.5 A4:1 G4:1.5 A4:0.5 G4:1 E4:3 ' +
      'A4:2 A4:1 C5:1.5 B4:0.5 A4:1 G4:1.5 A4:0.5 G4:1 E4:3 ' +
      'D5:2 D5:1 F5:1.5 D5:0.5 B4:1 C5:3 E5:3 C5:1.5 G4:0.5 E4:1 G4:1.5 F4:0.5 D4:1 C4:6',
    chords: 'I:12 V:6 I:6 IV:6 I:6 IV:6 I:6 V:3 V7:3 I:9 V:3 I:6',
    phrase: 8,
  },
  {
    id: 'row',
    title: 'Row, Row, Row Your Boat',
    origin: 'Volkslied aus Amerika (Kanon)',
    mode: 'major',
    meter: '6/8',
    tempo: 132,
    melody:
      'C4:1.5 C4:1.5 C4:1 D4:0.5 E4:1.5 E4:1 D4:0.5 E4:1 F4:0.5 G4:3 ' +
      'C5:0.5 C5:0.5 C5:0.5 G4:0.5 G4:0.5 G4:0.5 E4:0.5 E4:0.5 E4:0.5 C4:0.5 C4:0.5 C4:0.5 ' +
      'G4:1 F4:0.5 E4:1 D4:0.5 C4:3',
    chords: 'I:18 V:3 I:3',
    phrase: 10,
  },
  {
    id: 'greensleeves',
    title: 'Greensleeves',
    origin: 'Volkslied aus England, 16. Jh.',
    mode: 'minor',
    meter: '3/4',
    tempo: 104,
    melody:
      'R:2 A4:1 C5:2 D5:1 E5:1.5 F5:0.5 E5:1 D5:2 B4:1 G4:1.5 A4:0.5 B4:1 C5:2 A4:1 ' +
      'A4:1.5 G#4:0.5 A4:1 B4:2 G#4:1 E4:2 A4:1 C5:2 D5:1 E5:1.5 F5:0.5 E5:1 D5:2 B4:1 ' +
      'G4:1.5 A4:0.5 B4:1 C5:1.5 B4:0.5 A4:1 G#4:1.5 F#4:0.5 G#4:1 A4:3',
    phrase: 13,
  },
  {
    id: 'sailor',
    title: 'Drunken Sailor',
    origin: 'Seemannslied aus England',
    mode: 'minor',
    meter: '4/4',
    tempo: 132,
    melody:
      'E4:2 E4:1 E4:1 E4:2 E4:1 E4:1 E4:1 A3:1 C4:1 E4:1 ' +
      'D4:2 D4:1 D4:1 D4:2 D4:1 D4:1 D4:1 G3:1 B3:1 D4:1 ' +
      'E4:2 E4:1 E4:1 E4:2 E4:1 E4:1 E4:1 F#4:1 G4:1 A4:1 G4:1 E4:1 D4:1 B3:1 A3:2 A3:2',
    phrase: 10,
  },
];

const BAR_BEATS: Record<SongMeter, number> = { '3/4': 3, '4/4': 4, '6/8': 3 };

function parseDuration(raw: string | undefined, token: string): number {
  const beats = Number(raw);
  if (!Number.isFinite(beats) || beats <= 0) throw new Error(`Dauer fehlt: ${token}`);
  return beats;
}

/** Zerlegt Melodie und Akkorde eines Liedes; wirft bei Tippfehlern. */
export function parseSong(def: SongDef): ParsedSong {
  const notes: SongNote[] = [];
  let beat = 0;
  for (const token of def.melody.split(/\s+/).filter(Boolean)) {
    const [name, raw] = token.split(':');
    const beats = parseDuration(raw, token);
    if (name !== 'R') {
      if (!name || !/^[A-G](#|b)?\d$/.test(name)) throw new Error(`Kein Ton: ${token}`);
      notes.push({ pitch: midiOf(name), beat, beats });
    }
    beat += beats;
  }
  const length = beat;
  const chords: SongChord[] = [];
  beat = 0;
  for (const token of (def.chords ?? '').split(/\s+/).filter(Boolean)) {
    const [name, raw] = token.split(':');
    const beats = parseDuration(raw, token);
    chords.push({ token: !name || name === 'N' ? null : name, beat, beats });
    beat += beats;
  }
  if (def.chords !== undefined && Math.abs(beat - length) > 1e-9) {
    throw new Error(
      `${def.id}: Akkorde (${String(beat)}) und Melodie (${String(length)}) ungleich`,
    );
  }
  return {
    def,
    notes,
    chords,
    length,
    bar: BAR_BEATS[def.meter],
    tonic: def.mode === 'major' ? 60 : 57,
  };
}

const PARSED = new Map<string, ParsedSong>();

export function songById(id: string): ParsedSong | null {
  const cached = PARSED.get(id);
  if (cached) return cached;
  const def = SONGS.find((s) => s.id === id);
  if (!def) return null;
  const parsed = parseSong(def);
  PARSED.set(id, parsed);
  return parsed;
}

export function requireSong(id: string): ParsedSong {
  const song = songById(id);
  if (!song) throw new Error(`Unbekanntes Lied: ${id}`);
  return song;
}

/** Lieder mit Begleitakkorden aus mindestens zwei verschiedenen Stufen. */
export function accompaniedSongs(): SongDef[] {
  return SONGS.filter((s) => new Set(requireSong(s.id).chords.map((c) => c.token)).size >= 2);
}

/** Die ersten `bars` Takte eines Liedes (Melodie und Akkorde, an Taktgrenzen geschnitten). */
export function songExcerpt(song: ParsedSong, bars: number): ParsedSong {
  const end = Math.min(song.length, bars * song.bar);
  return {
    ...song,
    notes: song.notes.filter((n) => n.beat < end - 1e-9),
    chords: song.chords
      .filter((c) => c.beat < end - 1e-9)
      .map((c) => ({ ...c, beats: Math.min(c.beats, end - c.beat) })),
    length: end,
  };
}

/** Akkordwechsel: gleiche Stufen hintereinander zusammengefasst, ohne „kein Akkord“. */
export function chordChanges(song: { chords: readonly SongChord[] }): SongChord[] {
  const out: SongChord[] = [];
  for (const chord of song.chords) {
    if (chord.token === null) continue;
    const last = out.at(-1);
    if (last?.token === chord.token && Math.abs(last.beat + last.beats - chord.beat) < 1e-9) {
      last.beats += chord.beats;
    } else {
      out.push({ ...chord });
    }
  }
  return out;
}
