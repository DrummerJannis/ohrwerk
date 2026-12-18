import type { AbSide, AbTask, EffectSpec } from '@/audio/effects';
import { t } from '@/content/i18n';
import { parseCompItem } from '@/exercises/eng/compression';
import { parseDistortionItem, parseFxItem, type FxKind } from '@/exercises/eng/distortion';
import { parseEqItem } from '@/exercises/eng/eq';
import { isLevelAnswer, parseLevelItem } from '@/exercises/eng/level';
import { PAN_VALUES, parsePanItem, type PanPosition } from '@/exercises/eng/pan';
import { parseReverbItem } from '@/exercises/eng/reverb';
import type { EngQuestion } from '@/exercises/eng/shared';
import type { BaseQuestion, ExerciseId, ItemKey } from '@/exercises/types';

/** Frequenz lesbar: „250 Hz“, „1 kHz“, „1,25 kHz“. */
export function formatHz(hz: number): string {
  if (hz < 1000) return `${String(hz)} Hz`;
  return `${String(hz / 1000).replace('.', ',')} kHz`;
}

const SIDE_NAMES: Record<AbSide, string> = { a: 'A', b: 'B' };

function isSide(value: unknown): value is AbSide {
  return value === 'a' || value === 'b';
}

/** Der (erste) Effekt einer Art auf einer Seite. */
function effectOf<T extends EffectSpec['type']>(
  task: AbTask,
  side: AbSide,
  type: T,
): Extract<EffectSpec, { type: T }> | undefined {
  return task[side].find((e): e is Extract<EffectSpec, { type: T }> => e.type === type);
}

/** Stellung eines Panoramawerts (nächste der fünf Stellungen). */
function panPosition(pan: number): PanPosition {
  let best: PanPosition = 'c';
  for (const [position, value] of Object.entries(PAN_VALUES) as [PanPosition, number][]) {
    if (Math.abs(value - pan) < Math.abs(PAN_VALUES[best] - pan)) best = position;
  }
  return best;
}

/** Beschriftungen des tontechnischen Hörens (Phase 11). `null` = nicht zuständig. */
export function createEngLabels() {
  const fxName = (fx: FxKind) => t(`engQ.fx.${fx}`);

  const item = (key: ItemKey): string | null => {
    const eq = parseEqItem(key);
    if (eq) {
      return t(`engQ.eqItem.${eq.direction}`, {
        set: t(`engQ.sets.${eq.set}`),
        freq: formatHz(eq.freq),
      });
    }
    const db = parseLevelItem(key);
    if (db !== null) return t('engQ.levelItem', { db });
    const pan = parsePanItem(key);
    if (pan) return t('engQ.panItem', { position: t(`engQ.panLower.${pan}`) });
    const reverb = parseReverbItem(key);
    if (reverb) return t(`engQ.reverbItem.${reverb}`);
    const comp = parseCompItem(key);
    if (comp) return t(`engQ.compItem.${comp}`);
    const dist = parseDistortionItem(key);
    if (dist?.family === 'dist') return t(`engQ.distItem.${dist.level}`);
    if (dist?.family === 'fx') return t('engQ.fxItem', { fx: fxName(dist.fx) });
    return null;
  };

  const choice = (exercise: ExerciseId, value: string): string | null => {
    if (!exercise.startsWith('eng.')) return null;
    if (isSide(value)) return SIDE_NAMES[value];
    if (isLevelAnswer(value)) return t(`engQ.level.${value}`);
    const eq = parseEqItem(value);
    if (eq) return formatHz(eq.freq);
    const pan = parsePanItem(value);
    if (pan) return t(`engQ.pan.${pan}`);
    const fx = parseFxItem(value);
    if (fx) return fxName(fx);
    return value;
  };

  const prompt = (exercise: ExerciseId, q: BaseQuestion): string | null => {
    switch (exercise) {
      case 'eng.eq':
        return parseEqItem(q.item)?.direction === 'down'
          ? t('engQ.prompts.eqDown')
          : t('engQ.prompts.eqUp');
      case 'eng.level':
        return t('engQ.prompts.level');
      case 'eng.pan':
        return t('engQ.prompts.pan');
      case 'eng.reverb': {
        const kind = parseReverbItem(q.item);
        if (kind === 'amount') return t('engQ.prompts.reverbAmount');
        if (kind === 'length') return t('engQ.prompts.reverbLength');
        return t('engQ.prompts.reverbWhich');
      }
      case 'eng.compression':
        return t('engQ.prompts.comp');
      case 'eng.distortion':
        return parseDistortionItem(q.item)?.family === 'fx'
          ? t('engQ.prompts.fx')
          : t('engQ.prompts.dist');
      default:
        return null;
    }
  };

  const fxDetail = (task: AbTask, fx: FxKind): string => {
    switch (fx) {
      case 'eq': {
        const eq = effectOf(task, 'b', 'eq');
        return t('engQ.solutions.fxDetail.eq', {
          freq: formatHz(eq?.freq ?? 1000),
          db: Math.abs(eq?.gainDb ?? 0),
        });
      }
      case 'level': {
        const db = effectOf(task, 'b', 'gain')?.db ?? 0;
        return t('engQ.solutions.fxDetail.level', {
          db: Math.abs(db),
          dir: t(`engQ.levelLower.${db >= 0 ? 'louder' : 'quieter'}`),
        });
      }
      case 'pan': {
        const pan = effectOf(task, 'b', 'pan')?.pan ?? 0;
        return t('engQ.solutions.fxDetail.pan', {
          position: t(`engQ.panLower.${panPosition(pan)}`),
        });
      }
      default:
        return t(`engQ.solutions.fxDetail.${fx}`);
    }
  };

  const solution = (exercise: ExerciseId, q: BaseQuestion): string | null => {
    if (!exercise.startsWith('eng.')) return null;
    const eng = q as EngQuestion;
    const task = eng.task;
    const side = isSide(eng.answer) ? SIDE_NAMES[eng.answer] : '';
    switch (exercise) {
      case 'eng.eq': {
        const key = parseEqItem(q.item);
        const effect = effectOf(task, 'b', 'eq');
        if (!key || !effect) return null;
        return t('engQ.solutions.eq', {
          set: t(`engQ.sets.${key.set}`),
          freq: formatHz(key.freq),
          db: Math.abs(effect.gainDb),
          dir: t(`engQ.solutions.eqDirs.${key.direction}`),
        });
      }
      case 'eng.level': {
        const db = parseLevelItem(q.item) ?? 0;
        const dir = isLevelAnswer(eng.answer) ? eng.answer : 'louder';
        return t('engQ.solutions.level', { db, dir: t(`engQ.levelLower.${dir}`) });
      }
      case 'eng.pan': {
        const pan = parsePanItem(q.item) ?? 'c';
        return t('engQ.solutions.pan', { position: t(`engQ.panLower.${pan}`) });
      }
      case 'eng.reverb': {
        const kind = parseReverbItem(q.item);
        if (!isSide(eng.answer)) return null;
        const more = effectOf(task, eng.answer, 'reverb');
        const less = effectOf(task, eng.answer === 'a' ? 'b' : 'a', 'reverb');
        if (kind === 'amount' && more && less) {
          return t('engQ.solutions.reverbAmount', {
            side,
            more: Math.round(more.mix * 100),
            less: Math.round(less.mix * 100),
          });
        }
        if (kind === 'length' && more && less) {
          return t('engQ.solutions.reverbLength', {
            side,
            long: more.seconds,
            short: less.seconds,
          });
        }
        return t('engQ.solutions.reverbWhich', { side });
      }
      case 'eng.compression': {
        if (!isSide(eng.answer)) return null;
        const comp = effectOf(task, eng.answer, 'compress');
        return t('engQ.solutions.comp', {
          side,
          ratio: comp?.ratio ?? 0,
          threshold: comp?.threshold ?? 0,
        });
      }
      case 'eng.distortion': {
        const fx = parseFxItem(q.item);
        if (fx) return t('engQ.solutions.fx', { detail: fxDetail(task, fx) });
        return t('engQ.solutions.dist', { side });
      }
      default:
        return null;
    }
  };

  return { item, choice, prompt, solution };
}
