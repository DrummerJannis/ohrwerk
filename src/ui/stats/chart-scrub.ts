/**
 * Diagramme mit dem Finger ablesen wie in Health und Bildschirmzeit (D-188). Antippen wählt eine
 * Säule und zeigt ihren Wert, noch einmal Antippen hebt die Wahl wieder auf. Wer den Finger
 * liegen lässt, sieht den Wert schon vor dem Loslassen, und seitlich am Diagramm entlang wandert
 * die Wahl von Säule zu Säule. Senkrecht gewischt scrollt die Seite wie immer, dann wählt nichts.
 * Nach dem Loslassen bleibt die Wahl stehen, bis man woanders hin tippt.
 */

/** Ab so viel Bewegung ist ein Fingerdruck kein Antippen mehr, sondern Wischen. */
export const SCRUB_SLOP_PX = 8;

/** So lange liegen gelassen, zeigt die Säule unter dem Finger ihren Wert schon vor dem Loslassen. */
export const SCRUB_HOLD_MS = 280;

/** Die Säule unter `x`; links und rechts neben dem Diagramm die nächste am Rand. */
export function columnAt(x: number, left: number, width: number, count: number): number {
  if (count <= 0 || width <= 0) return 0;
  const column = Math.floor(((x - left) / width) * count);
  return Math.min(count - 1, Math.max(0, column));
}

/**
 * Linke Kante der Wertanzeige: mittig über ihrer Säule, an den Rändern so weit eingerückt, dass
 * sie ganz im Diagramm bleibt. Ist sie breiter als das Diagramm, beginnt sie an seinem Rand.
 */
export function calloutLeft(column: number, count: number, width: number, callout: number): number {
  const centre = ((column + 0.5) / count) * width;
  return Math.max(0, Math.min(centre - callout / 2, width - callout));
}

export interface ScrubTarget {
  /** Die Säule unter `x` (siehe `columnAt`). */
  columnAt: (x: number) => number;
  /** Die gerade gewählte Säule. */
  selected: () => number | null;
  /** Wählt eine Säule, `null` hebt die Wahl auf. */
  select: (column: number | null) => void;
}

/**
 * Ein Finger auf dem Diagramm, vom Aufsetzen bis zum Loslassen. Nur der erste Finger zählt; die
 * Maus geht ihren eigenen Weg (Darüberfahren).
 */
export class Scrub {
  private pointer: number | null = null;
  private startX = 0;
  private startY = 0;
  private lastX = 0;
  private column = 0;
  private before: number | null = null;
  private engaged = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private readonly target: ScrubTarget;

  constructor(target: ScrubTarget) {
    this.target = target;
  }

  /** Der Finger wählt gerade Säulen: Die Seite darf dabei nicht mitscrollen. */
  get scrubbing(): boolean {
    return this.pointer !== null && this.engaged;
  }

  down(pointer: number, x: number, y: number): void {
    this.end();
    this.pointer = pointer;
    this.startX = x;
    this.startY = y;
    this.lastX = x;
    this.column = this.target.columnAt(x);
    this.before = this.target.selected();
    this.timer = setTimeout(() => {
      this.timer = undefined;
      this.engage(this.lastX);
    }, SCRUB_HOLD_MS);
  }

  move(pointer: number, x: number, y: number): void {
    if (pointer !== this.pointer) return;
    this.lastX = x;
    if (this.engaged) {
      this.target.select(this.target.columnAt(x));
      return;
    }
    const dx = Math.abs(x - this.startX);
    const dy = Math.abs(y - this.startY);
    if (dx > SCRUB_SLOP_PX && dx > dy) this.engage(x);
    // Senkrecht: Die Seite scrollt, und der Finger wählt nichts.
    else if (dy > SCRUB_SLOP_PX) this.end();
  }

  up(pointer: number): void {
    if (pointer !== this.pointer) return;
    // Angetippt: wählen, die schon gewählte Säule wieder abwählen.
    if (!this.engaged) this.target.select(this.column === this.before ? null : this.column);
    this.end();
  }

  /** Der Browser hat den Finger übernommen (Scrollen) oder ihn verloren. */
  cancel(pointer: number): void {
    if (pointer === this.pointer) this.end();
  }

  end(): void {
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
    this.pointer = null;
    this.engaged = false;
  }

  private engage(x: number): void {
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
    this.engaged = true;
    this.target.select(this.target.columnAt(x));
  }
}
