import { sequenceMusical } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import { spelledScore, type Score } from '@/theory/notation';
import { midiOf, withOctave, type NoteName } from '@/theory/pitch';
import { isScaleId, scaleDef, scaleNotes, type ScaleId } from '@/theory/scales';
import { pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import { maxAccidentals } from './spelled';

/**
 * Tonleitern im Notenbild (Kurs „Musiklehre“, Einheit 20): `tscale:<Skala>`.
 * Die Leiter steht aufwärts als ganze Noten auf einem beliebigen Grundton, mit Vorzeichen vor den
 * Noten (ohne Vorzeichnung): Das Muster der Ganz- und Halbtöne entscheidet.
 */
export const THEORY_SCALES = [
  'dur',
  'moll',
  'mollHarmonisch',
  'mollMelodisch',
  'dorisch',
  'phrygisch',
  'lydisch',
  'mixolydisch',
  'lokrisch',
  'pentaDur',
  'pentaMoll',
  'blues',
] as const satisfies readonly ScaleId[];

const TONICS = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'Bb', 'Eb', 'F#'] as const;

export interface TheoryScaleQuestion extends BaseQuestion {
  scale: ScaleId;
  notes: NoteName[];
}

export function theoryScaleItem(scale: ScaleId): ItemKey {
  return `tscale:${scale}`;
}

export function parseTheoryScaleItem(item: ItemKey): ScaleId | null {
  const [prefix, id, extra] = item.split(':');
  if (prefix !== 'tscale' || id === undefined || extra !== undefined || !isScaleId(id)) return null;
  return (THEORY_SCALES as readonly string[]).includes(id) ? id : null;
}

/** Höchstens so viele Töne der Leiter dürfen ein Vorzeichen tragen (kein Es-Phrygisch mit 7 ♭). */
const MAX_ALTERED = 5;

/** Wie viele verschiedene Töne der Leiter ein Vorzeichen tragen. */
function alteredCount(notes: readonly NoteName[]): number {
  return new Set(notes.filter((n) => /^[A-G](#|b)/.test(n)).map((n) => n.replace(/\d+$/, ''))).size;
}

/**
 * Grundton so, dass die Leiter mit höchstens einem Vorzeichen je Note und höchstens
 * {@link MAX_ALTERED} alterierten Tönen im System liegt.
 */
function scaleOn(scale: ScaleId, rng: Rng | null): NoteName[] {
  const tonics = rng ? rng.shuffle(TONICS) : [...TONICS];
  for (const tonic of tonics) {
    const start = withOctave(tonic, midiOf(withOctave(tonic, 4)) > 67 ? 3 : 4);
    const notes = scaleNotes(start, scale);
    if (maxAccidentals(notes) <= 1 && alteredCount(notes) <= MAX_ALTERED) return notes;
  }
  return scaleNotes('C4', scale);
}

function build(item: ItemKey, rng: Rng | null, config: ExerciseConfig | null): TheoryScaleQuestion {
  const scale = parseTheoryScaleItem(item);
  if (!scale) throw new Error(`Keine Tonleiter-Karte: ${item}`);
  return {
    item,
    voice: config && rng ? pickVoice(config, rng) : 'piano',
    scale,
    notes: scaleOn(scale, rng),
  };
}

export const theoryScale: ExerciseLogic<TheoryScaleQuestion, string> = {
  id: 'theory.scale',
  answerMode: 'choice',
  supportsHearing: false,

  allItems: () => THEORY_SCALES.map(theoryScaleItem),
  isItem: (item) => parseTheoryScaleItem(item) !== null,

  generate(config, rng, ctx) {
    return build(pickItem(config, rng, ctx), rng, config);
  },

  example(item) {
    return build(item, createRng(20), null);
  },

  choices(config, q) {
    const ids = (config.answerItems ?? config.items)
      .map(parseTheoryScaleItem)
      .filter((id): id is ScaleId => id !== null);
    const values = [...new Set(ids.includes(q.scale) ? ids : [...ids, q.scale])];
    return values.sort(
      (a, b) =>
        (THEORY_SCALES as readonly string[]).indexOf(a) -
        (THEORY_SCALES as readonly string[]).indexOf(b),
    );
  },

  solution: (q) => q.scale,

  evaluate(q, answer) {
    const correct = answer === q.scale;
    return { correct, score: correct ? 1 : 0 };
  },

  playback: (q) => ({
    main: sequenceMusical(q.notes.map(midiOf), 0.6),
    canArpeggiate: false,
    tempo: 100,
    autoPlay: false,
  }),

  answerPlayback(q, answer) {
    if (!isScaleId(answer)) return null;
    const start = q.notes[0] ?? 'C4';
    return sequenceMusical(scaleNotes(start, answer).map(midiOf), 0.6);
  },

  notation: (q): Score =>
    spelledScore('treble', [q.notes.map((n) => ({ names: [n] }))], { end: 'none' }),

  similarity(a, b) {
    if (a === b) return 1;
    const x = parseTheoryScaleItem(a);
    const y = parseTheoryScaleItem(b);
    if (!x || !y) return 0;
    const p = scaleDef(x).intervals;
    const r = scaleDef(y).intervals;
    if (p.length !== r.length) return 0.3;
    const differ = p.filter((iv, i) => r[i] !== iv).length;
    return differ <= 1 ? 0.85 : differ === 2 ? 0.6 : 0.35;
  },

  rtThresholdMs: () => 9000,
};
