import { keySlug, type SongbookMode } from '@/exercises/by-ear/songbook';
import type { KeyRef } from '@/theory/keys';

/** Liederbuch (D-139): Übersicht, Liedseite und die beiden Trainer als Fokus-Seiten. */
export const SONGBOOK_PATH = '/ueben/lieder';

const MODE_SLUGS: Record<SongbookMode, string> = { find: 'heraushoeren', play: 'am-stueck' };

/** Liedseite, auf Wunsch mit gewählter Tonart (Kreuz als „s“: In der Adresse wäre # ein Sprung). */
export function songPath(id: string, key?: KeyRef | null): string {
  return `${SONGBOOK_PATH}/${id}${key ? `?tonart=${keySlug(key)}` : ''}`;
}

/** Trainer in einer Tonart, beim Heraushören auf Wunsch ab einem Abschnitt (ab 0). */
export function trainerPath(id: string, mode: SongbookMode, key: KeyRef, section = 0): string {
  const params = new URLSearchParams({ tonart: keySlug(key) });
  if (section > 0) params.set('abschnitt', String(section + 1));
  return `${SONGBOOK_PATH}/${id}/${MODE_SLUGS[mode]}?${params.toString()}`;
}

export function modeFromSlug(slug: string | undefined): SongbookMode | null {
  const modes = Object.keys(MODE_SLUGS) as SongbookMode[];
  return modes.find((m) => MODE_SLUGS[m] === slug) ?? null;
}

/** Abschnitt aus der Adresse (1-basiert) als Index, unbekannt: 0. */
export function sectionFromParam(value: string | null): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? n - 1 : 0;
}
