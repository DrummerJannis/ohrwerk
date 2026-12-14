import { AudioLines, House, Info, SlidersHorizontal, type LucideIcon } from 'lucide-react';
import type { StringKey } from '@/content/i18n';

export interface NavItem {
  to: string;
  label: StringKey;
  icon: LucideIcon;
  /** Nur exakt diese Route markieren (für „/“). */
  end?: boolean;
}

/** Hauptnavigation. Neue Bereiche kommen hier dazu, sobald sie fertig sind. */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'nav.start', icon: House, end: true },
  { to: '/sound-check', label: 'nav.soundCheck', icon: AudioLines },
  { to: '/einstellungen', label: 'nav.settings', icon: SlidersHorizontal },
  { to: '/ueber', label: 'nav.about', icon: Info },
];
