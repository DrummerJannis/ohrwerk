import { describe, expect, it } from 'vitest';
import { foldLine, icsText, nextPracticeDate, practiceCalendar, weekdayIndex } from './calendar';

// Mittwoch, 23. Dezember 2026, 20:15 Ortszeit.
const NOW = new Date(2026, 11, 23, 20, 15);

const EVENT = {
  time: '19:00',
  days: [0, 2, 4],
  minutes: 15,
  title: 'Ohrwerk: Zeit fürs Ohr',
  description: 'Heute 15 Minuten, Lektion und Tagestraining; los geht’s.',
  alarm: 'Zeit fürs Ohr',
  url: 'https://example.org/ohrwerk/',
  now: NOW,
};

describe('Übungszeit im Kalender', () => {
  it('findet den nächsten Übungstag nach jetzt', () => {
    expect(weekdayIndex(NOW)).toBe(2);
    // Heute 19:00 ist schon vorbei: nächster Termin Freitag, 25.12., 19:00.
    const next = nextPracticeDate(NOW, '19:00', [0, 2, 4]);
    expect([next.getDate(), next.getHours(), next.getMinutes()]).toEqual([25, 19, 0]);
    // Heute 21:00 liegt noch vor uns.
    expect(nextPracticeDate(NOW, '21:00', [2]).getDate()).toBe(23);
    // Nur mittwochs und heute schon vorbei: in einer Woche.
    expect(nextPracticeDate(NOW, '19:00', [2]).getDate()).toBe(30);
  });

  it('baut eine gültige Datei mit Wiederholung und Erinnerung', () => {
    const ics = practiceCalendar(EVENT);
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics).not.toMatch(/[^\r]\n/);
    expect(ics).toContain('DTSTART:20261225T190000\r\n');
    expect(ics).toContain('DURATION:PT15M\r\n');
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR\r\n');
    expect(ics).toContain('BEGIN:VALARM\r\nACTION:DISPLAY\r\n');
    expect(ics).toContain('TRIGGER:PT0S');
    expect(ics).toMatch(/DTSTAMP:\d{8}T\d{6}Z/);
    expect(ics).toContain('Lektion und Tagestraining\\; los geht’s.');
    for (const line of ics.split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
  });

  it('maskiert Sonderzeichen und faltet lange Zeilen ohne UTF-8 zu zerteilen', () => {
    expect(icsText('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne');
    const long = `DESCRIPTION:${'ü'.repeat(60)}`;
    const folded = foldLine(long);
    const lines = folded.split('\r\n');
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.slice(1).every((l) => l.startsWith(' '))).toBe(true);
    expect(lines.map((l, i) => (i === 0 ? l : l.slice(1))).join('')).toBe(long);
    for (const line of lines) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });
});
