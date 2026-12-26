import {
  Anchor,
  Disc3,
  Hand,
  History,
  ListOrdered,
  Music,
  ScanSearch,
  TrendingUpDown,
} from 'lucide-react';
import { useMemo } from 'react';
import { SEP, t } from '@/content/i18n';
import type { SongProgressRecord } from '@/data/db';
import {
  hasAccompaniment,
  SONGBOOK_LEVELS,
  songsOfLevel,
  songStage,
} from '@/exercises/by-ear/songbook';
import { requireSong } from '@/exercises/by-ear/songs';
import { LinkList, LinkRow, ListSection } from '@/ui/components';
import { useDayKey } from '@/ui/hooks/useDayKey';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { BackLink } from '@/ui/layout/BackLink';
import { PageHeader } from '@/ui/layout/PageHeader';
import { dateOf, relativeDay } from '@/ui/stats/format';
import {
  SONG_DEGREES_PATH,
  SONG_INTERVAL_PATH,
  SONG_RHYTHM_PATH,
  SONG_TONIC_PATH,
  SONG_WHICH_PATH,
  songPath,
  trainerPath,
  WRONG_NOTE_PATH,
} from './paths';
import { songRefreshState, useSongProgress, type SongRefreshState } from './song-refresh';
import { LEVEL_KEYS, levelTitle, milestoneFlags, songSummary } from './stage';
import { StagePips } from './StagePips';

/** Höchstens so viele Lieder auf einmal zum Auffrischen: kurze Häppchen statt einer langen Liste. */
const REFRESH_ROWS = 3;

/**
 * Liederbuch (D-139): alle Lieder nach Schwierigkeit, mit dem Stand je Lied. Neue Lieder zeigen,
 * woher sie kommen; angefangene, wie weit sie sind.
 */
export function SongbookPage() {
  const day = useDayKey();
  const records = useSongProgress();
  const progress = useMemo(
    () => new Map<string, SongProgressRecord>((records ?? []).map((p) => [p.songId, p])),
    [records],
  );
  const refresh = useMemo(
    () => (records ? songRefreshState(records, dateOf(day).getTime()) : null),
    [records, day],
  );
  return (
    <>
      <BackLink to="/ueben" label={t('practice.title')} />
      <PageHeader title={t('songbook.title')} intro={t('songbook.intro')} />
      <div className="flex flex-col gap-10">
        {refresh ? <Refresh state={refresh} /> : null}
        <ListSection title={t('songbook.noPiano')} description={t('songbook.noPianoText')}>
          <LinkList>
            <LinkRow
              to={SONG_WHICH_PATH}
              icon={Disc3}
              title={t('songbook.which.title')}
              description={t('songbook.which.cardText')}
            />
            <LinkRow
              to={WRONG_NOTE_PATH}
              icon={ScanSearch}
              title={t('songbook.wrongNote.title')}
              description={t('songbook.wrongNote.cardText')}
            />
            <LinkRow
              to={SONG_INTERVAL_PATH}
              icon={TrendingUpDown}
              title={t('songbook.interval.title')}
              description={t('songbook.interval.cardText')}
            />
            <LinkRow
              to={SONG_DEGREES_PATH}
              icon={ListOrdered}
              title={t('songbook.degrees.title')}
              description={t('songbook.degrees.cardText')}
            />
            <LinkRow
              to={SONG_TONIC_PATH}
              icon={Anchor}
              title={t('songbook.tonic.title')}
              description={t('songbook.tonic.cardText')}
            />
            <LinkRow
              to={SONG_RHYTHM_PATH}
              icon={Hand}
              title={t('songbook.rhythm.title')}
              description={t('songbook.rhythm.cardText')}
            />
          </LinkList>
        </ListSection>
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
                const summary = songSummary(stage, record);
                const accompanied = hasAccompaniment({ song: requireSong(def.id) });
                return (
                  <LinkRow
                    key={def.id}
                    to={songPath(def.id)}
                    icon={Music}
                    title={def.title}
                    description={summary ?? def.origin}
                    meta={
                      summary === null ? null : (
                        <StagePips reached={milestoneFlags(stage, record, accompanied)} />
                      )
                    }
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

/**
 * Lieder auffrischen (D-143): Auswendige Lieder kommen in wachsenden Abständen wieder. Fällige
 * stehen oben und führen gleich ans Klavier; sonst sagt eine ruhige Zeile, wann das nächste dran ist.
 */
function Refresh({ state }: { state: SongRefreshState }) {
  const names = useNoteNames();
  if (state.due.length === 0) {
    if (!state.next) return null;
    return (
      <p className="flex items-start gap-3 text-sm text-muted" data-song-refresh-next="">
        <History aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span className="max-w-[60ch] text-pretty">
          {t(state.memorized === 1 ? 'songbook.refresh.nextOne' : 'songbook.refresh.next', {
            title: state.next.def.title,
            when: relativeDay(state.next.at, state.today),
          })}
        </span>
      </p>
    );
  }
  const more = state.due.length - REFRESH_ROWS;
  return (
    <ListSection title={t('songbook.refresh.title')} description={t('songbook.refresh.intro')}>
      <div data-song-refresh="">
        <LinkList>
          {state.due.slice(0, REFRESH_ROWS).map(({ def, key, original, lastPlayed }) => (
            <LinkRow
              key={def.id}
              to={trainerPath(def.id, 'play', key)}
              icon={History}
              title={def.title}
              description={[
                t('songbook.refresh.last', { when: relativeDay(lastPlayed, state.today) }),
                ...(original ? [] : [t('songbook.refresh.inKey', { key: names.key(key) })]),
              ].join(SEP)}
            />
          ))}
        </LinkList>
        {more > 0 ? (
          <p className="mt-3 text-sm text-muted">
            {more === 1
              ? t('songbook.refresh.moreOne')
              : t('songbook.refresh.more', { count: more })}
          </p>
        ) : null}
      </div>
    </ListSection>
  );
}
