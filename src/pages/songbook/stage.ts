import { SEP, t } from '@/content/i18n';
import {
  cleanKeys,
  keyFromSlug,
  stageMilestones,
  type SongProgress,
  type SongStage,
} from '@/exercises/by-ear/songbook';
import { chordCleanKeys, chordStage, type ChordProgress } from '@/exercises/by-ear/songbook-chords';
import { timedCleanKeys } from '@/exercises/by-ear/songbook-timed';
import type { SongLevel } from '@/exercises/by-ear/songs';
import type { Mode } from '@/theory/keys';
import type { NoteNames } from '@/ui/hooks/useNoteNames';

export const LEVEL_KEYS: Record<SongLevel, 'easy' | 'medium' | 'hard'> = {
  1: 'easy',
  2: 'medium',
  3: 'hard',
};

export function levelTitle(level: SongLevel): string {
  return t(`songbook.levels.${LEVEL_KEYS[level]}`);
}

/** Kurz, wie weit ein Lied ist: „Herausgehört“, „Auswendig in 2 Tonarten“. */
export function stageText(stage: SongStage, progress: SongProgress | undefined): string {
  if (stage === 'keys') return t('songbook.stages.keys', { count: cleanKeys(progress).length });
  return t(`songbook.stages.${stage}`);
}

/** Kurz, wie weit die Begleitung ist: „Akkorde herausgehört“, „Begleitung sitzt“, „… im Takt“. */
export function chordStageText(progress: ChordProgress | undefined): string | null {
  if (timedCleanKeys(progress?.chordsTimedBest).length > 0) return t('songbook.chordStages.timed');
  const stage = chordStage(progress);
  if (stage === 'new') return null;
  const clean = chordCleanKeys(progress).length;
  if (clean >= 2) return t('songbook.chordStages.keys', { count: clean });
  return t(`songbook.chordStages.${stage}`);
}

/**
 * Stand eines Liedes in der Übersicht: Melodie und Begleitung, was davon angefangen ist; noch
 * gar nichts: null.
 */
export function songSummary(
  stage: SongStage,
  progress: (SongProgress & ChordProgress) | undefined,
): string | null {
  const parts = [stage === 'new' ? null : stageText(stage, progress), chordStageText(progress)];
  const text = parts.filter((p) => p !== null).join(SEP);
  return text === '' ? null : text;
}

/**
 * Erreichte Meilensteine als Punkte: herausgehört, auswendig, mehrere Tonarten und bei Liedern
 * mit Begleitung „Begleitung sitzt“ und zuletzt „Im Takt begleitet“.
 */
export function milestoneFlags(
  stage: SongStage,
  progress: ChordProgress | undefined,
  accompanied: boolean,
): boolean[] {
  const reached = stageMilestones(stage);
  const flags = [reached >= 1, reached >= 2, reached >= 3];
  if (accompanied) {
    flags.push(chordCleanKeys(progress).length > 0);
    flags.push(timedCleanKeys(progress?.chordsTimedBest).length > 0);
  }
  return flags;
}

/** „3 Fehler · 1 Hilfe“, „ohne Fehler“. */
export function resultText(mistakes: number, hints = 0): string {
  const m =
    mistakes === 0
      ? t('songbook.mistakesNone')
      : mistakes === 1
        ? t('songbook.mistakesOne')
        : t('songbook.mistakes', { count: mistakes });
  if (hints === 0) return m;
  const h = hints === 1 ? t('songbook.hintsOne') : t('songbook.hints', { count: hints });
  return t('songbook.trainer.result', { mistakes: m, hints: h, sep: SEP });
}

/** „2 Wackler“, „ohne Wackler“ (Begleiten im Takt, D-141). */
export function slipsText(slips: number): string {
  if (slips === 0) return t('songbook.slipsNone');
  if (slips === 1) return t('songbook.slipsOne');
  return t('songbook.slips', { count: slips });
}

/** Tonarten, in denen ein Lied auswendig sitzt, mit Namen („C-Dur, G-Dur“). */
export function cleanKeyNames(
  progress: SongProgress | undefined,
  mode: Mode,
  names: NoteNames,
): string[] {
  return cleanKeys(progress).map((slug) => names.key(keyFromSlug(slug, mode)));
}
