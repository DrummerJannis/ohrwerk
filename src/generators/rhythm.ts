import {
  cellDef,
  cellIsRest,
  cellStartsWithRest,
  cellTiesOver,
  meterDef,
  meterSlots,
  type MeterDef,
  type Rhythm,
} from '@/theory/rhythm';
import type { Rng } from './rng';

/** Bausteine, aus denen ein Rhythmus gebaut wird. */
export interface RhythmVocab {
  /** Erlaubte Bausteine mit Gewicht. */
  cells: readonly { id: string; weight: number }[];
  /** Mindestens einer davon kommt vor (das Neue einer Einheit). */
  focus?: readonly string[];
  /** Höchstens so viele reine Pausen-Bausteine pro Takt (Standard 1). */
  maxRestsPerBar?: number;
}

export interface RhythmOptions {
  meter: string;
  bars: number;
  vocab: RhythmVocab;
}

/** Bausteine mit lang klingendem Schluss: gut als letzter Baustein. */
const CLOSING = new Set(['q', 'h', 'h.', 'w', 'c.q.', 'c.h.', 'q.8']);

/**
 * Darf ein Baustein über mehrere Plätze an Stelle `index` beginnen?
 * Gerade Platzzahl (4/4, 2/4, 6/8, 12/8): nur auf Taktmitte oder Anfang, damit die Mitte sichtbar bleibt.
 * Bei 5/4 (3+2) nie über die Gruppengrenze.
 */
export function spanAllowed(meter: MeterDef, index: number, span: number): boolean {
  if (span === 1) return true;
  const slots = meterSlots(meter);
  if (index + span > slots.length) return false;
  // Punktierte Halbe im 4/4 nur auf der Eins, Halbe nur auf 1 oder 3.
  if (slots.length % 2 === 0 && span !== slots.length && index % span !== 0) return false;
  if (meter.den === 4 && meter.groups.length < meter.num) {
    let start = 0;
    for (const g of meter.groups) {
      const end = start + g;
      if (index < end && index + span > end && index >= start) return false;
      start = end;
    }
  }
  return true;
}

/** Kann `next` direkt auf `prev` folgen (Bindebögen, Pausen hintereinander)? */
export function cellCanFollow(prev: string | null, next: string): boolean {
  if (prev === null) return !cellIsRest(next);
  if (cellTiesOver(prev) && cellStartsWithRest(next)) return false;
  if (cellIsRest(prev) && cellIsRest(next)) return false;
  return true;
}

function fillBar(
  rng: Rng,
  meter: MeterDef,
  vocab: RhythmVocab,
  prev: string | null,
  last: boolean,
): string[] | null {
  const slots = meterSlots(meter);
  const maxRests = vocab.maxRestsPerBar ?? 1;
  const cells: string[] = [];
  let index = 0;
  let rests = 0;
  let before = prev;
  while (index < slots.length) {
    const candidates = vocab.cells.filter(({ id }) => {
      const cell = cellDef(id);
      if (cell.slot !== slots[index]) return false;
      for (let k = 1; k < cell.span; k++) if (slots[index + k] !== cell.slot) return false;
      if (!spanAllowed(meter, index, cell.span)) return false;
      if (!cellCanFollow(before, id)) return false;
      if (cellIsRest(id) && rests >= maxRests) return false;
      const end = index + cell.span === slots.length;
      // Am Ende des Rhythmus: kein Bindebogen ins Leere, keine Schlusspause.
      if (last && end && (cellTiesOver(id) || cellIsRest(id))) return false;
      return true;
    });
    if (candidates.length === 0) return null;
    const closingPosition = last && index + 1 >= slots.length - 1;
    const choice = rng.weighted(
      candidates.map((c) => c.id),
      candidates.map((c) => {
        const span = cellDef(c.id).span;
        const ends = index + span === slots.length;
        return c.weight * (closingPosition && ends && CLOSING.has(c.id) ? 4 : 1);
      }),
    );
    cells.push(choice);
    if (cellIsRest(choice)) rests += 1;
    index += cellDef(choice).span;
    before = choice;
  }
  return cells;
}

/** Formen für mehrtaktige Rhythmen: gleiche Buchstaben = gleicher Takt, ' = Variante. */
const FORMS: Record<number, readonly string[]> = {
  2: ['AB', 'AB', "AA'"],
  3: ['ABC', 'ABA', "AA'B"],
  4: ['ABCD', 'ABAC', "AA'BC", "ABA'C"],
};

function hasFocus(rhythm: Rhythm, focus: readonly string[] | undefined): boolean {
  if (!focus || focus.length === 0) return true;
  return rhythm.bars.some((bar) => bar.some((id) => focus.includes(id)));
}

function valid(rhythm: Rhythm, vocab: RhythmVocab): boolean {
  let prev: string | null = null;
  const flat = rhythm.bars.flat();
  for (const id of flat) {
    if (!cellCanFollow(prev, id)) return false;
    prev = id;
  }
  const lastCell = flat[flat.length - 1];
  if (lastCell === undefined || cellTiesOver(lastCell) || cellIsRest(lastCell)) return false;
  return hasFocus(rhythm, vocab.focus);
}

/**
 * Zufälliger Rhythmus: Takte werden exakt mit Bausteinen gefüllt, Motive wiederholt,
 * das Neue (`focus`) kommt mindestens einmal vor. Deterministisch für einen Seed.
 */
export function generateRhythm(rng: Rng, options: RhythmOptions): Rhythm {
  const meter = meterDef(options.meter);
  const bars = Math.max(1, Math.round(options.bars));
  const forms = FORMS[bars] ?? [
    Array.from({ length: bars }, (_, i) => String.fromCharCode(65 + i)).join(''),
  ];

  for (let attempt = 0; attempt < 200; attempt++) {
    const form: string[] = rng.pick(forms).match(/[A-Z]'?/g) ?? [];
    const made = new Map<string, string[]>();
    const result: string[][] = [];
    let ok = true;
    for (let b = 0; b < bars; b++) {
      const letter = form[b] ?? 'X';
      const prev = result[b - 1]?.[(result[b - 1]?.length ?? 1) - 1] ?? null;
      const last = b === bars - 1;
      const base = made.get(letter.replace("'", ''));
      let bar: string[] | null = null;
      if (base && !letter.endsWith("'") && cellCanFollow(prev, base[0] ?? '')) bar = [...base];
      else if (base && letter.endsWith("'")) {
        // Variante: gleicher Anfang, neues Ende ab der Taktmitte.
        for (let k = 0; k < 20 && bar === null; k++) {
          const fresh = fillBar(rng, meter, options.vocab, prev, last);
          if (!fresh) continue;
          const keep = keepPrefix(meter, base);
          const variant = [...base.slice(0, keep), ...tailFrom(fresh, base, keep)];
          if (variant.join() !== base.join() && barFitsSlots(meter, variant)) bar = variant;
        }
      }
      for (let k = 0; k < 30 && bar === null; k++)
        bar = fillBar(rng, meter, options.vocab, prev, last);
      if (!bar) {
        ok = false;
        break;
      }
      if (!made.has(letter.replace("'", ''))) made.set(letter.replace("'", ''), bar);
      result.push(bar);
    }
    if (!ok) continue;
    const rhythm: Rhythm = { meter: meter.id, bars: result };
    if (valid(rhythm, options.vocab)) return rhythm;
  }
  throw new Error(`Kein Rhythmus für ${meter.id} mit diesen Bausteinen`);
}

/** Wie viele Bausteine vom Anfang bleiben bei einer Variante (bis zur Taktmitte). */
function keepPrefix(meter: MeterDef, bar: readonly string[]): number {
  const half = Math.floor(meterSlots(meter).length / 2);
  let slots = 0;
  let count = 0;
  for (const id of bar) {
    if (slots + cellDef(id).span > half) break;
    slots += cellDef(id).span;
    count += 1;
  }
  return Math.max(1, count);
}

/** Bausteine aus `fresh`, die ab demselben Platz beginnen wie `base[keep]`. */
function tailFrom(fresh: readonly string[], base: readonly string[], keep: number): string[] {
  const start = base.slice(0, keep).reduce((sum, id) => sum + cellDef(id).span, 0);
  let slots = 0;
  const tail: string[] = [];
  for (const id of fresh) {
    if (slots >= start) tail.push(id);
    slots += cellDef(id).span;
  }
  return tail;
}

function barFitsSlots(meter: MeterDef, bar: readonly string[]): boolean {
  const slots = meterSlots(meter);
  let index = 0;
  for (const id of bar) {
    const cell = cellDef(id);
    for (let k = 0; k < cell.span; k++) if (slots[index + k] !== cell.slot) return false;
    index += cell.span;
  }
  return index === slots.length;
}
