import {
  AudioLines,
  BookAudio,
  CalendarCheck,
  Gauge,
  Headphones,
  Mic,
  Music,
  Trophy,
} from 'lucide-react';
import { t } from '@/content/i18n';
import { LinkList, LinkRow, ListSection } from '@/ui/components';
import { PageHeader } from '@/ui/layout/PageHeader';
import { courseIcon } from '@/ui/learn/course-icons';
import { ContrastRows } from './ContrastRows';
import { CustomExerciseRows } from './CustomExerciseRows';

/**
 * Üben: alle Werkzeuge außerhalb der Kurse auf einen Blick, nach Zweck gruppiert (D-127).
 * Die Einstellungen fürs freie Intervall-Üben liegen auf einer eigenen Seite.
 */
export function PracticePage() {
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
            <LinkRow
              to="/ueben/nebenbei"
              icon={Headphones}
              title={t('listen.title')}
              description={t('listen.cardText')}
            />
            <ContrastRows />
          </LinkList>
        </ListSection>

        <ListSection title={t('practice.hub.free')} description={t('practice.hub.freeText')}>
          <LinkList>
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
              to="/ueben/klaenge"
              icon={BookAudio}
              title={t('lexicon.title')}
              description={t('lexicon.cardText')}
            />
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
