/**
 * Stellen aus Liedern des Liederbuchs, wie sie „Falscher Ton im Lied“ (D-144) und „Stufen im
 * Lied“ (D-145) vorspielen: zwei Abschnitte am Stück, meist zwei Textzeilen.
 */

import { songSections, type SongSection } from './songbook';
import type { SongDef } from './songs';

/** Abschnitte je Stelle (meist zwei Textzeilen). */
export const SNIPPET_SECTIONS = 2;

/** Abschnitte, mit denen eine Stelle beginnen kann (es folgen noch genug Abschnitte). */
export function snippetStarts(def: Pick<SongDef, 'sections'>): number[] {
  const count = Math.max(1, def.sections.length - SNIPPET_SECTIONS + 1);
  return Array.from({ length: count }, (_, i) => i);
}

/** Bereich und Zeilen einer Stelle ab Abschnitt `section`. */
export function snippetRange(
  def: Pick<SongDef, 'sections'>,
  section: number,
): { range: SongSection; lines: number[] } {
  const parts = songSections(def).slice(section, section + SNIPPET_SECTIONS);
  const first = parts[0];
  const last = parts.at(-1);
  if (!first || !last) throw new Error(`Kein Abschnitt ${String(section + 1)}`);
  return { range: { start: first.start, end: last.end }, lines: parts.map((p) => p.end - p.start) };
}
