/**
 * Übungszeit als Kalendertermin (D-135): eine .ics-Datei mit wöchentlicher Wiederholung und
 * Erinnerung. Kein Konto, kein Server: Der Kalender des Geräts übernimmt das Erinnern.
 * Die Zeit ist „schwebend“ (ohne Zeitzone): Sie gilt immer in der Ortszeit des Geräts.
 */

/** RFC 5545: Montag = 0 … Sonntag = 6 (wie `practiceDays` in den Einstellungen). */
const BYDAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'] as const;

export interface PracticeEvent {
  /** 'HH:MM' */
  time: string;
  /** Wochentage, 0 = Montag. */
  days: readonly number[];
  minutes: number;
  title: string;
  description: string;
  alarm: string;
  url: string;
  now: Date;
}

/** Wochentag mit Montag = 0. */
export function weekdayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

/** Nächster Übungstermin nach `now` (Ortszeit). */
export function nextPracticeDate(now: Date, time: string, days: readonly number[]): Date {
  const [h = 0, m = 0] = time.split(':').map(Number);
  const allowed = days.length > 0 ? days : [0, 1, 2, 3, 4, 5, 6];
  for (let add = 0; add <= 7; add++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + add, h, m, 0, 0);
    if (date.getTime() > now.getTime() && allowed.includes(weekdayIndex(date))) return date;
  }
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7, h, m, 0, 0);
}

const pad = (n: number) => String(n).padStart(2, '0');

function localStamp(date: Date): string {
  return `${String(date.getFullYear())}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}00`;
}

function utcStamp(date: Date): string {
  return `${String(date.getUTCFullYear())}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

/** Text nach RFC 5545 maskieren. */
export function icsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/** Zeilen über 75 Bytes falten (Folgezeilen beginnen mit einem Leerzeichen), ohne UTF-8 zu zerteilen. */
export function foldLine(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = '';
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    const limit = parts.length === 0 ? 75 : 74;
    if (bytes + size > limit) {
      parts.push(current);
      current = '';
      bytes = 0;
    }
    current += char;
    bytes += size;
  }
  parts.push(current);
  return parts.join('\r\n ');
}

/** Die .ics-Datei für die Übungszeit. */
export function practiceCalendar(event: PracticeEvent): string {
  const start = nextPracticeDate(event.now, event.time, event.days);
  const days = (event.days.length > 0 ? event.days : [0, 1, 2, 3, 4, 5, 6])
    .filter((d) => d >= 0 && d <= 6)
    .map((d) => BYDAY[d]);
  const stamp = utcStamp(event.now);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Ohrwerk//Uebungszeit//DE',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:ohrwerk-uebungszeit-${stamp}@ohrwerk`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${localStamp(start)}`,
    `DURATION:PT${String(Math.max(1, Math.round(event.minutes)))}M`,
    `RRULE:FREQ=WEEKLY;BYDAY=${days.join(',')}`,
    `SUMMARY:${icsText(event.title)}`,
    `DESCRIPTION:${icsText(event.description)}`,
    `URL:${event.url}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsText(event.alarm)}`,
    'TRIGGER:PT0S',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}
