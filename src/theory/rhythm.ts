/**
 * Rhythmus als reine Daten: Notenwerte, Bausteine (eine Zählzeit oder Gruppe), Taktarten
 * und der hörbare Verlauf (Einsätze und Dauern) zum Vergleichen von Antworten.
 *
 * Zeiten in Ticks: 840 pro Viertel. 840 ist durch 2, 3, 4, 5, 6, 7, 8 und 12 teilbar,
 * damit sind Triolen, Quintolen und Septolen auf allen Ebenen ganzzahlig.
 */
export const TPQ = 840;

/** Grundwert: 1 = Ganze, 2 = Halbe, 4 = Viertel, 8 = Achtel, 16 = Sechzehntel. */
export type NoteValue = 1 | 2 | 4 | 8 | 16;

/** N-tole: `num` Noten im Raum von `space` Noten desselben Werts (Triole 3:2). */
export interface Tuplet {
  num: number;
  space: number;
}

export interface RhythmNote {
  value: NoteValue;
  dots: 0 | 1;
  rest: boolean;
  /** Bindebogen zur nächsten Note. */
  tie: boolean;
  tuplet: Tuplet | null;
  /** Kennung der N-tolen-Gruppe innerhalb eines Bausteins (für die Klammer). */
  group: number | null;
}

const VALUE_CODES: Record<string, NoteValue> = { w: 1, h: 2, q: 4, '8': 8, '16': 16 };

/** Dauer einer Note in Ticks. */
export function noteTicks(note: Pick<RhythmNote, 'value' | 'dots' | 'tuplet'>): number {
  let ticks = (TPQ * 4) / note.value;
  if (note.dots === 1) ticks *= 1.5;
  if (note.tuplet) ticks = (ticks * note.tuplet.space) / note.tuplet.num;
  return ticks;
}

/**
 * Liest eine Kurzschreibweise: `q` Viertel, `8.` punktierte Achtel, `qr` Viertelpause,
 * `8~` Achtel mit Bindebogen zur nächsten Note, `{3:2 8 8 8}` Achteltriole.
 */
export function parseRhythm(spec: string): RhythmNote[] {
  const notes: RhythmNote[] = [];
  const tokens = spec.replace(/\{/g, ' { ').replace(/\}/g, ' } ').trim().split(/\s+/);
  let tuplet: Tuplet | null = null;
  let group = -1;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i] ?? '';
    if (token === '') continue;
    if (token === '{') {
      const ratio = /^(\d+):(\d+)$/.exec(tokens[i + 1] ?? '');
      if (!ratio) throw new Error(`N-tole ohne Verhältnis in „${spec}“`);
      tuplet = { num: Number(ratio[1]), space: Number(ratio[2]) };
      group += 1;
      i += 1;
      continue;
    }
    if (token === '}') {
      if (!tuplet) throw new Error(`Schließende Klammer ohne N-tole in „${spec}“`);
      tuplet = null;
      continue;
    }
    const match = /^(w|h|q|8|16)(\.?)(r?)(~?)$/.exec(token);
    if (!match) throw new Error(`Unbekannter Notenwert „${token}“ in „${spec}“`);
    const value = VALUE_CODES[match[1] ?? ''];
    if (value === undefined) throw new Error(`Unbekannter Notenwert „${token}“`);
    notes.push({
      value,
      dots: match[2] === '.' ? 1 : 0,
      rest: match[3] === 'r',
      tie: match[4] === '~',
      tuplet,
      group: tuplet ? group : null,
    });
  }
  if (tuplet) throw new Error(`N-tole nicht geschlossen in „${spec}“`);
  return notes;
}

export function rhythmTicks(notes: readonly RhythmNote[]): number {
  return notes.reduce((sum, n) => sum + noteTicks(n), 0);
}

// ── Taktarten ────────────────────────────────────────────────────────────────

/** Art eines Zählzeit-Platzes: Viertel (zwei Achtel) oder punktierte Viertel (drei Achtel). */
export type SlotKind = 'simple' | 'compound';

export const SLOT_TICKS: Record<SlotKind, number> = { simple: TPQ, compound: (TPQ * 3) / 2 };

export interface MeterDef {
  /** z. B. `4/4`, `6/8`, `7/8:223`. */
  id: string;
  num: number;
  den: 4 | 8;
  /** Gruppierung in Nenner-Einheiten, z. B. [2, 2, 3] bei 7/8. */
  groups: readonly number[];
}

/** Alle Taktarten der Rhythmus-Übungen. Bei x/8 bilden 2 oder 3 Achtel eine Gruppe. */
export const RHYTHM_METERS: readonly MeterDef[] = [
  { id: '2/4', num: 2, den: 4, groups: [1, 1] },
  { id: '3/4', num: 3, den: 4, groups: [1, 1, 1] },
  { id: '4/4', num: 4, den: 4, groups: [1, 1, 1, 1] },
  { id: '5/4', num: 5, den: 4, groups: [3, 2] },
  { id: '6/8', num: 6, den: 8, groups: [3, 3] },
  { id: '9/8', num: 9, den: 8, groups: [3, 3, 3] },
  { id: '12/8', num: 12, den: 8, groups: [3, 3, 3, 3] },
  { id: '5/8', num: 5, den: 8, groups: [3, 2] },
  { id: '5/8:23', num: 5, den: 8, groups: [2, 3] },
  { id: '7/8', num: 7, den: 8, groups: [2, 2, 3] },
  { id: '7/8:322', num: 7, den: 8, groups: [3, 2, 2] },
  { id: '7/8:232', num: 7, den: 8, groups: [2, 3, 2] },
  { id: '9/8:2223', num: 9, den: 8, groups: [2, 2, 2, 3] },
  { id: '11/8', num: 11, den: 8, groups: [2, 2, 3, 2, 2] },
  { id: '11/8:3332', num: 11, den: 8, groups: [3, 3, 3, 2] },
];

const METER_BY_ID = new Map(RHYTHM_METERS.map((m) => [m.id, m]));

export function meterDef(id: string): MeterDef {
  const meter = METER_BY_ID.get(id);
  if (!meter) throw new Error(`Unbekannte Taktart: ${id}`);
  return meter;
}

export function isMeterId(id: string): boolean {
  return METER_BY_ID.has(id);
}

/** Taktangabe ohne Gruppierung, z. B. `7/8` für `7/8:322`. */
export function timeSignature(meter: MeterDef): string {
  return `${String(meter.num)}/${String(meter.den)}`;
}

/** Plätze für Bausteine: bei x/4 jede Viertel, bei x/8 jede Gruppe (2 oder 3 Achtel). */
export function meterSlots(meter: MeterDef): SlotKind[] {
  if (meter.den === 4) return Array.from({ length: meter.num }, () => 'simple' as const);
  return meter.groups.map((g) => (g === 3 ? 'compound' : 'simple'));
}

export function barTicks(meter: MeterDef): number {
  return (meter.num * TPQ * 4) / meter.den;
}

/** Zusammengesetzte Taktart (6/8, 9/8, 12/8): nur Dreiergruppen. */
export function isCompound(meter: MeterDef): boolean {
  return meter.den === 8 && meter.groups.every((g) => g === 3);
}

/**
 * Zählzeiten in Ticks ab Taktanfang, wie man sie mitklopft: bei x/4 jede Viertel,
 * bei x/8 jeder Gruppenanfang. `accent` markiert die Eins, `group` weitere Gruppenanfänge.
 */
export function meterPulses(meter: MeterDef): { at: number; kind: 'accent' | 'group' | 'beat' }[] {
  const pulses: { at: number; kind: 'accent' | 'group' | 'beat' }[] = [];
  if (meter.den === 4) {
    const starts = new Set<number>();
    let pos = 0;
    for (const g of meter.groups) {
      starts.add(pos);
      pos += g;
    }
    for (let b = 0; b < meter.num; b++) {
      pulses.push({
        at: b * TPQ,
        kind:
          b === 0 ? 'accent' : starts.has(b) && meter.groups.length < meter.num ? 'group' : 'beat',
      });
    }
    return pulses;
  }
  let at = 0;
  meter.groups.forEach((g, i) => {
    pulses.push({ at, kind: i === 0 ? 'accent' : 'group' });
    at += (g * TPQ) / 2;
  });
  return pulses;
}

// ── Bausteine ────────────────────────────────────────────────────────────────

export interface CellDef {
  id: string;
  spec: string;
  /** Platzart, die der Baustein füllt. */
  slot: SlotKind;
  /** Anzahl Plätze (z. B. 2 bei einer Halben im 4/4-Takt). */
  span: number;
}

/**
 * Alle Bausteine. Kennungen sind kurz und stabil, weil sie in Antworten gespeichert werden.
 * `t…` = Triole, `~` = Bindebogen in den nächsten Baustein.
 */
export const CELLS: readonly CellDef[] = [
  // Ein Viertel-Platz
  { id: 'q', spec: 'q', slot: 'simple', span: 1 },
  { id: 'qr', spec: 'qr', slot: 'simple', span: 1 },
  { id: '88', spec: '8 8', slot: 'simple', span: 1 },
  { id: '8r8', spec: '8r 8', slot: 'simple', span: 1 },
  { id: '88r', spec: '8 8r', slot: 'simple', span: 1 },
  { id: '16x4', spec: '16 16 16 16', slot: 'simple', span: 1 },
  { id: '81616', spec: '8 16 16', slot: 'simple', span: 1 },
  { id: '16168', spec: '16 16 8', slot: 'simple', span: 1 },
  { id: '16816', spec: '16 8 16', slot: 'simple', span: 1 },
  { id: '8.16', spec: '8. 16', slot: 'simple', span: 1 },
  { id: '168.', spec: '16 8.', slot: 'simple', span: 1 },
  { id: '16r161616', spec: '16r 16 16 16', slot: 'simple', span: 1 },
  { id: 't888', spec: '{3:2 8 8 8}', slot: 'simple', span: 1 },
  { id: 't8r88', spec: '{3:2 8r 8 8}', slot: 'simple', span: 1 },
  { id: 'tq8', spec: '{3:2 q 8}', slot: 'simple', span: 1 },
  { id: 't16x6', spec: '{6:4 16 16 16 16 16 16}', slot: 'simple', span: 1 },
  { id: '8t16', spec: '8 {3:2 16 16 16}', slot: 'simple', span: 1 },
  { id: 'q5', spec: '{5:4 16 16 16 16 16}', slot: 'simple', span: 1 },
  { id: 'q7', spec: '{7:4 16 16 16 16 16 16 16}', slot: 'simple', span: 1 },
  { id: 'q~', spec: 'q~', slot: 'simple', span: 1 },
  { id: '88~', spec: '8 8~', slot: 'simple', span: 1 },
  // Mehrere Viertel-Plätze
  { id: 'h', spec: 'h', slot: 'simple', span: 2 },
  { id: 'hr', spec: 'hr', slot: 'simple', span: 2 },
  { id: 'h.', spec: 'h.', slot: 'simple', span: 3 },
  { id: 'w', spec: 'w', slot: 'simple', span: 4 },
  { id: 'q.8', spec: 'q. 8', slot: 'simple', span: 2 },
  { id: '8q8', spec: '8 q 8', slot: 'simple', span: 2 },
  { id: 'tqqq', spec: '{3:2 q q q}', slot: 'simple', span: 2 },
  // Ein Platz aus drei Achteln (6/8, 9/8, 12/8, Dreiergruppen in ungeraden Takten)
  { id: 'c.q.', spec: 'q.', slot: 'compound', span: 1 },
  { id: 'c.q.r', spec: 'q.r', slot: 'compound', span: 1 },
  { id: 'c.q8', spec: 'q 8', slot: 'compound', span: 1 },
  { id: 'c.8q', spec: '8 q', slot: 'compound', span: 1 },
  { id: 'c.888', spec: '8 8 8', slot: 'compound', span: 1 },
  { id: 'c.8r88', spec: '8r 8 8', slot: 'compound', span: 1 },
  { id: 'c.qr8', spec: 'qr 8', slot: 'compound', span: 1 },
  { id: 'c.8.168', spec: '8. 16 8', slot: 'compound', span: 1 },
  { id: 'c.881616', spec: '8 8 16 16', slot: 'compound', span: 1 },
  { id: 'c.16x6', spec: '16 16 16 16 16 16', slot: 'compound', span: 1 },
  { id: 'c.q.~', spec: 'q.~', slot: 'compound', span: 1 },
  { id: 'c.h.', spec: 'h.', slot: 'compound', span: 2 },
];

const CELL_BY_ID = new Map(CELLS.map((c) => [c.id, c]));
const CELL_NOTES = new Map(CELLS.map((c) => [c.id, parseRhythm(c.spec)]));

export function cellDef(id: string): CellDef {
  const cell = CELL_BY_ID.get(id);
  if (!cell) throw new Error(`Unbekannter Baustein: ${id}`);
  return cell;
}

export function isCellId(id: string): boolean {
  return CELL_BY_ID.has(id);
}

export function cellNotes(id: string): RhythmNote[] {
  const notes = CELL_NOTES.get(id);
  if (!notes) throw new Error(`Unbekannter Baustein: ${id}`);
  return notes;
}

/** Länge eines Bausteins in Ticks. */
export function cellTicks(id: string): number {
  const cell = cellDef(id);
  return SLOT_TICKS[cell.slot] * cell.span;
}

/** Beginnt der Baustein mit einer Pause? */
export function cellStartsWithRest(id: string): boolean {
  return cellNotes(id)[0]?.rest ?? false;
}

/** Endet der Baustein mit einem Bindebogen in den nächsten? */
export function cellTiesOver(id: string): boolean {
  const notes = cellNotes(id);
  return notes[notes.length - 1]?.tie ?? false;
}

/** Ist der Baustein eine reine Pause? */
export function cellIsRest(id: string): boolean {
  return cellNotes(id).every((n) => n.rest);
}

// ── Takte und hörbarer Verlauf ───────────────────────────────────────────────

/** Ein Rhythmus: Taktart und Bausteine je Takt. */
export interface Rhythm {
  meter: string;
  bars: string[][];
}

/** Platz-Belegung eines Takts prüfen: Bausteine passen genau auf die Plätze. */
export function barFits(meter: MeterDef, cells: readonly string[]): boolean {
  const slots = meterSlots(meter);
  let index = 0;
  for (const id of cells) {
    if (!isCellId(id)) return false;
    const cell = cellDef(id);
    for (let k = 0; k < cell.span; k++) {
      if (slots[index + k] !== cell.slot) return false;
    }
    index += cell.span;
  }
  return index === slots.length;
}

/** Alle Noten eines Rhythmus mit Startzeit in Ticks (ab Anfang). */
export function rhythmNotes(rhythm: Rhythm): { at: number; note: RhythmNote; bar: number }[] {
  const meter = meterDef(rhythm.meter);
  const bar = barTicks(meter);
  const result: { at: number; note: RhythmNote; bar: number }[] = [];
  rhythm.bars.forEach((cells, b) => {
    let at = b * bar;
    for (const id of cells) {
      for (const note of cellNotes(id)) {
        result.push({ at, note, bar: b });
        at += noteTicks(note);
      }
    }
  });
  return result;
}

export interface SoundEvent {
  /** Einsatz in Ticks ab Anfang. */
  at: number;
  /** Klingende Dauer in Ticks (Bindebögen zusammengefasst). */
  dur: number;
}

/**
 * Was man hört: Einsätze und Dauern, Bindebögen zusammengefasst, Pausen weggelassen.
 * Zwei Schreibweisen, die gleich klingen (Halbe = Viertel + gebundene Viertel), ergeben dasselbe.
 */
export function soundEvents(rhythm: Rhythm): SoundEvent[] {
  const events: SoundEvent[] = [];
  let tiedFrom: SoundEvent | null = null;
  for (const { at, note } of rhythmNotes(rhythm)) {
    const dur = noteTicks(note);
    if (note.rest) {
      tiedFrom = null;
      continue;
    }
    if (tiedFrom) tiedFrom.dur += dur;
    else events.push({ at, dur });
    const last = events[events.length - 1] ?? null;
    tiedFrom = note.tie ? last : null;
  }
  return events;
}

/** Gesamtlänge in Ticks. */
export function rhythmLength(rhythm: Rhythm): number {
  return barTicks(meterDef(rhythm.meter)) * rhythm.bars.length;
}

/** Klingen zwei Rhythmen gleich? */
export function sameSound(a: Rhythm, b: Rhythm): boolean {
  if (rhythmLength(a) !== rhythmLength(b)) return false;
  const x = soundEvents(a);
  const y = soundEvents(b);
  return (
    x.length === y.length &&
    x.every((e, i) => {
      const other = y[i];
      return other?.at === e.at && other.dur === e.dur;
    })
  );
}

/** Platzgrenzen aller Takte in Ticks. */
function slotBounds(meterId: string, bars: number): [number, number][] {
  const slots = meterSlots(meterDef(meterId));
  const bounds: [number, number][] = [];
  let at = 0;
  for (let b = 0; b < bars; b++) {
    for (const slot of slots) {
      bounds.push([at, at + SLOT_TICKS[slot]]);
      at += SLOT_TICKS[slot];
    }
  }
  return bounds;
}

/**
 * Stimmt der Klang je Zählzeiten-Platz überein? Ein Platz stimmt, wenn Einsätze
 * und klingende Anteile darin gleich sind (neuer Einsatz ≠ Weiterklingen).
 */
export function slotMatches(target: Rhythm, given: Rhythm): boolean[] {
  const bounds = slotBounds(target.meter, target.bars.length);
  const x = soundEvents(target);
  const y = given.meter === target.meter ? soundEvents(given) : [];
  const clip = (events: SoundEvent[], [from, to]: [number, number]) =>
    events
      .filter((e) => e.at < to && e.at + e.dur > from)
      .map(
        (e) =>
          // „o“ = Einsatz in diesem Platz, „c“ = klingt aus dem vorigen herüber.
          `${e.at >= from ? 'o' : 'c'}${String(Math.max(e.at, from))}-${String(Math.min(e.at + e.dur, to))}`,
      )
      .join(',');
  return bounds.map((range) => given.meter === target.meter && clip(x, range) === clip(y, range));
}

/** Anteil der Zählzeiten-Plätze, die gleich klingen (für die Teilbewertung). */
export function slotAgreement(target: Rhythm, given: Rhythm): number {
  const matches = slotMatches(target, given);
  return matches.length === 0 ? 0 : matches.filter(Boolean).length / matches.length;
}

/** Richtig/falsch je Baustein von `given` (alle seine Plätze stimmen). */
export function cellMarks(target: Rhythm, given: Rhythm): ('right' | 'wrong')[][] {
  const matches = slotMatches(target, given);
  const perBar = meterSlots(meterDef(given.meter)).length;
  return given.bars.map((cells, b) => {
    let slot = b * perBar;
    return cells.map((id) => {
      const span = isCellId(id) ? cellDef(id).span : 1;
      const ok = matches.slice(slot, slot + span).every(Boolean);
      slot += span;
      return ok ? 'right' : 'wrong';
    });
  });
}

/**
 * Bausteine der Reihe nach auf Takte verteilen. null, wenn sie nicht genau passen
 * (falscher Platz, über den Taktstrich, zu viele oder zu wenige).
 */
export function splitBars(meterId: string, cells: readonly string[], bars: number): Rhythm | null {
  const meter = meterDef(meterId);
  const slots = meterSlots(meter);
  const result: string[][] = [];
  let bar: string[] = [];
  let index = 0;
  for (const id of cells) {
    if (!isCellId(id)) return null;
    const cell = cellDef(id);
    for (let k = 0; k < cell.span; k++) if (slots[index + k] !== cell.slot) return null;
    bar.push(id);
    index += cell.span;
    if (index === slots.length) {
      result.push(bar);
      bar = [];
      index = 0;
    }
  }
  if (bar.length > 0 || result.length !== bars) return null;
  return { meter: meterId, bars: result };
}

/** Wo steht die Eingabe gerade? Takt und Platz des nächsten Bausteins (null = fertig/ungültig). */
export function nextSlot(
  meterId: string,
  cells: readonly string[],
  bars: number,
): { bar: number; index: number } | null {
  const slots = meterSlots(meterDef(meterId));
  let bar = 0;
  let index = 0;
  for (const id of cells) {
    if (!isCellId(id)) return null;
    index += cellDef(id).span;
    if (index > slots.length) return null;
    if (index === slots.length) {
      bar += 1;
      index = 0;
    }
  }
  return bar >= bars ? null : { bar, index };
}
