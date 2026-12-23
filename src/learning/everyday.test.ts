import { describe, expect, it } from 'vitest';
import { EVERYDAY_TASKS } from '@/content/everyday-tasks';
import { COURSES } from '@/content/courses';
import { dayNumber, everydayTask, isEvening, toneOfDay, toneOfDayMidi } from './everyday';
import { previousDay } from './streak';

describe('Ton des Tages', () => {
  it('wechselt jeden Tag und hat in zwölf Tagen jeden Ton einmal', () => {
    let day = '2026-12-31';
    const seen = new Set<number>();
    for (let i = 0; i < 12; i++) {
      const prev = previousDay(day);
      expect(toneOfDay(day)).not.toBe(toneOfDay(prev));
      seen.add(toneOfDay(day));
      day = prev;
    }
    expect(seen.size).toBe(12);
  });

  it('liegt in der mittleren Lage und hängt nur am Tag', () => {
    expect(toneOfDayMidi('2026-03-01')).toBeGreaterThanOrEqual(60);
    expect(toneOfDayMidi('2026-03-01')).toBeLessThanOrEqual(71);
    expect(toneOfDay('2026-03-01')).toBe(toneOfDay('2026-03-01'));
    expect(dayNumber('1970-01-02')).toBe(1);
  });
});

describe('Alltags-Ohr', () => {
  it('hat eindeutige Aufgaben, nur zu echten Kursen', () => {
    const ids = EVERYDAY_TASKS.map((task) => task.id);
    expect(new Set(ids).size).toBe(ids.length);
    const courses = new Set(COURSES.map((c) => c.id));
    for (const task of EVERYDAY_TASKS) {
      if (task.course !== null) expect(courses.has(task.course), task.id).toBe(true);
    }
    expect(EVERYDAY_TASKS.length).toBeGreaterThanOrEqual(40);
  });

  it('nimmt ohne begonnene Kurse nur allgemeine Aufgaben', () => {
    for (let skip = 0; skip < 20; skip++) {
      expect(everydayTask('2026-05-05', new Set(), skip)?.course).toBeNull();
    }
  });

  it('bringt Aufgaben der begonnenen Kurse und blättert ohne Doppelte', () => {
    const started = new Set(['intervals']);
    const seen = new Set<string>();
    const pool = EVERYDAY_TASKS.filter((t) => t.course === null || t.course === 'intervals');
    for (let skip = 0; skip < pool.length; skip++) {
      const task = everydayTask('2026-05-05', started, skip);
      expect(task).not.toBeNull();
      seen.add(task?.id ?? '');
    }
    expect(seen.size).toBe(pool.length);
    expect([...seen].some((id) => pool.find((t) => t.id === id)?.course === 'intervals')).toBe(
      true,
    );
  });

  it('beginnt nie mit der Aufgabe von gestern', () => {
    const started = new Set(['intervals', 'chords']);
    let day = '2026-01-01';
    for (let i = 0; i < 60; i++) {
      const prev = previousDay(day);
      expect(everydayTask(day, started)?.id).not.toBe(everydayTask(prev, started)?.id);
      day = prev;
    }
  });

  it('Abendrunde ab 18 Uhr', () => {
    expect(isEvening(new Date(2026, 0, 1, 17, 59))).toBe(false);
    expect(isEvening(new Date(2026, 0, 1, 18, 0))).toBe(true);
  });
});
