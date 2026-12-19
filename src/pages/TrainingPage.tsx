import { GraduationCap, House, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { t } from '@/content/i18n';
import { recordDailyTraining } from '@/data/repos';
import type { SessionSummary } from '@/exercises/runner/session';
import { newSeed } from '@/learning/courses/session-spec';
import { useSettings } from '@/state/settings-store';
import { AudioGate } from '@/ui/audio/AudioGate';
import { Button, buttonClasses, Notice } from '@/ui/components';
import { PageFallback } from '@/ui/layout/PageFallback';
import { PageHeader } from '@/ui/layout/PageHeader';
import { loadDailyTraining, type DailyTraining } from '@/ui/learn/daily-data';
import { refreshGold } from '@/ui/learn/gold';
import { GoalNotice } from '@/ui/learn/GoalNotice';
import { goalJustReached, type GoalReached } from '@/ui/learn/record';
import { SessionScreen } from '@/ui/session/SessionScreen';
import { SessionSummaryView } from '@/ui/session/SessionSummary';

/** Tagestraining: fällige Karten, Schwächen und ein Kontrast-Block in einer Sitzung. */
export function TrainingPage() {
  const navigate = useNavigate();
  const minutes = useSettings((s) => s.dailyMinutes);
  const defaultVoice = useSettings((s) => s.defaultVoice);
  const singing = useSettings((s) => s.singInDaily);
  const [round, setRound] = useState(0);
  const [training, setTraining] = useState<{ round: number; data: DailyTraining } | null>(null);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [goal, setGoal] = useState<GoalReached | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadDailyTraining({
      minutes,
      defaultVoice,
      singing,
      now: Date.now(),
      seed: newSeed(Math.random),
    })
      .then((data) => {
        if (!cancelled) setTraining({ round, data });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
    // Nur pro Runde neu zusammenstellen, nicht bei Änderungen der Einstellungen mittendrin.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  if (failed) {
    return (
      <>
        <PageHeader title={t('daily.title')} />
        <Notice tone="danger">{t('daily.loadError')}</Notice>
      </>
    );
  }
  if (training?.round !== round) return <PageFallback />;

  const { data } = training;
  if (!data.spec) {
    return (
      <>
        <PageHeader title={t('daily.title')} />
        <section className="rounded-card border border-border bg-surface p-6">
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
      <SessionSummaryView
        title={t('daily.title')}
        summary={summary}
        passAt={0}
        graded={false}
        notices={
          <>
            <Notice tone="success">{t('daily.done')}</Notice>
            <GoalNotice goal={goal} />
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
                setRound((r) => r + 1);
              }}
            >
              {t('daily.again')}
            </Button>
          </>
        }
      />
    );
  }

  const { plan } = data;
  return (
    <AudioGate>
      <SessionScreen
        key={round}
        title={t('daily.title')}
        spec={data.spec}
        hearing={null}
        rules={t('daily.plan', {
          questions: plan.questions,
          due: plan.counts.due,
          weak: plan.counts.weak,
          contrast: plan.counts.contrast,
          fill: plan.counts.fill,
        })}
        meta={{ type: 'daily' }}
        quitText={t('daily.quitText')}
        onQuit={() => void navigate('/')}
        onFinish={(finished) => {
          setGoal(null);
          void recordDailyTraining()
            .then(async () => {
              setGoal(await goalJustReached(useSettings.getState().dailyGoal));
              await refreshGold();
            })
            .catch(() => undefined);
          setSummary(finished.summary);
        }}
      />
    </AudioGate>
  );
}
