import type { AttemptRecord, SessionRecord } from './db';

/**
 * CSV-Export aller Versuche für Tabellenprogramme (D-117): Semikolon als Trenner und
 * Dezimalkomma wie im deutschen Excel, UTF-8 mit BOM (Umlaute), eine Zeile je Versuch.
 */

export interface CsvLabels {
  exercise: (id: string) => string;
  item: (item: string) => string;
  course: (id: string) => string;
}

const HEADER = [
  'Zeitpunkt',
  'Tag',
  'Übung',
  'Übungs-ID',
  'Karte',
  'Karten-ID',
  'Richtig',
  'Punkte',
  'Reaktionszeit (ms)',
  'Wiederholung in der Sitzung',
  'Nochmal gehört',
  'Langsamer',
  'Arpeggio',
  'Referenzton',
  'Verwechselt mit',
  'Sitzung',
  'Sitzungsart',
  'Kurs',
  'Umentschieden vor Prüfen',
  'Sicherheit',
];

/** Sicherheit vor „Prüfen“ (D-137) als Wort; leer bei Antworten per Antippen. */
const CERTAINTY_WORDS = { sure: 'sicher', hesitant: 'kurz umentschieden', unsure: 'unsicher' };

/** Ein Feld: in Anführungszeichen, wenn nötig; Formeln werden entschärft. */
export function csvField(value: string | number | null): string {
  if (value === null) return '';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value).replace('.', ',') : '';
  }
  // Zellen, die mit =, +, - oder @ beginnen, würde Excel als Formel ausführen.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[;"\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

function localTime(at: number): string {
  const d = new Date(at);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(d.getFullYear())}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function attemptsCsv(
  attempts: readonly AttemptRecord[],
  sessions: readonly SessionRecord[],
  labels: CsvLabels,
): string {
  const byId = new Map(sessions.map((s) => [s.id, s] as const));
  const rows = [...attempts]
    .sort((a, b) => a.at - b.at)
    .map((a) => {
      const session = byId.get(a.sessionId);
      const given =
        a.confusion && a.confusion.given !== a.confusion.expected ? a.confusion.given : null;
      return [
        localTime(a.at),
        a.day,
        labels.exercise(a.exercise),
        a.exercise,
        labels.item(a.item),
        a.item,
        a.correct ? 'ja' : 'nein',
        Math.round(a.score * 1000) / 1000,
        a.rtMs === null ? null : Math.round(a.rtMs),
        a.retry ? 'ja' : 'nein',
        a.helps.replays,
        a.helps.slower,
        a.helps.arpeggio,
        a.helps.reference,
        given === null ? null : labels.item(given),
        a.sessionId,
        session?.type ?? null,
        session?.courseId ? labels.course(session.courseId) : null,
        a.changes ?? null,
        a.certainty ? CERTAINTY_WORDS[a.certainty] : null,
      ]
        .map(csvField)
        .join(';');
    });
  return `\uFEFF${[HEADER.map(csvField).join(';'), ...rows].join('\r\n')}\r\n`;
}

export function csvFileName(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `ohrwerk-versuche-${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.csv`;
}
