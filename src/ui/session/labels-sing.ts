import { t } from '@/content/i18n';
import type { DegreeId } from '@/exercises/degrees/items';
import { exerciseLogic } from '@/exercises/registry';
import { parseSingAbsoluteItem, type SingAbsoluteQuestion } from '@/exercises/sing/absolute';
import { parseChordToneItem, type ChordToneQuestion } from '@/exercises/sing/chord-tones';
import { parseSingIntervalItem, type SingIntervalQuestion } from '@/exercises/sing/interval';
import { parseSingMatchItem, type SingMatchQuestion } from '@/exercises/sing/match';
import { parseScaleTriadItem, type ScaleTriadQuestion } from '@/exercises/sing/scale-triad';
import { isSingAnswer, matchSing } from '@/exercises/sing/shared';
import {
  parseLowerVoiceItem,
  parseSightItem,
  type SightReadingQuestion,
} from '@/exercises/sing/sight-reading';
import type { BaseQuestion, ExerciseId, ItemKey } from '@/exercises/types';
import type { Mode } from '@/theory/keys';
import { melodyBars, type Melody } from '@/theory/melody';
import type { NoteName } from '@/theory/pitch';
import type { NoteNames } from '@/ui/hooks/useNoteNames';
import { PITCH_CLASS_NAMES, questionSpeller } from './spelling';

const SING_EXERCISES = new Set([
  'sing.match',
  'sing.interval',
  'interval.sing',
  'sing.scaleTriad',
  'chord.singTones',
  'sing.sightReading',
  'sing.lowerVoice',
  'sing.absolute',
]);

/** Tonklasse 0–11 als Schreibweise für die Anzeige. */

export function isSingExercise(exercise: ExerciseId): boolean {
  return SING_EXERCISES.has(exercise);
}

/** Stufe nach Einstellung (Zahl, Silbe, Tonname) in einer Tonart. */
export type DegreeNamer = (id: DegreeId, tonic: NoteName, mode: Mode) => string;

/** Beschriftungen der Gesangsübungen (Phase 9). `null` = nicht zuständig. */
export function createSingLabels(names: NoteNames, degreeName: DegreeNamer) {
  const modeName = (mode: Mode) => t(`singQ.modes.${mode}`);
  const dirName = (dir: 'up' | 'down') => t(`singQ.dirs.${dir}`);
  const bars = (count: number) =>
    count === 1 ? t('session.barsOne') : t('session.barsMany', { count });

  /** Töne Takt für Takt, gebundene Töne einmal. */
  const noteLine = (melody: Melody) =>
    melodyBars(melody)
      .map((bar) =>
        bar
          .filter((e, i) => i === 0 || !(bar[i - 1]?.tie && bar[i - 1]?.pitch === e.pitch))
          .filter((e) => e.pitch !== null)
          .map((e) => names.note(e.pitch ?? 'C4'))
          .join(' '),
      )
      .join(' | ');
  /** Zieltöne in der Schreibweise der Aufgabe: e – gis – h im E-Dur-Akkord (D-173). */
  const midiList = (exercise: ExerciseId, q: BaseQuestion, pitches: readonly number[]) => {
    const spell = questionSpeller(exercise, q);
    return pitches.map((p) => names.note(spell(p))).join(' – ');
  };

  const pcName = (pc: number) => names.pitchClass(PITCH_CLASS_NAMES[pc] ?? 'C');

  const item = (key: ItemKey): string | null => {
    const abs = parseSingAbsoluteItem(key);
    if (abs !== null) return t('singQ.items.absolute', { note: pcName(abs) });
    const count = parseSingMatchItem(key);
    if (count !== null)
      return count === 1 ? t('singQ.items.matchOne') : t('singQ.items.matchMany', { count });
    const iv = parseSingIntervalItem(key);
    if (iv) {
      const vars = { interval: names.interval(iv.interval), dir: dirName(iv.direction) };
      return iv.variant === 'both'
        ? t('singQ.items.interval', vars)
        : t('singQ.items.intervalTarget', vars);
    }
    const st = parseScaleTriadItem(key);
    if (st) {
      if (st.kind === 'degree')
        return t('singQ.items.degree', {
          degree: degreeName(st.degree, st.mode === 'major' ? 'C4' : 'A3', st.mode),
          mode: modeName(st.mode),
        });
      return t(`singQ.items.${st.kind}`, { mode: modeName(st.mode), dir: dirName(st.direction) });
    }
    const ct = parseChordToneItem(key);
    if (ct)
      return t('singQ.items.chordTone', {
        tone: t(`singQ.tones.${ct.tone}`),
        chord: t(`singQ.chords.${ct.type}`),
      });
    const sight = parseSightItem(key);
    if (sight) return t(`singQ.items.sight.${sight.id}` as 'singQ.items.sight.steps');
    const lower = parseLowerVoiceItem(key);
    if (lower !== null) return t('singQ.items.lower', { bars: bars(lower) });
    return null;
  };

  const prompt = (exercise: ExerciseId, q: BaseQuestion): string | null => {
    switch (exercise) {
      case 'sing.absolute':
        return t('singQ.prompts.absolute', { note: pcName((q as SingAbsoluteQuestion).pc) });
      case 'sing.match': {
        const count = (q as SingMatchQuestion).notes.length;
        return count === 1 ? t('singQ.prompts.matchOne') : t('singQ.prompts.matchMany', { count });
      }
      case 'sing.interval':
      case 'interval.sing': {
        const iq = q as SingIntervalQuestion;
        const vars = {
          interval: names.interval(iq.interval),
          dir: dirName(iq.direction),
          over: t(`singQ.over.${iq.direction}`),
        };
        return iq.variant === 'both'
          ? t('singQ.prompts.interval', vars)
          : t('singQ.prompts.intervalTarget', vars);
      }
      case 'sing.scaleTriad': {
        const sq = q as ScaleTriadQuestion;
        const spec = sq.spec;
        if (spec.kind === 'degree')
          return t('singQ.prompts.degree', {
            key: names.key(sq.key),
            degree: degreeName(spec.degree, sq.tonic, spec.mode),
          });
        if (spec.kind === 'triad')
          return t('singQ.prompts.triad', {
            mode: modeName(spec.mode),
            dir: dirName(spec.direction),
            steps: spec.direction === 'up' ? t('singQ.triadUp') : t('singQ.triadDown'),
          });
        return t('singQ.prompts.scale', {
          mode: modeName(spec.mode),
          dir: dirName(spec.direction),
        });
      }
      case 'chord.singTones': {
        const cq = q as ChordToneQuestion;
        return t('singQ.prompts.chordTone', {
          tone: t(`singQ.tonesAcc.${cq.tone}`),
          chord: t(`singQ.chordsGen.${cq.type}`),
        });
      }
      case 'sing.sightReading':
      case 'sing.lowerVoice': {
        const sq = q as SightReadingQuestion;
        const vars = { key: names.key(sq.key), meter: sq.meter };
        if (sq.upper) return t('singQ.prompts.lower', vars);
        return sq.timed ? t('singQ.prompts.sightTimed', vars) : t('singQ.prompts.sight', vars);
      }
      default:
        return null;
    }
  };

  const solution = (exercise: ExerciseId, q: BaseQuestion): string | null => {
    switch (exercise) {
      case 'sing.absolute':
        return pcName((q as SingAbsoluteQuestion).pc);
      case 'sing.sightReading':
      case 'sing.lowerVoice':
        return noteLine((q as SightReadingQuestion).melody);
      default: {
        if (!isSingExercise(exercise)) return null;
        const task = exerciseLogic(exercise).singTask?.(q);
        return task
          ? midiList(
              exercise,
              q,
              task.targets.map((target) => target.midi),
            )
          : '';
      }
    }
  };

  const answer = (exercise: ExerciseId, q: BaseQuestion, a: unknown): string | null => {
    if (!isSingExercise(exercise)) return null;
    const task = exerciseLogic(exercise).singTask?.(q);
    if (!task || !isSingAnswer(a) || a.notes.length === 0) return t('singQ.resultNone');
    const match = matchSing(task, a);
    const right = match.notes.filter((n) => n.pitchOk && n.timeOk).length;
    return t('singQ.result', { right, total: match.notes.length });
  };

  return { item, prompt, solution, answer };
}
