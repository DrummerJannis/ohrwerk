/**
 * Stellen aus Liedern des Liederbuchs, wie sie „Falscher Ton im Lied“ (D-144), „Stufen im Lied“
 * (D-145) und „Grundton im Lied“ (D-146) vorspielen: zwei Abschnitte am Stück, meist zwei
 * Textzeilen. Dazu, wie oft ein Lied drankommt und wie die Tonarten wechseln.
 */

import type { Rng } from '@/generators/rng';
import type { KeyRef, Mode } from '@/theory/keys';
import type { PitchClass } from '@/theory/pitch';
import type { SongProgress } from './song-progress';
import { songbookKeys, songSections, songStage, type SongSection } from './songbook';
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

/** Wie oft ein Lied drankommt: Lieder, die man im Liederbuch übt, öfter; neue auch, aber seltener. */
export function snippetSongWeight(progress: SongProgress | undefined): number {
  switch (songStage(progress)) {
    case 'keys':
    case 'memorized':
      return 4;
    case 'found':
      return 3;
    case 'started':
      return 2;
    case 'new':
      return 1;
  }
}

/**
 * Tonarten des Liederbuchs reihum (je Tongeschlecht gemischt, erst alle, dann von vorn): So
 * bleibt in einer Runde die Stufe im Ohr und nicht ein bestimmter Ton. `avoid` lässt die Tonart
 * mit diesem Grundton aus: Eine Stelle, die wiederkommt, klingt in einer anderen als der, in der
 * sie danebenlag (D-148). Die ausgelassene bleibt im Beutel. Ohne `avoid` zieht der Zufall genau
 * wie vorher.
 */
export function keyRotation(rng: Rng): (mode: Mode, avoid?: PitchClass) => KeyRef {
  const bags = new Map<Mode, KeyRef[]>();
  return (mode, avoid) => {
    let bag = bags.get(mode) ?? [];
    if (bag.length === 0) bag = rng.shuffle(songbookKeys(mode));
    const at = avoid === undefined ? 0 : bag.findIndex((key) => key.tonic !== avoid);
    if (at < 0) {
      // Im Beutel ist nur noch die vermiedene Tonart: eine andere, und der Beutel bleibt.
      bags.set(mode, bag);
      const others = songbookKeys(mode).filter((key) => key.tonic !== avoid);
      return others.length > 0 ? rng.pick(others) : (bag[0] ?? { tonic: 'C', mode });
    }
    const [key] = bag.splice(at, 1);
    bags.set(mode, bag);
    return key ?? songbookKeys(mode)[0] ?? { tonic: 'C', mode };
  };
}
