import { keyScale, type KeyRef } from '@/theory/keys';
import type { Melody, MelodyEvent } from '@/theory/melody';
import { LETTERS, midiOf, parsePitchClass, type Letter, type NoteName } from '@/theory/pitch';
import { barTicks, meterDef, noteTicks, parseRhythm, TPQ, type NoteValue } from '@/theory/rhythm';
import type { Rng } from './rng';

/**
 * Melodie-Generator für Diktate (PLAN 6, „Melodie“): erst Rhythmus und Harmonie-Gerüst, dann
 * Töne Note für Note nach Regeln (Akkordtöne auf betonten Zeiten, Sprünge gegenläufig auflösen,
 * Leitton zur Tonika, kein Tritonus-Sprung, begrenzter Umfang). Mehrere Kandidaten werden mit
 * einer Qualitätsfunktion bewertet, der beste gewinnt.
 *
 * Töne werden als diatonische Stufen relativ zum Grundton gerechnet (0 = Grundton, 7 = Oktave,
 * −1 = Leitton darunter) und erst am Ende in der jeweiligen Tonart gespellt.
 */

export type MelodyRange = 'three' | 'penta' | 'octave' | 'wide';
export type MelodyRhythm = 'fixed' | 'basic' | 'dotted';
export type MelodyForm = 'free' | 'period' | 'sentence';
export type HarmonyFn = 'T' | 'S' | 'D' | 'Tp';

export const MELODY_METERS = ['2/4', '3/4', '4/4', '6/8'] as const;
export type MelodyMeter = (typeof MELODY_METERS)[number];

export interface MelodyOptions {
  key: KeyRef;
  meter: MelodyMeter;
  bars: number;
  rhythm: MelodyRhythm;
  range: MelodyRange;
  /** Größter Sprung in Stammtonschritten: 1 = Sekunde, 2 = Terz … 7 = Oktave. */
  maxLeap: number;
  /** Gewünschter Anteil an Sekundschritten (0,55 bis 0,9). */
  stepShare: number;
  /** Dreiklangssprünge bevorzugen (1-3-5). */
  arpeggio?: boolean;
  /** Chromatische untere Wechselnoten (mindestens eine). */
  chromatic?: boolean;
  /** Zweite Hälfte in der Oberquinte, Schluss auf deren Grundton (nur Dur). */
  modulate?: boolean;
  /** Auftakt von einer Zählzeit (nur 3/4 und 4/4). */
  pickup?: boolean;
  register?: 'treble' | 'bass';
  /** Achttaktige Form: Periode (Vorder- und Nachsatz) oder Satz. */
  form?: MelodyForm;
  /** Halbschluss: endet auf einem Ton der Dominante (Vordersatz). */
  half?: boolean;
  /** Basslinie: Grundtöne auf betonten Zeiten bevorzugen. */
  bassLine?: boolean;
  /**
   * Eigene Funktionsfolge, eine je Takt (ohne Auftakt), etwa `['T', 'Tp', 'S', 'D']`. Ersetzt den
   * Standardplan, wenn sie so viele Takte hat wie die Melodie (nicht beim Modulieren).
   */
  plan?: readonly HarmonyFn[];
  /**
   * Im letzten Takt steht vor dem Schlusston mindestens ein Ton (im 3/4 Viertel und Halbe statt
   * einer punktierten Halben). So klingt die Dominante des Plans noch, bevor der Schluss kommt.
   */
  cadenceBar?: boolean;
}

export interface HarmonySpan {
  at: number;
  ticks: number;
  fn: HarmonyFn;
  /** Abschnitt in der Oberquinte (Modulation). */
  dominant: boolean;
}

export interface GeneratedMelody {
  melody: Melody;
  key: KeyRef;
  /** Grundton in der Lage der Melodie, z. B. `G4`. */
  tonic: NoteName;
  harmony: HarmonySpan[];
  /** Diatonische Stufe je Ereignis (0 = Grundton). */
  steps: number[];
  /** Chromatische Erhöhung je Ereignis (0 oder 1). */
  raised: number[];
}

// ── Rhythmus ─────────────────────────────────────────────────────────────────

interface Figure {
  spec: string;
  /** Länge in Zählzeiten. */
  beats: number;
  weight: number;
}

/** Figuren je Zählzeit: in x/4 eine Viertel, in 6/8 eine punktierte Viertel. */
function figures(meter: MelodyMeter, level: MelodyRhythm): Figure[] {
  if (meter === '6/8') {
    const basic: Figure[] = [
      { spec: 'q 8', beats: 1, weight: 4 },
      { spec: '8 8 8', beats: 1, weight: 3 },
      { spec: 'q.', beats: 1, weight: 2 },
    ];
    return level === 'dotted' ? [...basic, { spec: '8. 16 8', beats: 1, weight: 1.5 }] : basic;
  }
  if (level === 'fixed') return [{ spec: 'q', beats: 1, weight: 1 }];
  const basic: Figure[] = [
    { spec: 'q', beats: 1, weight: 6 },
    { spec: '8 8', beats: 1, weight: 3 },
    { spec: 'h', beats: 2, weight: 1.5 },
  ];
  if (level === 'basic') return basic;
  return [
    ...basic,
    { spec: 'q. 8', beats: 2, weight: 2 },
    { spec: '8. 16', beats: 1, weight: 1.2 },
  ];
}

function beatTicks(meter: MelodyMeter): number {
  return meter === '6/8' ? (TPQ * 3) / 2 : TPQ;
}

interface Slot {
  value: NoteValue;
  dots: 0 | 1;
}

function toSlots(spec: string): Slot[] {
  return parseRhythm(spec).map((n) => ({ value: n.value, dots: n.dots }));
}

/** Füllt `beats` Zählzeiten mit Figuren; zweischlägige Figuren nur auf geraden Zählzeiten. */
function fillBeats(rng: Rng, meter: MelodyMeter, level: MelodyRhythm, beats: number): Slot[] {
  const slots: Slot[] = [];
  let beat = 0;
  const options = figures(meter, level);
  while (beat < beats) {
    const fitting = options.filter(
      (f) => beat + f.beats <= beats && (f.beats === 1 || beat % 2 === 0),
    );
    const figure = rng.weighted(
      fitting,
      fitting.map((f) => f.weight),
    );
    slots.push(...toSlots(figure.spec));
    beat += figure.beats;
  }
  return slots;
}

/** Schlusstakt: langer letzter Ton. `beats` = Länge des Takts in Zählzeiten. */
function finalBar(
  rng: Rng,
  meter: MelodyMeter,
  level: MelodyRhythm,
  beats: number,
  cadence = false,
): Slot[] {
  if (meter === '6/8') {
    return beats >= 2 && !cadence && rng.chance(0.5)
      ? toSlots('h.')
      : [...fillBeats(rng, meter, level, beats - 1), ...toSlots('q.')];
  }
  if (beats === 4) return [...fillBeats(rng, meter, level, 2), ...toSlots('h')];
  if (beats === 3)
    return cadence || (level !== 'fixed' && rng.chance(0.4))
      ? [...fillBeats(rng, meter, level, 1), ...toSlots('h')]
      : toSlots('h.');
  if (beats === 2)
    return cadence ? [...fillBeats(rng, meter, level, 1), ...toSlots('q')] : toSlots('h');
  return toSlots('q');
}

/** Länge eines Notenwerts in Ticks. */
function slotTicks(slot: Slot): number {
  return noteTicks({ value: slot.value, dots: slot.dots, tuplet: null });
}

interface RhythmPlan {
  /** Takte (bei Auftakt ist Takt 0 der Auftakt). */
  bars: Slot[][];
  pickup: number;
}

/**
 * Rhythmus aller Takte. Ab vier Takten wiederholt Takt 3 den Rhythmus von Takt 1 (a–a′),
 * die Periode wiederholt im Nachsatz den Vordersatz bis zur Kadenz, der Satz seinen Kern.
 */
function rhythmPlan(rng: Rng, options: MelodyOptions): RhythmPlan {
  const meter = options.meter;
  const beatsPerBar = meter === '6/8' ? 2 : meterDef(meter).num;
  const pickupBeats = options.pickup && (meter === '3/4' || meter === '4/4') ? 1 : 0;
  const bars: Slot[][] = [];
  const free = () => fillBeats(rng, meter, options.rhythm, beatsPerBar);
  const end = (beats: number) =>
    finalBar(rng, meter, options.rhythm, beats, options.cadenceBar === true);
  for (let b = 0; b < options.bars; b++) {
    const last = b === options.bars - 1;
    if (last) bars.push(end(beatsPerBar - pickupBeats));
    else if (options.form === 'period' && b === 3) bars.push(end(beatsPerBar));
    else bars.push(free());
  }
  const copy = (to: number, from: number) => {
    const source = bars[from];
    if (source && to < options.bars - 1) bars[to] = source.map((s) => ({ ...s }));
  };
  if (options.form === 'period' && options.bars === 8) {
    copy(4, 0);
    copy(5, 1);
    copy(6, 2);
  } else if (options.form === 'sentence' && options.bars === 8) {
    copy(2, 0);
    copy(3, 1);
    copy(5, 4);
  } else if (options.bars >= 4) copy(2, 0);
  if (pickupBeats > 0) {
    const pickup = options.rhythm === 'fixed' ? toSlots('q') : fillBeats(rng, meter, 'basic', 1);
    bars.unshift(pickup);
  }
  return { bars, pickup: pickupBeats * beatTicks(meter) };
}

// ── Harmonie-Gerüst ──────────────────────────────────────────────────────────

const FN_TONES: Record<HarmonyFn, readonly number[]> = {
  T: [0, 2, 4],
  S: [3, 5, 0],
  D: [4, 6, 1],
  Tp: [5, 0, 2],
};

const FN_ROOT: Record<HarmonyFn, number> = { T: 0, S: 3, D: 4, Tp: 5 };

/** Funktion je Takt (ohne Auftakt). Der Schlusston selbst ist Tonika bzw. Dominante. */
function harmonyPlan(rng: Rng, options: MelodyOptions): { fn: HarmonyFn; dominant: boolean }[] {
  const n = options.bars;
  const plain = (fns: HarmonyFn[]) => fns.map((fn) => ({ fn, dominant: false }));
  if (options.modulate && n >= 4) {
    const half = n / 2;
    return Array.from({ length: n }, (_, b) => {
      if (b < half) return { fn: b === 0 ? 'T' : rng.pick<HarmonyFn>(['S', 'T']), dominant: false };
      if (b === n - 1) return { fn: 'D', dominant: true };
      // Im neuen Abschnitt: Subdominante (= alte Tonika), dann Dominante der Oberquinte.
      return { fn: b === n - 2 ? 'D' : 'S', dominant: true };
    });
  }
  if (options.plan?.length === n) return plain([...options.plan]);
  if (n === 1) return plain(['T']);
  if (n === 2) return plain(['T', 'D']);
  if (n === 3) return plain(['T', 'S', 'D']);
  if (n === 4) return plain(options.half ? ['T', 'S', 'T', 'D'] : ['T', 'S', 'D', 'D']);
  if (options.form === 'period') return plain(['T', 'S', 'D', 'D', 'T', 'S', 'D', 'D']);
  if (options.form === 'sentence') return plain(['T', 'D', 'T', 'D', 'S', 'S', 'D', 'D']);
  const fns: HarmonyFn[] = ['T', 'S', 'D', 'T', 'Tp', 'S', 'D', 'D'];
  return plain(fns.slice(0, n - 1).concat(['D']));
}

// ── Tonhöhen ─────────────────────────────────────────────────────────────────

function mod7(n: number): number {
  return ((n % 7) + 7) % 7;
}

/** Tonklasse je Buchstabe in einer Tonart (Moll harmonisch: mit Leitton). */
const PC_BY_LETTER = new Map<string, Map<Letter, string>>();

/** Tonart-Töne je Stammton (zwischengespeichert: hängt nur von der Tonart ab). */
function pcByLetter(key: KeyRef): Map<Letter, string> {
  const id = `${key.tonic}:${key.mode}`;
  let map = PC_BY_LETTER.get(id);
  if (!map) {
    const scale = keyScale(key, key.mode === 'minor' ? 'harmonic' : 'natural');
    map = new Map(scale.map((pc) => [parsePitchClass(pc).letter, pc]));
    PC_BY_LETTER.set(id, map);
  }
  return map;
}

/** Oberquinte einer Dur-Tonart. */
function dominantKey(key: KeyRef): KeyRef {
  const tonic = pcByLetter({ tonic: key.tonic, mode: 'major' });
  const letter = LETTERS[(LETTERS.indexOf(parsePitchClass(key.tonic).letter) + 4) % 7] ?? 'G';
  return { tonic: tonic.get(letter) ?? key.tonic, mode: 'major' };
}

interface Speller {
  /** Gespellter Ton zur Stufe (relativ zum Grundton), optional chromatisch erhöht. */
  spell(step: number, dominant: boolean, raise?: number): NoteName;
  midi(step: number, dominant: boolean, raise?: number): number;
}

function raiseName(name: NoteName): NoteName {
  const match = /^([A-G])(bb|b|##|#)?(-?\d+)$/.exec(name);
  if (!match) return name;
  const [, letter = 'C', acc = '', oct = '4'] = match;
  const next = acc === 'b' ? '' : acc === 'bb' ? 'b' : acc === '' ? '#' : '##';
  return `${letter}${next}${oct}`;
}

function createSpeller(key: KeyRef, tonic: NoteName): Speller {
  const home = pcByLetter(key);
  const away = key.mode === 'major' ? pcByLetter(dominantKey(key)) : home;
  const parsed = /^([A-G])/.exec(tonic);
  const tonicLetter = LETTERS.indexOf((parsed?.[1] ?? 'C') as Letter);
  const octave = Number(/(-?\d+)$/.exec(tonic)?.[1] ?? '4');
  const base = octave * 7 + tonicLetter;
  const spell = (step: number, dominant: boolean, raise = 0): NoteName => {
    const abs = base + step;
    const letter = LETTERS[mod7(abs)] ?? 'C';
    const pc = (dominant ? away : home).get(letter) ?? letter;
    const name = `${pc}${String(Math.floor(abs / 7))}`;
    return raise > 0 ? raiseName(name) : name;
  };
  // Die Tonhöhe wird beim Suchen sehr oft gebraucht: einmal je Stufe ausrechnen.
  const cache = new Map<string, number>();
  const midi = (step: number, dominant: boolean, raise = 0): number => {
    const key = `${String(step)}:${dominant ? 1 : 0}:${String(raise)}`;
    let value = cache.get(key);
    if (value === undefined) {
      value = midiOf(spell(step, dominant, raise));
      cache.set(key, value);
    }
    return value;
  };
  return { spell, midi };
}

/** Mögliche Umfänge in Stufen relativ zum Grundton (authentisch oder plagal). */
const RANGE_WINDOWS: Record<MelodyRange, readonly [number, number][]> = {
  three: [[0, 2]],
  penta: [[0, 4]],
  octave: [
    [0, 7],
    [-3, 4],
  ],
  wide: [
    [-3, 7],
    [-1, 8],
    [0, 9],
    [-2, 7],
    [-4, 5],
  ],
};

/** Eine mögliche Lage: Grundton, Umfang in Stufen und dieselben Grenzen als MIDI. */
interface RangePlacement {
  tonic: NoteName;
  lo: number;
  hi: number;
  low: number;
  high: number;
  distance: number;
}

/**
 * Alle Lagen, in denen die Melodie bequem im System liegt (Violinschlüssel: h bis a²,
 * Bassschlüssel: E bis d¹), in fester Reihenfolge; `distance` ist der Abstand zur Mitte.
 */
function rangePlacements(
  key: KeyRef,
  range: MelodyRange,
  register: 'treble' | 'bass',
): RangePlacement[] {
  const [min, max, center] = register === 'bass' ? [40, 62, 50] : [59, 81, 69];
  const pc = parsePitchClass(key.tonic).pc;
  const options: RangePlacement[] = [];
  for (const [lo, hi] of RANGE_WINDOWS[range]) {
    for (let octave = 1; octave <= 6; octave++) {
      const tonic = `${pc}${String(octave)}`;
      const speller = createSpeller(key, tonic);
      const low = speller.midi(lo, false);
      const high = speller.midi(hi, false);
      if (low < min || high > max) continue;
      options.push({ tonic, lo, hi, low, high, distance: Math.abs((low + high) / 2 - center) });
    }
  }
  return options;
}

/** Notlage, wenn keine Lage ins System passt: die erste Spanne um c¹ (Bass: c). */
function fallbackPlacement(
  key: KeyRef,
  range: MelodyRange,
  register: 'treble' | 'bass',
): RangePlacement {
  const pc = parsePitchClass(key.tonic).pc;
  const [lo, hi] = RANGE_WINDOWS[range][0] ?? [0, 4];
  const tonic = `${pc}${register === 'bass' ? '3' : '4'}`;
  const speller = createSpeller(key, tonic);
  return {
    tonic,
    lo,
    hi,
    low: speller.midi(lo, false),
    high: speller.midi(hi, false),
    distance: 0,
  };
}

/** Umfang und Grundton der Melodie: eine der Lagen, die nahe der Mitte bevorzugt. */
function placeRange(
  rng: Rng,
  key: KeyRef,
  range: MelodyRange,
  register: 'treble' | 'bass',
): { tonic: NoteName; lo: number; hi: number } {
  const options = rangePlacements(key, range, register);
  if (options.length === 0) {
    const { tonic, lo, hi } = fallbackPlacement(key, range, register);
    return { tonic, lo, hi };
  }
  const pick = rng.weighted(
    options,
    options.map((o) => 1 / (1 + o.distance / 3)),
  );
  return { tonic: pick.tonic, lo: pick.lo, hi: pick.hi };
}

/**
 * Alle Spannen (MIDI, ohne Erhöhungen), in die `generateMelody` eine Melodie mit diesem Umfang
 * legen kann. Die Klaviatur beim Melodiediktat leitet ihren Ausschnitt daraus ab (D-162): So
 * hängt er nur von Tonart, Umfang und Schlüssel ab, nie von der Melodie selbst.
 */
export function melodySpans(
  key: KeyRef,
  range: MelodyRange,
  register: 'treble' | 'bass' = 'treble',
): { low: number; high: number }[] {
  const options = rangePlacements(key, range, register);
  const all = options.length > 0 ? options : [fallbackPlacement(key, range, register)];
  return all.map(({ low, high }) => ({ low, high }));
}

interface NoteSlot {
  at: number;
  ticks: number;
  strong: boolean;
  /** Takt (ohne Auftakt gezählt; Auftakt = −1). */
  bar: number;
  value: NoteValue;
  dots: 0 | 1;
}

function noteSlots(plan: RhythmPlan, meter: MelodyMeter): NoteSlot[] {
  const bar = barTicks(meterDef(meter));
  const strongAt = meter === '4/4' ? [0, 2 * TPQ] : meter === '6/8' ? [0, (TPQ * 3) / 2] : [0];
  const slots: NoteSlot[] = [];
  let at = 0;
  plan.bars.forEach((slotsOfBar, index) => {
    const barIndex = plan.pickup > 0 ? index - 1 : index;
    let pos = barIndex < 0 ? bar - plan.pickup : 0;
    for (const slot of slotsOfBar) {
      const ticks = slotTicks(slot);
      slots.push({
        at,
        ticks,
        strong: strongAt.includes(pos),
        bar: barIndex,
        value: slot.value,
        dots: slot.dots,
      });
      at += ticks;
      pos += ticks;
    }
  });
  return slots;
}

/** Gewicht eines Sprungs nach Größe (Stufen): kleine Sprünge häufiger. */
const LEAP_WEIGHT: Record<number, number> = { 2: 0.5, 3: 0.25, 4: 0.14, 5: 0.07, 6: 0.02, 7: 0.03 };

interface Context {
  options: MelodyOptions;
  speller: Speller;
  lo: number;
  hi: number;
  slots: NoteSlot[];
  harmony: { fn: HarmonyFn; dominant: boolean }[];
}

function harmonyAt(ctx: Context, index: number): { fn: HarmonyFn; dominant: boolean } {
  const slot = ctx.slots[index];
  const bar = Math.max(0, slot?.bar ?? 0);
  return ctx.harmony[bar] ?? { fn: 'T', dominant: false };
}

/** Akkordtöne (Stufen mod 7) einer Funktion; in der Oberquinte um 4 Stufen verschoben. */
function chordTones(fn: HarmonyFn, dominant: boolean): number[] {
  return FN_TONES[fn].map((s) => mod7(s + (dominant ? 4 : 0)));
}

/** Leitton (Stufe mod 7) der aktiven Tonart. */
function leadingTone(dominant: boolean): number {
  return dominant ? 3 : 6;
}

/** Harte Regeln für den Schritt von `prev` zu `next` (mit Vorgänger `before`). */
function allowed(
  ctx: Context,
  before: number | null,
  prev: number,
  next: number,
  dominant: boolean,
): boolean {
  if (next < ctx.lo || next > ctx.hi) return false;
  const move = next - prev;
  if (Math.abs(move) > ctx.options.maxLeap) return false;
  const semis = Math.abs(ctx.speller.midi(next, dominant) - ctx.speller.midi(prev, dominant));
  // Kein Tritonus-Sprung, keine übermäßige Sekunde (harmonisches Moll).
  if (semis === 6) return false;
  if (Math.abs(move) === 1 && semis === 3) return false;
  // Nach einem Sprung ab der Quarte: Schritt in die Gegenrichtung.
  if (before !== null) {
    const last = prev - before;
    if (Math.abs(last) >= 3 && !(Math.abs(move) === 1 && Math.sign(move) === -Math.sign(last)))
      return false;
  }
  // Leitton geht zur Tonika (in Dur auch abwärts in einer Tonleiterlinie 8-7-6).
  if (mod7(prev) === leadingTone(dominant)) {
    const scaleDown =
      ctx.options.key.mode === 'major' && before === prev + 1 && move === -1 && !dominant;
    if (move !== 1 && !scaleDown) return false;
  }
  return true;
}

function moveWeight(ctx: Context, before: number | null, prev: number, next: number): number {
  const move = next - prev;
  const size = Math.abs(move);
  const { stepShare } = ctx.options;
  if (size === 0) return ctx.options.range === 'three' ? 0.02 : 0.05;
  if (size === 1) {
    let w = stepShare;
    // Wechselnoten (zurück zum Ausgangston) für die chromatische Variante begünstigen.
    if (ctx.options.chromatic && before !== null && next === before) w *= 2.5;
    // Die 4 strebt zur 3.
    if (mod7(prev) === 3 && move === -1) w *= 1.6;
    return w;
  }
  return (1 - stepShare) * (LEAP_WEIGHT[size] ?? 0.01);
}

/** Bevorzugte Lage: Töne nahe der Mitte des Umfangs leicht begünstigen. */
function centerWeight(ctx: Context, next: number): number {
  const mid = (ctx.lo + ctx.hi) / 2;
  const span = Math.max(1, ctx.hi - ctx.lo);
  return 1 - (0.35 * Math.abs(next - mid)) / span;
}

/** Ziel-Töne für den Schluss: Tonika (Ganzschluss) bzw. Dominant-Töne (Halbschluss). */
function finalTargets(ctx: Context): number[] {
  const { dominant } = harmonyAt(ctx, ctx.slots.length - 1);
  if (ctx.options.half) return chordTones('D', false);
  return [dominant ? 4 : 0];
}

function candidatesFor(ctx: Context, steps: number[], index: number): number[] {
  const prev = steps[index - 1];
  if (prev === undefined) return [];
  const before = steps[index - 2] ?? null;
  const { dominant } = harmonyAt(ctx, index);
  const out: number[] = [];
  for (let next = ctx.lo; next <= ctx.hi; next++) {
    if (allowed(ctx, before, prev, next, dominant)) out.push(next);
  }
  return out;
}

/** Wählt den nächsten Ton; `null`, wenn keine Regel-konforme Fortsetzung existiert. */
function chooseNext(ctx: Context, rng: Rng, steps: number[], index: number): number | null {
  const n = ctx.slots.length;
  const slot = ctx.slots[index];
  if (!slot) return null;
  const { fn, dominant } = harmonyAt(ctx, index);
  let options = candidatesFor(ctx, steps, index);
  const before = steps[index - 1] ?? null;
  const isLast = index === n - 1;
  const isPenultimate = index === n - 2;
  // Periode: Der Vordersatz endet auf einem Ton der Dominante (Halbschluss).
  const antecedentEnd =
    ctx.options.form === 'period' &&
    ctx.options.bars === 8 &&
    slot.bar === 3 &&
    ctx.slots[index + 1]?.bar !== 3;
  if (isLast) {
    const targets = finalTargets(ctx);
    options = options.filter((s) => targets.includes(mod7(s)));
  } else if (antecedentEnd) {
    options = options.filter((s) => chordTones('D', false).includes(mod7(s)));
  } else if (isPenultimate) {
    const targets = finalTargets(ctx);
    const dominantTones = ctx.options.half ? [0, 2, 4, 3, 5] : chordTones('D', dominant);
    options = options.filter(
      (s) =>
        dominantTones.includes(mod7(s)) &&
        targets.some((t) => {
          for (let last = ctx.lo; last <= ctx.hi; last++) {
            if (mod7(last) === t && allowed(ctx, before, s, last, dominant)) return true;
          }
          return false;
        }),
    );
  }
  if (options.length === 0) return null;
  const tones = chordTones(fn, dominant);
  const root = mod7(FN_ROOT[fn] + (dominant ? 4 : 0));
  const weights = options.map((next) => {
    const prev = steps[index - 1] ?? next;
    let w = moveWeight(ctx, steps[index - 2] ?? null, prev, next) * centerWeight(ctx, next);
    const chordTone = tones.includes(mod7(next));
    if (slot.strong) w *= chordTone ? 3 : 0.3;
    if (ctx.options.arpeggio && chordTone && Math.abs(next - prev) >= 2) w *= 4;
    if (ctx.options.bassLine && slot.strong && mod7(next) === root) w *= 3;
    // Schluss am liebsten schrittweise erreicht.
    if (isLast && Math.abs(next - prev) === 1) w *= 4;
    return Math.max(w, 1e-6);
  });
  return rng.weighted(options, weights);
}

function firstNote(ctx: Context, rng: Rng): number | null {
  const tones = chordTones('T', false);
  const options: number[] = [];
  for (let s = ctx.lo; s <= ctx.hi; s++) if (tones.includes(mod7(s))) options.push(s);
  if (options.length === 0) return null;
  return rng.weighted(
    options,
    options.map((s) => centerWeight(ctx, s) * (mod7(s) === 0 ? 1.3 : 1)),
  );
}

/** Welche Ereignisse wiederholen welche (Form): Index → Quell-Index. */
function copiedNotes(ctx: Context, options: MelodyOptions): Map<number, number> {
  const pairs: [number, number][] =
    options.form === 'period' && options.bars === 8
      ? [
          [4, 0],
          [5, 1],
        ]
      : options.form === 'sentence' && options.bars === 8
        ? [
            [2, 0],
            [3, 1],
          ]
        : [];
  const map = new Map<number, number>();
  for (const [to, from] of pairs) {
    const target = ctx.slots.map((s, i) => [s, i] as const).filter(([s]) => s.bar === to);
    const source = ctx.slots.map((s, i) => [s, i] as const).filter(([s]) => s.bar === from);
    if (target.length !== source.length) continue;
    target.forEach(([, i], k) => {
      const from = source[k];
      if (from) map.set(i, from[1]);
    });
  }
  return map;
}

function generateSteps(ctx: Context, rng: Rng, copies: Map<number, number>): number[] | null {
  const steps: number[] = [];
  const first = firstNote(ctx, rng);
  if (first === null) return null;
  steps.push(first);
  for (let i = 1; i < ctx.slots.length; i++) {
    const source = copies.get(i);
    if (source !== undefined) {
      const value = steps[source];
      const prev = steps[i - 1];
      if (value === undefined || prev === undefined) return null;
      const { dominant } = harmonyAt(ctx, i);
      if (!allowed(ctx, steps[i - 2] ?? null, prev, value, dominant)) return null;
      steps.push(value);
      continue;
    }
    const next = chooseNext(ctx, rng, steps, i);
    if (next === null) return null;
    steps.push(next);
  }
  return steps;
}

/** Chromatische untere Wechselnoten: a – (b+♯) – a, wenn b einen Ganzton unter a liegt. */
function chromaticNeighbours(ctx: Context, rng: Rng, steps: readonly number[]): number[] {
  const raised = steps.map(() => 0);
  const spots: number[] = [];
  for (let i = 1; i < steps.length - 1; i++) {
    const a = steps[i - 1];
    const b = steps[i];
    const c = steps[i + 1];
    const slot = ctx.slots[i];
    if (a === undefined || b === undefined || c === undefined || !slot || slot.strong) continue;
    if (a !== c || b !== a - 1) continue;
    const { dominant } = harmonyAt(ctx, i);
    if (ctx.speller.midi(a, dominant) - ctx.speller.midi(b, dominant) !== 2) continue;
    // Nur einfache Schreibweisen (kein Eis, His).
    const name = ctx.speller.spell(b, dominant, 1);
    if (/^(E#|B#)|##/.test(name)) continue;
    spots.push(i);
  }
  for (const i of rng.shuffle(spots).slice(0, 2)) raised[i] = 1;
  return raised;
}

/** Qualität: Schrittanteil wie gewünscht, Umfang genutzt, ein Höhepunkt, keine Monotonie. */
export function melodyQuality(steps: readonly number[], options: MelodyOptions): number {
  if (steps.length < 2) return 0;
  let score = 0;
  let stepMoves = 0;
  let repeats = 0;
  let run = 0;
  let runDir = 0;
  let sameDirLeaps = 0;
  for (let i = 1; i < steps.length; i++) {
    const move = (steps[i] ?? 0) - (steps[i - 1] ?? 0);
    if (Math.abs(move) === 1) stepMoves += 1;
    if (move === 0) repeats += 1;
    const dir = Math.sign(move);
    if (dir !== 0 && dir === runDir) run += 1;
    else run = dir === 0 ? 0 : 1;
    runDir = dir;
    if (run > 5) score -= 2;
    const prevMove = i >= 2 ? (steps[i - 1] ?? 0) - (steps[i - 2] ?? 0) : 0;
    if (Math.abs(move) >= 2 && Math.abs(prevMove) >= 2 && Math.sign(move) === Math.sign(prevMove))
      sameDirLeaps += 1;
  }
  const moves = steps.length - 1;
  score -= Math.abs(stepMoves / moves - options.stepShare) * 8;
  score -= repeats * (options.range === 'three' ? 1.5 : 0.8);
  if (!options.arpeggio) score -= sameDirLeaps * 1.2;
  const high = Math.max(...steps);
  const low = Math.min(...steps);
  const highCount = steps.filter((s) => s === high).length;
  if (highCount === 1) score += 1;
  if (highCount >= 3) score -= 1;
  const span = high - low;
  const allowedSpan = { three: 2, penta: 4, octave: 7, wide: 9 }[options.range];
  score -= Math.max(0, 0.6 * allowedSpan - span) * 0.8;
  const last = steps[steps.length - 1] ?? 0;
  const penultimate = steps[steps.length - 2] ?? 0;
  if (Math.abs(last - penultimate) === 1) score += 1;
  return score;
}

const CANDIDATES = 12;

/** Erzeugt eine Melodie nach den Optionen (wirft, wenn keine regelgerechte Melodie entsteht). */
export function generateMelody(rng: Rng, options: MelodyOptions): GeneratedMelody {
  const register = options.register ?? 'treble';
  const effective: MelodyOptions = {
    ...options,
    modulate: options.modulate === true && options.key.mode === 'major' && options.bars >= 4,
  };
  let best: { result: GeneratedMelody; quality: number } | null = null;
  for (
    let attempt = 0;
    attempt < CANDIDATES * 12 && (best === null || attempt < CANDIDATES);
    attempt++
  ) {
    const { tonic, lo, hi } = placeRange(rng, effective.key, effective.range, register);
    const speller = createSpeller(effective.key, tonic);
    const plan = rhythmPlan(rng, effective);
    const slots = noteSlots(plan, effective.meter);
    const ctx: Context = {
      options: effective,
      speller,
      lo,
      hi,
      slots,
      harmony: harmonyPlan(rng, effective),
    };
    const steps = generateSteps(ctx, rng, copiedNotes(ctx, effective));
    if (!steps) continue;
    const raised = effective.chromatic ? chromaticNeighbours(ctx, rng, steps) : steps.map(() => 0);
    if (effective.chromatic && !raised.includes(1)) continue;
    if (effective.modulate) {
      const away = steps.some(
        (s, i) => harmonyAt(ctx, i).dominant && mod7(s) === leadingTone(true),
      );
      if (!away) continue;
    }
    const events: MelodyEvent[] = steps.map((step, i) => {
      const slot = slots[i];
      const { dominant } = harmonyAt(ctx, i);
      return {
        pitch: speller.spell(step, dominant, raised[i] ?? 0),
        value: slot?.value ?? 4,
        dots: slot?.dots ?? 0,
        tie: false,
      };
    });
    const bar = barTicks(meterDef(effective.meter));
    const harmony: HarmonySpan[] = ctx.harmony.map((h, b) => ({
      at: plan.pickup + b * bar,
      ticks: bar,
      fn: h.fn,
      dominant: h.dominant,
    }));
    const result: GeneratedMelody = {
      melody: { meter: effective.meter, pickup: plan.pickup, events },
      key: effective.key,
      tonic,
      harmony,
      steps,
      raised,
    };
    const quality = melodyQuality(steps, effective);
    if (!best || quality > best.quality) best = { result, quality };
  }
  if (!best) throw new Error(`Keine Melodie für ${JSON.stringify(options)}`);
  return best.result;
}

// ── Zweite Stimme ────────────────────────────────────────────────────────────

/**
 * Unterstimme zu einer Melodie: ein Ton je halbem Takt (4/4) bzw. je Takt, Grundton oder Terz
 * der Funktion, eine Oktave tiefer, ohne Quint- und Oktavparallelen zur Oberstimme,
 * Schluss Dominante → Tonika. Mit `range` bleibt jeder Ton in diesem Umfang (MIDI), z. B. damit
 * er auf der Klaviatur der Eingabe liegt.
 */
export function generateLowerVoice(
  rng: Rng,
  upper: GeneratedMelody,
  range?: { low: number; high: number },
): Melody {
  const { melody, key, tonic, harmony } = upper;
  const meter = melody.meter as MelodyMeter;
  const bar = barTicks(meterDef(meter));
  const lowerTonic = `${parsePitchClass(key.tonic).pc}${String(Number(/(-?\d+)$/.exec(tonic)?.[1] ?? '4') - 1)}`;
  const speller = createSpeller(key, lowerTonic);
  const unit = meter === '4/4' ? bar / 2 : bar;
  // 4/4 und 2/4: halbe Noten, 3/4 und 6/8: punktierte Halbe (ein Ton je Takt).
  const unitSlot: Slot =
    meter === '4/4' || meter === '2/4' ? { value: 2, dots: 0 } : { value: 2, dots: 1 };
  const total = harmony.length * bar;
  const onsets: number[] = [];
  for (let at = 0; at < total; at += unit) onsets.push(at);
  const upperSound = melodyEvents(melody);
  const upperAt = (at: number) => upperSound.find((n) => n.at <= at && at < n.at + n.ticks);

  for (let attempt = 0; attempt < 200; attempt++) {
    const steps: number[] = [];
    let ok = true;
    for (let k = 0; k < onsets.length; k++) {
      const at = onsets[k] ?? 0;
      const span = harmony[Math.floor(at / bar)] ?? { fn: 'T' as HarmonyFn, dominant: false };
      const last = k === onsets.length - 1;
      const penultimate = k === onsets.length - 2;
      let tones: number[];
      if (last) tones = [span.dominant ? 4 : 0];
      // Vorletzter Ton: Grundton oder Terz der Dominante (sonst oft Oktavparallelen bei 5–1).
      else if (penultimate) tones = span.dominant ? [1, 3] : [4, 6];
      else {
        const root = mod7(FN_ROOT[span.fn] + (span.dominant ? 4 : 0));
        tones = rng.chance(0.75) ? [root] : [root, mod7(root + 2)];
      }
      const choices: number[] = [];
      for (let s = -5; s <= 4; s++) if (tones.includes(mod7(s))) choices.push(s);
      const prev = steps[k - 1];
      const fitting = choices.filter((s) => {
        if (prev !== undefined && Math.abs(s - prev) > 4) return false;
        const low = speller.midi(s, span.dominant);
        if (range && (low < range.low || low > range.high)) return false;
        const top = upperAt(at);
        if (top?.midi == null) return true;
        if (low >= top.midi - 2) return false;
        if (prev === undefined) return true;
        const prevAt = onsets[k - 1] ?? 0;
        const prevTop = upperAt(prevAt);
        if (prevTop?.midi == null) return true;
        const prevSpan = harmony[Math.floor(prevAt / bar)] ?? span;
        const prevLow = speller.midi(prev, prevSpan.dominant);
        const before = (prevTop.midi - prevLow) % 12;
        const now = (top.midi - low) % 12;
        const parallel = (before === 7 || before === 0) && before === now && prevLow !== low;
        return !parallel;
      });
      if (fitting.length === 0) {
        ok = false;
        break;
      }
      const pick =
        prev === undefined
          ? rng.pick(fitting)
          : rng.weighted(
              fitting,
              fitting.map((s) => 1 / (1 + Math.abs(s - prev))),
            );
      steps.push(pick);
    }
    if (!ok) continue;
    const events: MelodyEvent[] = steps.map((s, k) => {
      const at = onsets[k] ?? 0;
      const span = harmony[Math.floor(at / bar)] ?? { fn: 'T' as HarmonyFn, dominant: false };
      return { pitch: speller.spell(s, span.dominant), ...unitSlot, tie: false };
    });
    return { meter, pickup: 0, events };
  }
  throw new Error('Keine Unterstimme gefunden');
}

function melodyEvents(melody: Melody): { at: number; ticks: number; midi: number | null }[] {
  let at = 0;
  return melody.events.map((e) => {
    const ticks = noteTicks({ value: e.value, dots: e.dots, tuplet: null });
    const entry = { at, ticks, midi: e.pitch === null ? null : midiOf(e.pitch) };
    at += ticks;
    return entry;
  });
}
