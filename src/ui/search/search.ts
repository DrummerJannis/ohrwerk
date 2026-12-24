import type { LucideIcon } from 'lucide-react';

export type SearchKind = 'page' | 'course' | 'unit' | 'setting';

/** Ein Eintrag im Suchindex: eine Seite, ein Kurs, eine Einheit oder ein Einstellungsbereich. */
export interface SearchEntry {
  kind: SearchKind;
  title: string;
  /** Wo das liegt, z. B. „Akkorde · Einheit 4“. */
  context?: string;
  /** Beschreibung, wird mit durchsucht und unter dem Titel gezeigt. */
  text?: string;
  /** Weitere Suchwörter, die nicht angezeigt werden. */
  keywords?: string;
  to: string;
  icon?: LucideIcon;
}

export interface SearchHit {
  entry: SearchEntry;
  score: number;
}

/** Klein, ohne Akzente und weiche Trennstriche, „ß“ als „ss“: „Übung“ findet „ubung“ und „Übung“. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replaceAll('\u00ad', '')
    .replaceAll('ß', 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** Die Suchwörter einer Eingabe. */
export function searchTokens(query: string): string[] {
  return normalize(query)
    .split(/[\s,;·/–-]+/)
    .filter((token) => token.length > 0);
}

/** Mindestlänge, ab der gesucht wird (ein Buchstabe findet fast alles). */
export const MIN_QUERY = 2;

interface Prepared {
  entry: SearchEntry;
  index: number;
  title: string;
  words: string[];
  extra: string;
  text: string;
}

const KIND_BONUS: Record<SearchKind, number> = { page: 0.3, course: 0.2, setting: 0.1, unit: 0 };

/** Bereitet die Einträge einmal vor (Normalisierung), damit jede Eingabe schnell sucht. */
export function prepareIndex(entries: readonly SearchEntry[]): Prepared[] {
  return entries.map((entry, index) => {
    const title = normalize(entry.title);
    return {
      entry,
      index,
      title,
      words: title.split(/[^a-z0-9]+/).filter(Boolean),
      extra: normalize(`${entry.context ?? ''} ${entry.keywords ?? ''}`),
      text: normalize(entry.text ?? ''),
    };
  });
}

/** Wer genau den Titel eintippt, meint diesen Eintrag: „Akkorde“ ist der Kurs, nicht „Klangbibliothek: Akkorde“. */
const EXACT_TITLE_BONUS = 1;

function titleWords(text: string): string {
  return text
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .join(' ');
}

function tokenScore(item: Prepared, token: string): number {
  if (item.words.some((word) => word.startsWith(token))) return 6;
  if (item.title.includes(token)) return 4;
  if (item.extra.includes(token)) return 2;
  if (item.text.includes(token)) return 1;
  return 0;
}

/**
 * Alle Einträge, in denen jedes Suchwort vorkommt, die besten zuerst: Treffer im Titel zählen
 * mehr als in Stichwörtern, diese mehr als in der Beschreibung; ein genau getroffener Titel
 * steht vor allen anderen.
 */
export function search(index: readonly Prepared[], query: string): SearchHit[] {
  const tokens = searchTokens(query);
  if (tokens.join('').length < MIN_QUERY) return [];
  const exact = titleWords(normalize(query));
  const hits: (SearchHit & { order: number })[] = [];
  for (const item of index) {
    let score = 0;
    let all = true;
    for (const token of tokens) {
      const s = tokenScore(item, token);
      if (s === 0) {
        all = false;
        break;
      }
      score += s;
    }
    if (all)
      hits.push({
        entry: item.entry,
        score:
          score +
          KIND_BONUS[item.entry.kind] +
          (item.words.join(' ') === exact ? EXACT_TITLE_BONUS : 0),
        order: item.index,
      });
  }
  hits.sort((a, b) => b.score - a.score || a.order - b.order);
  return hits.map(({ entry, score }) => ({ entry, score }));
}
