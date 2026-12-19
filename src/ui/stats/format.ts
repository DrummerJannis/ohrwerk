import { dayKey } from '@/learning/streak';

/** Formatierung für die Statistikseite (deutsche Schreibweise). */

const weekday = new Intl.DateTimeFormat('de-DE', { weekday: 'short' });
const shortDateFormat = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'numeric' });
const longDateFormat = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
});
const dateTimeFormat = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});
const oneDecimal = new Intl.NumberFormat('de-DE', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const relative = new Intl.RelativeTimeFormat('de-DE', { numeric: 'auto' });

export function percent(value: number): string {
  return `${String(Math.round(value * 100))} %`;
}

/** Abgerundet: neben „nicht bestanden“ nie „50 %“ zeigen, wenn es 49,6 % waren. */
export function percentDown(value: number): string {
  return `${String(Math.floor(value * 100 + 1e-9))} %`;
}

/** Tag ('JJJJ-MM-TT') als Datum um 12 Uhr (sicher gegen Sommerzeit). */
export function dateOf(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1, 12);
}

/** „Mo“, „Di“ … */
export function weekdayShort(key: string): string {
  return weekday.format(dateOf(key)).replace('.', '');
}

/** „14.12.“ */
export function shortDate(value: string | number): string {
  return shortDateFormat.format(typeof value === 'string' ? dateOf(value) : new Date(value));
}

/** „14.12.2026“ */
export function longDate(value: number): string {
  return longDateFormat.format(new Date(value));
}

/** „14.12., 18:30“ */
export function dateTime(value: number): string {
  return dateTimeFormat.format(new Date(value));
}

/** Millisekunden als Sekunden mit einer Nachkommastelle: „1,8“. */
export function secondsValue(ms: number): string {
  return oneDecimal.format(ms / 1000);
}

/** Abstand in Kalendertagen: „heute“, „morgen“, „in 5 Tagen“, „vor 2 Tagen“. */
export function relativeDay(at: number, now: number): string {
  const days = Math.round(
    (dateOf(dayKey(new Date(at))).getTime() - dateOf(dayKey(new Date(now))).getTime()) / 86_400_000,
  );
  return relative.format(days, 'day');
}
