import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { t } from '@/content/i18n';
import type { SessionSpec, SessionSummary } from '@/exercises/runner/session';
import { practiceProblem, practiceSessionSpec } from '@/exercises/practice';
import { newSeed } from '@/learning/courses/session-spec';
import { currentPractice } from '@/state/practice-store';
import { useSettings } from '@/state/settings-store';
import { AudioGate } from '@/ui/audio/AudioGate';
import { Button, buttonClasses } from '@/ui/components';
import { EXERCISE_NAMES } from '@/ui/session/exercise-names';
import { SessionScreen } from '@/ui/session/SessionScreen';
import { SessionSummaryView } from '@/ui/session/SessionSummary';
import { useSummaryExtras } from '@/ui/learn/use-summary-extras';
import { useLeaveFocus } from '@/ui/motion/use-navigation';

function buildSpec(defaultVoice: Parameters<typeof practiceSessionSpec>[1]): SessionSpec | null {
  const config = currentPractice();
  if (practiceProblem(config)) return null;
  return practiceSessionSpec(config, defaultVoice, newSeed(Math.random));
}

/** Sitzung zum freien Üben mit der zuletzt gewählten Einstellung. */
export function PracticeSessionPage() {
  const leave = useLeaveFocus('/ueben/intervalle');
  const defaultVoice = useSettings((s) => s.defaultVoice);
  const [run, setRun] = useState(() => ({ count: 0, spec: buildSpec(defaultVoice) }));
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [extras, captureExtras] = useSummaryExtras();

  if (!run.spec) return <Navigate to="/ueben/intervalle" replace />;
  const exercise = currentPractice().exercise;
  const title = `${t('practice.sessionTitle')}\u00a0· ${t(EXERCISE_NAMES[exercise])}`;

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
            <Link to="/ueben/intervalle" className={buttonClasses('secondary')}>
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              {t('session.summary.toPractice')}
            </Link>
            <Button
              variant="primary"
              icon={<RotateCcw />}
              onClick={() => {
                setSummary(null);
                setRun({ count: run.count + 1, spec: buildSpec(defaultVoice) });
              }}
            >
              {t('session.summary.practiceAgain')}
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
        meta={{ type: 'practice' }}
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
