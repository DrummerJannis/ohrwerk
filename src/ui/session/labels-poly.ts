import { t } from '@/content/i18n';
import { parseCountItem, type CountQuestion } from '@/exercises/poly/count';
import {
  parseMiddleItem,
  type MiddleDirection,
  type MiddleVoiceQuestion,
} from '@/exercises/poly/middle-voice';
import {
  parseMotionItem,
  parseMotionSequenceItem,
  type Motion,
  type MotionQuestion,
} from '@/exercises/poly/motion';
import { parsePartItem, type Part, type WhichVoiceQuestion } from '@/exercises/poly/which-voice';
import type { BaseQuestion, ExerciseId, ItemKey } from '@/exercises/types';
import type { NoteNames } from '@/ui/hooks/useNoteNames';

const INDEX: Record<Part, number> = { b: 0, t: 1, a: 2, s: 3 };

/** Beschriftungen des mehrstimmigen Hörens (Phase 11). `null` = nicht zuständig. */
export function createPolyLabels(names: NoteNames) {
  const notes = (pitches: readonly number[]) => pitches.map((p) => names.midi(p)).join(' ');
  const line = (pitches: readonly number[]) => pitches.map((p) => names.midi(p)).join(' → ');
  const motion = (m: Motion) => t(`polyQ.motions.${m}`);
  const part = (p: Part) => t(`polyQ.parts.${p}`);
  const middle = (d: MiddleDirection) => t(`polyQ.middle.${d}`);

  const item = (key: ItemKey): string | null => {
    const count = parseCountItem(key);
    if (count !== null) return t('polyQ.items.count', { count });
    const single = parseMotionItem(key);
    if (single) return t(`polyQ.motionNames.${single}`);
    const length = parseMotionSequenceItem(key);
    if (length !== null) return t('polyQ.items.motionseq', { count: length });
    const p = parsePartItem(key);
    if (p) return t('polyQ.partItem', { part: part(p) });
    const d = parseMiddleItem(key);
    if (d) return t(`polyQ.middleItem.${d}`);
    return null;
  };

  const choice = (exercise: ExerciseId, value: string): string | null => {
    switch (exercise) {
      case 'poly.count': {
        const count = parseCountItem(value);
        return count === null ? value : t('polyQ.items.count', { count });
      }
      case 'poly.motion': {
        const m = parseMotionItem(value);
        return m ? motion(m) : value;
      }
      case 'poly.whichVoice': {
        const p = parsePartItem(value);
        return p ? part(p) : value;
      }
      case 'poly.middleVoice': {
        const d = parseMiddleItem(value);
        return d ? middle(d) : value;
      }
      default:
        return null;
    }
  };

  const prompt = (exercise: ExerciseId, q: BaseQuestion): string | null => {
    switch (exercise) {
      case 'poly.count':
        return t('polyQ.prompts.count');
      case 'poly.motion':
        return parseMotionSequenceItem(q.item) === null
          ? t('polyQ.prompts.motion')
          : t('polyQ.prompts.motionseq');
      case 'poly.whichVoice':
        return (q as WhichVoiceQuestion).inner
          ? t('polyQ.prompts.whichOuter')
          : t('polyQ.prompts.whichVoice');
      case 'poly.middleVoice':
        return t('polyQ.prompts.middle');
      default:
        return null;
    }
  };

  const solution = (exercise: ExerciseId, q: BaseQuestion): string | null => {
    switch (exercise) {
      case 'poly.count': {
        const cq = q as CountQuestion;
        return t('polyQ.solutions.count', { count: cq.count, notes: notes(cq.pitches) });
      }
      case 'poly.motion': {
        const mq = q as MotionQuestion;
        const lower = line(mq.lower);
        const upper = line(mq.upper);
        if (parseMotionSequenceItem(mq.item) === null) {
          const m = mq.motions[0] ?? 'parallel';
          return t('polyQ.solutions.motion', {
            motion: t(`polyQ.motionNames.${m}`),
            lower,
            upper,
          });
        }
        return t('polyQ.solutions.motionseq', {
          motions: mq.motions.map(motion).join(' – '),
          lower,
          upper,
        });
      }
      case 'poly.whichVoice': {
        const wq = q as WhichVoiceQuestion;
        const at = (p: Part) => ({
          from: names.midi(wq.first[INDEX[p]] ?? 60),
          to: names.midi(wq.second[INDEX[p]] ?? 60),
        });
        const main = at(wq.part);
        if (!wq.inner) return t('polyQ.solutions.part', { part: part(wq.part), ...main });
        const inner = at(wq.inner);
        return t('polyQ.solutions.partInner', {
          part: part(wq.part),
          ...main,
          inner: part(wq.inner),
          innerFrom: inner.from,
          innerTo: inner.to,
        });
      }
      case 'poly.middleVoice': {
        const vq = q as MiddleVoiceQuestion;
        return t('polyQ.solutions.middle', {
          direction: middle(vq.direction),
          from: names.midi(vq.first[1] ?? 60),
          to: names.midi(vq.second[1] ?? 60),
        });
      }
      default:
        return null;
    }
  };

  return { item, choice, prompt, solution };
}
