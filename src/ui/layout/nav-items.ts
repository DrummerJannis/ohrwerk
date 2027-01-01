import type { StringKey } from '@/content/i18n';
import {
  BarbellFill,
  ChartBarFill,
  GearSixFill,
  GraduationCapFill,
  HouseFill,
  type TabIcon,
} from './tab-icons';

export interface NavItem {
  to: string;
  label: StringKey;
  /** Gefülltes Zeichen (D-180), wie Apple es für Tab-Leisten empfiehlt. */
  icon: TabIcon;
  /** Nur exakt diese Route markieren (für „/“). */
  end?: boolean;
  /** Weitere Seiten, die zu diesem Bereich gehören (z. B. Sound-Check zu Üben). */
  also?: readonly string[];
}

/**
 * Hauptnavigation. Sound-Check gehört zu „Üben“, „Über Ohrwerk“ zu den Einstellungen: Dort
 * stehen sie, und der Bereich bleibt markiert, wenn man sie öffnet.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'nav.start', icon: HouseFill, end: true },
  { to: '/lernen', label: 'nav.learn', icon: GraduationCapFill },
  { to: '/ueben', label: 'nav.practice', icon: BarbellFill, also: ['/sound-check'] },
  { to: '/statistik', label: 'nav.stats', icon: ChartBarFill },
  { to: '/einstellungen', label: 'nav.settings', icon: GearSixFill, also: ['/ueber'] },
];

/** Ob ein Navigationspunkt für die aktuelle Adresse markiert ist. */
export function isNavActive(item: NavItem, pathname: string): boolean {
  const under = (base: string) => pathname === base || pathname.startsWith(`${base}/`);
  if (item.end) return pathname === item.to;
  return under(item.to) || (item.also ?? []).some(under);
}
