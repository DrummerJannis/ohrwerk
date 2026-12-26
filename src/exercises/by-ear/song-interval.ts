/**
 * Intervall im Lied (D-150): Eine Stelle aus einem Lied des Liederbuchs klingt und bleibt nach
 * einem Schritt der Melodie stehen. Welches Intervall war dieser letzte Schritt? Im Kurs klingen
 * Intervalle für sich; hier stecken sie in Melodien, die man kennt, mit Rhythmus und allem, was
 * davor klang. Beim Nachspielen ist genau das die Frage: Wie weit liegt der nächste Ton? Das geht
 * ohne Klaviatur, also auch unterwegs.
 */

import type { Musical } from '@/audio/plan';
import type { Rng } from '@/generators/rng';
import { intervalBySemitones, intervalDef, type IntervalId } from '@/theory/intervals';
import type { KeyRef } from '@/theory/keys';
import type { SongIntervalLevel } from './song-interval-level';
import { AGAIN_MAX, pickAgain, type SongLine } from './song-misses';
import type { SongProgress } from './song-progress';
import {
  heldPassage,
  keyRotation,
  snippetRange,
  snippetSongWeight,
  snippetStarts,
} from './song-snippet';
import { hasAccompaniment, songInKey, songMusical, type SongSection } from './songbook';
import { requireSong, songById, SONGS, type SongDef } from './songs';

export { SONG_INTERVAL_LEVELS, type SongIntervalLevel } from './song-interval-level';

/** Stellen je Runde: kurz genug für zwischendurch, lang genug, dass jedes Intervall vorkommt. */
export const SONG_INTERVAL_ROUND = 8;
/** Der gefragte Schritt endet frühestens beim dritten Ton: Vorher klingt schon etwas vom Lied. */
export const FIRST_TARGET = 2;
/** Der zweite Ton des Schritts bleibt mindestens so lange liegen (Schläge), damit man ihn hört. */
export const TARGET_HOLD = 2;
/** Kürzere Töne beenden keinen gefragten Schritt: Durchgangstöne rauschen vorbei. */
const MIN_BEATS = 0.5;
/** Die zwei Töne für sich: Der erste klingt so lange, der zweite bleibt liegen (Schläge). */
const STEP_BEATS = [1, 2] as const;

export type StepDirection = 'up' | 'down';

/**
 * Die Plätze einer Runde je Auswahl. Die Plätze kommen gleich oft dran. Die großen Sprünge teilen
 * sich zwei Plätze, weil sie in Liedern selten sind: So kommt in einer Runde eine Sexte und eine
 * Septime oder Oktave, statt viermal dieselben wenigen Stellen.
 */
const LEVEL_SLOTS: Record<SongIntervalLevel, readonly (readonly IntervalId[])[]> = {
  third: [['k2'], ['g2'], ['k3'], ['g3']],
  fifth: [['k2'], ['g2'], ['k3'], ['g3'], ['r4'], ['r5']],
  octave: [['k2'], ['g2'], ['k3'], ['g3'], ['r4'], ['r5'], ['k6', 'g6'], ['k7', 'r8']],
};

/** Die Intervalle zum Antworten, nach Größe. */
export function levelIntervals(level: SongIntervalLevel): IntervalId[] {
  return LEVEL_SLOTS[level].flat();
}

/** Halbtöne eines Intervalls. */
function size(id: IntervalId): number {
  return intervalDef(id).semitones;
}

/** Ein Schritt der Melodie: Intervall und Richtung (null bei einem wiederholten Ton). */
export interface MelodyStep {
  interval: IntervalId;
  direction: StepDirection | null;
}

/** Der Schritt zwischen zwei Tönen (MIDI); null, wenn er weiter als zwei Oktaven ist. */
export function stepBetween(from: number, to: number): MelodyStep | null {
  const semitones = Math.abs(to - from);
  if (semitones > 24) return null;
  return {
    interval: intervalBySemitones(semitones).id,
    direction: to === from ? null : to > from ? 'up' : 'down',
  };
}

/** Ein möglicher gefragter Schritt: Lied, Stelle und der zweite Ton des Schritts (ab 0). */
export interface IntervalTarget {
  songId: string;
  /** Erster Abschnitt der Stelle (ab 0). */
  section: number;
  /** Zweiter Ton des Schritts in der Stelle (ab 0). */
  index: number;
  interval: IntervalId;
  direction: StepDirection;
}

/**
 * Alle Schritte eines Liedes, nach denen bei dieser Auswahl gefragt werden kann: nicht ganz am
 * Anfang der Stelle, kein wiederholter Ton, und der zweite Ton ist nicht zu kurz.
 */
export function songTargets(def: SongDef, level: SongIntervalLevel): IntervalTarget[] {
  const song = requireSong(def.id);
  const allowed = new Set(levelIntervals(level));
  const out: IntervalTarget[] = [];
  for (const section of snippetStarts(def)) {
    const { range } = snippetRange(def, section);
    for (let index = FIRST_TARGET; index < range.end - range.start; index++) {
      const from = song.notes[range.start + index - 1];
      const to = song.notes[range.start + index];
      if (!from || !to || to.beats < MIN_BEATS) continue;
      const step = stepBetween(from.pitch, to.pitch);
      if (!step?.direction || !allowed.has(step.interval)) continue;
      out.push({
        songId: def.id,
        section,
        index,
        interval: step.interval,
        direction: step.direction,
      });
    }
  }
  return out;
}

export interface IntervalSnippet {
  songId: string;
  key: KeyRef;
  /** Erster Abschnitt der Stelle (ab 0). */
  section: number;
  /** Töne je Zeile der Anzeige: ein Abschnitt je Zeile. */
  lines: number[];
  /** Bereich der Stelle in der Tonliste des Liedes. */
  range: SongSection;
  /** Der zweite Ton des gefragten Schritts (ab 0): Bis hierhin klingt die Frage. */
  target: number;
  interval: IntervalId;
  direction: StepDirection;
  /** Kommt wieder, weil sie beim letzten Mal danebenlag (D-148). */
  again?: boolean;
}

/** Eine Stelle zu einem gefragten Schritt in einer Tonart. */
export function makeSnippet(target: IntervalTarget, key: KeyRef): IntervalSnippet {
  const { range, lines } = snippetRange(requireSong(target.songId).def, target.section);
  return {
    songId: target.songId,
    key,
    section: target.section,
    lines,
    range,
    target: target.index,
    interval: target.interval,
    direction: target.direction,
  };
}

/**
 * Der gefragte Schritt einer gemerkten Stelle (D-148), solange es ihn bei dieser Auswahl gibt:
 * Lied, Abschnitt und Ton passen noch, und sein Intervall gehört dazu. Sonst null.
 */
export function againTarget(line: SongLine, level: SongIntervalLevel): IntervalTarget | null {
  const song = songById(line.songId);
  if (!song || line.note === undefined) return null;
  return (
    songTargets(song.def, level).find((t) => t.section === line.section && t.index === line.note) ??
    null
  );
}

/**
 * Eine Runde: Die Plätze kommen gleich oft dran (gemischt, nie zweimal derselbe hintereinander),
 * jede Stelle aus einem anderen Lied. Teilen sich Intervalle einen Platz, kommt das dran, das in
 * der Runde seltener war; aufwärts und abwärts wechseln sich je Intervall ab. Die Tonarten
 * wechseln reihum, Lieder, die man übt, kommen öfter. Bis zu zwei Schritte, die beim letzten Mal
 * danebenlagen (`again`, die ältesten zuerst), kommen wieder, wenn ihr Platz an der Reihe ist
 * (D-148), in einer anderen Tonart als damals.
 */
export function planRound(
  progress: ReadonlyMap<string, SongProgress>,
  level: SongIntervalLevel,
  rng: Rng,
  size = SONG_INTERVAL_ROUND,
  again: readonly SongLine[] = [],
): IntervalSnippet[] {
  const weight = new Map(SONGS.map((def) => [def.id, snippetSongWeight(progress.get(def.id))]));
  const targets = SONGS.filter((def) => (weight.get(def.id) ?? 0) > 0).flatMap((def) =>
    songTargets(def, level),
  );
  // Intervalle ohne Stellen entfallen, Plätze ohne Intervalle ebenso.
  const slots = LEVEL_SLOTS[level]
    .map((ids) => ids.filter((id) => targets.some((t) => t.interval === id)))
    .filter((ids) => ids.length > 0);
  if (slots.length === 0) return [];
  // Mit der Tonart, in der die Stelle danebenlag: Sie kommt in einer anderen wieder.
  const pending = pickAgain(
    again,
    (line) => againTarget(line, level) !== null,
    Math.min(AGAIN_MAX, size),
  ).flatMap((line) => {
    const target = againTarget(line, level);
    return target ? [{ target, avoid: line.key }] : [];
  });
  const used = new Set<string>(pending.map((p) => p.target.songId));
  // Wie oft ein Intervall (und je Richtung) in dieser Runde schon dran war.
  const asked = new Map<string, number>();
  const count = (id: string) => asked.get(id) ?? 0;
  const note = (t: Pick<IntervalTarget, 'interval' | 'direction'>) => {
    for (const id of [t.interval, `${t.interval}:${t.direction}`]) asked.set(id, count(id) + 1);
  };
  const drawKey = keyRotation(rng);
  const snippets: IntervalSnippet[] = [];
  let bag: number[] = [];
  let previous: number | null = null;
  while (snippets.length < size) {
    if (bag.length === 0) {
      bag = rng.shuffle(slots.map((_, i) => i));
      // Über die Grenze zweier Beutel hinweg nicht zweimal derselbe Platz.
      if (bag.length > 1 && bag[0] === previous) bag.push(bag.shift() ?? 0);
    }
    const slot = bag.shift() ?? 0;
    const ids = slots[slot] ?? [];
    previous = slot;
    const returning = pending.findIndex((p) => ids.includes(p.target.interval));
    // Kommt der Platz in dieser Runde sicher noch einmal dran (ein ganzer Beutel passt noch),
    // wartet die Stelle mit halber Chance: So steht sie mal vorn, mal weiter hinten.
    const later = size - snippets.length - 1 >= bag.length + slots.length;
    if (returning >= 0 && (!later || rng.chance(0.5))) {
      const [back] = pending.splice(returning, 1);
      if (back) {
        note(back.target);
        const { mode } = requireSong(back.target.songId).def;
        snippets.push({ ...makeSnippet(back.target, drawKey(mode, back.avoid)), again: true });
        continue;
      }
    }
    // Im Platz das Intervall, das seltener dran war, und lieber eines, das ein neues Lied hat.
    const fewest = Math.min(...ids.map(count));
    const least = ids.filter((id) => count(id) === fewest);
    const withFresh = least.filter((id) =>
      targets.some((t) => t.interval === id && !used.has(t.songId)),
    );
    const interval = rng.pick(withFresh.length > 0 ? withFresh : least);
    const ofInterval = targets.filter((t) => t.interval === interval);
    const directions = (['up', 'down'] as const).filter((d) =>
      ofInterval.some((t) => t.direction === d),
    );
    const rarer = Math.min(...directions.map((d) => count(`${interval}:${d}`)));
    const direction = rng.pick(directions.filter((d) => count(`${interval}:${d}`) === rarer));
    const preferred = ofInterval.filter((t) => t.direction === direction);
    // Ein neues Lied geht vor der Richtung, die Richtung vor einem schon gehörten Lied.
    const pool =
      [
        preferred.filter((t) => !used.has(t.songId)),
        ofInterval.filter((t) => !used.has(t.songId)),
        preferred,
      ].find((p) => p.length > 0) ?? ofInterval;
    const songIds = [...new Set(pool.map((t) => t.songId))];
    const songId = rng.weighted(
      songIds,
      songIds.map((id) => weight.get(id) ?? 1),
    );
    const target = rng.pick(pool.filter((t) => t.songId === songId));
    used.add(songId);
    note(target);
    snippets.push(makeSnippet(target, drawKey(requireSong(songId).def.mode)));
  }
  return snippets;
}

export function isRightAnswer(
  snippet: Pick<IntervalSnippet, 'interval'>,
  answer: IntervalId,
): boolean {
  return answer === snippet.interval;
}

/** Um wie viele Halbtöne die Antwort größer (positiv) oder kleiner war als der Schritt. */
export function sizeDifference(snippet: Pick<IntervalSnippet, 'interval'>, answer: IntervalId) {
  return size(answer) - size(snippet.interval);
}

/** Die zwei Töne des gefragten Schritts (MIDI, in der Tonart der Stelle). */
export function stepPitches(snippet: IntervalSnippet): [number, number] {
  const sk = songInKey(snippet.songId, snippet.key);
  const at = snippet.range.start + snippet.target;
  return [sk.notes[at - 1] ?? sk.tonic, sk.notes[at] ?? sk.tonic];
}

/** Der zweite Ton, wäre der Schritt die Antwort gewesen: in dieselbe Richtung, so weit wie sie. */
export function answerPitch(snippet: IntervalSnippet, answer: IntervalId): number {
  const [from] = stepPitches(snippet);
  return from + (snippet.direction === 'up' ? size(answer) : -size(answer));
}

/**
 * Die Frage: die Stelle bis zum zweiten Ton des Schritts, der liegen bleibt. Mit `pitch` klingt
 * dort ein anderer Ton (die eigene Antwort zum Vergleich).
 */
export function questionMusical(
  snippet: IntervalSnippet,
  options: { chords: boolean; pitch?: number },
): Musical {
  const sk = songInKey(snippet.songId, snippet.key);
  return heldPassage(sk, snippet.range, snippet.target, {
    chords: options.chords && hasAccompaniment(sk),
    hold: TARGET_HOLD,
    pitch: options.pitch,
  });
}

/** Nur die zwei Töne des Schritts, ohne Begleitung; mit `pitch` als zweiter Ton die Antwort. */
export function stepMusical(snippet: IntervalSnippet, options: { pitch?: number } = {}): Musical {
  const [from, to] = stepPitches(snippet);
  const [first, second] = STEP_BEATS;
  return {
    notes: [
      { beat: 0, beats: first, pitch: from, vel: 0.8, tag: 'melody' },
      { beat: first, beats: second, pitch: options.pitch ?? to, vel: 0.8, tag: 'melody' },
    ],
    length: first + second,
  };
}

/** Die ganze Stelle nach dem Prüfen. */
export function passageMusical(snippet: IntervalSnippet, options: { chords: boolean }): Musical {
  const sk = songInKey(snippet.songId, snippet.key);
  return songMusical(sk, snippet.range, options.chords && hasAccompaniment(sk));
}

/** Der Schritt in jeden Ton der Stelle (für die Anzeige nach dem Prüfen), null beim ersten. */
export function snippetSteps(
  snippet: Pick<IntervalSnippet, 'songId' | 'range'>,
): (MelodyStep | null)[] {
  const song = requireSong(snippet.songId);
  const out: (MelodyStep | null)[] = [];
  for (let i = snippet.range.start; i < snippet.range.end; i++) {
    const from = song.notes[i - 1];
    const to = song.notes[i];
    out.push(i === snippet.range.start || !from || !to ? null : stepBetween(from.pitch, to.pitch));
  }
  return out;
}

/** Das Lied einer Stelle (für Titel und Tonart in der Anzeige). */
export function snippetSong(snippet: Pick<IntervalSnippet, 'songId'>): SongDef {
  return requireSong(snippet.songId).def;
}

/** Treffer je Intervall einer Runde, nach Größe. */
export function intervalTally(
  snippets: readonly IntervalSnippet[],
  answers: readonly IntervalId[],
): { interval: IntervalId; right: number; total: number }[] {
  const rows = new Map<IntervalId, { interval: IntervalId; right: number; total: number }>();
  snippets.forEach((s, i) => {
    const answer = answers[i];
    if (answer === undefined) return;
    const row = rows.get(s.interval) ?? { interval: s.interval, right: 0, total: 0 };
    row.total += 1;
    if (isRightAnswer(s, answer)) row.right += 1;
    rows.set(s.interval, row);
  });
  return [...rows.values()].sort((a, b) => size(a.interval) - size(b.interval));
}
