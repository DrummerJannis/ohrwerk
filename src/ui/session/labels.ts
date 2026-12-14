import { useMemo } from 'react';
import { t } from '@/content/i18n';
import { parseChainItem, type ChainQuestion } from '@/exercises/intervals/chain';
import { parseCompareItem, type CompareQuestion } from '@/exercises/intervals/compare';
import { firstPitch, type IntervalQuestion } from '@/exercises/intervals/identify';
import { parseIntervalItem } from '@/exercises/intervals/items';
import { parsePlayItem, type PlayQuestion } from '@/exercises/intervals/play';
import type { BaseQuestion, ExerciseId, ItemKey } from '@/exercises/types';
import { isIntervalId, type IntervalId } from '@/theory/intervals';
import { useNoteNames, type NoteNames } from '@/ui/hooks/useNoteNames';

/** Benennt Karten, Antworten und Lösungen für die Anzeige (nach den Einstellungen). */
export interface Labeler {
  item(item: ItemKey): string;
  /** Beschriftung einer Antwortmöglichkeit. */
  choice(exercise: ExerciseId, value: string): string;
  /** „Richtig war …“ */
  solution(exercise: ExerciseId, q: BaseQuestion): string;
  /** „Deine Antwort: …“ */
  answer(exercise: ExerciseId, q: BaseQuestion, answer: unknown): string;
}

const ARROW = { up: '↑', down: '↓', harmonic: '‖' } as const;

function directionLabel(direction: 'up' | 'down' | 'harmonic'): string {
  return t(`directions.${direction}`);
}

export function createLabeler(names: NoteNames): Labeler {
  const intervalName = (id: string) => (isIntervalId(id) ? names.interval(id) : id);

  const item = (key: ItemKey): string => {
    const interval = parseIntervalItem(key);
    if (interval)
      return `${names.intervalLong(interval.interval)} ${directionLabel(interval.direction)}`;
    const play = parsePlayItem(key);
    if (play) return `${names.intervalLong(play.interval)} ${directionLabel(play.direction)}`;
    const level = parseCompareItem(key);
    if (level) return `${t('practice.levels')}: ${t(`practice.levelNames.${level}`)}`;
    const chain = parseChainItem(key);
    if (chain !== null) return t('practice.chainValue', { value: chain });
    return key;
  };

  const choice = (exercise: ExerciseId, value: string): string => {
    if (exercise === 'interval.compare') {
      return value === 'first' ? t('session.compare.first') : t('session.compare.second');
    }
    return intervalName(value);
  };

  const solution = (exercise: ExerciseId, q: BaseQuestion): string => {
    switch (exercise) {
      case 'interval.identify': {
        const iq = q as IntervalQuestion;
        const first = firstPitch(iq) === iq.low ? iq.lowName : iq.highName;
        const second = first === iq.lowName ? iq.highName : iq.lowName;
        const notes =
          iq.direction === 'harmonic'
            ? `${names.note(iq.lowName)} + ${names.note(iq.highName)}`
            : `${names.note(first)} → ${names.note(second)}`;
        return `${names.intervalLong(iq.interval)} ${directionLabel(iq.direction)} (${notes})`;
      }
      case 'interval.compare': {
        const cq = q as CompareQuestion;
        const bigger =
          cq.first.high - cq.first.low > cq.second.high - cq.second.low ? 'first' : 'second';
        return t('session.compareSolution', {
          bigger: choice(exercise, bigger),
          first: names.intervalLong(cq.first.interval),
          second: names.intervalLong(cq.second.interval),
        });
      }
      case 'interval.play': {
        const pq = q as PlayQuestion;
        return t('session.playSolution', {
          note: names.note(pq.targetName),
          interval: names.intervalLong(pq.interval),
          direction: directionLabel(pq.direction),
          start: names.note(pq.startName),
        });
      }
      case 'interval.chain': {
        const ch = q as ChainQuestion;
        return ch.steps.map((s) => `${intervalName(s.interval)} ${ARROW[s.direction]}`).join(' · ');
      }
      default:
        return q.item;
    }
  };

  const answer = (exercise: ExerciseId, q: BaseQuestion, a: unknown): string => {
    switch (exercise) {
      case 'interval.identify':
      case 'interval.compare':
        return typeof a === 'string' ? choice(exercise, a) : '';
      case 'interval.play':
        return typeof a === 'number' ? names.midi(a) : '';
      case 'interval.chain': {
        const ch = q as ChainQuestion;
        return Array.isArray(a)
          ? (a as string[])
              .map((id, i) => `${intervalName(id)} ${ARROW[ch.steps[i]?.direction ?? 'up']}`)
              .join(' · ')
          : '';
      }
      default:
        return String(a);
    }
  };

  return { item, choice, solution, answer };
}

export function useLabeler(): Labeler {
  const names = useNoteNames();
  return useMemo(() => createLabeler(names), [names]);
}

/** Intervall und Richtung einer Karte (für Eselsbrücken), sonst null. */
export function intervalOfItem(
  key: ItemKey,
): { interval: IntervalId; direction: 'up' | 'down' } | null {
  const interval = parseIntervalItem(key) ?? parsePlayItem(key);
  if (!interval || interval.direction === 'harmonic') return null;
  return { interval: interval.interval, direction: interval.direction };
}
