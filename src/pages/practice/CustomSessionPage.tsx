import { useLiveQuery } from 'dexie-react-hooks';
import { Pencil, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { t } from '@/content/i18n';
import { db, type CustomExerciseRecord } from '@/data/db';
import { markCustomExerciseUsed } from '@/data/repos';
import type { SessionSpec, SessionSummary } from '@/exercises/runner/session';
import { newSeed } from '@/learning/courses/session-spec';
import { customSessionSpec } from '@/learning/custom';
import { AudioGate } from '@/ui/audio/AudioGate';
import { Button, buttonClasses, Notice } from '@/ui/components';
import { PageFallback } from '@/ui/layout/PageFallback';
import { PageHeader } from '@/ui/layout/PageHeader';
import { SessionScreen } from '@/ui/session/SessionScreen';
import { SessionSummaryView } from '@/ui/session/SessionSummary';
import { useSummaryExtras } from '@/ui/learn/use-summary-extras';
import { useLeaveFocus } from '@/ui/motion/use-navigation';

function Run({ record }: { record: CustomExerciseRecord & { id: number } }) {
  const leave = useLeaveFocus('/ueben');
  const [run, setRun] = useState<{ count: number; spec: SessionSpec }>(() => ({
    count: 0,
    spec: customSessionSpec(record, newSeed(Math.random)),
  }));
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [extras, captureExtras] = useSummaryExtras();
  const title = t('custom.sessionTitle', { name: record.name });

  useEffect(() => {
    void markCustomExerciseUsed(record.id).catch(() => undefined);
  }, [record.id, run.count]);

  if (summary) {
    return (
      <SessionSummaryView
        title={title}
        summary={summary}
        passAt={run.spec.passAt}
        graded={false}
        extras={extras}
        actions={
          <>
            <Link to="/ueben" className={buttonClasses('ghost')}>
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              {t('custom.back')}
            </Link>
            <Link to={`/ueben/eigene/${String(record.id)}`} className={buttonClasses('secondary')}>
              <Pencil aria-hidden="true" className="size-4" />
              {t('custom.edit')}
            </Link>
            <Button
              variant="primary"
              icon={<RotateCcw />}
              onClick={() => {
                setSummary(null);
                setRun({
                  count: run.count + 1,
                  spec: customSessionSpec(record, newSeed(Math.random)),
                });
              }}
            >
              {t('custom.again')}
            </Button>
          </>
        }
      />
    );
  }

  return (
    <AudioGate>
      <SessionScreen
        key={run.count}
        title={title}
        spec={run.spec}
        hearing={null}
        rules={null}
        meta={{ type: 'custom' }}
        quitText={t('session.quitTextPractice')}
        onQuit={leave}
        onFinish={(finished) => {
          captureExtras(finished, null);
          setSummary(finished.summary);
        }}
      />
    </AudioGate>
  );
}

/** Startet eine gespeicherte eigene Übung (`/ueben/eigene/:id/start`). */
export function CustomSessionPage() {
  const { id = '' } = useParams();
  const key = Number(id);
  // Einmal laden: Änderungen (z. B. „zuletzt benutzt“) sollen die laufende Sitzung nicht stören.
  const [record, setRecord] = useState<(CustomExerciseRecord & { id: number }) | null>();
  const loaded = useLiveQuery(
    async () => (Number.isInteger(key) ? ((await db.customExercises.get(key)) ?? null) : null),
    [key],
  );
  if (record === undefined && loaded !== undefined) {
    setRecord(loaded?.id === undefined ? null : { ...loaded, id: loaded.id });
  }

  if (record === undefined) return <PageFallback />;
  if (record === null) {
    return (
      <>
        <PageHeader title={t('custom.cardTitle')} />
        <Notice tone="warning">{t('custom.notFound')}</Notice>
        <Link to="/ueben" className={`${buttonClasses('secondary')} mt-4`}>
          {t('custom.back')}
        </Link>
      </>
    );
  }
  return <Run record={record} />;
}
