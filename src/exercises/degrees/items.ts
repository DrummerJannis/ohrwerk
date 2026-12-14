import type { ItemKey } from '../types';

/** Die zwölf Stufen relativ zum Grundton, chromatisch geordnet (Stufenzahlen wie in Dur). */
export const DEGREE_IDS = [
  '1',
  'b2',
  '2',
  'b3',
  '3',
  '4',
  '#4',
  '5',
  'b6',
  '6',
  'b7',
  '7',
] as const;
export type DegreeId = (typeof DEGREE_IDS)[number];

/** Intervall vom Grundton aufwärts; bestimmt die Schreibweise (♯4 statt ♭5, ♭6 statt ♯5). */
export const DEGREE_INTERVALS: Record<DegreeId, string> = {
  '1': '1P',
  b2: '2m',
  '2': '2M',
  b3: '3m',
  '3': '3M',
  '4': '4P',
  '#4': '4A',
  '5': '5P',
  b6: '6m',
  '6': '6M',
  b7: '7m',
  '7': '7M',
};

/**
 * Tonart, in der gehört wird. Dur und Moll mit Kadenz oder Drone,
 * dorisch und mixolydisch nur über einem Drone (dafür gibt es keine Kadenz).
 */
export const DEGREE_CONTEXTS = ['major', 'minor', 'dorian', 'mixolydian'] as const;
export type DegreeContext = (typeof DEGREE_CONTEXTS)[number];

/** Leitereigene Stufen je Tonart (Moll: natürlich). */
export const DIATONIC: Record<DegreeContext, readonly DegreeId[]> = {
  major: ['1', '2', '3', '4', '5', '6', '7'],
  minor: ['1', '2', 'b3', '4', '5', 'b6', 'b7'],
  dorian: ['1', '2', 'b3', '4', '5', '6', 'b7'],
  mixolydian: ['1', '2', '3', '4', '5', '6', 'b7'],
};

export function isDegreeId(value: unknown): value is DegreeId {
  return typeof value === 'string' && (DEGREE_IDS as readonly string[]).includes(value);
}

export function isDegreeContext(value: unknown): value is DegreeContext {
  return typeof value === 'string' && (DEGREE_CONTEXTS as readonly string[]).includes(value);
}

export function degreeSemitones(id: DegreeId): number {
  return DEGREE_IDS.indexOf(id);
}

/** Dur- oder Moll-Tonart für Kadenz, Vorzeichen und la-basierte Solmisation. */
export function keyModeOf(context: DegreeContext): 'major' | 'minor' {
  return context === 'minor' || context === 'dorian' ? 'minor' : 'major';
}

/** Stufen chromatisch sortieren, doppelte entfernen. */
export function sortDegrees(ids: Iterable<DegreeId>): DegreeId[] {
  const set = new Set(ids);
  return DEGREE_IDS.filter((id) => set.has(id));
}

/** Liste aus Parametern lesen (ungültige Werte fallen weg). */
export function parseDegreeList(raw: readonly string[] | undefined): DegreeId[] {
  return raw ? sortDegrees(raw.filter(isDegreeId)) : [];
}

// ── Karten ───────────────────────────────────────────────────────────────────

/** Einzelne Stufe in einer Tonart, z. B. `degree:major:5`. */
export function degreeItem(context: DegreeContext, id: DegreeId): ItemKey {
  return `degree:${context}:${id}`;
}

export function degreeItems(context: DegreeContext, ids: readonly DegreeId[]): ItemKey[] {
  return ids.map((id) => degreeItem(context, id));
}

export function parseDegreeItem(item: ItemKey): { context: DegreeContext; id: DegreeId } | null {
  const [kind, context, id, rest] = item.split(':');
  if (kind !== 'degree' || rest !== undefined) return null;
  if (!isDegreeContext(context) || !isDegreeId(id)) return null;
  return { context, id };
}

/** Kreisabstand zweier Stufen in Halbtönen (0–6). */
export function degreeDistance(a: DegreeId, b: DegreeId): number {
  const d = Math.abs(degreeSemitones(a) - degreeSemitones(b)) % 12;
  return Math.min(d, 12 - d);
}

/** Nachbarstufen klingen am ähnlichsten; andere Tonart ist kaum vergleichbar. */
export function degreeSimilarity(a: ItemKey, b: ItemKey): number {
  if (a === b) return 1;
  const x = parseDegreeItem(a);
  const y = parseDegreeItem(b);
  if (!x || !y) return 0;
  const base = 1 - degreeDistance(x.id, y.id) / 7;
  return x.context === y.context ? base : base * 0.3;
}

// ── Anzeige ──────────────────────────────────────────────────────────────────

/** Stufenzahl mit Vorzeichen, z. B. „♭3“, „♯4“. */
export function degreeNumber(id: DegreeId): string {
  return id.replace('b', '♭').replace('#', '♯');
}

/** Relative Solmisation, do-basiert (Grundton = do; Moll: do re me fa sol le te). */
const DO_SYLLABLES: Record<DegreeId, string> = {
  '1': 'do',
  b2: 'ra',
  '2': 're',
  b3: 'me',
  '3': 'mi',
  '4': 'fa',
  '#4': 'fi',
  '5': 'sol',
  b6: 'le',
  '6': 'la',
  b7: 'te',
  '7': 'ti',
};

/** La-basiertes Moll: Grundton = la, kleine Terz = do, erhöhte 7 = si. */
const LA_SYLLABLES: Record<DegreeId, string> = {
  '1': 'la',
  b2: 'te',
  '2': 'ti',
  b3: 'do',
  '3': 'di',
  '4': 're',
  '#4': 'ri',
  '5': 'mi',
  b6: 'fa',
  '6': 'fi',
  b7: 'sol',
  '7': 'si',
};

/** Silbe einer Stufe; Moll und Dorisch auf Wunsch la-basiert. */
export function degreeSyllable(
  id: DegreeId,
  context: DegreeContext,
  minor: 'do' | 'la' = 'do',
): string {
  return minor === 'la' && keyModeOf(context) === 'minor' ? LA_SYLLABLES[id] : DO_SYLLABLES[id];
}
