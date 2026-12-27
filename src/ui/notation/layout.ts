import type { Score, ScoreBar } from '@/theory/notation';
import { parseNote } from '@/theory/pitch';

/** Mindestbreite eines Takts (px), grob nach Notenwerten, Punkten und Vorzeichen. */
export function barMinWidth(bar: ScoreBar): number {
  const weight = bar.notes.reduce(
    (sum, n) =>
      sum +
      (n.value >= 16 ? 17 : n.value >= 8 ? 21 : 27) +
      (n.dots ? 6 : 0) +
      // Versetzungszeichen brauchen Platz (bei Akkorden versetzt nebeneinander).
      Math.min(3, (n.names ?? []).filter((name) => parseNote(name).alt !== 0).length) * 9,
    0,
  );
  return Math.max(70, weight + 24);
}

export interface LineLayout {
  /** Platz für alle Takte einer Zeile (px). */
  usable: number;
  /** Platz vor dem ersten Takt der ersten Zeile (Schlüssel, Vorzeichen, Taktangabe). */
  firstExtra: number;
  /** Platz vor dem ersten Takt jeder weiteren Zeile. */
  lineStart: number;
  /** Takte je Phrase: Zeilen brechen möglichst nach einer ganzen Phrase. */
  phrase?: number;
  /** Takte vor der ersten Phrase (Auftakt); sie gehören zur ersten Phrase. */
  lead?: number;
}

/**
 * Wie weit Takte im Phrasen-Modus gestaucht werden dürfen, damit eine Phrase auf einer Zeile
 * bleibt. VexFlow setzt Noten auch etwas enger noch gut lesbar.
 */
const PHRASE_SQUEEZE = 1.15;

/**
 * Verteilt Takte auf Zeilen (Ergebnis: Takt-Indizes je Zeile). Ohne Phrase füllt jede Zeile so
 * viele Takte wie passen. Mit Phrase beginnt jede Phrase, die nicht mehr in die Zeile passt, eine
 * neue Zeile; passt sie auch dort nicht, wird sie halbiert (4 Takte → 2 + 2 statt 3 + 1).
 */
export function layoutLines(widths: readonly number[], layout: LineLayout): number[][] {
  const size = layout.phrase ?? 1;
  const squeeze = size > 1 ? PHRASE_SQUEEZE : 1;
  const lines: number[][] = [];
  let current: number[] = [];
  let filled = 0;
  const room = () =>
    (layout.usable - (lines.length === 0 ? layout.firstExtra : layout.lineStart)) * squeeze;
  const width = (group: readonly number[]) => group.reduce((sum, i) => sum + (widths[i] ?? 0), 0);
  const add = (group: readonly number[], need: number) => {
    current.push(...group);
    filled += need;
  };

  const place = (group: readonly number[]) => {
    const need = width(group);
    if (filled + need <= room()) {
      add(group, need);
      return;
    }
    if (current.length > 0) {
      lines.push(current);
      current = [];
      filled = 0;
    }
    if (need <= room() || group.length === 1) {
      add(group, need);
      return;
    }
    const half = Math.ceil(group.length / 2);
    place(group.slice(0, half));
    place(group.slice(half));
  };

  const indices = widths.map((_, i) => i);
  if (size > 1) {
    // Der Auftakt gehört zur ersten Phrase.
    const lead = Math.min(layout.lead ?? 0, indices.length);
    place(indices.slice(0, lead + size));
    for (let i = lead + size; i < indices.length; i += size) place(indices.slice(i, i + size));
  } else for (const i of indices) place([i]);
  if (current.length > 0) lines.push(current);
  return lines;
}

/** Aufteilung und Maße eines Notenbilds, alles in Einheiten vor der Verkleinerung. */
export interface ScoreFrame {
  /** Takt-Indizes je Zeile. */
  lines: number[][];
  lineHeight: number;
  /** Abstand der ersten Zeile von oben. */
  top: number;
  lineStart: number;
  firstExtra: number;
  usable: number;
  /** Höhe des fertigen Bilds in Pixeln (mit Verkleinerung). */
  height: number;
}

/**
 * Zeilen und Höhe eines Notenbilds, ohne VexFlow. Die Seite hält damit den Platz frei, bis das
 * Bild gezeichnet ist (D-162): Sonst rutscht alles darunter nach dem ersten Bild nach unten,
 * beim Melodiediktat die Klaviatur unter die „Prüfen“-Leiste.
 */
export function scoreFrame(score: Score, physicalWidth: number, scale = 1): ScoreFrame {
  const width = physicalWidth / scale;
  const rhythm = score.clef === 'rhythm';
  const lineHeight = rhythm ? 84 : 120;
  const signature = score.signature ?? 0;
  const signatureWidth = signature === 0 ? 0 : Math.abs(signature) * 10 + 8;
  const lineStart = (rhythm ? 0 : 40) + signatureWidth;
  const firstExtra = lineStart + (score.time ? 34 : 0) + 12;
  const usable = Math.max(120, width - 2);
  // Takte auf Zeilen verteilen (möglichst ganze Phrasen je Zeile).
  const lines = layoutLines(score.bars.map(barMinWidth), {
    usable,
    firstExtra,
    lineStart,
    ...(score.phrase ? { phrase: score.phrase } : {}),
    ...(score.lead ? { lead: score.lead } : {}),
  });
  const top = rhythm ? 0 : 10;
  const height = (top + lines.length * lineHeight + (rhythm ? 0 : 10)) * scale;
  return { lines, lineHeight, top, lineStart, firstExtra, usable, height };
}
