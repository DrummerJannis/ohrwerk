import { t } from '@/content/i18n';

/** Ab drei richtigen Antworten in Folge zeigt die Rückmeldung die Serie. */
export const STREAK_MIN = 3;

/** Extra-Lob bei 5, 10, 20, 30 … richtigen Antworten in Folge. */
export function streakPraise(count: number): string | null {
  if (count >= 20 && count % 10 === 0) return t('session.streakMore');
  if (count === 10) return t('session.streakTen');
  if (count === 5) return t('session.streakFlow');
  return null;
}
