import type { PitchedVoice } from '@/audio/types';
import { t } from '@/content/i18n';
import { hearingItems, hearingSequence, mostSimilar } from '../hearing';
import {
  EXAM_CONDITIONS,
  EXAM_UNIT_PASS,
  partQuestions,
  TRIAL_CONDITIONS,
  type ExamPart,
} from '../exam';
import type { ExerciseId, ItemKey, ParamValue } from '@/exercises/types';
import type {
  ExamUnitDef,
  ExerciseInfo,
  ExerciseInfoLookup,
  LessonKind,
  LessonSpec,
  StageDef,
  UnitDef,
} from './types';

export const MILESTONE_ID = 'meilenstein';
export const PASS_LESSON = 0.8;
export const PASS_MILESTONE = 0.85;

/** Fragen pro Lektion (KURSE.md, Abschnitt 1.1). */
export const QUESTIONS: Record<LessonKind, number> = {
  intro: 8,
  practice: 12,
  vary: 12,
  mix: 15,
  tempo: 12,
  milestone: 15,
};

/** Ab so vielen neuen Karten ist eine Einheit „groß“ und bekommt zwei Lektionen mehr. */
export const LARGE_UNIT = 6;
/** Höchstens so viele Karten werden in einer Kennenlernen-Lektion eingeführt. */
export const INTRO_GROUP = 4;

const VARY_VOICES: readonly PitchedVoice[] = ['piano', 'epiano', 'organ', 'sine'];
const MILESTONE_VOICES: readonly PitchedVoice[] = ['piano', 'epiano'];

const KIND_TITLE: Record<LessonKind, Parameters<typeof t>[0]> = {
  intro: 'lesson.kind.intro',
  practice: 'lesson.kind.practice',
  vary: 'lesson.kind.vary',
  mix: 'lesson.kind.mix',
  tempo: 'lesson.kind.tempo',
  milestone: 'lesson.kind.milestone',
};

/** Titel einer Lektion; die Nummer hängt mit geschütztem Leerzeichen am Wort (D-138). */
export function lessonKindTitle(kind: LessonKind, n?: number): string {
  const base = t(KIND_TITLE[kind]);
  return n === undefined ? base : `${base}\u00a0${String(n)}`;
}

function unique(items: Iterable<ItemKey>): ItemKey[] {
  return [...new Set(items)];
}

function chunk<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** Alle Karten, die eine Einheit abdeckt (für Springen-Tests und Gold). */
export function unitItems(unit: UnitDef): ItemKey[] {
  // Prüfungs-Einheiten führen keine eigenen Karten ein: Gold gibt es dort nicht.
  if (unit.exam) return [];
  if (unit.kind === 'custom') return unique((unit.stages ?? []).flatMap((s) => s.items));
  return unique([...unit.newItems, ...(unit.pool ?? [])]);
}

/** Was vor dieser Einheit in derselben Übung schon dran war. */
export function knownItems(units: readonly UnitDef[], index: number): ItemKey[] {
  const unit = units[index];
  if (!unit) return [];
  return unique(
    units
      .slice(0, index)
      .filter((u) => u.exercise === unit.exercise)
      .flatMap((u) => unitItems(u)),
  );
}

/**
 * Bekannte Karten, die beim Üben mitkommen: festgelegt oder die ähnlichsten (max. 3).
 * Hat die Einheit einen eigenen Pool, kommen nur Karten aus diesem Pool in Frage.
 */
export function relatedItems(
  unit: UnitDef,
  known: readonly ItemKey[],
  info: ExerciseInfo,
): ItemKey[] {
  if (unit.related) return [...unit.related];
  const { pool } = unit;
  const candidates = known.filter(
    (k) => !unit.newItems.includes(k) && (pool === undefined || pool.includes(k)),
  );
  const scored = candidates
    .map((item) => ({
      item,
      score: Math.max(...unit.newItems.map((n) => info.similarity(n, item))),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map((x) => x.item);
}

function weightsFor(
  items: readonly ItemKey[],
  heavy: readonly ItemKey[],
  heavyWeight: number,
): Record<ItemKey, number> {
  return Object.fromEntries(items.map((i) => [i, heavy.includes(i) ? heavyWeight : 1]));
}

interface Draft {
  kind: LessonKind;
  title: string;
  items: readonly ItemKey[];
  answerItems?: readonly ItemKey[];
  weights?: Record<ItemKey, number>;
  voices?: readonly PitchedVoice[] | 'default';
  register?: LessonSpec['register'];
  params?: Readonly<Record<string, ParamValue>>;
  questions?: number;
  hearing?: readonly ItemKey[];
  rtGoalMs?: number | null;
}

function finish(drafts: readonly Draft[], exercise: ExerciseId, unit: UnitDef): LessonSpec[] {
  let n = 0;
  return drafts.map((d) => {
    const milestone = d.kind === 'milestone';
    if (!milestone) n += 1;
    const spec: LessonSpec = {
      id: milestone ? MILESTONE_ID : String(n),
      kind: d.kind,
      title: d.title,
      exercise,
      items: d.items,
      voices: unit.fixed?.voices ?? d.voices ?? 'default',
      register: unit.fixed?.register ?? d.register ?? 'normal',
      questions: d.questions ?? QUESTIONS[d.kind],
      passAt: milestone
        ? (unit.passAt?.milestone ?? PASS_MILESTONE)
        : (unit.passAt?.lesson ?? PASS_LESSON),
      hearing: d.hearing ?? [],
      tempo: d.kind === 'tempo' || (milestone && d.rtGoalMs != null),
      rtGoalMs: d.rtGoalMs ?? (d.kind === 'tempo' ? (unit.tempoGoalMs ?? null) : null),
      maxReplays: milestone ? (unit.milestoneReplays ?? 1) : null,
      allowSlower: !milestone,
    };
    if (d.answerItems) spec.answerItems = d.answerItems;
    if (d.weights) spec.weights = d.weights;
    const params = d.params ?? unit.params;
    if (params) spec.params = params;
    return spec;
  });
}

function fromStage(stage: StageDef, info: ExerciseInfo, known: readonly ItemKey[]): Draft {
  const draft: Draft = {
    kind: stage.kind,
    title: stage.title,
    items: stage.items,
  };
  if (stage.answerItems) draft.answerItems = stage.answerItems;
  if (stage.questions !== undefined) draft.questions = stage.questions;
  if (stage.register) draft.register = stage.register;
  if (stage.voices) draft.voices = stage.voices;
  if (stage.params) draft.params = stage.params;
  if (stage.rtGoalMs !== undefined) draft.rtGoalMs = stage.rtGoalMs;
  if (stage.hearing && info.supportsHearing) {
    draft.hearing = hearingSequence(stage.items, known, (a: ItemKey, b: ItemKey) =>
      info.similarity(a, b),
    );
  }
  return draft;
}

function introDrafts(
  groups: readonly (readonly ItemKey[])[],
  known: readonly ItemKey[],
  info: ExerciseInfo,
): Draft[] {
  const similarity = (a: ItemKey, b: ItemKey) => info.similarity(a, b);
  return groups.map((group, i) => {
    const title = lessonKindTitle('intro', groups.length > 1 ? i + 1 : undefined);
    if (info.supportsHearing) {
      const hearing = hearingSequence(group, known, similarity);
      return { kind: 'intro', title, items: hearingItems(hearing), hearing, register: 'narrow' };
    }
    // Ohne Hörphase: Neues gegen den ähnlichsten Kontrast.
    const items =
      group.length > 1
        ? [...group]
        : unique([...group, ...group.map((g) => mostSimilar(g, known, similarity) ?? g)]);
    return { kind: 'intro', title, items, register: 'narrow' };
  });
}

/**
 * Prüfungs-Einheit: Probeläufe und Prüfungen über die Teile der Einheit. Die letzte Lektion
 * ist der Meilenstein und läuft immer unter Prüfungsbedingungen.
 */
function examLessons(unit: UnitDef, exam: ExamUnitDef): LessonSpec[] {
  if (exam.lessons.length === 0) throw new Error(`${unit.slug}: Prüfungs-Einheit ohne Lektionen`);
  let n = 0;
  return exam.lessons.map((def, i) => {
    const milestone = i === exam.lessons.length - 1;
    if (!milestone) n += 1;
    const chosen = def.parts ? exam.parts.filter((p) => def.parts?.includes(p.id)) : exam.parts;
    const parts: ExamPart[] = chosen.map((p) => {
      const questions = def.questions?.[p.id];
      return questions === undefined ? p : { ...p, questions };
    });
    const first = parts[0];
    if (!first) throw new Error(`${unit.slug}: Lektion „${def.title}“ ohne Teile`);
    const trial = def.trial && !milestone;
    return {
      id: milestone ? MILESTONE_ID : String(n),
      kind: milestone ? 'milestone' : trial ? 'practice' : 'mix',
      title: def.title,
      exercise: first.exercise,
      items: unique(parts.flatMap((p) => p.items)),
      voices: MILESTONE_VOICES,
      register: 'normal',
      questions: partQuestions(parts),
      passAt: milestone
        ? (unit.passAt?.milestone ?? EXAM_UNIT_PASS)
        : (unit.passAt?.lesson ?? EXAM_UNIT_PASS),
      hearing: [],
      tempo: false,
      rtGoalMs: null,
      maxReplays: null,
      allowSlower: false,
      exam: {
        profile: exam.profile,
        parts,
        conditions: trial ? TRIAL_CONDITIONS : EXAM_CONDITIONS,
      },
    };
  });
}

/**
 * Lektions-Baukasten: baut aus einer Einheit die Lektionen samt Meilenstein.
 * `units` sind die verfügbaren Einheiten des Kurses in Reihenfolge.
 */
export function buildLessons(
  units: readonly UnitDef[],
  index: number,
  lookup: ExerciseInfoLookup,
): LessonSpec[] {
  const unit = units[index];
  if (!unit) throw new Error(`Keine Einheit an Position ${String(index)}`);
  if (unit.exam) return examLessons(unit, unit.exam);
  const info = lookup(unit.exercise);
  const known = knownItems(units, index);
  const fresh = [...unit.newItems];

  if (unit.kind === 'custom') {
    const stages = unit.stages ?? [];
    if (stages.at(-1)?.kind !== 'milestone') {
      throw new Error(`${unit.slug}: letzte Lektion muss der Meilenstein sein`);
    }
    return finish(
      stages.map((s) => fromStage(s, info, known)),
      unit.exercise,
      unit,
    );
  }

  const related = relatedItems(unit, known, info);
  const pool = unique(unit.pool ?? [...known, ...fresh]);
  const practiceItems = unique([...fresh, ...related]);
  const drafts: Draft[] = [];

  if (fresh.length > 0) {
    const groups =
      unit.introGroups ?? (fresh.length >= LARGE_UNIT ? chunk(fresh, INTRO_GROUP) : [fresh]);
    drafts.push(...introDrafts(groups, known, info));
  }

  if (unit.kind === 'standard') {
    const large = fresh.length >= LARGE_UNIT;
    const practiceWeights = weightsFor(practiceItems, fresh, 2);
    drafts.push({
      kind: 'practice',
      title: lessonKindTitle('practice', large ? 1 : undefined),
      items: practiceItems,
      weights: practiceWeights,
    });
    if (large) {
      drafts.push({
        kind: 'practice',
        title: lessonKindTitle('practice', 2),
        items: practiceItems,
        weights: practiceWeights,
        voices: MILESTONE_VOICES,
      });
    }
    drafts.push({
      kind: 'vary',
      title: lessonKindTitle('vary'),
      items: practiceItems,
      weights: practiceWeights,
      register: 'wide',
      voices: VARY_VOICES,
    });
    drafts.push({
      kind: 'mix',
      title: lessonKindTitle('mix'),
      items: pool,
      weights: weightsFor(pool, fresh, 3),
    });
  } else {
    const registers = ['normal', 'wide', 'normal'] as const;
    registers.forEach((register, i) => {
      drafts.push({
        kind: 'mix',
        title: lessonKindTitle('mix', i + 1),
        items: pool,
        weights: weightsFor(pool, fresh, 2),
        register,
        voices: i === 1 ? VARY_VOICES : 'default',
      });
    });
  }

  drafts.push({
    kind: 'tempo',
    title: lessonKindTitle('tempo'),
    items: pool,
    weights: weightsFor(pool, fresh, 2),
  });
  drafts.push({
    kind: 'milestone',
    title: lessonKindTitle('milestone'),
    items: pool,
    weights: { ...weightsFor(pool, related, 2), ...weightsFor(fresh, fresh, 3) },
    voices: MILESTONE_VOICES,
  });

  return finish(drafts, unit.exercise, unit);
}

export function findLesson(lessons: readonly LessonSpec[], id: string): LessonSpec | null {
  return lessons.find((l) => l.id === id) ?? null;
}
