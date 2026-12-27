import type { Score, ScoreBar } from '@/theory/notation';
import { parseNote } from '@/theory/pitch';
import { signatureAlterations } from '@/theory/spelling';

/**
 * Mindestbreite eines Takts (px), grob nach Notenwerten, Punkten und Versetzungszeichen. Was die
 * Vorzeichnung schon sagt (das Fis in D-Dur), steht nicht an der Note und braucht keinen Platz;
 * ein Auflösungszeichen dagegen schon.
 */
export function barMinWidth(bar: ScoreBar, signature = 0): number {
  const key = signatureAlterations(signature);
  const marked = (name: string) => {
    const note = parseNote(name);
    return note.alt !== key[note.letter];
  };
  const weight = bar.notes.reduce(
    (sum, n) =>
      sum +
      (n.value >= 16 ? 17 : n.value >= 8 ? 21 : 27) +
      (n.dots ? 6 : 0) +
      // Versetzungszeichen brauchen Platz (bei Akkorden versetzt nebeneinander).
      Math.min(3, (n.names ?? []).filter(marked).length) * 9,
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

/** Höchstens so viele Takte trägt eine Zeile im gleichmäßigen Notenbild, wie in einem Leadsheet. */
const EVEN_MAX = 4;

/**
 * Gleichmäßige Zeilen für ein ganzes Lied (D-169): Jede Zeile trägt gleich viele Takte, 4 oder 2,
 * so viele wie in jeder Zeile Platz haben, sonst 1; ein Auftakt steht zusätzlich vorn in der ersten
 * Zeile, die letzte Zeile darf kürzer sein. So beginnt jede Zeile mit einer Phrase, und die Noten
 * stehen überall ähnlich dicht. Passt bei zwei Takten nur die erste Zeile nicht (Schlüssel,
 * Vorzeichen, Taktangabe und Auftakt), wird nur sie geteilt: lieber eine kurze Zeile als lauter
 * einzelne Takte.
 */
export function evenLines(widths: readonly number[], layout: LineLayout): number[][] {
  const lead = Math.min(layout.lead ?? 0, widths.length);
  const indices = widths.map((_, i) => i);
  const room = (line: number) =>
    (layout.usable - (line === 0 ? layout.firstExtra : layout.lineStart)) * PHRASE_SQUEEZE;
  const fits = (bars: readonly number[], line: number) =>
    bars.reduce((sum, i) => sum + (widths[i] ?? 0), 0) <= room(line);
  const chunk = (per: number) => {
    const lines = [indices.slice(0, lead + per)];
    for (let i = lead + per; i < indices.length; i += per) lines.push(indices.slice(i, i + per));
    return lines;
  };
  for (const per of [EVEN_MAX, 2]) {
    const [first = [], ...rest] = chunk(per);
    if (!rest.every((bars, i) => fits(bars, i + 1))) continue;
    if (fits(first, 0)) return [first, ...rest];
    if (per === 2) return [first.slice(0, lead + 1), first.slice(lead + 1), ...rest];
  }
  return chunk(1);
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
 * Schriftgröße der Texte über dem System (Akkordsymbole) bei normaler Textgröße, in Pixeln: etwa
 * zwei Linienabstände, wie in einem Leadsheet.
 */
export const SCORE_TEXT_SIZE = 20;

/**
 * Zusätzlicher Zeilenabstand, falls eine Note einen Text trägt (D-169). Die Texte stehen im
 * Freiraum über dem System; der Abstand hält sie von tiefen Tönen der Zeile davor fern.
 */
export function textRowHeight(score: Score, textSize = SCORE_TEXT_SIZE): number {
  return score.bars.some((bar) => bar.notes.some((n) => n.text))
    ? Math.round(textSize * 0.8) + 4
    : 0;
}

/**
 * Zeilen und Höhe eines Notenbilds, ohne VexFlow. Die Seite hält damit den Platz frei, bis das
 * Bild gezeichnet ist (D-162): Sonst rutscht alles darunter nach dem ersten Bild nach unten,
 * beim Melodiediktat die Klaviatur unter die „Prüfen“-Leiste.
 */
export function scoreFrame(
  score: Score,
  physicalWidth: number,
  scale = 1,
  textSize = SCORE_TEXT_SIZE,
): ScoreFrame {
  const width = physicalWidth / scale;
  const rhythm = score.clef === 'rhythm';
  const textRow = textRowHeight(score, textSize);
  const lineHeight = (rhythm ? 84 : 120) + textRow;
  const signature = score.signature ?? 0;
  const signatureWidth = signature === 0 ? 0 : Math.abs(signature) * 10 + 8;
  const lineStart = (rhythm ? 0 : 40) + signatureWidth;
  const firstExtra = lineStart + (score.time ? 34 : 0) + 12;
  const usable = Math.max(120, width - 2);
  // Takte auf Zeilen verteilen (möglichst ganze Phrasen je Zeile, auf Wunsch gleichmäßig).
  const layout: LineLayout = {
    usable,
    firstExtra,
    lineStart,
    ...(score.phrase ? { phrase: score.phrase } : {}),
    ...(score.lead ? { lead: score.lead } : {}),
  };
  const widths = score.bars.map((bar) => barMinWidth(bar, signature));
  const lines = score.even ? evenLines(widths, layout) : layoutLines(widths, layout);
  const top = rhythm ? 0 : 10;
  const height = (top + lines.length * lineHeight + (rhythm ? 0 : 10)) * scale;
  return { lines, lineHeight, top, lineStart, firstExtra, usable, height };
}
