import { t, type StringKey } from '@/content/i18n';

/** Name eines Abschnitts („Erste Schritte“ … „Meisterschaft“). */
export function sectionName(section: number): string {
  return t(`learn.sections.s${String(section)}` as StringKey);
}
