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
