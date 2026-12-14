import { toneMusical } from '@/audio/plan';
import type { Rng } from '@/generators/rng';
import { midiOf, type NoteName } from '@/theory/pitch';
import { scaleDef, scaleNotes, type ScaleId } from '@/theory/scales';
import { listParam, pickItem, pickVoice } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import {
  midis,
  parseScaleList,
  placeTonic,
  scaleChromas,
  scaleMusical,
  scaleRanges,
} from './items';

/** Ein Ton ist falsch (um einen Halbton verschoben) oder fehlt ganz. */
export type ScaleFixKind = 'wrong' | 'missing';
/** Stufe 2–7; Grundton und Oktave bleiben immer richtig. */
export type ScaleFixDegree = 2 | 3 | 4 | 5 | 6 | 7;

export const SCALE_FIX_DEGREES: readonly ScaleFixDegree[] = [2, 3, 4, 5, 6, 7];

/** Karte „Falscher/fehlender Ton“, z. B. `scalefix:wrong:3`. */
export function scaleFixItem(kind: ScaleFixKind, degree: ScaleFixDegree): ItemKey {
  return `scalefix:${kind}:${String(degree)}`;
}

export function scaleFixItems(kind: ScaleFixKind): ItemKey[] {
  return SCALE_FIX_DEGREES.map((d) => scaleFixItem(kind, d));
}

export function parseScaleFixItem(
  item: ItemKey,
): { kind: ScaleFixKind; degree: ScaleFixDegree } | null {
  const [prefix, kind, degreeText, rest] = item.split(':');
  if (prefix !== 'scalefix' || rest !== undefined) return null;
  if (kind !== 'wrong' && kind !== 'missing') return null;
  const degree = Number(degreeText);
  return (SCALE_FIX_DEGREES as readonly number[]).includes(degree)
    ? { kind, degree: degree as ScaleFixDegree }
    : null;
}

export interface ScaleFixQuestion extends BaseQuestion {
  kind: ScaleFixKind;
  degree: ScaleFixDegree;
  scale: ScaleId;
  tonic: NoteName;
  /** Was erklingt (mit falschem oder ohne fehlenden Ton). */
  pitches: number[];
  /** Die richtige Tonleiter. */
  correct: number[];
}

/** Siebentönige Tonleitern, Standard: Dur. */
function scaleChoices(config: ExerciseConfig): readonly ScaleId[] {
  const listed = parseScaleList(listParam(config, 'scales')).filter(
    (id) => scaleDef(id).intervals.length === 7,
  );
  return listed.length > 0 ? listed : ['dur'];
}

/**
 * Verschiebt eine Stufe um einen Halbton, sodass der neue Ton nicht zur Tonleiter gehört.
 * Bei zwei Möglichkeiten entscheidet der Zufall (ohne Zufall: tiefer).
 */
export function alterDegree(
  correct: readonly number[],
  scale: ScaleId,
  degree: ScaleFixDegree,
  rng: Rng | null,
): number[] {
  const tonic = correct[0] ?? 60;
  const inScale = scaleChromas(scale);
  const original = correct[degree - 1] ?? tonic;
  const options = [original - 1, original + 1].filter(
    (p) => !inScale.has((((p - tonic) % 12) + 12) % 12),
  );
  const altered = rng && options.length > 1 ? rng.pick(options) : (options[0] ?? original - 1);
  return correct.map((p, i) => (i === degree - 1 ? altered : p));
}

function requireItem(item: ItemKey) {
  const parsed = parseScaleFixItem(item);
  if (!parsed) throw new Error(`Keine Falscher-Ton-Karte: ${item}`);
  return parsed;
}

function build(
  item: ItemKey,
  voice: ScaleFixQuestion['voice'],
  scale: ScaleId,
  tonic: NoteName,
  rng: Rng | null,
): ScaleFixQuestion {
  const { kind, degree } = requireItem(item);
  const correct = midis(scaleNotes(tonic, scale));
  const pitches =
    kind === 'wrong'
      ? alterDegree(correct, scale, degree, rng)
      : correct.filter((_, i) => i !== degree - 1);
  return { item, voice, kind, degree, scale, tonic, pitches, correct };
}

/**
 * Falscher oder fehlender Ton: Eine Tonleiter erklingt aufwärts, ein Ton ist um einen Halbton
 * verschoben oder fehlt. Welche Stufe ist es? Parameter `scales`: siebentönige Tonleitern.
 */
export const scaleWrongNote: ExerciseLogic<ScaleFixQuestion, ItemKey> = {
  id: 'scale.wrongNote',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => [...scaleFixItems('wrong'), ...scaleFixItems('missing')],
  isItem: (item) => parseScaleFixItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const voice = pickVoice(config, rng);
    const scale = rng.pick(scaleChoices(config));
    const tonic = placeTonic(rng, scaleRanges(config.register, voice), { above: 12 });
    return build(item, voice, scale, tonic, rng);
  },

  example(item) {
    return build(item, 'piano', 'dur', 'C4', null);
  },

  choices(config: ExerciseConfig, q) {
    return (config.answerItems ?? config.items)
      .map((item) => ({ item, parsed: parseScaleFixItem(item) }))
      .filter(({ parsed }) => parsed?.kind === q.kind)
      .sort((a, b) => (a.parsed?.degree ?? 0) - (b.parsed?.degree ?? 0))
      .map(({ item }) => item);
  },

  solution: (q) => q.item,

  evaluate(q, answer) {
    const correct = answer === q.item;
    if (correct) return { correct, score: 1 };
    if (parseScaleFixItem(answer) === null) return { correct, score: 0 };
    return { correct, score: 0, confusion: { expected: q.item, given: answer } };
  },

  playback(q) {
    return {
      main: scaleMusical(q.pitches),
      reference: toneMusical(midiOf(q.tonic)),
      solution: scaleMusical(q.correct),
      canArpeggiate: false,
      tempo: 90,
    };
  },

  // „Deine Antwort“ lässt sich nicht sinnvoll hören; „Richtige Antwort“ spielt die richtige Tonleiter.
  answerPlayback: () => null,

  similarity(a, b) {
    const x = parseScaleFixItem(a);
    const y = parseScaleFixItem(b);
    if (!x || !y) return 0;
    if (a === b) return 1;
    if (x.kind !== y.kind) return 0.1;
    return Math.abs(x.degree - y.degree) === 1 ? 0.6 : 0.3;
  },

  rtThresholdMs: () => 4000,
};
