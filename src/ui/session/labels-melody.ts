import { t } from '@/content/i18n';
import {
  compareDictation,
  isMelodyAnswer,
  parseMelodyDictationItem,
  type MelodyDictationQuestion,
} from '@/exercises/melody/dictation';
import type { BaseQuestion, ExerciseId, ItemKey } from '@/exercises/types';
import { melodyBars, type Melody } from '@/theory/melody';
import type { NoteNames } from '@/ui/hooks/useNoteNames';
import { valueName } from './labels-rhythm';

const VALUE_CODE: Record<number, string> = { 1: 'w', 2: 'h', 4: 'q', 8: '8', 16: '16' };

/** Beschriftungen des Melodiediktats (Phase 8). `null` = nicht zuständig. */
export function createMelodyLabels(names: NoteNames) {
  const bars = (count: number) =>
    count === 1 ? t('session.barsOne') : t('session.barsMany', { count });

  /** Töne Takt für Takt, z. B. „e¹ d¹ c¹ d¹ | e¹ e¹ e¹“ (gebundene Töne einmal). */
  const noteLine = (melody: Melody) =>
    melodyBars(melody)
      .map((bar) =>
        bar
          .filter((e, i) => i === 0 || !(bar[i - 1]?.tie && bar[i - 1]?.pitch === e.pitch))
          .map((e) => (e.pitch === null ? t('melodyQ.rest') : names.note(e.pitch)))
          .join(' '),
      )
      .join(' | ');

  /** Notenwerte Takt für Takt, z. B. „Viertel Viertel Halbe | Ganze“. */
  const rhythmLine = (melody: Melody) =>
    melodyBars(melody)
      .map((bar) =>
        bar
          .map((e) => {
            const name = valueName(`${VALUE_CODE[e.value] ?? 'q'}${e.dots ? '.' : ''}`);
            return e.pitch === null ? `${name} ${t('melodyQ.rest')}` : name;
          })
          .join(' '),
      )
      .join(' | ');

  const item = (key: ItemKey): string | null => {
    const level = parseMelodyDictationItem(key);
    return level ? t(`melodyQ.items.${level.id}` as 'melodyQ.items.three') : null;
  };

  const prompt = (exercise: ExerciseId, q: BaseQuestion): string | null => {
    if (exercise !== 'melody.dictation') return null;
    const mq = q as MelodyDictationQuestion;
    const vars = {
      key: names.key(mq.key),
      meter: mq.meter,
      bars: bars(mq.bars),
      start: mq.starts.map((s) => names.note(s)).join(t('melodyQ.and')),
    };
    const text =
      mq.voices.length > 1 ? t('melodyQ.prompts.two', vars) : t(`melodyQ.prompts.${mq.mode}`, vars);
    // Den Auftakt verrät das Notenbild ohnehin (kurzer erster Takt), also gleich sagen.
    return (mq.voices[0]?.melody.pickup ?? 0) > 0 ? `${text} ${t('melodyQ.pickup')}` : text;
  };

  const solution = (exercise: ExerciseId, q: BaseQuestion): string | null => {
    if (exercise !== 'melody.dictation') return null;
    const mq = q as MelodyDictationQuestion;
    const [upper, lower] = mq.voices;
    if (!upper) return '';
    if (mq.mode === 'rhythm')
      return t('melodyQ.solutionRhythm', { meter: mq.meter, notes: rhythmLine(upper.melody) });
    const notes = lower
      ? t('melodyQ.solutionTwo', { upper: noteLine(upper.melody), lower: noteLine(lower.melody) })
      : noteLine(upper.melody);
    return t('melodyQ.solution', { key: names.key(mq.key), meter: mq.meter, notes });
  };

  const answer = (exercise: ExerciseId, q: BaseQuestion, a: unknown): string | null => {
    if (exercise !== 'melody.dictation') return null;
    const mq = q as MelodyDictationQuestion;
    if (!isMelodyAnswer(a) || a.voices.every((v) => v.length === 0))
      return t('melodyQ.resultEmpty');
    const results = compareDictation(mq, a);
    const sum = (f: (r: (typeof results)[number]) => number) =>
      results.reduce((s, r) => s + f(r), 0);
    const vars = {
      pitch: sum((r) => r.pitchRight),
      rhythm: sum((r) => r.rhythmRight),
      total: sum((r) => r.total),
    };
    if (mq.mode === 'pitch') return t('melodyQ.resultPitch', vars);
    if (mq.mode === 'rhythm') return t('melodyQ.resultRhythm', vars);
    return t('melodyQ.result', vars);
  };

  return { item, prompt, solution, answer };
}
