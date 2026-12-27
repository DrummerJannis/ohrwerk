import { Play, RotateCcw } from 'lucide-react';
import { useEffect } from 'react';
import { t } from '@/content/i18n';
import { Button, ProgressBar } from '@/ui/components';
import { FocusHeader } from '@/ui/layout/FocusHeader';
import { windowTitle } from '@/ui/layout/window-title';
import { resumePoint, type UnfinishedSession } from './unfinished';

export interface ResumeChoiceProps {
  title: string;
  record: UnfinishedSession;
  /** „Von vorn beginnen“ (Lektion) oder „Neu zusammenstellen“ (Tagestraining). */
  restartLabel: string;
  onResume: () => void;
  onRestart: () => void;
  onClose: () => void;
}

/**
 * Eine unterbrochene Lektion oder ein unterbrochenes Tagestraining (D-163): an derselben Stelle
 * weitermachen oder neu beginnen. Der Kopf sieht aus wie in der Lektion, mit dem Stand im Balken.
 */
export function ResumeChoice({
  title,
  record,
  restartLabel,
  onResume,
  onRestart,
  onClose,
}: ResumeChoiceProps) {
  const point = resumePoint(record);

  useEffect(() => {
    document.title = windowTitle(title);
  }, [title]);

  return (
    <div className="flex flex-col gap-6 short:gap-3">
      <FocusHeader
        title={title}
        subtitle={t('session.progress', { current: point.next, total: point.total })}
        closeLabel={t('session.quit')}
        onClose={onClose}
        below={
          <div className="mt-3 flex items-center gap-3 short:mt-1.5">
            <ProgressBar
              className="flex-1"
              size="lg"
              value={point.answered}
              max={Math.max(1, point.total)}
              label={t('session.progressLabel')}
              valueText={t('session.progressValue', {
                done: point.answered,
                total: point.total,
              })}
            />
          </div>
        }
      />
      <section aria-labelledby="resume-title" className="flex flex-col items-center gap-6 py-2">
        <div className="text-center">
          <h2 id="resume-title" className="text-xl font-semibold">
            {point.complete ? t('resume.completeTitle') : t('resume.title')}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-pretty text-muted">
            {point.complete
              ? t('resume.completeText')
              : point.answered === 1
                ? t('resume.textOne', { total: point.total })
                : t('resume.text', { answered: point.answered, total: point.total })}
          </p>
        </div>
        <div className="flex w-full max-w-sm flex-col gap-2">
          <Button variant="primary" size="lg" icon={<Play />} onClick={onResume}>
            {point.complete ? t('resume.showResult') : t('resume.continue', { next: point.next })}
          </Button>
          <Button variant="ghost" size="lg" icon={<RotateCcw />} onClick={onRestart}>
            {restartLabel}
          </Button>
        </div>
      </section>
    </div>
  );
}
