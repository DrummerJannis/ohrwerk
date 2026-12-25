/**
 * Liederbuch, im Takt begleiten (D-141): Nach dem Einzähler spielt die App die Melodie, und du
 * setzt die Akkorde, wenn sie wechseln. Hier liegt nur die Logik ohne Oberfläche: Begleitspur,
 * Zuordnung der Eingaben zu den Wechseln und Auswertung. Zeiten zählen in Vierteln ab dem
 * Liedanfang (nach dem Einzähler), negative liegen im Einzähler.
 */
import type { Musical, MusicalNote } from '@/audio/plan';
import { clickNote } from '@/exercises/rhythm/sound';
import type { KeyRef, Mode } from '@/theory/keys';
import { tendency, timingStats, type Tendency } from '@/theory/timing';
import { CLEAN_MAX, keySlug, songbookKeys, type SongInKey } from './songbook';
import { sameChord, type ChordRow, type ChordSlot } from './songbook-chords';
import type { ParsedSong } from './songs';

const EPS = 1e-9;

/** Im Takt heißt: höchstens so viele Sekunden neben dem Wechsel. */
export const TIMED_GOOD_SECONDS = 0.12;
/** Langsamer: drei Viertel des Liedtempos. */
export const TIMED_SLOWER = 0.75;
/** Ab so viel mittlerer Abweichung (ms) eilst oder schleppst du. */
const TENDENCY_MS = 25;

export interface TimedInput {
  /** Zeitpunkt in Vierteln ab dem Liedanfang, die Tipp-Latenz schon abgezogen. */
  beat: number;
  /** Gewählter Akkord (Stufe wie in der Auswahl) oder `OTHER_CHORD`. */
  token: string;
}

export type ChangeStatus = 'good' | 'early' | 'late' | 'missed';

export interface ChangeResult {
  status: ChangeStatus;
  /** Abweichung in Vierteln (negativ = zu früh), null wenn verpasst. */
  offset: number | null;
  /** Falsche Akkorde in seinem Abschnitt. */
  wrong: number;
}

export interface TimedResult {
  changes: ChangeResult[];
  good: number;
  early: number;
  late: number;
  missed: number;
  wrong: number;
  /** Was nicht im Takt saß: zu früh, zu spät, verpasst und falsche Akkorde. */
  slips: number;
  /** Mittlere Abweichung der gespielten Wechsel in ms (negativ = zu früh), null ohne. */
  meanMs: number | null;
  tendency: Tendency | null;
}

export interface Span {
  start: number;
  end: number;
}

type SongFrame = Pick<ParsedSong, 'def' | 'bar' | 'chords'>;

/** Grundschlag in Vierteln: im 6/8-Takt die punktierte Viertel, sonst die Viertel. */
export function pulseBeats(song: Pick<ParsedSong, 'def'>): number {
  return song.def.meter === '6/8' ? 1.5 : 1;
}

/** Schläge pro Takt, wie man sie zählt (6/8: zwei). */
export function pulsesPerBar(song: Pick<ParsedSong, 'def' | 'bar'>): number {
  return Math.round(song.bar / pulseBeats(song));
}

/**
 * Einzähler in Vierteln: ein Takt, im 6/8-Takt zwei (sonst wären es nur zwei Schläge). Beginnt
 * das Lied mitten im Takt, kommt der Rest davor dazu, damit die Eins an der richtigen Stelle
 * bleibt.
 */
export function countInBeats(song: SongFrame): number {
  const bars = song.def.meter === '6/8' ? 2 : 1;
  const first = song.chords.find((c) => c.token !== null)?.beat ?? 0;
  const pickup = first % song.bar;
  return bars * song.bar + (pickup > EPS && song.bar - pickup > EPS ? song.bar - pickup : 0);
}

/** Klicks des Einzählers bis zum ersten Ton der Melodie, in Liedschlägen (negativ). */
export function countInClicks(song: ParsedSong): number[] {
  const lead = countInBeats(song);
  const firstNote = song.notes[0]?.beat ?? 0;
  const pulse = pulseBeats(song);
  const clicks: number[] = [];
  for (let t = 0; t < lead + firstNote - EPS; t += pulse) clicks.push(t - lead);
  return clicks;
}

/** Zählzeit (ab 1) eines Liedschlags im Takt, gezählt im Grundschlag. */
export function pulseNumber(song: SongFrame, beat: number): number {
  const t = beat + countInBeats(song);
  const inBar = ((t % song.bar) + song.bar) % song.bar;
  return (Math.floor(inBar / pulseBeats(song) + EPS) % pulsesPerBar(song)) + 1;
}

/** Ist `beat` (Liedschläge) eine Eins? Der Einzähler beginnt auf einer. */
function onDownbeat(song: SongFrame, beat: number): boolean {
  const rest = (((beat + countInBeats(song)) % song.bar) + song.bar) % song.bar;
  return rest < EPS || song.bar - rest < EPS;
}

/**
 * Die Begleitspur: Einzähler, danach die Melodie und auf Wunsch leise Klicks auf dem Grundschlag
 * (betont auf der Eins). Die Akkorde spielst du selbst. Schlag 0 der Spur ist der erste Klick.
 */
export function timedBacking(sk: SongInKey, options: { click: boolean }): Musical {
  const { song } = sk;
  const lead = countInBeats(song);
  const notes: MusicalNote[] = countInClicks(song).map((beat) =>
    clickNote(lead + beat, onDownbeat(song, beat)),
  );
  for (const n of song.notes) {
    notes.push({
      beat: lead + n.beat,
      beats: n.beats,
      pitch: n.pitch + sk.shift,
      vel: 0.75,
      tag: 'melody',
    });
  }
  if (options.click) {
    const pulse = pulseBeats(song);
    // Auf dem Raster des Einzählers weiter, ab dem ersten Ton der Melodie.
    const firstNote = lead + (song.notes[0]?.beat ?? 0);
    const from = Math.ceil(firstNote / pulse - EPS) * pulse;
    for (let t = from; t < lead + song.length - EPS; t += pulse) {
      notes.push(clickNote(t, onDownbeat(song, t - lead), 0.45));
    }
  }
  return { notes, length: lead + song.length };
}

/** Im Takt: so viele Viertel Abweichung sind beim Tempo `tempo` noch genau genug. */
export function goodWindow(tempo: number): number {
  return (TIMED_GOOD_SECONDS * tempo) / 60;
}

/**
 * Abschnitt je Wechsel: Er beginnt vor dem Wechsel, höchstens die halbe Lücke zum vorigen und
 * höchstens einen halben Takt, und endet, wo der nächste beginnt. Was im Abschnitt kommt,
 * gehört zu diesem Wechsel.
 */
export function changeSpans(slots: readonly ChordSlot[], bar: number): Span[] {
  const starts = slots.map((slot, i) => {
    const previous = slots[i - 1];
    const room = previous ? (slot.beat - previous.beat) / 2 : bar / 2;
    return slot.beat - Math.min(room, bar / 2);
  });
  return starts.map((start, i) => ({ start, end: starts[i + 1] ?? Infinity }));
}

/** Index des Abschnitts, in den `beat` fällt; -1 davor. */
export function spanAt(spans: readonly Span[], beat: number): number {
  for (let i = spans.length - 1; i >= 0; i--) {
    const span = spans[i];
    if (span && beat >= span.start - EPS) return i;
  }
  return -1;
}

/** Der Akkord, der bei `beat` gilt (Index), -1 vor dem ersten. */
export function slotAt(slots: readonly ChordSlot[], beat: number): number {
  for (let i = slots.length - 1; i >= 0; i--) {
    const slot = slots[i];
    if (slot && beat >= slot.beat - EPS) return i;
  }
  return -1;
}

/**
 * Wertet die Eingaben aus. Der erste richtige Akkord im Abschnitt eines Wechsels zählt mit seiner
 * Abweichung. Derselbe Akkord noch einmal ist kein Fehler (du darfst ihn im Takt wiederholen),
 * ebenso der vorige, solange der neue noch nicht kam. Alles andere ist ein falscher Akkord. Was
 * vor dem ersten Abschnitt kommt, zählt nicht.
 */
export function evaluateTimed(
  slots: readonly ChordSlot[],
  inputs: readonly TimedInput[],
  tempo: number,
  bar: number,
): TimedResult {
  const spans = changeSpans(slots, bar);
  const attacks: (number | null)[] = slots.map(() => null);
  const wrong = slots.map(() => 0);
  const sorted = [...inputs].sort((a, b) => a.beat - b.beat);
  for (const input of sorted) {
    const i = spanAt(spans, input.beat);
    const slot = slots[i];
    if (!slot) continue;
    if (sameChord(input.token, slot.token)) {
      if (attacks[i] === null) attacks[i] = input.beat - slot.beat;
      continue;
    }
    const previous = slots[i - 1];
    if (attacks[i] === null && previous && sameChord(input.token, previous.token)) continue;
    wrong[i] = (wrong[i] ?? 0) + 1;
  }

  const window = goodWindow(tempo);
  const changes: ChangeResult[] = attacks.map((offset, i) => {
    let status: ChangeStatus = 'missed';
    if (offset !== null) {
      if (Math.abs(offset) <= window + EPS) status = 'good';
      else status = offset < 0 ? 'early' : 'late';
    }
    return { status, offset, wrong: wrong[i] ?? 0 };
  });
  const count = (status: ChangeStatus) => changes.filter((c) => c.status === status).length;
  const early = count('early');
  const late = count('late');
  const missed = count('missed');
  const wrongTotal = wrong.reduce((a, b) => a + b, 0);
  const seconds = 60 / tempo;
  const stats = timingStats(
    changes.flatMap((c) => (c.offset === null ? [] : [c.offset * seconds])),
  );
  return {
    changes,
    good: count('good'),
    early,
    late,
    missed,
    wrong: wrongTotal,
    slips: early + late + missed + wrongTotal,
    meanMs: stats ? stats.meanMs : null,
    tendency: stats ? tendency(stats.meanMs, TENDENCY_MS) : null,
  };
}

/**
 * Was während des Spielens schon feststeht: ein gespielter Wechsel sofort, ein verpasster, sobald
 * sein Abschnitt vorbei ist. Sonst null.
 */
export function settledStatus(
  result: TimedResult,
  spans: readonly Span[],
  index: number,
  nowBeat: number,
): ChangeStatus | null {
  const change = result.changes[index];
  const span = spans[index];
  if (!change || !span) return null;
  if (change.offset !== null) return change.status;
  return nowBeat >= span.end ? 'missed' : null;
}

/** Abweichung eines Wechsels in ms (gerundet), null wenn verpasst. */
export function offsetMs(change: ChangeResult, tempo: number): number | null {
  return change.offset === null ? null : Math.round((change.offset * 60_000) / tempo);
}

/** Sitzt die Begleitung im Takt? Höchstens so viele Wackler wie Fehler beim Melodie-Weg. */
export function timedClean(slips: number): boolean {
  return slips <= CLEAN_MAX;
}

/** Tonarten, in denen die Begleitung im Takt sitzt. */
export function timedCleanKeys(best: Readonly<Record<string, number>> | undefined): string[] {
  return Object.entries(best ?? {})
    .filter(([, slips]) => timedClean(slips))
    .map(([key]) => key);
}

/** So dicht beieinander angeschlagene Töne gehören zu einem Griff (ms). */
export const GRAB_SPREAD_MS = 120;

export interface GrabEvent {
  token: string;
  /** Anschlag des Griffs: der früheste frisch angeschlagene Ton (Ereigniszeit in ms). */
  ms: number;
}

export interface ChordGrabber {
  press: (midi: number, ms: number) => GrabEvent | null;
  release: (midi: number) => GrabEvent | null;
}

/**
 * Erkennt gegriffene Akkorde auf der Klaviatur oder am MIDI-Keyboard, so wie man Klavier spielt:
 * Ein neuer Akkord zählt, sobald er steht, auch wenn ein gemeinsamer Ton liegen bleibt
 * (C-E-G nach C-F-A) oder der alte erst nach dem neuen losgelassen wird. Derselbe Akkord zählt
 * neu, wenn er frisch angeschlagen ist (mindestens zwei Töne zugleich) oder alle Tasten los
 * waren. `recognize` sagt, welcher Akkord in den gehaltenen Tönen steckt.
 */
export function createChordGrabber(
  recognize: (notes: readonly number[]) => string | null,
  spreadMs = GRAB_SPREAD_MS,
): ChordGrabber {
  const held = new Map<number, number>();
  let current: string | null = null;
  let lastMs = -Infinity;

  const take = (token: string, ms: number): GrabEvent | null => {
    // Ein und derselbe Anschlag meldet sich nur einmal (etwa mit einer Oktave dazu).
    if (token === current && ms - lastMs <= spreadMs) return null;
    current = token;
    lastMs = ms;
    return { token, ms };
  };

  return {
    press(midi, ms) {
      held.set(midi, ms);
      const token = recognize([...held.keys()]);
      if (token === null) return null;
      const fresh = [...held.values()].filter((t) => Math.abs(ms - t) <= spreadMs);
      if (token === current && fresh.length < 2) return null;
      return take(token, Math.min(...fresh));
    },
    release(midi) {
      held.delete(midi);
      if (held.size === 0) {
        current = null;
        return null;
      }
      const token = recognize([...held.keys()]);
      if (token === null || token === current) return null;
      // Gebunden umgegriffen: Der neue Akkord steht, seit sein letzter Ton kam.
      return take(token, Math.max(...held.values()));
    },
  };
}

/** Ein Feld der Zeitleiste: ein Wechsel, sein Weiterklingen aus der Zeile davor oder kein Akkord. */
export type TimelineCell =
  | { kind: 'slot'; index: number; from: number; to: number }
  | { kind: 'hold'; index: number; from: number; to: number }
  | { kind: 'rest'; from: number; to: number };

/**
 * Die Zeile als Zeitleiste von `row.from` bis `row.to`, lückenlos: Jeder Wechsel so breit, wie er
 * klingt, davor ein Akkord aus der Zeile davor, der noch klingt, und Stellen ohne Akkord.
 */
export function rowCells(row: ChordRow, slots: readonly ChordSlot[]): TimelineCell[] {
  const cells: TimelineCell[] = [];
  let t = row.from;
  const before = slots[row.start - 1];
  if (before && before.beat + before.beats > t + EPS) {
    const end = Math.min(before.beat + before.beats, slots[row.start]?.beat ?? row.to, row.to);
    if (end > t + EPS) {
      cells.push({ kind: 'hold', index: row.start - 1, from: t, to: end });
      t = end;
    }
  }
  for (let i = row.start; i < row.end; i++) {
    const slot = slots[i];
    if (!slot) continue;
    if (slot.beat > t + EPS) cells.push({ kind: 'rest', from: t, to: slot.beat });
    const from = Math.max(slot.beat, t);
    const to = Math.min(slot.beat + slot.beats, row.to);
    cells.push({ kind: 'slot', index: i, from, to });
    t = to;
  }
  if (row.to > t + EPS) cells.push({ kind: 'rest', from: t, to: row.to });
  return cells;
}

/** Taktstriche (Liedschläge) innerhalb von `from` bis `to`, ohne die Ränder. */
export function barLines(song: SongFrame, from: number, to: number): number[] {
  const lead = countInBeats(song);
  const lines: number[] = [];
  const first = Math.ceil((from + lead) / song.bar - EPS) * song.bar - lead;
  for (let b = first; b < to - EPS; b += song.bar) if (b > from + EPS) lines.push(b);
  return lines;
}

/** Takte je Zeile der Zeitleiste: breit vier, am Handy im 4/4-Takt zwei (sonst wird es eng). */
export function barsPerLine(song: Pick<ParsedSong, 'bar'>, wide: boolean): number {
  return wide || song.bar < 4 ? 4 : 2;
}

/**
 * Die Zeitleiste in Zeilen zu gleich vielen Takten wie ein Leadsheet, ab der ersten Eins vor dem
 * ersten Ton. Jede Zeile kennt die Wechsel, die in ihr beginnen.
 */
export function timelineLines(
  song: ParsedSong,
  slots: readonly ChordSlot[],
  bars: number,
): ChordRow[] {
  const lead = countInBeats(song);
  const span = bars * song.bar;
  // Erste Eins (Liedschläge) bei oder vor Schlag 0.
  let from = Math.floor((0 + lead) / song.bar + EPS) * song.bar - lead;
  const lines: ChordRow[] = [];
  let start = 0;
  while (from < song.length - EPS) {
    const to = Math.min(from + span, song.length);
    let end = start;
    while (end < slots.length && (slots[end]?.beat ?? 0) < to - EPS) end += 1;
    lines.push({ from, to, start, end });
    start = end;
    from = to;
  }
  return lines;
}

/** Die Zeile, in der `beat` liegt; vor der ersten 0, nach der letzten die letzte. */
export function rowAt(rows: readonly ChordRow[], beat: number): number {
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i];
    if (row && beat >= row.from - EPS) return i;
  }
  return 0;
}

/** Nächste Tonart fürs Begleiten im Takt: die erste, in der es noch nicht sitzt; sonst null. */
export function suggestedTimedKey(
  mode: Mode,
  best: Readonly<Record<string, number>> | undefined,
): KeyRef | null {
  const clean = new Set(timedCleanKeys(best));
  return songbookKeys(mode).find((k) => !clean.has(keySlug(k))) ?? null;
}
