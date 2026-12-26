import type { SongSingMode } from '@/exercises/by-ear/song-progress';
import { keySlug, originalKey, type SongbookMode } from '@/exercises/by-ear/songbook';
import type { SongDef } from '@/exercises/by-ear/songs';
import type { KeyRef } from '@/theory/keys';

/** Liederbuch (D-139, D-140): Übersicht, Liedseite und die Trainer als Fokus-Seiten. */
export const SONGBOOK_PATH = '/ueben/lieder';

/** Falscher Ton (D-144): Stellen aus vielen Liedern, daher neben den Liedern statt darunter. */
export const WRONG_NOTE_PATH = `${SONGBOOK_PATH}/falscher-ton`;

/** Stufen im Lied (D-145): ebenso Stellen aus vielen Liedern. */
export const SONG_DEGREES_PATH = `${SONGBOOK_PATH}/stufen`;

/** Grundton im Lied (D-146): ebenso. */
export const SONG_TONIC_PATH = `${SONGBOOK_PATH}/grundton`;

/** Rhythmus im Lied (D-147): ebenso. */
export const SONG_RHYTHM_PATH = `${SONGBOOK_PATH}/rhythmus`;

/** Intervall im Lied (D-150): ebenso. */
export const SONG_INTERVAL_PATH = `${SONGBOOK_PATH}/intervall`;

/** Welches Lied? (D-153): ebenso. */
export const SONG_WHICH_PATH = `${SONGBOOK_PATH}/welches-lied`;

const MODE_SLUGS: Record<SongbookMode, string> = { find: 'heraushoeren', play: 'am-stueck' };

/** Liedseite, auf Wunsch mit gewählter Tonart (Kreuz als „s“: In der Adresse wäre # ein Sprung). */
export function songPath(id: string, key?: KeyRef | null): string {
  return `${SONGBOOK_PATH}/${id}${key ? `?tonart=${keySlug(key)}` : ''}`;
}

/** Zurück zur Liedseite, in der Tonart des Trainers (die Originaltonart ohne Angabe). */
export function songBackPath(def: Pick<SongDef, 'id' | 'mode'>, key: KeyRef): string {
  return songPath(def.id, keySlug(key) === keySlug(originalKey(def.mode)) ? null : key);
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

/** Begleiten (D-140): Akkorde heraushören oder aus dem Kopf setzen. */
const CHORD_MODE_SLUGS: Record<SongbookMode, string> = {
  find: 'heraushoeren',
  play: 'aus-dem-kopf',
};

export function chordTrainerPath(id: string, mode: SongbookMode, key: KeyRef): string {
  const params = new URLSearchParams({ tonart: keySlug(key) });
  return `${SONGBOOK_PATH}/${id}/akkorde/${CHORD_MODE_SLUGS[mode]}?${params.toString()}`;
}

/** Im Takt begleiten (D-141): Tempo und Klick stehen in der Adresse, „Noch einmal“ behält sie. */
export const TIMED_SLUG = 'im-takt';

export function timedPath(
  id: string,
  key: KeyRef,
  options: { slower?: boolean; click?: boolean } = {},
): string {
  const params = new URLSearchParams({ tonart: keySlug(key) });
  if (options.slower) params.set('tempo', 'langsam');
  if (options.click === false) params.set('klick', 'aus');
  return `${SONGBOOK_PATH}/${id}/akkorde/${TIMED_SLUG}?${params.toString()}`;
}

export function chordModeFromSlug(slug: string | undefined): SongbookMode | null {
  const modes = Object.keys(CHORD_MODE_SLUGS) as SongbookMode[];
  return modes.find((m) => CHORD_MODE_SLUGS[m] === slug) ?? null;
}

/** Singen im Lied (D-152): nachsingen oder aus dem Kopf, in der Tonart der Liedseite. */
const SING_MODE_SLUGS: Record<SongSingMode, string> = {
  echo: 'nachsingen',
  memory: 'aus-dem-kopf',
};

export function singPath(id: string, mode: SongSingMode, key: KeyRef): string {
  const params = new URLSearchParams({ tonart: keySlug(key) });
  return `${SONGBOOK_PATH}/${id}/singen/${SING_MODE_SLUGS[mode]}?${params.toString()}`;
}

export function singModeFromSlug(slug: string | undefined): SongSingMode | null {
  const modes = Object.keys(SING_MODE_SLUGS) as SongSingMode[];
  return modes.find((m) => SING_MODE_SLUGS[m] === slug) ?? null;
}

/** Abschnitt aus der Adresse (1-basiert) als Index, unbekannt: 0. */
export function sectionFromParam(value: string | null): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? n - 1 : 0;
}
