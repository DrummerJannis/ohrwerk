import { midiOf, type NoteName } from './pitch';
import {
  cellNotes,
  meterDef,
  meterSlots,
  SLOT_TICKS,
  timeSignature,
  type NoteValue,
  type Rhythm,
  type Tuplet,
} from './rhythm';

/**
 * Notenbild als reine Daten. Gezeichnet wird in der Oberfläche (VexFlow, lazy geladen),
 * damit Übungen und Tests ohne DOM auskommen.
 */
export type Clef = 'treble' | 'bass' | 'rhythm';

export interface ScoreNote {
  /** Tonhöhen (MIDI); leer bei Rhythmus auf einer Linie und bei Pausen. */
  pitches: number[];
  value: NoteValue;
  dots: 0 | 1;
  rest: boolean;
  /** Bindebogen zur nächsten Note. */
  tie: boolean;
  tuplet: Tuplet | null;
  /** N-tolen-Klammer: gleiche Kennung = eine Klammer. */
  tupletGroup: number | null;
  /** Balken: aufeinanderfolgende Noten mit gleicher Kennung werden verbunden. */
  beam: number | null;
  /** Hervorhebung nach der Antwort. */
  mark?: 'right' | 'wrong';
  /**
   * Schreibweise der Töne (parallel zu `pitches`), z. B. `['Eb4', 'G4']`. Ohne Angabe schreibt
   * das Notenbild schwarze Tasten mit Kreuz.
   */
  names?: NoteName[];
  /**
   * Platzhalter: nimmt den Platz seines Notenwerts ein, wird aber nicht gezeichnet
   * (noch leere Zählzeiten bei der Eingabe).
   */
  hidden?: boolean;
  /** Text über dem System an dieser Note, etwa ein Akkordsymbol (alle auf einer Höhe). */
  text?: string;
}

export interface ScoreBar {
  notes: ScoreNote[];
}

export interface Score {
  clef: Clef;
  /** Taktangabe, z. B. `4/4`; null = keine. */
  time: string | null;
  bars: ScoreBar[];
  /** Schlussstrich am Ende (Standard: ja). */
  end?: 'final' | 'single' | 'none';
  /** Tonart-Vorzeichnung: Anzahl Kreuze (positiv) oder Bs (negativ). */
  signature?: number;
  /** Takte je Phrase: Zeilen brechen möglichst nach einer ganzen Phrase (z. B. 4). */
  phrase?: number;
  /** Takte vor der ersten Phrase, z. B. 1 für einen Auftakt. */
  lead?: number;
  /** Gleichmäßige Zeilen mit gleich vielen Takten wie in einem Leadsheet, etwa für ein ganzes Lied (D-169). */
  even?: boolean;
}

/** Rhythmus als Notenbild auf einer Linie: Balken je Baustein, Taktangabe vorn. */
export function rhythmScore(
  rhythm: Rhythm,
  options: {
    time?: boolean;
    /** Hervorhebung je Takt und Baustein. */
    marks?: readonly (readonly ('right' | 'wrong' | null)[])[];
  } = {},
): Score {
  const meter = meterDef(rhythm.meter);
  let beam = 0;
  let group = 0;
  const bars: ScoreBar[] = rhythm.bars.map((cells, barIndex) => {
    const notes: ScoreNote[] = [];
    cells.forEach((id, cellIndex) => {
      const mark = options.marks?.[barIndex]?.[cellIndex] ?? null;
      const groups = new Map<number, number>();
      for (const note of cellNotes(id)) {
        let tupletGroup: number | null = null;
        if (note.group !== null) {
          const known = groups.get(note.group);
          if (known === undefined) {
            group += 1;
            groups.set(note.group, group);
            tupletGroup = group;
          } else tupletGroup = known;
        }
        const scoreNote: ScoreNote = {
          pitches: [],
          value: note.value,
          dots: note.dots,
          rest: note.rest,
          tie: note.tie,
          tuplet: note.tuplet,
          tupletGroup,
          beam: note.value >= 8 && !note.rest ? beam : null,
        };
        if (mark) scoreNote.mark = mark;
        notes.push(scoreNote);
      }
      beam += 1;
    });
    return { notes };
  });
  return {
    clef: 'rhythm',
    time: options.time === false ? null : timeSignature(meter),
    bars,
  };
}

/** Eine einzelne Note im Notensystem (Notenlesen). */
export function noteScore(clef: 'treble' | 'bass', pitch: number, value: NoteValue = 1): Score {
  return {
    clef,
    time: null,
    end: 'none',
    bars: [
      {
        notes: [
          {
            pitches: [pitch],
            value,
            dots: 0,
            rest: false,
            tie: false,
            tuplet: null,
            tupletGroup: null,
            beam: null,
          },
        ],
      },
    ],
  };
}

/** Einzelner Notenwert oder Pause ohne Takt (Notenwerte lernen). */
export function valueScore(value: NoteValue, dots: 0 | 1, rest: boolean): Score {
  return {
    clef: 'rhythm',
    time: null,
    end: 'none',
    bars: [
      {
        notes: [
          {
            pitches: [],
            value,
            dots,
            rest,
            tie: false,
            tuplet: null,
            tupletGroup: null,
            beam: null,
          },
        ],
      },
    ],
  };
}

/** Balken-Plätze eines Takts in Ticks (für Tests und die Bausteine-Eingabe). */
export function slotTicks(meterId: string): number[] {
  return meterSlots(meterDef(meterId)).map((s) => SLOT_TICKS[s]);
}

/** Ein Notenzeichen mit gespellten Tönen (Einzelton oder Akkord). */
export interface SpelledEvent {
  names: readonly NoteName[];
  value?: NoteValue;
  dots?: 0 | 1;
  mark?: 'right' | 'wrong';
}

/** Notenzeichen aus gespellten Tönen; ohne Töne eine Pause. */
export function spelledNote(event: SpelledEvent): ScoreNote {
  const names = [...event.names].sort((a, b) => midiOf(a) - midiOf(b));
  const note: ScoreNote = {
    pitches: names.map(midiOf),
    names,
    value: event.value ?? 1,
    dots: event.dots ?? 0,
    rest: names.length === 0,
    tie: false,
    tuplet: null,
    tupletGroup: null,
    beam: null,
  };
  if (event.mark) note.mark = event.mark;
  return note;
}

/**
 * Notenbild aus gespellten Tönen, Takt für Takt, mit Vorzeichnung. Für Musiklehre-Fragen
 * (Intervalle, Akkorde, Tonleitern, Kadenzen) ohne Taktangabe.
 */
export function spelledScore(
  clef: 'treble' | 'bass',
  bars: readonly (readonly SpelledEvent[])[],
  options: { signature?: number; time?: string | null; end?: Score['end'] } = {},
): Score {
  const score: Score = {
    clef,
    time: options.time ?? null,
    end: options.end ?? 'single',
    bars: bars.map((events) => ({ notes: events.map(spelledNote) })),
  };
  if (options.signature) score.signature = options.signature;
  return score;
}

/** Passender Schlüssel: Violin, wenn die Töne im Mittel ab etwa h liegen, sonst Bass. */
export function clefFor(names: readonly NoteName[]): 'treble' | 'bass' {
  if (names.length === 0) return 'treble';
  const mean = names.reduce((sum, n) => sum + midiOf(n), 0) / names.length;
  return mean >= 59 ? 'treble' : 'bass';
}
