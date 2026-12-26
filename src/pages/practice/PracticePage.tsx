import {
  Anchor,
  AudioLines,
  AudioWaveform,
  BookAudio,
  CalendarCheck,
  Disc3,
  Gauge,
  Hand,
  Headphones,
  KeyboardMusic,
  ListMusic,
  ListOrdered,
  Mic,
  Music,
  Repeat2,
  ScanSearch,
  TrendingUpDown,
  Trophy,
} from 'lucide-react';
import { useMemo } from 'react';
import { t } from '@/content/i18n';
import { AreaLinks } from '@/pages/library/AreaLinks';
import { TitleWithCount } from '@/pages/library/TitleWithCount';
import { libraryTotal } from '@/pages/library/areas';
import {
  SONG_DEGREES_PATH,
  SONG_INTERVAL_PATH,
  SONG_RHYTHM_PATH,
  SONG_TONIC_PATH,
  SONG_WHICH_PATH,
  SONGBOOK_PATH,
  WRONG_NOTE_PATH,
} from '@/pages/songbook/paths';
import { ECHO_PATH } from '@/pages/echo/paths';
import { IMPROVISE_PATH } from '@/pages/improvise/paths';
import { TRANSCRIBE_PATH } from '@/pages/transcribe/paths';
import { SONGS } from '@/exercises/by-ear/songs';
import { LinkList, LinkRow, ListSection } from '@/ui/components';
import { PageHeader } from '@/ui/layout/PageHeader';
import { courseIcon } from '@/ui/learn/course-icons';
import { ContrastRows } from './ContrastRows';
import { CustomExerciseRows } from './CustomExerciseRows';

/**
 * Üben: alle Werkzeuge außerhalb der Kurse auf einen Blick, nach Zweck gruppiert (D-127).
 * „Mit Liedern“ sammelt das Liederbuch und die Werkzeuge mit seinen Liedern (D-153), „Anhören“
 * führt zur Klangbibliothek und ihren Bereichen (D-136). Die Einstellungen fürs freie
 * Intervall-Üben liegen auf einer eigenen Seite.
 */
export function PracticePage() {
  const sounds = useMemo(() => libraryTotal(), []);
  return (
    <>
      <PageHeader
        title={t('practice.title')}
        intro={t('practice.intro')}
        search
        figure="practice"
      />
      <div className="flex flex-col gap-10">
        <ListSection title={t('practice.hub.repeat')} description={t('practice.hub.repeatText')}>
          <LinkList>
            <LinkRow
              to="/training"
              icon={CalendarCheck}
              title={t('daily.title')}
              description={t('daily.cardIntro')}
            />
            <ContrastRows />
          </LinkList>
        </ListSection>

        <ListSection title={t('practice.hub.songs')} description={t('practice.hub.songsText')}>
          <LinkList>
            <LinkRow
              to={SONGBOOK_PATH}
              icon={ListMusic}
              title={
                <TitleWithCount
                  title={t('songbook.title')}
                  label={t('songbook.count', { count: SONGS.length })}
                />
              }
              description={t('songbook.cardText')}
            />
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

        <ListSection title={t('practice.hub.listen')} description={t('practice.hub.listenText')}>
          <LinkList>
            <LinkRow
              to="/ueben/klaenge"
              icon={BookAudio}
              title={
                <TitleWithCount
                  title={t('library.title')}
                  label={t('library.count', { count: sounds })}
                />
              }
              description={t('library.cardText')}
            />
            <LinkRow
              to="/ueben/nebenbei"
              icon={Headphones}
              title={t('listen.title')}
              description={t('listen.cardText')}
            />
          </LinkList>
          <AreaLinks />
        </ListSection>

        <ListSection title={t('practice.hub.free')} description={t('practice.hub.freeText')}>
          <LinkList>
            <LinkRow
              to={TRANSCRIBE_PATH}
              icon={AudioWaveform}
              title={t('transcribe.title')}
              description={t('transcribe.cardText')}
            />
            <LinkRow
              to={IMPROVISE_PATH}
              icon={KeyboardMusic}
              title={t('improvise.title')}
              description={t('improvise.cardText')}
            />
            <LinkRow
              to={ECHO_PATH}
              icon={Repeat2}
              title={t('echo.title')}
              description={t('echo.cardText')}
            />
            <LinkRow
              to="/ueben/intervalle"
              icon={courseIcon('intervals')}
              title={t('practice.hub.intervals')}
              description={t('practice.hub.intervalsText')}
            />
            <CustomExerciseRows />
          </LinkList>
        </ListSection>

        <ListSection title={t('practice.hub.measure')} description={t('practice.hub.measureText')}>
          <LinkList>
            <LinkRow
              to="/ueben/pruefung"
              icon={Trophy}
              title={t('exam.cardTitle')}
              description={t('exam.cardText')}
            />
            <LinkRow
              to="/ueben/hoerschwelle"
              icon={Gauge}
              title={t('threshold.title')}
              description={t('threshold.cardText')}
            />
            <LinkRow
              to="/ueben/stimmumfang"
              icon={Mic}
              title={t('voiceRange.title')}
              description={t('voiceRange.cardText')}
            />
          </LinkList>
        </ListSection>

        <ListSection title={t('practice.hub.tools')} description={t('practice.hub.toolsText')}>
          <LinkList>
            <LinkRow
              to="/ueben/eselsbruecken"
              icon={Music}
              title={t('mnemonics.title')}
              description={t('practice.mnemonicsText')}
            />
            <LinkRow
              to="/sound-check"
              icon={AudioLines}
              title={t('soundCheck.title')}
              description={t('practice.hub.soundCheckText')}
            />
          </LinkList>
        </ListSection>
      </div>
    </>
  );
}
