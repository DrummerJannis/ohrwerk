import { t } from '@/content/i18n';
import { Notice } from '@/ui/components';
import type { GoalReached } from './record';

/** Ruhiger Hinweis in der Zusammenfassung, wenn genau diese Lektion das Tagesziel erreicht hat. */
export function GoalNotice({ goal }: { goal: GoalReached | null }) {
  if (!goal) return null;
  return (
    <Notice tone="success">
      {goal.streakDays > 1
        ? t('session.summary.goalReached', { value: goal.streakDays })
        : t('session.summary.goalReachedFirst')}
    </Notice>
  );
}
