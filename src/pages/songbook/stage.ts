import { SEP, t } from '@/content/i18n';
import {
  cleanKeys,
  keyFromSlug,
  type SongProgress,
  type SongStage,
} from '@/exercises/by-ear/songbook';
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

/** Tonarten, in denen ein Lied auswendig sitzt, mit Namen („C-Dur, G-Dur“). */
export function cleanKeyNames(
  progress: SongProgress | undefined,
  mode: Mode,
  names: NoteNames,
): string[] {
  return cleanKeys(progress).map((slug) => names.key(keyFromSlug(slug, mode)));
}
