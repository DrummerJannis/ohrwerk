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
}

/** Hauptnavigation. Sound-Check und „Über“ sind aus den Einstellungen erreichbar. */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'nav.start', icon: House, end: true },
  { to: '/lernen', label: 'nav.learn', icon: GraduationCap },
  { to: '/ueben', label: 'nav.practice', icon: Dumbbell },
  { to: '/statistik', label: 'nav.stats', icon: ChartColumn },
  { to: '/einstellungen', label: 'nav.settings', icon: SlidersHorizontal },
];
