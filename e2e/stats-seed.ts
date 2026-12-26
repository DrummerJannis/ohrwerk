import type { Page } from '@playwright/test';

/**
 * Legt ein paar Wochen Übungsgeschichte direkt in IndexedDB an (Tage, Versuche mit
 * Verwechslungen, Sitzungen, Lektionen, Karten, Prüfung, Hörschwelle, Kursfortschritt).
 * Danach die Seite neu laden: Direkte Schreibzugriffe sieht Dexie nicht live.
 */
export async function seedStats(page: Page): Promise<void> {
  await page.evaluate(async () => {
    // Erst warten, bis die App die Datenbank angelegt hat (sonst entstünde eine leere).
    for (let i = 0; i < 100; i++) {
      const known = await indexedDB.databases();
      if (known.some((d) => d.name === 'ohrwerk' && (d.version ?? 0) > 1)) break;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('ohrwerk');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('IndexedDB nicht erreichbar'));
    });
    const DAY = 24 * 60 * 60 * 1000;
    const now = Date.now();
    const key = (at: number) => {
      const d = new Date(at);
      return `${String(d.getFullYear())}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    const helps = { replays: 0, slower: 0, arpeggio: 0, reference: 0 };
    const stores = [
      'daily',
      'attempts',
      'sessions',
      'lessonResults',
      'cards',
      'exams',
      'measurements',
      'unitProgress',
      'songProgress',
    ];
    const tx = db.transaction(stores, 'readwrite');
    const put = (store: string, value: unknown) => tx.objectStore(store).put(value);

    // Übungstage: in den letzten 6 Wochen jeden zweiten bis dritten Tag.
    for (let i = 0; i < 42; i++) {
      if (i % 3 === 1) continue;
      const at = now - i * DAY;
      const questions = 20 + (i % 4) * 5;
      put('daily', {
        day: key(at),
        seconds: (6 + ((i * 7) % 17)) * 60,
        questions,
        correct: Math.round(questions * (0.7 + ((i * 3) % 10) / 40)),
        lessons: 1 + (i % 2),
      });
    }

    // Versuche beim Intervalle-Erkennen: Quinte und Oktave sitzen, Terzen wackeln.
    const plan: [string, number, number, string | null][] = [
      ['r5', 14, 14, null],
      ['r8', 14, 13, 'r5'],
      ['r4', 10, 8, 'r5'],
      ['k3', 12, 6, 'g3'],
      ['g3', 12, 7, 'k3'],
      ['k6', 8, 4, 'g6'],
    ];
    let session = 1;
    for (const [id, total, right, confused] of plan) {
      const item = `interval:${id}:up`;
      for (let n = 0; n < total; n++) {
        const at = now - (total - n) * 2 * DAY - 3600_000;
        const correct = n >= total - right;
        put('attempts', {
          at,
          day: key(at),
          sessionId: session,
          exercise: 'interval.identify',
          item,
          question: { item, interval: id, direction: 'up' },
          answer: correct ? item : `interval:${confused ?? 'r4'}:up`,
          correct,
          score: correct ? 1 : 0,
          rtMs: 3200 - n * 120,
          helps,
          confusion: correct ? null : { expected: item, given: `interval:${confused ?? 'r4'}:up` },
          retry: false,
        });
      }
      put('cards', {
        item,
        exercise: 'interval.identify',
        courseId: 'intervals',
        params: null,
        introducedAt: now - 30 * DAY,
        due: id === 'k3' || id === 'g3' ? now - DAY : now + 3 * DAY,
        stability: 4,
        difficulty: 5,
        scheduledDays: 3,
        reps: total,
        lapses: total - right,
        state: 'review',
        lastReview: now - 2 * DAY,
        lastReviewDay: key(now - 2 * DAY),
        paused: id === 'k6',
      });
      session += 1;
    }

    // Sitzungen und Lektionen im Kurs Intervalle.
    for (let i = 0; i < 6; i++) {
      const at = now - i * 4 * DAY;
      put('sessions', {
        type: 'lesson',
        courseId: 'intervals',
        unitId: 'intervals.r8-r5-up',
        lessonId: '1',
        startedAt: at - 300_000,
        endedAt: at,
        durationMs: 300_000,
        questions: 20,
        correct: 17,
        accuracy: 0.85,
        passed: true,
      });
      put('lessonResults', {
        at,
        day: key(at),
        sessionId: i + 1,
        courseId: 'intervals',
        unitId: i < 3 ? 'intervals.r8-r5-up' : 'intervals.terzen-up',
        lessonId: i === 2 ? 'meilenstein' : String(1 + (i % 3)),
        title: i === 2 ? 'Meilenstein' : `Lektion ${String(1 + (i % 3))}`,
        accuracy: 0.85,
        score: 0.85,
        medianRtMs: 1800 + i * 150,
        passed: true,
      });
    }
    put('unitProgress', {
      unitId: 'intervals.r8-r5-up',
      courseId: 'intervals',
      passed: ['1', '2', '3', 'meilenstein'],
      completedAt: now - 8 * DAY,
      skipped: false,
      goldAt: null,
      updatedAt: now - 8 * DAY,
    });

    put('exams', {
      at: now - 5 * DAY,
      day: key(now - 5 * DAY),
      sessionId: 99,
      examId: 'klassik',
      profile: 'klassik',
      title: 'Aufnahmeprüfung Klassik',
      courseId: null,
      unitId: null,
      lessonId: null,
      conditions: 'exam',
      share: 0.78,
      grade: 2.3,
      passed: true,
      timedOut: false,
      durationMs: 1_200_000,
      parts: [],
    });
    for (const [days, cents] of [
      [20, 38],
      [9, 27],
      [2, 19],
    ] as const) {
      put('measurements', {
        kind: 'pitchThreshold',
        at: now - days * DAY,
        day: key(now - days * DAY),
        value: cents,
        details: {},
      });
    }

    // Liederbuch (D-139, D-143): eins ist zum Auffrischen dran, eins sitzt noch, eins ist angefangen.
    // Dazu Stellen, die in den Werkzeugen ohne Klavier danebenlagen (D-148).
    put('songProgress', {
      songId: 'entchen',
      foundAt: now - 30 * DAY,
      best: { C: 0, G: 1 },
      resume: null,
      updatedAt: now - 12 * DAY,
      misses: [
        { tool: 'degrees', section: 0, note: 4, at: now - 3 * DAY },
        { tool: 'rhythm', section: 0, at: now - 3 * DAY },
      ],
    });
    put('songProgress', {
      songId: 'jakob',
      foundAt: now - 20 * DAY,
      best: { C: 0 },
      resume: null,
      review: {
        due: now + 9 * DAY,
        stability: 14,
        difficulty: 5,
        scheduledDays: 14,
        reps: 2,
        lapses: 0,
        state: 'review',
        lastReview: now - 5 * DAY,
        lastReviewDay: key(now - 5 * DAY),
      },
      updatedAt: now - 5 * DAY,
    });
    put('songProgress', {
      songId: 'mary',
      foundAt: null,
      best: { C: 4 },
      resume: { key: 'C', section: 1 },
      updatedAt: now - 2 * DAY,
      misses: [
        { tool: 'wrongNote', section: 0, at: now - 2 * DAY },
        { tool: 'tonic', section: 0, at: now - 2 * DAY },
        { tool: 'rhythm', section: 1, at: now - 2 * DAY },
      ],
    });

    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(new Error('Schreiben fehlgeschlagen'));
    });
    db.close();
  });
}
