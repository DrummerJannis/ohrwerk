import { useLiveQuery } from 'dexie-react-hooks';
import { Music } from 'lucide-react';
import { useMemo } from 'react';
import { t } from '@/content/i18n';
import { db, type SongProgressRecord } from '@/data/db';
import { SONGBOOK_LEVELS, songsOfLevel, songStage } from '@/exercises/by-ear/songbook';
import { LinkList, LinkRow, ListSection } from '@/ui/components';
import { BackLink } from '@/ui/layout/BackLink';
import { PageHeader } from '@/ui/layout/PageHeader';
import { songPath } from './paths';
import { LEVEL_KEYS, levelTitle, stageText } from './stage';
import { StagePips } from './StagePips';

/**
 * Liederbuch (D-139): alle Lieder nach Schwierigkeit, mit dem Stand je Lied. Neue Lieder zeigen,
 * woher sie kommen; angefangene, wie weit sie sind.
 */
export function SongbookPage() {
  const records = useLiveQuery(() => db.songProgress.toArray(), []);
  const progress = useMemo(
    () => new Map<string, SongProgressRecord>((records ?? []).map((p) => [p.songId, p])),
    [records],
  );
  return (
    <>
      <BackLink to="/ueben" label={t('practice.title')} />
      <PageHeader title={t('songbook.title')} intro={t('songbook.intro')} />
      <div className="flex flex-col gap-10">
        {SONGBOOK_LEVELS.map((level) => (
          <ListSection
            key={level}
            title={levelTitle(level)}
            description={t(`songbook.levels.${LEVEL_KEYS[level]}Text`)}
          >
            <LinkList>
              {songsOfLevel(level).map((def) => {
                const record = progress.get(def.id);
                const stage = songStage(record);
                return (
                  <LinkRow
                    key={def.id}
                    to={songPath(def.id)}
                    icon={Music}
                    title={def.title}
                    description={stage === 'new' ? def.origin : stageText(stage, record)}
                    meta={stage === 'new' ? null : <StagePips stage={stage} />}
                    clamp
                  />
                );
              })}
            </LinkList>
          </ListSection>
        ))}
      </div>
    </>
  );
}
