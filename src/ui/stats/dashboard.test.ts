import { describe, expect, it } from 'vitest';
import type {
  AttemptRecord,
  CardRecord,
  DailyRecord,
  LessonResultRecord,
  SessionRecord,
} from '@/data/db';
import { NO_HELPS } from '@/exercises/runner/session';
import { newCard } from '@/learning/srs/srs';
import type { TimingStats } from '@/theory/timing';
import {
  addDays,
  cardRows,
  confusionExercises,
  confusionGrid,
  courseNumbers,
  itemStats,
  practicedExercises,
  RECENT_WINDOW,
  sortCardRows,
  strengthsAndWeaknesses,
  timingHistory,
  weekReview,
  weeklyHistory,
  weeklyReactionTime,
  weekStart,
} from './dashboard';

const at = (key: string, hour = 12) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1, hour).getTime();
};

function day(d: string, seconds: number, questions = 0, correct = 0, lessons = 0): DailyRecord {
  return { day: d, seconds, questions, correct, lessons };
}

function attempt(over: Partial<AttemptRecord> = {}): AttemptRecord {
  const d = over.day ?? '2026-12-14';
  return {
    at: at(d),
    day: d,
    sessionId: 1,
    exercise: 'interval.identify',
    item: 'interval.identify:M3:up',
    question: null,
    answer: null,
    correct: true,
    score: 1,
    rtMs: 1000,
    helps: NO_HELPS,
    confusion: null,
    retry: false,
    ...over,
  };
}

function result(over: Partial<LessonResultRecord>): LessonResultRecord {
  const d = over.day ?? '2026-12-14';
  return {
    at: at(d),
    day: d,
    sessionId: 1,
    courseId: 'intervalle',
    unitId: 'intervalle.start',
    lessonId: '1',
    title: 'Lektion 1',
    accuracy: 1,
    score: 1,
    medianRtMs: null,
    passed: true,
    ...over,
  };
}

function session(over: Partial<SessionRecord>): SessionRecord {
  return {
    type: 'lesson',
    courseId: 'intervalle',
    unitId: null,
    lessonId: null,
    startedAt: at('2026-12-14'),
    endedAt: at('2026-12-14') + 60_000,
    durationMs: 60_000,
    questions: 10,
    correct: 8,
    accuracy: 0.8,
    passed: true,
    ...over,
  };
}

describe('Dashboard: Kalender', () => {
  it('findet den Montag der Woche, auch über Monats- und Jahresgrenzen', () => {
    expect(weekStart('2026-12-14')).toBe('2026-12-14'); // Montag
    expect(weekStart('2026-12-20')).toBe('2026-12-14'); // Sonntag
    expect(weekStart('2027-01-01')).toBe('2026-12-28'); // Freitag
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30'); // Zeitumstellung
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('fasst Tage zu Wochen zusammen, leere Wochen mit 0', () => {
    const weeks = weeklyHistory(
      [
        day('2026-12-14', 600, 10, 9, 1),
        day('2026-12-16', 300, 10, 5, 1),
        day('2026-12-02', 1200, 0, 0, 0),
        day('2025-01-01', 6000, 10, 10, 3),
      ],
      '2026-12-18',
      3,
    );
    expect(weeks.map((w) => w.week)).toEqual(['2026-11-30', '2026-12-07', '2026-12-14']);
    expect(weeks.map((w) => w.minutes)).toEqual([20, 0, 15]);
    expect(weeks[2]?.accuracy).toBeCloseTo(0.7);
    expect(weeks[0]?.accuracy).toBeNull();
    expect(weeks.map((w) => w.lessons)).toEqual([0, 0, 2]);
  });
});

describe('Dashboard: Wochenrückblick', () => {
  it('vergleicht die letzten 7 Tage mit den 7 Tagen davor', () => {
    const card = (d: string): Pick<CardRecord, 'introducedAt'> => ({ introducedAt: at(d) });
    const review = weekReview(
      {
        days: [
          day('2026-12-18', 600, 20, 15, 2),
          day('2026-12-12', 300, 10, 10, 1),
          day('2026-12-11', 0, 0, 0, 0),
          day('2026-12-05', 900, 5, 5, 1),
        ],
        results: [
          result({ day: '2026-12-17', lessonId: 'meilenstein' }),
          result({ day: '2026-12-16', lessonId: 'meilenstein', passed: false }),
          result({ day: '2026-12-10', lessonId: 'meilenstein' }),
          result({ day: '2026-12-17', lessonId: '2' }),
        ],
        cards: [card('2026-12-18'), card('2026-12-12'), card('2026-12-11')],
        exams: [{ day: '2026-12-15' }],
        progress: [{ completedAt: at('2026-12-13') }, { completedAt: null }],
      },
      '2026-12-18',
    );
    expect(review.current).toMatchObject({
      from: '2026-12-12',
      until: '2026-12-18',
      minutes: 15,
      activeDays: 2,
      questions: 30,
      lessons: 3,
      milestones: 1,
      units: 1,
      newCards: 2,
      exams: 1,
    });
    expect(review.current.accuracy).toBeCloseTo(25 / 30);
    expect(review.previous).toMatchObject({
      from: '2026-12-05',
      until: '2026-12-11',
      minutes: 15,
      activeDays: 1,
      milestones: 1,
      units: 0,
      newCards: 1,
      exams: 0,
    });
  });
});

describe('Dashboard: Kurse', () => {
  it('rechnet Trefferquote, Tempo und bestandene Lektionen je Kurs', () => {
    const numbers = courseNumbers(
      [
        session({ questions: 10, correct: 8 }),
        session({ questions: 10, correct: 10 }),
        session({ courseId: null, questions: 50, correct: 0 }),
        session({ courseId: 'tonhoehe', questions: 0, correct: 0 }),
      ],
      [
        result({ medianRtMs: 1000 }),
        result({ medianRtMs: 2000 }),
        result({ medianRtMs: 3000, passed: false }),
        result({ courseId: 'tonhoehe', medianRtMs: null }),
      ],
    );
    expect(numbers.get('intervalle')).toMatchObject({
      questions: 20,
      correct: 18,
      accuracy: 0.9,
      medianRtMs: 2000,
      passed: 2,
    });
    expect(numbers.get('tonhoehe')).toMatchObject({ questions: 0, accuracy: null, passed: 1 });
    expect(numbers.has('null')).toBe(false);
  });
});

describe('Dashboard: Karten', () => {
  const item = (name: string) => `interval.identify:${name}:up`;

  it('zählt je Karte ohne Wiederholungen, mit aktuellem Fenster und Tempo', () => {
    const old = Array.from({ length: RECENT_WINDOW }, (_, i) =>
      attempt({ item: item('P5'), correct: false, at: i, day: '2026-11-01' }),
    );
    const recent = Array.from({ length: RECENT_WINDOW }, (_, i) =>
      attempt({ item: item('P5'), correct: true, at: 1000 + i, rtMs: 500 + i }),
    );
    const stats = itemStats([
      ...recent,
      ...old,
      attempt({ item: item('P5'), correct: false, retry: true, at: 5000 }),
    ]);
    const p5 = stats.get(item('P5'));
    expect(p5).toMatchObject({
      asked: 2 * RECENT_WINDOW,
      correct: RECENT_WINDOW,
      recentAsked: RECENT_WINDOW,
      recentCorrect: RECENT_WINDOW,
      lastAt: 1000 + RECENT_WINDOW - 1,
    });
    expect(p5?.medianRtMs).toBeCloseTo(509.5);
  });

  it('trennt Stärken und Schwächen und braucht genug Versuche', () => {
    const many = (name: string, right: number, total: number) =>
      Array.from({ length: total }, (_, i) =>
        attempt({ item: item(name), correct: i < right, at: i }),
      );
    const stats = itemStats([
      ...many('M2', 10, 10),
      ...many('m3', 9, 10),
      ...many('P4', 4, 10),
      ...many('TT', 1, 6),
      ...many('M7', 0, 3),
    ]);
    const { strengths, weaknesses } = strengthsAndWeaknesses(stats.values());
    expect(strengths.map((s) => s.item)).toEqual([item('M2'), item('m3')]);
    expect(weaknesses.map((s) => s.item)).toEqual([item('TT'), item('P4')]);
  });

  it('baut Kartenzeilen und sortiert nach Fälligkeit, Schwäche und letzter Übung', () => {
    const now = at('2026-12-18');
    const base = (name: string) =>
      newCard(
        { item: item(name), exercise: 'interval.identify', courseId: 'intervalle', params: null },
        now,
      );
    const cards: CardRecord[] = [
      { ...base('a'), due: now + 1000, lastReview: now - 10 },
      { ...base('b'), due: now - 1000, lastReview: now - 5 },
      { ...base('c'), due: now - 5000, paused: true, lastReview: null },
    ];
    const stats = itemStats([
      attempt({ item: item('a'), correct: false }),
      attempt({ item: item('b'), correct: true }),
    ]);
    const rows = cardRows(cards, stats, now);
    expect(rows.map((r) => [r.isDue, r.rate])).toEqual([
      [false, 0],
      [true, 1],
      [false, null],
    ]);
    const names = (by: Parameters<typeof sortCardRows>[1]) =>
      sortCardRows(rows, by).map((r) => r.item.split(':')[1]);
    expect(names('due')).toEqual(['b', 'a', 'c']);
    expect(names('weak')).toEqual(['a', 'b', 'c']);
    expect(names('recent')).toEqual(['b', 'a', 'c']);
  });
});

describe('Dashboard: Verwechslungen', () => {
  const confused = (expected: string, given: string, exercise = 'interval.identify') =>
    attempt({ exercise, correct: false, confusion: { expected, given } });

  it('zeigt die am häufigsten beteiligten Karten als Raster', () => {
    const attempts = [
      confused('m3', 'M3'),
      confused('m3', 'M3'),
      confused('M3', 'm3'),
      confused('P4', 'P5'),
      confused('m10', 'M3'),
      confused('x', 'x'),
      confused('C', 'G', 'pitch.name'),
      attempt(),
    ];
    expect(confusionExercises(attempts)).toEqual([
      { exercise: 'interval.identify', count: 5 },
      { exercise: 'pitch.name', count: 1 },
    ]);
    const grid = confusionGrid(attempts, 'interval.identify', 3);
    expect(grid.items).toEqual(['m3', 'M3', 'm10']);
    expect(grid.cells).toEqual([
      [0, 2, 0],
      [1, 0, 0],
      [0, 1, 0],
    ]);
    expect(grid).toMatchObject({ max: 2, total: 5, shown: 4 });
    expect(confusionGrid(attempts, 'chord.quality')).toMatchObject({ items: [], max: 0 });
  });
});

describe('Dashboard: Tempo und Timing', () => {
  it('nimmt den Median richtiger Antworten je Woche', () => {
    const weeks = weeklyReactionTime(
      [
        attempt({ day: '2026-12-14', rtMs: 1000 }),
        attempt({ day: '2026-12-15', rtMs: 3000 }),
        attempt({ day: '2026-12-16', rtMs: 9000, correct: false }),
        attempt({ day: '2026-12-16', rtMs: 9000, retry: true }),
        attempt({ day: '2026-12-08', rtMs: 1500 }),
        attempt({ day: '2026-12-08', rtMs: null }),
      ],
      '2026-12-18',
      3,
    );
    expect(weeks.map((w) => [w.week, w.value, w.count])).toEqual([
      ['2026-11-30', null, 0],
      ['2026-12-07', 1500, 1],
      ['2026-12-14', 2000, 2],
    ]);
  });

  it('fasst die Streuung getappter Durchgänge je Woche zusammen', () => {
    const stats = (sdMs: number, meanMs: number, count = 8): TimingStats => ({
      count,
      meanMs,
      sdMs,
      medianMs: meanMs,
      maxAbsMs: sdMs * 2,
    });
    const table = new Map<string, TimingStats | null>([
      ['a', stats(30, -10)],
      ['b', stats(20, 10)],
      ['c', stats(99, 99, 1)],
      ['d', null],
    ]);
    const weeks = timingHistory(
      ['a', 'b', 'c', 'd'].map((id) =>
        attempt({ exercise: 'rhythm.timing', item: id, day: '2026-12-15' }),
      ),
      (a) => table.get(a.item) ?? null,
      '2026-12-18',
      2,
    );
    expect(weeks).toEqual([
      { week: '2026-12-07', sdMs: null, meanMs: null, count: 0 },
      { week: '2026-12-14', sdMs: 25, meanMs: 0, count: 2 },
    ]);
  });

  it('listet geübte Übungen nach Anzahl', () => {
    expect(
      practicedExercises([
        attempt({ exercise: 'pitch.name' }),
        attempt(),
        attempt(),
        attempt({ retry: true, exercise: 'pitch.name' }),
      ]),
    ).toEqual([
      { exercise: 'interval.identify', count: 2 },
      { exercise: 'pitch.name', count: 1 },
    ]);
  });
});
