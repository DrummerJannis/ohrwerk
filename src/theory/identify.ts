import { CHORD_TYPES, chordPitchClasses, type ChordTypeId } from './chords';
import { intervalBySemitones, type IntervalId } from './intervals';
import { keyScale, keySignature, relativeKey, type KeyRef } from './keys';
import { chromaOf, midiToNote, pitchClassOf, type PitchClass } from './pitch';
import { chordSpelling, keyPitchClasses } from './spelling';

/**
 * Heraushören (D-176): Welcher Akkord ist gegriffen, welches Intervall liegt zwischen zwei Tönen,
 * und welche Tonarten passen zu den gefundenen Tönen? Reine Tonklassen-Logik; ob ein Ton nach
 * Zuhause klingt, entscheidet das Ohr.
 */

const chroma = (midi: number) => ((Math.round(midi) % 12) + 12) % 12;

const FAMILY_RANK = { triad: 0, seventh: 1, extended: 2 } as const;

/**
 * Akkordarten, die man auch ohne Quinte greift: Terz und Septime bestimmen den Klang (Shell-
 * Voicing). Ohne Terz (sus, 11) oder ohne Septime (6, add9) wäre der Rest ein anderer Akkord.
 */
const NO_FIFTH: ReadonlySet<ChordTypeId> = new Set<ChordTypeId>([
  'dom7',
  'maj7',
  'm7',
  'mMaj7',
  '9',
  'maj9',
  'm9',
  'm11',
  '13',
  '7b9',
  '7s9',
  '7s11',
  '7b13',
]);

interface Shape {
  type: ChordTypeId;
  rank: number;
  order: number;
  noFifth: boolean;
  /** Halbtonabstände vom Grundton (0–11), ohne Doppelte. */
  steps: ReadonlySet<number>;
}

const SHAPES: readonly Shape[] = CHORD_TYPES.flatMap((c, order) => {
  const steps = new Set(chordPitchClasses('C', c.id).map(chromaOf));
  const shape: Shape = { type: c.id, rank: FAMILY_RANK[c.family], order, noFifth: false, steps };
  if (!NO_FIFTH.has(c.id) || !steps.has(7)) return [shape];
  const thin = new Set([...steps].filter((s) => s !== 7));
  return [shape, { ...shape, noFifth: true, steps: thin }];
});

export interface ChordGuess {
  /** Grundton und Bass als Tonklassen, so geschrieben, wie der Akkord es braucht. */
  root: PitchClass;
  type: ChordTypeId;
  bass: PitchClass;
  /** Ohne Quinte gegriffen (Septakkord als Shell-Voicing). */
  noFifth: boolean;
}

/**
 * Akkord aus gleichzeitig gegriffenen Tönen: mindestens drei verschiedene Tonklassen, Lage und
 * Umkehrung egal. Der Grundton muss dabei sein. Passen mehrere Deutungen (C6 = Am7), gewinnt der
 * Akkord, dessen Grundton im Bass liegt, dann der einfachere. Ohne Quinte zählt nur, wenn sonst
 * nichts passt. Unbekannte Klänge ergeben null.
 */
export function identifyChord(midis: readonly number[]): ChordGuess | null {
  if (midis.length === 0) return null;
  const classes = new Set(midis.map(chroma));
  if (classes.size < 3) return null;
  const bassChroma = chroma(Math.min(...midis));
  let best: { shape: Shape; root: number; score: readonly number[] } | null = null;
  for (const shape of SHAPES) {
    if (shape.steps.size !== classes.size) continue;
    for (const root of classes) {
      if (![...classes].every((c) => shape.steps.has((c - root + 12) % 12))) continue;
      const score = [shape.noFifth ? 1 : 0, root === bassChroma ? 0 : 1, shape.rank, shape.order];
      if (best === null || isBefore(score, best.score)) best = { shape, root, score };
    }
  }
  if (best === null) return null;
  const spelled = chordSpelling(best.root, best.shape.type);
  const root = spelled[0] ?? 'C';
  const bass = spelled.find((pc) => chromaOf(pc) === bassChroma) ?? root;
  return { root, type: best.shape.type, bass, noFifth: best.shape.noFifth };
}

function isBefore(a: readonly number[], b: readonly number[]): boolean {
  for (let i = 0; i < a.length; i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x !== y) return x < y;
  }
  return false;
}

/** Intervall zwischen zwei verschiedenen Tönen innerhalb einer Oktave, sonst null. */
export function intervalBetween(midis: readonly number[]): IntervalId | null {
  const distinct = [...new Set(midis.map((m) => Math.round(m)))];
  if (distinct.length !== 2) return null;
  const [a = 0, b = 0] = distinct;
  const span = Math.abs(a - b);
  return span >= 1 && span <= 12 ? intervalBySemitones(span).id : null;
}

/** Durtonarten nach Grundton (0 = C), in der üblichen Schreibweise. */
const MAJOR_TONICS: readonly PitchClass[] = [
  'C',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
];
/** Molltonarten nach Grundton (0 = c), in der üblichen Schreibweise. */
const MINOR_TONICS: readonly PitchClass[] = [
  'C',
  'C#',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'Bb',
  'B',
];

/** Die 24 Tonarten in Ohrwerks Schreibweise, erst Dur, dann Moll (z. B. für eine Auswahl). */
export const ALL_KEYS: readonly KeyRef[] = [
  ...MAJOR_TONICS.map((tonic): KeyRef => ({ tonic, mode: 'major' })),
  ...MINOR_TONICS.map((tonic): KeyRef => ({ tonic, mode: 'minor' })),
];

export type KeyMatch =
  /** Alle Töne liegen in der Durtonleiter, also auch im natürlichen Moll der Parallele. */
  | { kind: 'diatonic'; major: KeyRef; minor: KeyRef }
  /** Moll mit Leitton (erhöhte 7., dazu vielleicht die erhöhte 6. Stufe); `raised` = diese Töne. */
  | { kind: 'leadingTone'; minor: KeyRef; raised: readonly PitchClass[] }
  /** Alle Töne bis auf einen; `outside` = der fremde Ton, wie er in der Tonart hieße. */
  | { kind: 'near'; major: KeyRef; minor: KeyRef; outside: PitchClass };

export interface KeyFinding {
  /** So viele verschiedene Tonklassen hat die Suche bekommen. */
  classes: number;
  /** Passende Tonarten, die wahrscheinlichste zuerst; leer = keine passt. */
  matches: readonly KeyMatch[];
}

/** Ab so vielen verschiedenen Tönen lohnt die Suche nach der Tonart. */
export const KEY_MIN_CLASSES = 3;

/** „Bis auf einen Ton“ erst ab so vielen Tönen, sonst passt fast alles. */
const NEAR_MIN_CLASSES = 4;

const scaleChromas = (key: KeyRef, pcs: readonly PitchClass[] = keyScale(key)) =>
  new Set(pcs.map(chromaOf));

const bySignature = (a: KeyRef, b: KeyRef) =>
  Math.abs(keySignature(a)) - Math.abs(keySignature(b)) || keySignature(b) - keySignature(a);

/** Wie viele der gefundenen Töne gehören zum Tonika-Dreiklang (Stufen 1, 3, 5)? */
function triadHits(key: KeyRef, classes: ReadonlySet<number>): number {
  const scale = keyScale(key);
  return [scale[0], scale[2], scale[4]].filter(
    (pc) => pc !== undefined && classes.has(chromaOf(pc)),
  ).length;
}

/**
 * Reihenfolge der Vorschläge: Melodien umspielen meist den Tonika-Dreiklang, also zuerst die
 * Tonarten, deren Dreiklang (in Dur oder der parallelen Moll) die meisten gefundenen Töne enthält,
 * dann die mit weniger Vorzeichen. Das Ohr entscheidet trotzdem: Welcher Ton klingt nach Zuhause?
 */
function rank<T>(items: readonly T[], hits: (item: T) => number): T[] {
  return items
    .map((item, index) => ({ item, index, hits: hits(item) }))
    .sort((a, b) => b.hits - a.hits || a.index - b.index)
    .map((entry) => entry.item);
}

/**
 * Welche Tonarten passen zu den gefundenen Tönen (D-176)? Zuerst Dur mit ihrer parallelen Moll,
 * die alle Töne enthalten. Passt keine, Moll mit Leitton (erhöhte 7., dazu vielleicht die erhöhte
 * 6. Stufe). Passt auch das nicht,
 * die Tonarten, in die alle Töne bis auf einen passen (ab vier Tönen). Unter drei Tönen ist es noch
 * zu früh: null.
 */
export function keysForNotes(midis: readonly number[]): KeyFinding | null {
  const classes = new Set(midis.map(chroma));
  if (classes.size < KEY_MIN_CLASSES) return null;
  const notes = [...classes];
  const majors = MAJOR_TONICS.map((tonic): KeyRef => ({ tonic, mode: 'major' })).sort(bySignature);

  const pairHits = (major: KeyRef) =>
    Math.max(triadHits(major, classes), triadHits(relativeKey(major), classes));

  const diatonic = majors.filter((key) => {
    const scale = scaleChromas(key);
    return notes.every((c) => scale.has(c));
  });
  if (diatonic.length > 0) {
    return {
      classes: classes.size,
      matches: rank(diatonic, pairHits).map((major) => ({
        kind: 'diatonic',
        major,
        minor: relativeKey(major),
      })),
    };
  }

  const minors = MINOR_TONICS.map((tonic): KeyRef => ({ tonic, mode: 'minor' })).sort(bySignature);
  const leading: KeyMatch[] = [];
  for (const minor of rank(minors, (key) => triadHits(key, classes))) {
    // Nur mit Leitton: Die erhöhte 7. Stufe muss dabei sein, die erhöhte 6. darf es.
    const leadingTone = keyScale(minor, 'melodic')[6];
    if (leadingTone === undefined || !classes.has(chromaOf(leadingTone))) continue;
    const all = keyPitchClasses(minor);
    const allChromas = scaleChromas(minor, all);
    if (!notes.every((c) => allChromas.has(c))) continue;
    const natural = scaleChromas(minor);
    const raised = all.filter((pc) => !natural.has(chromaOf(pc)) && classes.has(chromaOf(pc)));
    leading.push({ kind: 'leadingTone', minor, raised });
  }
  if (leading.length > 0) return { classes: classes.size, matches: leading };

  const near: KeyMatch[] = [];
  if (classes.size < NEAR_MIN_CLASSES) return { classes: classes.size, matches: near };
  for (const major of rank(majors, pairHits)) {
    const scale = scaleChromas(major);
    const foreign = notes.filter((c) => !scale.has(c));
    const [only] = foreign;
    if (foreign.length !== 1 || only === undefined) continue;
    // Fremde Töne heißen wie auf der Klaviatur (Cis, Es, Fis, As, B).
    const outside = pitchClassOf(midiToNote(60 + only));
    near.push({ kind: 'near', major, minor: relativeKey(major), outside });
  }
  return { classes: classes.size, matches: near };
}
