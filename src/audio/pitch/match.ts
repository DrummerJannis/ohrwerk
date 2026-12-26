/**
 * Bewertung gesungener Töne gegen die Zieltöne: Tonhöhe in Cent (mit Toleranz und wahlweise
 * Oktav-tolerant), bei Aufgaben mit Metronom auch der Einsatz in Millisekunden.
 */

import { centsOff, type SungNote } from './analysis';

export interface SingTarget {
  /** Zielton als MIDI-Zahl. */
  midi: number;
  /** Nur mit Metronom: Beginn und Dauer in Sekunden ab Aufnahmebeginn. */
  start?: number;
  duration?: number;
}

export interface MatchOptions {
  /** Toleranz in Cent (z. B. 25 oder 50). */
  tolerance: number;
  /** Oktave egal (nur die Tonklasse zählt). */
  octave: boolean;
  /** Mit Metronom: bis zu dieser Abweichung (ms) gilt der Einsatz als pünktlich. */
  timing?: number;
}

export interface NoteMatch {
  target: number;
  /** Gesungene Tonhöhe (MIDI mit Nachkommastellen); null = nicht gesungen. */
  sung: number | null;
  /** Index des zugeordneten gesungenen Tons; null = nicht gesungen. */
  index: number | null;
  /** Abweichung in Cent (nach Oktav-Faltung); null = nicht gesungen. */
  cents: number | null;
  /** Tonhöhe innerhalb der Toleranz. */
  pitchOk: boolean;
  /** Einsatz in ms (positiv = zu spät); null = ohne Metronom oder nicht messbar. */
  onsetMs: number | null;
  /** Einsatz pünktlich (ohne Metronom immer wahr). */
  timeOk: boolean;
}

export interface SingMatch {
  notes: NoteMatch[];
  /** Zusätzlich gesungene Töne, die keinem Ziel zugeordnet wurden. */
  extra: number;
  /** 0–1: Tonhöhe zählt voll, ein unpünktlicher Einsatz halb. */
  score: number;
  correct: boolean;
}

function scoreOf(notes: readonly NoteMatch[]): number {
  if (notes.length === 0) return 0;
  const sum = notes.reduce((s, n) => s + (n.pitchOk ? (n.timeOk ? 1 : 0.5) : 0), 0);
  return sum / notes.length;
}

function result(notes: NoteMatch[], extra: number): SingMatch {
  const score = scoreOf(notes);
  return { notes, extra, score, correct: notes.length > 0 && score === 1 };
}

/** Kosten: fehlender Zielton 1, zusätzlicher gesungener Ton 0,6, falscher Ton 1. */
const MISS = 1;
const EXTRA = 0.6;

/**
 * Ohne Metronom: gesungene Töne der Reihe nach den Zielen zuordnen (gewichtete
 * Editierdistanz). Kurze zusätzliche Töne (Ansatz, Schleifer) stören so nicht.
 */
export function matchFree(
  targets: readonly number[],
  sung: readonly SungNote[],
  options: MatchOptions,
): SingMatch {
  const rows = targets.length + 1;
  const cols = sung.length + 1;
  const cost = (t: number, s: SungNote) => {
    const cents = Math.abs(centsOff(s.midi, t, options.octave));
    // Kleiner Zusatz: bei Gleichstand gewinnt der genauere Ton.
    return (cents <= options.tolerance ? 0 : 1) + cents / 100000;
  };
  const d: number[][] = Array.from({ length: rows }, (_, i) =>
    Array.from({ length: cols }, (_, j) => (i === 0 ? j * EXTRA : j === 0 ? i * MISS : 0)),
  );
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const t = targets[i - 1];
      const s = sung[j - 1];
      const row = d[i];
      const up = d[i - 1];
      if (t === undefined || !s || !row || !up) continue;
      row[j] = Math.min(
        (up[j] ?? 0) + MISS,
        (row[j - 1] ?? 0) + EXTRA,
        (up[j - 1] ?? 0) + cost(t, s),
      );
    }
  }
  const notes: NoteMatch[] = [];
  let extra = 0;
  let i = targets.length;
  let j = sung.length;
  const eps = 1e-9;
  while (i > 0 || j > 0) {
    const here = d[i]?.[j] ?? 0;
    const t = targets[i - 1];
    const s = sung[j - 1];
    if (i > 0 && j > 0 && t !== undefined && s) {
      if (Math.abs(here - ((d[i - 1]?.[j - 1] ?? 0) + cost(t, s))) < eps) {
        const cents = centsOff(s.midi, t, options.octave);
        notes.unshift({
          target: t,
          sung: s.midi,
          index: j - 1,
          cents: Math.round(cents),
          pitchOk: Math.abs(cents) <= options.tolerance,
          onsetMs: null,
          timeOk: true,
        });
        i--;
        j--;
        continue;
      }
    }
    if (j > 0 && Math.abs(here - ((d[i]?.[j - 1] ?? 0) + EXTRA)) < eps) {
      extra++;
      j--;
      continue;
    }
    if (t !== undefined) {
      notes.unshift({
        target: t,
        sung: null,
        index: null,
        cents: null,
        pitchOk: false,
        onsetMs: null,
        timeOk: true,
      });
    }
    i--;
  }
  return result(notes, extra);
}

/** Gleiche Zieltöne hintereinander als eine Gruppe: `[67, 67, 69]` → G zweimal, A einmal. */
export function toneGroups(targets: readonly number[]): { midi: number; count: number }[] {
  const groups: { midi: number; count: number }[] = [];
  for (const midi of targets) {
    const last = groups.at(-1);
    if (last?.midi === midi) last.count++;
    else groups.push({ midi, count: 1 });
  }
  return groups;
}

/**
 * Wie {@link matchFree}, nur zählen gleiche Zieltöne hintereinander als einer (Lieder, D-152):
 * Wer „G G“ in einem Atemzug singt, hat beide getroffen, wer sie absetzt, auch (der zweite Ton
 * ist dann ein zusätzlicher). Jeder Zielton bekommt das Ergebnis seiner Gruppe.
 */
export function matchFreeJoined(
  targets: readonly number[],
  sung: readonly SungNote[],
  options: MatchOptions,
): SingMatch {
  const groups = toneGroups(targets);
  const inner = matchFree(
    groups.map((g) => g.midi),
    sung,
    options,
  );
  const notes = inner.notes.flatMap((note, i) =>
    Array.from({ length: groups[i]?.count ?? 1 }, () => ({ ...note })),
  );
  return result(notes, inner.extra);
}

/**
 * Mit Metronom: jedem Zielton den gesungenen Ton zuordnen, der zeitlich am meisten überlappt.
 * Der Einsatz wird gemessen, wenn der gesungene Ton in der Nähe des Ziel-Beginns anfängt
 * (ein gehaltener Ton über zwei gleiche Zieltöne zählt für den zweiten nur in der Tonhöhe).
 */
export function matchTimed(
  targets: readonly SingTarget[],
  sung: readonly SungNote[],
  options: MatchOptions,
): SingMatch {
  const used = new Set<SungNote>();
  const window = (options.timing ?? 200) / 1000;
  const notes = targets.map((target): NoteMatch => {
    const start = target.start ?? 0;
    const end = start + (target.duration ?? 0.5);
    let best: SungNote | null = null;
    let bestOverlap = 0;
    for (const s of sung) {
      const overlap = Math.min(end, s.end) - Math.max(start - window, s.start);
      if (overlap > bestOverlap) {
        best = s;
        bestOverlap = overlap;
      }
    }
    if (!best) {
      return {
        target: target.midi,
        sung: null,
        index: null,
        cents: null,
        pitchOk: false,
        onsetMs: null,
        timeOk: false,
      };
    }
    used.add(best);
    const cents = centsOff(best.midi, target.midi, options.octave);
    const onset = best.start - start;
    const measurable = Math.abs(onset) <= Math.max(window * 2, (end - start) / 2);
    const onsetMs = measurable ? Math.round(onset * 1000) : null;
    return {
      target: target.midi,
      sung: best.midi,
      index: sung.indexOf(best),
      cents: Math.round(cents),
      pitchOk: Math.abs(cents) <= options.tolerance,
      onsetMs,
      timeOk: onsetMs === null || Math.abs(onsetMs) <= window * 1000,
    };
  });
  return result(notes, sung.filter((s) => !used.has(s)).length);
}
