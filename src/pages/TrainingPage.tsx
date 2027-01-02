import { GraduationCap, House, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { exerciseTitle } from '@/content/exercise-titles';
import { t } from '@/content/i18n';
import { loadPrimed, peekPrimed } from '@/data/primed';
import { recordDailyTraining } from '@/data/repos';
import type { SessionSpec, SessionSummary } from '@/exercises/runner/session';
import { newSeed } from '@/learning/courses/session-spec';
import { useSettings } from '@/state/settings-store';
import { AudioGate } from '@/ui/audio/AudioGate';
import { Button, buttonClasses, Notice } from '@/ui/components';
import { PageFallback } from '@/ui/layout/PageFallback';
import { PageHeader } from '@/ui/layout/PageHeader';
import { buildDailyTraining, dailySourceQuery, type DailySource } from '@/ui/learn/daily-data';
import { DailyStart } from '@/ui/learn/DailyStart';
import { refreshGold } from '@/ui/learn/gold';
import { DayMomentGate } from '@/ui/learn/DayMoment';
import { dayMoment, type DayMoment } from '@/ui/learn/record';
import { ResumeChoice } from '@/ui/session/ResumeChoice';
import { SessionScreen } from '@/ui/session/SessionScreen';
import { SessionSummaryView } from '@/ui/session/SessionSummary';
import {
  dailyKey,
  discardUnfinished,
  readUnfinished,
  type UnfinishedSession,
} from '@/ui/session/unfinished';
import { NO_EXTRAS, summaryExtras, type SummaryExtras } from '@/ui/learn/insights';
import { useLeaveFocus } from '@/ui/motion/use-navigation';

interface LoadedSource {
  round: number;
  data: DailySource;
  now: number;
  seed: number;
}

/** Das gestartete Training; bleibt fest, auch wenn sich die Auswahl unterwegs ändert. */
interface StartedDaily {
  spec: SessionSpec;
  /** Tag des Trainings: Weitermachen geht nur am selben Tag (D-163). */
  key: string;
  /** Gespeicherter Stand, an dem es weitergeht. */
  from: UnfinishedSession | null;
}

function resumed(record: UnfinishedSession): StartedDaily {
  return { spec: record.state.spec, key: record.key, from: record };
}

/**
 * Tagestraining: erst ein kurzer Überblick („Heute dabei“, Kurse an- und abwählen), dann
 * fällige Karten, Schwächen und Verwechslungen in kurzen Häppchen (D-130).
 */
export function TrainingPage() {
  const leave = useLeaveFocus('/');
  const resumeAsked = (useLocation().state as { resume?: boolean } | null)?.resume === true;
  const minutes = useSettings((s) => s.dailyMinutes);
  const defaultVoice = useSettings((s) => s.defaultVoice);
  const singing = useSettings((s) => s.singInDaily);
  const excludedCourses = useSettings((s) => s.dailyExcludedCourses);
  const excludedTopics = useSettings((s) => s.dailyExcludedTopics);
  const setDailyCourse = useSettings((s) => s.setDailyCourse);
  const setDailyTopic = useSettings((s) => s.setDailyTopic);
  const [round, setRound] = useState(0);
  // Vom Start aus (oder vom Loader) schon gelesen (D-189): Das Training steht gleich da.
  const [primed] = useState(() => peekPrimed(dailySourceQuery));
  const [source, setSource] = useState<LoadedSource | null>(() =>
    primed ? { round: 0, data: primed.data, now: primed.now, seed: newSeed(Math.random) } : null,
  );
  // Ein heute unterbrochenes Training (D-163): Von der Startseite aus geht es gleich weiter,
  // sonst wird erst gefragt.
  const [saved] = useState(() => readUnfinished('daily'));
  const [pending, setPending] = useState(resumeAsked ? null : saved);
  const [started, setStarted] = useState<StartedDaily | null>(() =>
    saved && resumeAsked ? resumed(saved) : null,
  );
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [moment, setMoment] = useState<DayMoment | null>(null);
  const [extras, setExtras] = useState<SummaryExtras | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (round === 0 && primed) return;
    let cancelled = false;
    loadPrimed(dailySourceQuery)
      .then(({ data, now }) => {
        if (!cancelled) setSource({ round, data, now, seed: newSeed(Math.random) });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [round, primed]);

  const training = useMemo(
    () =>
      source
        ? buildDailyTraining(source.data, {
            minutes,
            defaultVoice,
            singing,
            now: source.now,
            seed: source.seed,
            excludedCourses,
            excludedTopics,
          })
        : null,
    [source, minutes, defaultVoice, singing, excludedCourses, excludedTopics],
  );

  if (pending && !started) {
    return (
      <ResumeChoice
        title={t('daily.title')}
        record={pending}
        restartLabel={t('resume.restartDaily')}
        onResume={() => {
          setStarted(resumed(pending));
          setPending(null);
        }}
        onRestart={() => {
          discardUnfinished('daily');
          setPending(null);
        }}
        onClose={leave}
      />
    );
  }

  if (failed && !started) {
    return (
      <>
        <PageHeader title={t('daily.title')} />
        <Notice tone="danger">{t('daily.loadError')}</Notice>
      </>
    );
  }
  if (!started && (source?.round !== round || !training)) return <PageFallback />;

  if (!started && training?.available === 0) {
    return (
      <>
        <PageHeader title={t('daily.title')} />
        <section className="rounded-card bg-surface sand p-5 sm:p-6">
          <h2 className="text-lg font-semibold">{t('daily.emptyTitle')}</h2>
          <p className="mt-2 text-muted">{t('daily.emptyText')}</p>
          <Link to="/lernen" className={`${buttonClasses('primary', 'lg')} mt-5`}>
            <GraduationCap aria-hidden="true" className="size-5" />
            {t('daily.emptyAction')}
          </Link>
        </section>
      </>
    );
  }

  if (summary) {
    return (
      <DayMomentGate moment={moment}>
        <SessionSummaryView
          title={t('daily.title')}
          summary={summary}
          passAt={0}
          graded={false}
          extras={extras}
          notices={
            <>
              <Notice tone="success">{t('daily.done')}</Notice>
            </>
          }
          actions={
            <>
              <Link to="/" className={buttonClasses('secondary')}>
                <House aria-hidden="true" className="size-4" />
                {t('daily.toStart')}
              </Link>
              <Button
                variant="primary"
                icon={<RotateCcw />}
                onClick={() => {
                  setSummary(null);
                  setStarted(null);
                  setRound((r) => r + 1);
                }}
              >
                {t('daily.again')}
              </Button>
            </>
          }
        />
      </DayMomentGate>
    );
  }

  if (!started) {
    if (!training) return <PageFallback />;
    const spec = training.spec;
    return (
      <>
        <PageHeader title={t('daily.title')} intro={t('daily.intro')} />
        <DailyStart
          training={training}
          onStart={() => {
            if (spec) setStarted({ spec, key: dailyKey(Date.now()), from: null });
          }}
          onCourse={setDailyCourse}
          onTopic={setDailyTopic}
        />
      </>
    );
  }

  return (
    <AudioGate>
      <SessionScreen
        key={round}
        title={t('daily.title')}
        spec={started.spec}
        hearing={null}
        rules={null}
        meta={{ type: 'daily' }}
        exclude={{
          label: exerciseTitle,
          onExclude: (exercise) => setDailyTopic(exercise, false),
          onUndo: (exercise) => setDailyTopic(exercise, true),
        }}
        quitText={t('daily.quitText')}
        resume={{ kind: 'daily', key: started.key, place: null, from: started.from }}
        onQuit={leave}
        onFinish={(finished) => {
          // Erst speichern, dann die Zusammenfassung: So steht der Lerntag-Moment schon bereit,
          // wenn die erste Aktion angetippt wird (wie bei den Lektionen).
          const show = (moment: DayMoment | null, more: SummaryExtras) => {
            setMoment(moment);
            setExtras(more);
            setSummary(finished.summary);
          };
          const more = () => summaryExtras(finished, { kind: 'daily' }).catch(() => NO_EXTRAS);
          void recordDailyTraining()
            .then(() => Promise.all([dayMoment(useSettings.getState().dailyGoal), more()]))
            .then(
              ([moment, extras]) => show(moment, extras),
              async () => show(null, await more()),
            )
            .then(() => refreshGold())
            .catch(() => undefined);
        }}
      />
    </AudioGate>
  );
}
