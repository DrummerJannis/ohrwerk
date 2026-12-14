import {
  chordPitchClasses,
  chordType,
  harmonyLabel,
  midiOf,
  parsePitchClass,
  transpose,
  type ChordRef,
  type ChordTypeId,
  type HarmonySystem,
  type KeyRef,
  type Mode,
} from '@/theory';
import type { Rng } from './rng';
import {
  voiceChords,
  type VoiceOptions,
  type VoicedChord,
  type VoicingStyle,
} from './voice-leading';

// ── Akkord-Bausteine relativ zur Tonart ──────────────────────────────────────

/** Harmonische Funktion für die Folgen-Grammatik: Tonika, Subdominante, Dominante. */
export type HarmonicFunction = 'T' | 'S' | 'D';

export interface ChordTokenDef {
  /** Grundton relativ zur Tonika als Intervall (tonal-Notation), z. B. '5P', '6m'. */
  interval: string;
  type: ChordTypeId;
  fn: HarmonicFunction;
  /** Chromatischer Baustein mit fester Auflösung: nur diese Bausteine dürfen folgen. */
  resolves?: readonly string[];
  /** Eigene Stufenbezeichnung, wenn die Ableitung aus dem Akkord nicht passt (V⁷/ii statt VI⁷). */
  roman?: string;
  /** Eigene Funktionsbezeichnung, z. B. '(D⁷)[Sp]'. */
  functions?: string;
}

/**
 * Bausteine in Dur. Kennungen sind ASCII (für Karten): `vii0` = vii°, `viih7` = viiø⁷.
 * Eine Umkehrung hängt mit Punkt an, z. B. `I.1` = I⁶, `V7.1` = V⁶₅.
 */
const MAJOR_TOKENS: Record<string, ChordTokenDef> = {
  I: { interval: '1P', type: 'dur', fn: 'T' },
  ii: { interval: '2M', type: 'moll', fn: 'S' },
  iii: { interval: '3M', type: 'moll', fn: 'T' },
  IV: { interval: '4P', type: 'dur', fn: 'S' },
  V: { interval: '5P', type: 'dur', fn: 'D' },
  vi: { interval: '6M', type: 'moll', fn: 'T' },
  vii0: { interval: '7M', type: 'verm', fn: 'D' },
  Imaj7: { interval: '1P', type: 'maj7', fn: 'T' },
  ii7: { interval: '2M', type: 'm7', fn: 'S' },
  iii7: { interval: '3M', type: 'm7', fn: 'T' },
  IVmaj7: { interval: '4P', type: 'maj7', fn: 'S' },
  V7: { interval: '5P', type: 'dom7', fn: 'D' },
  vi7: { interval: '6M', type: 'm7', fn: 'T' },
  viih7: { interval: '7M', type: 'm7b5', fn: 'D' },
  // Blues: Dominantseptakkorde auf I und IV.
  I7: { interval: '1P', type: 'dom7', fn: 'T' },
  IV7: { interval: '4P', type: 'dom7', fn: 'S' },
};

/** Bausteine in Moll: V und vii° aus harmonischem Moll, VII (Subtonika) aus natürlichem. */
const MINOR_TOKENS: Record<string, ChordTokenDef> = {
  i: { interval: '1P', type: 'moll', fn: 'T' },
  ii0: { interval: '2M', type: 'verm', fn: 'S' },
  III: { interval: '3m', type: 'dur', fn: 'T' },
  iv: { interval: '4P', type: 'moll', fn: 'S' },
  v: { interval: '5P', type: 'moll', fn: 'D' },
  V: { interval: '5P', type: 'dur', fn: 'D' },
  VI: { interval: '6m', type: 'dur', fn: 'S' },
  VII: { interval: '7m', type: 'dur', fn: 'D' },
  vii0: { interval: '7M', type: 'verm', fn: 'D' },
  i7: { interval: '1P', type: 'm7', fn: 'T' },
  iih7: { interval: '2M', type: 'm7b5', fn: 'S' },
  IIImaj7: { interval: '3m', type: 'maj7', fn: 'T' },
  iv7: { interval: '4P', type: 'm7', fn: 'S' },
  V7: { interval: '5P', type: 'dom7', fn: 'D' },
  VImaj7: { interval: '6m', type: 'maj7', fn: 'S' },
  vii07: { interval: '7M', type: 'dim7', fn: 'D' },
};

/**
 * Chromatische Bausteine in Dur: Zwischendominanten (mit Ziel), Moll-Farben (iv, ♭VI, ♭VII),
 * Tritonus-Substitut (♭II⁷) und verminderte Durchgangsakkorde (♯i°⁷, ♯ii°⁷).
 */
const MAJOR_CHROMATIC: Record<string, ChordTokenDef> = {
  'V/V': {
    interval: '2M',
    type: 'dur',
    fn: 'D',
    resolves: ['V', 'V7', 'I.2'],
    roman: 'V/V',
    functions: 'DD',
  },
  'V7/V': {
    interval: '2M',
    type: 'dom7',
    fn: 'D',
    resolves: ['V', 'V7', 'I.2'],
    roman: 'V⁷/V',
    functions: 'DD⁷',
  },
  'V7/ii': {
    interval: '6M',
    type: 'dom7',
    fn: 'D',
    resolves: ['ii', 'ii7'],
    roman: 'V⁷/ii',
    functions: '(D⁷)[Sp]',
  },
  'V7/iii': {
    interval: '7M',
    type: 'dom7',
    fn: 'D',
    resolves: ['iii', 'iii7'],
    roman: 'V⁷/iii',
    functions: '(D⁷)[Dp]',
  },
  'V7/IV': {
    interval: '1P',
    type: 'dom7',
    fn: 'D',
    resolves: ['IV', 'IVmaj7'],
    roman: 'V⁷/IV',
    functions: '(D⁷)[S]',
  },
  'V7/vi': {
    interval: '3M',
    type: 'dom7',
    fn: 'D',
    resolves: ['vi', 'vi7'],
    roman: 'V⁷/vi',
    functions: '(D⁷)[Tp]',
  },
  iv: { interval: '4P', type: 'moll', fn: 'S' },
  bVI: { interval: '6m', type: 'dur', fn: 'S' },
  bVII: { interval: '7m', type: 'dur', fn: 'S' },
  subV7: { interval: '2m', type: 'dom7', fn: 'D', resolves: ['I', 'Imaj7'] },
  '#i07': {
    interval: '1A',
    type: 'dim7',
    fn: 'D',
    resolves: ['ii', 'ii7'],
    functions: '(Đ⁹)[Sp]',
  },
  '#ii07': {
    interval: '2A',
    type: 'dim7',
    fn: 'D',
    resolves: ['I.1', 'iii'],
    functions: '(Đ⁹)[Dp]',
  },
};

/**
 * Chromatische Bausteine in Moll: Neapolitaner (♭II, meist als Sextakkord), übermäßiger
 * Sextakkord (klingt wie ein Dominantseptakkord auf ♭6, ohne Quinte gesetzt) und
 * Doppeldominante.
 */
const MINOR_CHROMATIC: Record<string, ChordTokenDef> = {
  bII: {
    interval: '2m',
    type: 'dur',
    fn: 'S',
    resolves: ['V', 'V7', 'i.2'],
    roman: 'N',
    functions: 'sN',
  },
  It6: {
    interval: '6m',
    type: 'dom7',
    fn: 'S',
    resolves: ['V', 'V7', 'i.2'],
    roman: 'It⁺⁶',
    functions: 'ĐD⁷₅>',
  },
  'V7/V': {
    interval: '2M',
    type: 'dom7',
    fn: 'D',
    resolves: ['V', 'V7', 'i.2'],
    roman: 'V⁷/V',
    functions: 'DD⁷',
  },
};

const TOKENS: Record<Mode, Record<string, ChordTokenDef>> = {
  major: MAJOR_TOKENS,
  minor: MINOR_TOKENS,
};

const CHROMATIC: Record<Mode, Record<string, ChordTokenDef>> = {
  major: MAJOR_CHROMATIC,
  minor: MINOR_CHROMATIC,
};

/** Leitereigene Dreiklänge in Anzeigereihenfolge. */
export const DIATONIC_TRIADS: Record<Mode, readonly string[]> = {
  major: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii0'],
  minor: ['i', 'ii0', 'III', 'iv', 'V', 'VI', 'VII'],
};

export interface ParsedToken {
  base: string;
  def: ChordTokenDef;
  inversion: number;
}

/** Zerlegt `V7.1` in Baustein und Umkehrung; null, wenn unbekannt. */
export function parseToken(mode: Mode, token: string): ParsedToken | null {
  const [base = '', inv, rest] = token.split('.');
  if (rest !== undefined) return null;
  const def = TOKENS[mode][base] ?? CHROMATIC[mode][base];
  if (!def) return null;
  const inversion = inv === undefined ? 0 : Number(inv);
  const notes = chordType(def.type).intervals.length;
  if (!Number.isInteger(inversion) || inversion < 0 || inversion >= notes) return null;
  if (inv !== undefined && inversion === 0) return null;
  return { base, def, inversion };
}

export function isToken(mode: Mode, token: string): boolean {
  return parseToken(mode, token) !== null;
}

function requireToken(mode: Mode, token: string): ParsedToken {
  const parsed = parseToken(mode, token);
  if (!parsed) throw new Error(`Unbekannter Akkord-Baustein: ${token} (${mode})`);
  return parsed;
}

/** Alle leitereigenen Grund-Bausteine einer Tonart (ohne Umkehrungen und Chromatik). */
export function tokenBases(mode: Mode): string[] {
  return Object.keys(TOKENS[mode]);
}

/** Chromatische Grund-Bausteine einer Tonart. */
export function chromaticTokenBases(mode: Mode): string[] {
  return Object.keys(CHROMATIC[mode]);
}

/** Gehört der Baustein (auch mit Umkehrung) zu den chromatischen? */
export function isChromaticToken(mode: Mode, token: string): boolean {
  const parsed = parseToken(mode, token);
  return parsed !== null && Object.hasOwn(CHROMATIC[mode], parsed.base);
}

/** Konkreter Akkord eines Bausteins in einer Tonart. */
export function tokenChord(key: KeyRef, token: string): ChordRef {
  const { def, inversion } = requireToken(key.mode, token);
  const root = parsePitchClass(transpose(key.tonic, def.interval)).pc;
  return { root, type: def.type, inversion };
}

const TRIAD_FIGURES = ['', '⁶', '⁶₄'];
const SEVENTH_FIGURES = ['⁷', '⁶₅', '⁴₃', '²'];

/**
 * Bezeichnung eines Bausteins als Stufe oder Funktion. Chromatische Bausteine haben eigene
 * Namen (V⁷/ii, N⁶, It⁺⁶), sonst wird aus dem Akkord abgeleitet.
 */
export function tokenLabel(key: KeyRef, token: string, system: HarmonySystem): string {
  const { def, inversion } = requireToken(key.mode, token);
  const custom = system === 'functions' ? def.functions : def.roman;
  if (custom === undefined) return harmonyLabel(key, tokenChord(key, token), system);
  // Funktionen zeigen keine Umkehrungen (wie functionLabel).
  if (system === 'functions' || inversion === 0) return custom;
  if (chordType(def.type).intervals.length === 3) return custom + (TRIAD_FIGURES[inversion] ?? '');
  return custom.includes('⁷')
    ? custom.replace('⁷', SEVENTH_FIGURES[inversion] ?? '')
    : `${custom}/${String(inversion)}`;
}

/** Halbtöne des Basstons über der Tonika (0–11). */
export function tokenBassSemitones(mode: Mode, token: string): number {
  const key: KeyRef = { tonic: 'C', mode };
  const chord = tokenChord(key, token);
  const pcs = chordPitchClasses(chord.root, chord.type);
  const bass = pcs[chord.inversion ?? 0] ?? chord.root;
  return (((midiOf(`${parsePitchClass(bass).pc}4`) - 60) % 12) + 12) % 12;
}

/** Harmonische Funktion; der Quartsextvorhalt (I⁶₄) zählt zur Dominante. */
export function tokenFunction(mode: Mode, token: string): HarmonicFunction {
  const { def, inversion } = requireToken(mode, token);
  if (def.interval === '1P' && inversion === 2) return 'D';
  return def.fn;
}

function isTonicToken(mode: Mode, token: string): boolean {
  const { def, inversion } = requireToken(mode, token);
  return def.interval === '1P' && inversion === 0 && def.fn === 'T';
}

function isCadential64(mode: Mode, token: string): boolean {
  const { def, inversion } = requireToken(mode, token);
  return def.interval === '1P' && inversion === 2;
}

function isDominantRoot(mode: Mode, token: string): boolean {
  const { def } = requireToken(mode, token);
  return def.interval === '5P' && def.fn === 'D' && def.type !== 'moll';
}

// ── Grammatik ────────────────────────────────────────────────────────────────

export type ProgressionStyle = 'classic' | 'pop';

/**
 * Darf `next` auf `prev` folgen? Klassisch: T → T/S/D, S → S/D oder plagal zur Tonika,
 * D → Tonika oder Trugschluss (vi/VI), V → V⁷. Pop erlaubt zusätzlich D → S (V–IV).
 */
export function canFollow(
  mode: Mode,
  prev: string,
  next: string,
  style: ProgressionStyle = 'classic',
): boolean {
  if (prev === next) return false;
  const a = requireToken(mode, prev);
  const b = requireToken(mode, next);
  // Quartsextvorhalt löst sich immer in die Dominante auf.
  if (isCadential64(mode, prev)) return isDominantRoot(mode, next);
  // Chromatische Bausteine mit Ziel lösen sich nur dorthin auf.
  if (a.def.resolves) return a.def.resolves.includes(next);
  // Sie folgen auf Tonika- oder Subdominantklänge (auch auf denselben Grundton: I → V⁷/IV).
  if (b.def.resolves) return tokenFunction(mode, prev) !== 'D';
  // Andere Quartsextakkorde kommen in der Grammatik nicht vor.
  if (b.inversion === 2 && !isCadential64(mode, next)) return false;
  // Gleicher Grundton nur als V → V⁷ oder als Moll-Färbung IV → iv.
  if (a.def.interval === b.def.interval) {
    if (a.def.type === 'dur' && b.def.type === 'dom7' && a.def.interval === '5P') return true;
    return a.def.fn === 'S' && b.def.fn === 'S' && a.def.type === 'dur' && b.def.type === 'moll';
  }
  const from = tokenFunction(mode, prev);
  const to = tokenFunction(mode, next);
  switch (from) {
    case 'T':
      return true;
    case 'S':
      if (to === 'T') return b.def.interval === '1P' || style === 'pop';
      return true;
    case 'D':
      // Zur Tonika, Trugschluss zur sechsten Stufe, in Moll VII → III.
      if (b.def.interval === '1P' && to === 'T') return true;
      if (b.def.interval === '6M' || b.def.interval === '6m') return true;
      if (b.def.interval === '3m' && a.def.interval === '7m') return true;
      if (to === 'S') return style === 'pop';
      // D → D (V → vii° oder zurück) kommt nicht vor.
      return false;
  }
}

export interface ProgressionOptions {
  length: number;
  style?: ProgressionStyle;
  /** Mindestens so viele chromatische Bausteine (Standard: 0). */
  minChromatic?: number;
  /** Erster Akkord ist die Tonika (Standard: ja). */
  startOnTonic?: boolean;
  /** Letzter Akkord ist die Tonika (Standard: ja). */
  endOnTonic?: boolean;
}

/**
 * Zufällige Akkordfolge aus einem Vorrat nach der Funktions-Grammatik.
 * Wirft, wenn der Vorrat keine gültige Folge erlaubt.
 */
export function generateProgression(
  rng: Rng,
  mode: Mode,
  pool: readonly string[],
  options: ProgressionOptions,
): string[] {
  const style = options.style ?? 'classic';
  const startOnTonic = options.startOnTonic ?? true;
  const endOnTonic = options.endOnTonic ?? true;
  const minChromatic = options.minChromatic ?? 0;
  const { length } = options;
  if (length < 2) throw new Error('Eine Folge braucht mindestens zwei Akkorde');
  for (const token of pool) requireToken(mode, token);
  const tonics = pool.filter((t) => isTonicToken(mode, t));
  if ((startOnTonic || endOnTonic) && tonics.length === 0) throw new Error('Vorrat ohne Tonika');

  for (let attempt = 0; attempt < 400; attempt++) {
    const first = startOnTonic
      ? rng.pick(tonics)
      : rng.pick(pool.filter((t) => !isCadential64(mode, t)));
    const result = [first];
    let ok = true;
    for (let i = 1; i < length && ok; i++) {
      const prev = result[i - 1] ?? first;
      const last = i === length - 1;
      const penultimate = i === length - 2;
      const candidates = pool.filter((next) => {
        if (!canFollow(mode, prev, next, style)) return false;
        if (last && endOnTonic) return isTonicToken(mode, next);
        if (endOnTonic && penultimate) {
          if (isTonicToken(mode, next)) return false;
          return tonics.some((t) => canFollow(mode, next, t, style));
        }
        // Kein Quartsextvorhalt am Schluss.
        if (last && isCadential64(mode, next)) return false;
        return true;
      });
      if (candidates.length === 0) ok = false;
      else result.push(rng.pick(candidates));
    }
    if (ok && result.filter((t) => isChromaticToken(mode, t)).length >= minChromatic) return result;
  }
  throw new Error(`Keine Folge aus ${pool.join(', ')} (${mode}, ${String(length)})`);
}

// ── Vorlagen ─────────────────────────────────────────────────────────────────

export type ProgressionTemplateId =
  | 'axis'
  | 'fifties'
  | 'sensitive'
  | 'canon'
  | 'basic'
  | 'minor-pop'
  | 'andalusian'
  | 'minor-basic'
  | 'blues'
  | 'blues-quick'
  | 'blues-old'
  | 'two-five-one'
  | 'two-five-one-minor'
  | 'turnaround';

export interface ProgressionTemplate {
  id: ProgressionTemplateId;
  mode: Mode;
  tokens: readonly string[];
  /** Schläge je Akkord. */
  beats: number;
  /** Tempo in BPM. */
  tempo: number;
  style: VoicingStyle;
}

export const PROGRESSION_TEMPLATES: readonly ProgressionTemplate[] = [
  { id: 'axis', mode: 'major', tokens: ['I', 'V', 'vi', 'IV'], beats: 2, tempo: 112, style: 'pop' },
  {
    id: 'fifties',
    mode: 'major',
    tokens: ['I', 'vi', 'IV', 'V'],
    beats: 2,
    tempo: 112,
    style: 'pop',
  },
  {
    id: 'sensitive',
    mode: 'major',
    tokens: ['vi', 'IV', 'I', 'V'],
    beats: 2,
    tempo: 112,
    style: 'pop',
  },
  {
    id: 'canon',
    mode: 'major',
    tokens: ['I', 'V', 'vi', 'iii', 'IV', 'I', 'IV', 'V'],
    beats: 1,
    tempo: 76,
    style: 'pop',
  },
  {
    id: 'basic',
    mode: 'major',
    tokens: ['I', 'IV', 'V', 'I'],
    beats: 2,
    tempo: 92,
    style: 'classic',
  },
  {
    id: 'minor-pop',
    mode: 'minor',
    tokens: ['i', 'VI', 'III', 'VII'],
    beats: 2,
    tempo: 112,
    style: 'pop',
  },
  {
    id: 'andalusian',
    mode: 'minor',
    tokens: ['i', 'VII', 'VI', 'V'],
    beats: 2,
    tempo: 112,
    style: 'pop',
  },
  {
    id: 'minor-basic',
    mode: 'minor',
    tokens: ['i', 'iv', 'V', 'i'],
    beats: 2,
    tempo: 92,
    style: 'classic',
  },
  {
    id: 'blues',
    mode: 'major',
    tokens: ['I7', 'I7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'],
    beats: 2,
    tempo: 168,
    style: 'pop',
  },
  {
    id: 'blues-quick',
    mode: 'major',
    tokens: ['I7', 'IV7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'],
    beats: 2,
    tempo: 168,
    style: 'pop',
  },
  {
    id: 'blues-old',
    mode: 'major',
    tokens: ['I7', 'I7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'V7', 'I7', 'I7'],
    beats: 2,
    tempo: 168,
    style: 'pop',
  },
  {
    id: 'two-five-one',
    mode: 'major',
    tokens: ['ii7', 'V7', 'Imaj7'],
    beats: 2,
    tempo: 100,
    style: 'jazz',
  },
  {
    id: 'two-five-one-minor',
    mode: 'minor',
    tokens: ['iih7', 'V7', 'i7'],
    beats: 2,
    tempo: 100,
    style: 'jazz',
  },
  {
    id: 'turnaround',
    mode: 'major',
    tokens: ['Imaj7', 'vi7', 'ii7', 'V7'],
    beats: 2,
    tempo: 100,
    style: 'jazz',
  },
];

export function isTemplateId(value: string): value is ProgressionTemplateId {
  return PROGRESSION_TEMPLATES.some((t) => t.id === value);
}

export function progressionTemplate(id: ProgressionTemplateId): ProgressionTemplate {
  const found = PROGRESSION_TEMPLATES.find((t) => t.id === id);
  if (!found) throw new Error(`Unbekannte Vorlage: ${id}`);
  return found;
}

/** Setzt Bausteine in einer Tonart. */
export function voiceTokens(
  rng: Rng,
  key: KeyRef,
  tokens: readonly string[],
  options: VoiceOptions = {},
): VoicedChord[] {
  return voiceChords(
    rng,
    tokens.map((t) => tokenChord(key, t)),
    { label: `${tokens.join('-')} in ${key.tonic}`, ...options },
  );
}
