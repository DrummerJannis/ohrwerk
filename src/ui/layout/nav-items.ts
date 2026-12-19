import {
  ChartColumn,
  Dumbbell,
  GraduationCap,
  House,
  SlidersHorizontal,
  type LucideIcon,
} from 'lucide-react';
import type { StringKey } from '@/content/i18n';

export interface NavItem {
  to: string;
  label: StringKey;
  icon: LucideIcon;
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
  { to: '/', label: 'nav.start', icon: House, end: true },
  { to: '/lernen', label: 'nav.learn', icon: GraduationCap },
  { to: '/ueben', label: 'nav.practice', icon: Dumbbell, also: ['/sound-check'] },
  { to: '/statistik', label: 'nav.stats', icon: ChartColumn },
  { to: '/einstellungen', label: 'nav.settings', icon: SlidersHorizontal, also: ['/ueber'] },
];

/** Ob ein Navigationspunkt für die aktuelle Adresse markiert ist. */
export function isNavActive(item: NavItem, pathname: string): boolean {
  const under = (base: string) => pathname === base || pathname.startsWith(`${base}/`);
  if (item.end) return pathname === item.to;
  return under(item.to) || (item.also ?? []).some(under);
}
