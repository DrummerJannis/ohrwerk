import {
  melodySound,
  type Melody,
  type MelodyEvent,
  type NoteMark,
  type SoundNote,
} from './melody';

/** Was beim Diktat zählt: nur Tonhöhen, nur Rhythmus oder beides. */
export type DictationMode = 'pitch' | 'rhythm' | 'both';

export interface AlignedPair {
  /** Index des Zieltons (klingende Töne), null = zusätzlicher Ton in der Antwort. */
  target: number | null;
  /** Index des gegebenen Tons, null = fehlender Ton. */
  given: number | null;
  pitch: boolean;
  rhythm: boolean;
}

export interface MelodyComparison {
  pairs: AlignedPair[];
  /** Klingende Zieltöne (bei „nur Tonhöhe“ ohne Pausen). */
  total: number;
  pitchRight: number;
  rhythmRight: number;
  /** Gewichtete Editierdistanz. */
  distance: number;
  /** 0–1: 1 − Distanz / Länge der längeren Folge. */
  score: number;
  correct: boolean;
  /** Markierung je Ereignis der Lösung bzw. der Antwort (für das Notenbild). */
  targetMarks: (NoteMark | null)[];
  givenMarks: (NoteMark | null)[];
}

/** Gewichte beim Ersetzen: Tonhöhe schwerer als Rhythmus (bei „beides“). */
const WEIGHTS: Record<DictationMode, { pitch: number; rhythm: number }> = {
  pitch: { pitch: 1, rhythm: 0 },
  rhythm: { pitch: 0, rhythm: 1 },
  both: { pitch: 0.6, rhythm: 0.4 },
};

function samePitch(a: SoundNote, b: SoundNote): boolean {
  return a.midi === b.midi;
}

function sameRhythm(a: SoundNote, b: SoundNote): boolean {
  return a.ticks === b.ticks && (a.midi === null) === (b.midi === null);
}

/** Klingende Töne, die bei diesem Modus zählen (bei „nur Tonhöhe“ ohne Pausen). */
function relevant(melody: Pick<Melody, 'events'>, mode: DictationMode): SoundNote[] {
  const sound = melodySound(melody);
  return mode === 'pitch' ? sound.filter((n) => n.midi !== null) : sound;
}

/** Markierung je Ereignis: alle Ereignisse eines gebundenen Tons bekommen dieselbe Farbe. */
function eventMarks(
  events: readonly MelodyEvent[],
  sound: readonly SoundNote[],
  verdict: (index: number) => NoteMark | null,
): (NoteMark | null)[] {
  const all = melodySound({ events: [...events] });
  const marks: (NoteMark | null)[] = events.map(() => null);
  sound.forEach((note, k) => {
    const position = all.findIndex((n) => n.index === note.index);
    const end = all[position + 1]?.index ?? events.length;
    for (let i = note.index; i < end; i++) marks[i] = verdict(k);
  });
  return marks;
}

/**
 * Vergleicht eine Antwort mit der Lösung: Ausrichtung mit gewichteter Levenshtein-Distanz
 * (Einfügen und Löschen kosten 1, Ersetzen je nach falscher Tonhöhe und falschem Rhythmus),
 * dann Ton für Ton Tonhöhe und Rhythmus getrennt.
 */
export function compareMelodies(
  target: Pick<Melody, 'events'>,
  given: Pick<Melody, 'events'>,
  mode: DictationMode,
): MelodyComparison {
  const a = relevant(target, mode);
  const b = relevant(given, mode);
  const w = WEIGHTS[mode];
  const cost = (x: SoundNote, y: SoundNote) =>
    (samePitch(x, y) ? 0 : w.pitch) + (sameRhythm(x, y) ? 0 : w.rhythm);
  const rows = a.length + 1;
  const cols = b.length + 1;
  const d: number[][] = Array.from({ length: rows }, (_, i) =>
    Array.from({ length: cols }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const x = a[i - 1];
      const y = b[j - 1];
      const row = d[i] ?? [];
      const up = d[i - 1] ?? [];
      if (!x || !y) continue;
      row[j] = Math.min((up[j] ?? 0) + 1, (row[j - 1] ?? 0) + 1, (up[j - 1] ?? 0) + cost(x, y));
    }
  }
  // Rückweg: Paare in Reihenfolge.
  const pairs: AlignedPair[] = [];
  let i = a.length;
  let j = b.length;
  const eps = 1e-9;
  while (i > 0 || j > 0) {
    const here = d[i]?.[j] ?? 0;
    const x = a[i - 1];
    const y = b[j - 1];
    if (
      i > 0 &&
      j > 0 &&
      x &&
      y &&
      Math.abs(here - ((d[i - 1]?.[j - 1] ?? 0) + cost(x, y))) < eps
    ) {
      pairs.push({ target: i - 1, given: j - 1, pitch: samePitch(x, y), rhythm: sameRhythm(x, y) });
      i -= 1;
      j -= 1;
    } else if (i > 0 && Math.abs(here - ((d[i - 1]?.[j] ?? 0) + 1)) < eps) {
      pairs.push({ target: i - 1, given: null, pitch: false, rhythm: false });
      i -= 1;
    } else {
      pairs.push({ target: null, given: j - 1, pitch: false, rhythm: false });
      j -= 1;
    }
  }
  pairs.reverse();
  const distance = d[a.length]?.[b.length] ?? 0;
  const matched = pairs.filter((p) => p.target !== null && p.given !== null);
  const pitchRight = matched.filter((p) => p.pitch).length;
  const rhythmRight = matched.filter((p) => p.rhythm).length;
  const longest = Math.max(a.length, b.length, 1);
  const score = Math.max(0, 1 - distance / longest);
  const ok = (p: AlignedPair | undefined) =>
    p?.target != null &&
    p.given !== null &&
    (mode === 'rhythm' ? p.rhythm : mode === 'pitch' ? p.pitch : p.pitch && p.rhythm);
  const byTarget = new Map(pairs.filter((p) => p.target !== null).map((p) => [p.target, p]));
  const byGiven = new Map(pairs.filter((p) => p.given !== null).map((p) => [p.given, p]));
  return {
    pairs,
    total: a.length,
    pitchRight,
    rhythmRight,
    distance,
    score,
    correct: distance < eps && a.length === b.length,
    targetMarks: eventMarks(target.events, a, (k) => (ok(byTarget.get(k)) ? 'right' : 'wrong')),
    givenMarks: eventMarks(given.events, b, (k) => (ok(byGiven.get(k)) ? 'right' : 'wrong')),
  };
}
