import { midiOf, type NoteName } from './pitch';
import type { Score, ScoreBar, ScoreNote } from './notation';
import { barTicks, meterDef, noteTicks, timeSignature, TPQ, type NoteValue } from './rhythm';

/**
 * Melodien als reine Daten: gespellte Töne mit Notenwert, Punktierung und Haltebogen.
 * Ein Takt mit Auftakt beginnt nach `pickup` Ticks Vorlauf; alle Zeiten in Ticks (840 je Viertel).
 */
export interface MelodyEvent {
  /** Gespellter Ton, z. B. `Fis4` als `F#4`; `null` = Pause. */
  pitch: NoteName | null;
  value: NoteValue;
  dots: 0 | 1;
  /** Haltebogen zur nächsten Note (gleicher Ton). */
  tie: boolean;
}

export interface Melody {
  meter: string;
  /** Länge des Auftakts in Ticks (0 = ohne Auftakt). */
  pickup: number;
  events: MelodyEvent[];
}

export function eventTicks(event: Pick<MelodyEvent, 'value' | 'dots'>): number {
  return noteTicks({ value: event.value, dots: event.dots, tuplet: null });
}

export function melodyTicks(melody: Pick<Melody, 'events'>): number {
  return melody.events.reduce((sum, e) => sum + eventTicks(e), 0);
}

/** Ein klingender Ton (Haltebögen zusammengefasst) oder eine Pause. */
export interface SoundNote {
  midi: number | null;
  /** Gespellter Ton für die Anzeige. */
  pitch: NoteName | null;
  at: number;
  ticks: number;
  /** Index des ersten Ereignisses dieses Tons in `events`. */
  index: number;
}

/**
 * Was man hört: gebundene gleiche Töne werden ein Ton, aufeinanderfolgende Pausen eine Pause.
 * Ein Haltebogen zu einem anderen Ton zählt nicht (der Ton wird neu angeschlagen).
 */
export function melodySound(melody: Pick<Melody, 'events'>): SoundNote[] {
  const sound: SoundNote[] = [];
  let at = 0;
  let tied = false;
  melody.events.forEach((event, index) => {
    const ticks = eventTicks(event);
    const midi = event.pitch === null ? null : midiOf(event.pitch);
    const last = sound.at(-1);
    const merge =
      last !== undefined &&
      ((midi === null && last.midi === null) || (tied && midi !== null && last.midi === midi));
    if (merge) last.ticks += ticks;
    else sound.push({ midi, pitch: event.pitch, at, ticks, index });
    at += ticks;
    tied = event.tie && event.pitch !== null;
  });
  return sound;
}

/** Darstellbare Werte, größte zuerst: punktiert und unpunktiert. */
const SPLIT_VALUES: readonly { value: NoteValue; dots: 0 | 1 }[] = [
  { value: 1, dots: 1 },
  { value: 1, dots: 0 },
  { value: 2, dots: 1 },
  { value: 2, dots: 0 },
  { value: 4, dots: 1 },
  { value: 4, dots: 0 },
  { value: 8, dots: 1 },
  { value: 8, dots: 0 },
  { value: 16, dots: 0 },
];

/** Zerlegt eine Dauer in darstellbare Notenwerte (gierig, größte zuerst). */
export function splitDuration(ticks: number): { value: NoteValue; dots: 0 | 1 }[] {
  const parts: { value: NoteValue; dots: 0 | 1 }[] = [];
  let rest = ticks;
  while (rest > 0) {
    const part = SPLIT_VALUES.find((v) => eventTicks(v) <= rest);
    if (!part) break;
    parts.push(part);
    rest -= eventTicks(part);
  }
  return parts;
}

/** Ein Ereignis im Takt (nach dem Aufteilen an Taktstrichen). */
export interface BarEvent extends MelodyEvent {
  /** Position im Takt in Ticks. */
  at: number;
  /** Index des ursprünglichen Ereignisses. */
  source: number;
}

/**
 * Takte des Notenbilds: Ereignisse über einen Taktstrich hinweg werden geteilt und gebunden
 * (Pausen ohne Bogen). Der erste Takt ist bei Auftakt kürzer.
 */
export function melodyBars(melody: Melody): BarEvent[][] {
  const bar = barTicks(meterDef(melody.meter));
  const bars: BarEvent[][] = [[]];
  let barEnd = melody.pickup > 0 ? melody.pickup : bar;
  let barStart = 0;
  let at = 0;
  melody.events.forEach((event, source) => {
    let remaining = eventTicks(event);
    let start = at;
    while (remaining > 0) {
      if (start >= barEnd) {
        bars.push([]);
        barStart = barEnd;
        barEnd += bar;
      }
      const room = barEnd - start;
      const take = Math.min(room, remaining);
      const pieces =
        take === remaining && remaining === eventTicks(event)
          ? [{ value: event.value, dots: event.dots }]
          : splitDuration(take);
      const current = bars[bars.length - 1] ?? [];
      pieces.forEach((piece, i) => {
        const lastPiece = take === remaining && i === pieces.length - 1;
        current.push({
          pitch: event.pitch,
          value: piece.value,
          dots: piece.dots,
          tie: event.pitch !== null && (lastPiece ? event.tie : true),
          at: start - barStart,
          source,
        });
        start += eventTicks(piece);
      });
      remaining -= take;
    }
    at += eventTicks(event);
  });
  return bars.filter((b, i) => b.length > 0 || i === 0);
}

/**
 * Pausen, die eine unfertige Melodie bis `total` Ticks auffüllen: erst den angefangenen Takt,
 * dann ganze Takte (als Platzhalter, damit das Notenbild schon alle Takte zeigt).
 */
export function paddingRests(melody: Melody, total: number): MelodyEvent[] {
  const bar = barTicks(meterDef(melody.meter));
  const offset = melody.pickup > 0 ? bar - melody.pickup : 0;
  const used = melodyTicks(melody);
  const rests: MelodyEvent[] = [];
  let at = used + offset;
  let left = total - used;
  while (left > 0) {
    const take = Math.min(bar - (at % bar), left);
    for (const part of splitDuration(take)) rests.push({ pitch: null, ...part, tie: false });
    at += take;
    left -= take;
  }
  return rests;
}

/** Länge einer Balkengruppe: in x/4 eine Viertel, in x/8 drei Achtel. */
function beamSpan(meter: string): number {
  return meterDef(meter).den === 8 ? (TPQ * 3) / 2 : TPQ;
}

export type NoteMark = 'right' | 'wrong';

export interface MelodyScoreOptions {
  clef: 'treble' | 'bass' | 'rhythm';
  signature?: number;
  /** Hervorhebung je ursprünglichem Ereignis. */
  marks?: readonly (NoteMark | null)[];
  end?: Score['end'];
  time?: boolean;
  /** Ereignisse ab diesem Index sind Platzhalter (siehe `ScoreNote.hidden`). */
  hiddenFrom?: number;
  /** Text über dem Ereignis, etwa ein Akkordsymbol (je ursprünglichem Ereignis, am ersten Stück). */
  texts?: readonly (string | null)[];
  /** Gleichmäßige Zeilen wie in einem Leadsheet (siehe `Score.even`), etwa für ein ganzes Lied. */
  even?: boolean;
}

/**
 * Melodie als Notenbild: Takte mit Haltebögen über Taktstriche, Balken je Zählzeit
 * (Achtel und Sechzehntel innerhalb einer Viertel bzw. punktierten Viertel).
 */
export function melodyScore(melody: Melody, options: MelodyScoreOptions): Score {
  const span = beamSpan(melody.meter);
  const bars = melodyBars(melody);
  let beam = 0;
  const firstBarOffset = melody.pickup > 0 ? barTicks(meterDef(melody.meter)) - melody.pickup : 0;
  const labelled = new Set<number>();
  const scoreBars: ScoreBar[] = bars.map((events, barIndex) => {
    const offset = barIndex === 0 ? firstBarOffset : 0;
    let lastGroup: number | null = null;
    const notes = events.map((event): ScoreNote => {
      const short = event.value >= 8 && event.pitch !== null;
      const group = Math.floor((event.at + offset) / span);
      const end = event.at + offset + eventTicks(event);
      const fits = end <= (group + 1) * span;
      if (short && fits) {
        if (lastGroup !== group) beam += 1;
        lastGroup = group;
      } else lastGroup = null;
      const pitch = options.clef === 'rhythm' ? null : event.pitch;
      const note: ScoreNote = {
        pitches: pitch === null ? [] : [midiOf(pitch)],
        value: event.value,
        dots: event.dots,
        rest: event.pitch === null,
        tie: event.tie,
        tuplet: null,
        tupletGroup: null,
        beam: short && fits ? beam : null,
      };
      if (pitch !== null) note.names = [pitch];
      const mark = options.marks?.[event.source] ?? null;
      if (mark) note.mark = mark;
      const text = options.texts?.[event.source] ?? null;
      if (text && !labelled.has(event.source)) {
        labelled.add(event.source);
        note.text = text;
      }
      if (options.hiddenFrom !== undefined && event.source >= options.hiddenFrom) {
        note.hidden = true;
        note.beam = null;
      }
      return note;
    });
    return { notes };
  });
  const score: Score = {
    clef: options.clef,
    time: options.time === false ? null : timeSignature(meterDef(melody.meter)),
    bars: scoreBars,
    end: options.end ?? 'final',
  };
  if (options.signature) score.signature = options.signature;
  // Lange Melodien zeilenweise in Phrasen (4 + 4 Takte), der Auftakt gehört zur ersten Phrase.
  const lead = melody.pickup > 0 ? 1 : 0;
  const full = scoreBars.length - lead;
  if (full >= 4 && full % 4 === 0) score.phrase = 4;
  else if (full >= 2 && full % 2 === 0) score.phrase = 2;
  if ((score.phrase || options.even) && lead > 0) score.lead = lead;
  if (options.even) score.even = true;
  return score;
}
