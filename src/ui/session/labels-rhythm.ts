import { t } from '@/content/i18n';
import {
  parseDictationItem,
  rhythmDictation,
  type RhythmDictationQuestion,
} from '@/exercises/rhythm/dictation';
import { isTapAnswer } from '@/exercises/rhythm/tapping';
import {
  parseTimingItem,
  timingResult,
  type RhythmTimingQuestion,
} from '@/exercises/rhythm/timing';
import { parseTheoryRhythmItem, type TheoryRhythmQuestion } from '@/exercises/theory/rhythm';
import { parseStaffItem, type StaffQuestion } from '@/exercises/theory/staff';
import type { BaseQuestion, ExerciseId, ItemKey } from '@/exercises/types';
import { cellNotes, isCellId, type RhythmNote } from '@/theory/rhythm';
import type { NoteNames } from '@/ui/hooks/useNoteNames';

/** Notenwert-Code (`q.`, `8` …) → Textschlüssel (Punkte sind in Textschlüsseln nicht erlaubt). */
type ValueKey = 'w' | 'h' | 'q' | 'e' | 's' | 'hd' | 'qd' | 'ed';
const VALUE_KEYS: Record<string, ValueKey> = {
  w: 'w',
  h: 'h',
  q: 'q',
  '8': 'e',
  '16': 's',
  'h.': 'hd',
  'q.': 'qd',
  '8.': 'ed',
};
type RestKey = 'w' | 'h' | 'q' | 'e' | 's';
const PLURAL: Record<string, string> = {
  w: 'Ganze',
  h: 'Halbe',
  q: 'Viertel',
  '8': 'Achtel',
  '16': 'Sechzehntel',
};

export function valueName(code: string): string {
  const key = VALUE_KEYS[code];
  return key ? t(`session.noteValues.${key}`) : code;
}

function valueAcc(code: string): string {
  const key = VALUE_KEYS[code];
  return key ? t(`session.noteValuesAcc.${key}`) : code;
}

function valueDat(code: string): string {
  const key = VALUE_KEYS[code];
  return key ? t(`session.noteValuesDat.${key}`) : code;
}

function restName(code: string): string {
  const key = VALUE_KEYS[code] as RestKey | undefined;
  return key && !key.endsWith('d') ? t(`session.restValues.${key}`) : code;
}

const NOTE_CODE: Record<number, string> = { 1: 'w', 2: 'h', 4: 'q', 8: '8', 16: '16' };

function noteWord(note: RhythmNote): string {
  const code = `${NOTE_CODE[note.value] ?? 'q'}${note.dots ? '.' : ''}`;
  const word = note.rest ? restName(code) : valueName(code);
  return note.tie ? `${word} (${t('session.tied')})` : word;
}

const TUPLET_NAMES: Record<number, 'three' | 'five' | 'six' | 'seven'> = {
  3: 'three',
  5: 'five',
  6: 'six',
  7: 'seven',
};

/** Baustein in Worten, z. B. „Achtel, Achtel“ oder „Triole: Achtel, Achtel, Achtel“. */
export function describeCell(id: string): string {
  if (!isCellId(id)) return id;
  const words: string[] = [];
  let group: number | null = null;
  for (const note of cellNotes(id)) {
    let word = noteWord(note);
    if (note.group !== null && note.group !== group && note.tuplet) {
      const name = TUPLET_NAMES[note.tuplet.num];
      word = `${name ? t(`session.tuplets.${name}`) : String(note.tuplet.num)}: ${word}`;
    }
    group = note.group;
    words.push(word);
  }
  return words.join(', ');
}

function meterWhy(meter: string): string {
  switch (meter) {
    case '2/4':
      return t('session.meterWhy.twoFour');
    case '3/4':
      return t('session.meterWhy.threeFour');
    case '4/4':
      return t('session.meterWhy.fourFour');
    default:
      return t('session.meterWhy.sixEight');
  }
}

function barsLabel(count: number): string {
  return count === 1 ? t('session.barsOne') : t('session.barsMany', { count });
}

/** Beschriftungen für Rhythmus, Notenwerte und Notenlesen. null = nicht zuständig. */
export function createRhythmLabels(names: NoteNames) {
  const clef = (c: 'treble' | 'bass') => t(`session.clefs.${c}`);

  const item = (key: ItemKey): string | null => {
    const dict = parseDictationItem(key);
    if (dict) {
      const level = dict.id as Parameters<typeof levelName>[0];
      return t('session.items.rhythmDictation', { level: levelName(level) });
    }
    const timing = parseTimingItem(key);
    if (timing) return t(`session.items.timing.${timing}`);
    const staff = parseStaffItem(key);
    if (staff) {
      return t(staff.kind === 'name' ? 'session.items.staffName' : 'session.items.staffOctave', {
        note: names.midi(staff.pitch),
        clef: clef(staff.clef),
      });
    }
    if (key.startsWith('trhy:meter:')) {
      return t('session.items.meter', { meter: key.slice('trhy:meter:'.length) });
    }
    const theory = parseTheoryRhythmItem(key);
    if (theory) {
      switch (theory.kind) {
        case 'value':
          return t('session.items.noteValue', { value: valueName(theory.code) });
        case 'rest':
          return t('session.items.restValue', { value: restName(theory.code) });
        case 'ratio':
          return t('session.items.ratio', {
            small: PLURAL[theory.small ?? 'q'] ?? '',
            big: valueDat(theory.code),
          });
        case 'missing':
          return t('session.items.missing', { value: valueName(theory.code) });
        default:
          return null;
      }
    }
    return null;
  };

  const choice = (exercise: ExerciseId, value: string, q?: BaseQuestion): string | null => {
    switch (exercise) {
      case 'rhythm.dictation':
        return describeCell(value);
      case 'theory.rhythm': {
        const kind = (q as TheoryRhythmQuestion | undefined)?.kind;
        if (kind === 'rest') return restName(value);
        if (kind === 'value' || kind === 'missing') return valueName(value);
        return value;
      }
      case 'theory.staff': {
        const sq = q as StaffQuestion | undefined;
        if (sq?.kind === 'octave') return names.midi(Number(value));
        return names.pitchClass(
          ['C', '', 'D', '', 'E', 'F', '', 'G', '', 'A', '', 'B'][Number(value)] ?? 'C',
        );
      }
      default:
        return null;
    }
  };

  const solution = (exercise: ExerciseId, q: BaseQuestion): string | null => {
    switch (exercise) {
      case 'rhythm.dictation': {
        const dq = q as RhythmDictationQuestion;
        return t('session.rhythmSolution', {
          meter: dq.rhythm.meter.split(':')[0] ?? dq.rhythm.meter,
          tempo: dq.tempo,
        });
      }
      case 'theory.rhythm': {
        const rq = q as TheoryRhythmQuestion;
        switch (rq.kind) {
          case 'value':
            return valueName(rq.code);
          case 'rest':
            return restName(rq.code);
          case 'ratio':
            return t('session.ratioSolution', {
              count: rq.answer,
              small: PLURAL[rq.small ?? 'q'] ?? '',
              big: valueAcc(rq.code),
            });
          case 'meter':
            return t('session.meterSolution', { meter: rq.answer, why: meterWhy(rq.answer) });
          case 'missing':
            return t('session.missingSolution', {
              value: valueName(rq.code),
              meter: rq.meter ?? '4/4',
            });
        }
        return null;
      }
      case 'theory.staff':
        return names.midi((q as StaffQuestion).pitch);
      case 'rhythm.timing': {
        const tq = q as RhythmTimingQuestion;
        return t('session.timingSolution', {
          what: t(`session.items.timing.${tq.kind}`),
          tempo: tq.tempo,
        });
      }
      default:
        return null;
    }
  };

  const answer = (exercise: ExerciseId, q: BaseQuestion, a: unknown): string | null => {
    if (exercise === 'rhythm.timing') {
      if (!isTapAnswer(a)) return '';
      if (a.taps.length === 0) return t('session.noTaps');
      const result = timingResult(q as RhythmTimingQuestion, a);
      const mean = Math.round(result.stats?.meanMs ?? 0);
      const sd = Math.round(result.stats?.sdMs ?? 0);
      if (result.tendency === 'steady' || result.tendency === null) {
        return t('session.timingAnswerSteady', { hits: result.hits, total: result.total, sd });
      }
      return t('session.timingAnswer', {
        hits: result.hits,
        total: result.total,
        mean: Math.abs(mean),
        direction: mean < 0 ? t('session.tap.early') : t('session.tap.late'),
        sd,
      });
    }
    if (exercise === 'rhythm.dictation') {
      if (!isTapAnswer(a)) return '';
      if (a.taps.length === 0) return t('session.noTaps');
      const review = rhythmDictation.tapReview?.(q as RhythmDictationQuestion, a);
      const lane = review?.lanes[0];
      if (!review || !lane) return '';
      const within = lane.alignment.pairs.filter(
        (p) => Math.abs(p.offset) <= review.tolerance,
      ).length;
      const extra = lane.alignment.extra.length;
      return extra > 0
        ? t('session.tapAnswerExtra', { within, total: lane.targets.length, extra })
        : t('session.tapAnswer', { within, total: lane.targets.length });
    }
    if (exercise === 'theory.rhythm' || exercise === 'theory.staff')
      return typeof a === 'string' ? (choice(exercise, a, q) ?? '') : '';
    return null;
  };

  const prompt = (exercise: ExerciseId, q: BaseQuestion): string | null => {
    switch (exercise) {
      case 'rhythm.dictation': {
        const dq = q as RhythmDictationQuestion;
        return t(dq.input === 'tap' ? 'session.prompts.rhythmTap' : 'session.prompts.rhythmBuild', {
          meter: dq.rhythm.meter.split(':')[0] ?? dq.rhythm.meter,
          bars: barsLabel(dq.rhythm.bars.length),
        });
      }
      case 'rhythm.timing':
        return t(`session.prompts.timing.${(q as RhythmTimingQuestion).kind}`);
      case 'theory.rhythm': {
        const rq = q as TheoryRhythmQuestion;
        switch (rq.kind) {
          case 'value':
            return t('session.prompts.noteValue');
          case 'rest':
            return t('session.prompts.restValue');
          case 'ratio':
            return t('session.prompts.ratio', {
              small: PLURAL[rq.small ?? 'q'] ?? '',
              big: valueAcc(rq.code),
            });
          case 'meter':
            return t('session.prompts.meter');
          case 'missing':
            return t('session.prompts.missing', { meter: rq.meter ?? '4/4' });
        }
        return null;
      }
      case 'theory.staff':
        return (q as StaffQuestion).kind === 'name'
          ? t('session.prompts.staffName')
          : t('session.prompts.staffOctave');
      default:
        return null;
    }
  };

  return { item, choice, solution, answer, prompt };
}

type LevelId =
  | 'quarter'
  | 'eighth'
  | 'rest'
  | 'dotted'
  | 'sixteenth'
  | 'mixed16'
  | 'dotted8'
  | 'syncope'
  | 'tie'
  | 'triplet'
  | 'tuplets'
  | 'quint'
  | 'exam';

function levelName(level: LevelId): string {
  return t(`session.rhythmLevels.${level}`);
}
