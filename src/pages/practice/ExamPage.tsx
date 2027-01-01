import { useLiveQuery } from 'dexie-react-hooks';
import { CircleCheck, CircleDashed, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { EXAMS } from '@/content/exams';
import { t } from '@/content/i18n';
import { db } from '@/data/db';
import type { SessionSpec } from '@/exercises/runner/session';
import { newSeed, TEST_VOICES } from '@/learning/courses/session-spec';
import { examSessionSpec } from '@/exercises/exam';
import {
  activeParts,
  EXAM_CONDITIONS,
  EXAM_PROFILES,
  examMinutes,
  examTimeLimitMs,
  formatGrade,
  scoreExam,
  type ExamPart,
  type ExamProfile,
  type ExamScore,
} from '@/learning/exam';
import { AudioGate } from '@/ui/audio/AudioGate';
import { Button, buttonClasses, Card, Notice, SegmentedControl, Switch } from '@/ui/components';
import { ExamOverview } from '@/ui/exam/ExamOverview';
import { ExamResultView } from '@/ui/exam/ExamResultView';
import { saveExam } from '@/ui/exam/record';
import { BackLink } from '@/ui/layout/BackLink';
import { PageHeader } from '@/ui/layout/PageHeader';
import { SessionScreen, type FinishedSession } from '@/ui/session/SessionScreen';

interface Run {
  key: number;
  profile: ExamProfile;
  parts: ExamPart[];
  spec: SessionSpec;
  startedAt: number;
}

interface Done {
  finished: FinishedSession;
  score: ExamScore;
  saveFailed: boolean;
}

const dateTime = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function History() {
  const exams = useLiveQuery(
    () =>
      db.exams
        .orderBy('at')
        .reverse()
        .filter((e) => e.courseId === null)
        .limit(8)
        .toArray(),
    [],
  );
  return (
    <Card variant="open" title={t('exam.history')}>
      {exams && exams.length > 0 ? (
        <ul className="divide-y-[0.5px] divide-[var(--separator)]">
          {exams.map((e) => (
            <li key={e.id} className="flex items-center gap-3 py-2.5">
              {e.passed ? (
                <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
              ) : (
                <CircleDashed aria-hidden="true" className="size-5 shrink-0 text-muted" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block font-medium hyphenate">
                  {t('exam.historyItem', { title: e.title, grade: formatGrade(e.grade) })}
                </span>
                <span className="block text-sm text-muted">
                  {dateTime.format(new Date(e.at))} ·{' '}
                  {e.passed ? t('exam.result.passed') : t('exam.result.failed')}
                </span>
              </span>
              <span className="shrink-0 text-sm tabular-nums">
                {String(Math.floor(e.share * 100 + 1e-9))} %
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">{t('exam.historyEmpty')}</p>
      )}
    </Card>
  );
}

/** Freier Prüfungsmodus: Profil wählen, Prüfung ablegen, Note mit Auswertung. */
export function ExamPage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ExamProfile>('klassik');
  const [singing, setSinging] = useState(true);
  const [run, setRun] = useState<Run | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const exam = EXAMS[profile];
  const skip = singing ? [] : exam.parts.filter((p) => p.mic).map((p) => p.id);
  const parts = activeParts(exam, skip);

  const start = () => {
    setDone(null);
    setRun({
      key: (run?.key ?? 0) + 1,
      profile,
      parts,
      spec: examSessionSpec(parts, {
        seed: newSeed(Math.random),
        voices: TEST_VOICES,
        conditions: EXAM_CONDITIONS,
      }),
      startedAt: Date.now(),
    });
    window.scrollTo({ top: 0 });
  };

  if (run && done) {
    const current = EXAMS[run.profile];
    return (
      <ExamResultView
        title={current.title}
        score={done.score}
        state={done.finished.state}
        timedOut={done.finished.timedOut}
        notices={
          done.saveFailed ? <Notice tone="danger">{t('exam.result.saveError')}</Notice> : null
        }
        actions={
          <>
            <Link to="/ueben" className={buttonClasses('ghost')}>
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              {t('exam.result.toPractice')}
            </Link>
            <Button
              variant="primary"
              icon={<RotateCcw />}
              onClick={() => {
                setRun(null);
                setDone(null);
                window.scrollTo({ top: 0 });
              }}
            >
              {t('exam.result.again')}
            </Button>
          </>
        }
      />
    );
  }

  if (run) {
    const current = EXAMS[run.profile];
    const finish = (finished: FinishedSession) => {
      const score = scoreExam(run.parts, finished.state.slots, finished.state.results);
      const result = { finished, score };
      void saveExam({
        examId: current.id,
        profile: current.profile,
        title: current.title,
        score,
        passed: score.passed,
        sessionId: finished.sessionId,
        timedOut: finished.timedOut,
        trial: false,
        startedAt: run.startedAt,
      })
        .then(() => setDone({ ...result, saveFailed: false }))
        .catch(() => setDone({ ...result, saveFailed: true }));
    };
    return (
      <AudioGate>
        <SessionScreen
          key={run.key}
          title={current.title}
          spec={run.spec}
          hearing={null}
          rules={t('exam.sessionRules', { minutes: examMinutes(run.parts) })}
          meta={{ type: 'exam' }}
          quitTitle={t('exam.quitTitle')}
          quitText={t('exam.quitText')}
          onQuit={() => setRun(null)}
          onFinish={finish}
          mode={{ feedback: 'end', timeLimitMs: examTimeLimitMs(run.parts) }}
        />
      </AudioGate>
    );
  }

  return (
    <>
      <BackLink to="/ueben" label={t('practice.title')} />
      <PageHeader title={t('exam.title')} intro={t('exam.intro')} />
      <div className="flex flex-col gap-8">
        <Card title={t('exam.profile')}>
          <div className="flex flex-col gap-4">
            <SegmentedControl<ExamProfile>
              label={t('exam.profile')}
              hideLabel
              options={EXAM_PROFILES.map((p) => ({ value: p, label: t(`exam.profiles.${p}`) }))}
              value={profile}
              onChange={setProfile}
            />
            <p className="text-sm text-muted">{t(`exam.profileHints.${profile}`)}</p>
            <Switch
              label={t('exam.withSinging')}
              description={t('exam.withSingingHint')}
              checked={singing}
              onChange={setSinging}
            />
          </div>
        </Card>

        <Card variant="open" title={t('exam.parts')}>
          <ExamOverview parts={parts} conditions={EXAM_CONDITIONS} caption={t('exam.parts')} />
        </Card>

        <Card variant="open" title={t('exam.rulesTitle')}>
          <ul className="flex max-w-[65ch] list-disc flex-col gap-1.5 pl-5 text-sm">
            <li>{t('exam.rule1')}</li>
            <li>{t('exam.rule2')}</li>
            <li>{t('exam.rule3')}</li>
            <li>{t('exam.rule4')}</li>
          </ul>
        </Card>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => void navigate('/ueben')}>
            {t('exam.result.toPractice')}
          </Button>
          <Button variant="primary" size="lg" icon={<Play />} onClick={start}>
            {t('exam.start')}
          </Button>
        </div>

        <History />
      </div>
    </>
  );
}
