import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { useDebugMode } from './helpers';

useDebugMode();
// Tage und Mitternacht in deutscher Ortszeit.
test.use({ timezoneId: 'Europe/Berlin' });

/** Legt Datensätze direkt in IndexedDB ab und lädt neu (liveQuery sieht rohe Schreibzugriffe nicht). */
async function putRows(page: Page, store: string, rows: readonly object[]) {
  await page.evaluate(
    ({ store, rows }) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('ohrwerk');
        request.onerror = () => {
          reject(new Error('Datenbank nicht geöffnet'));
        };
        request.onsuccess = () => {
          const tx = request.result.transaction(store, 'readwrite');
          for (const row of rows) tx.objectStore(store).put(row);
          tx.oncomplete = () => {
            request.result.close();
            resolve();
          };
        };
      }),
    { store, rows: [...rows] },
  );
  await page.reload();
}

/** Alle Einheiten dieser Kurse als abgeschlossen eintragen (Kennungen von den Kursseiten). */
async function completeCourses(page: Page, courses: readonly string[]) {
  const ids: string[] = [];
  for (const course of courses) {
    await page.goto(`./#/lernen/${course}`);
    const items = page.locator('li[id^="einheit-"]');
    await expect(items.first()).toBeVisible();
    const slugs = await items.evaluateAll((els) => els.map((e) => e.id.replace(/^einheit-/, '')));
    ids.push(...slugs.map((slug) => `${course}.${slug}`));
  }
  const now = Date.now();
  await putRows(
    page,
    'unitProgress',
    ids.map((unitId) => ({
      unitId,
      courseId: unitId.split('.')[0],
      passed: ['meilenstein'],
      completedAt: now,
      skipped: true,
      goldAt: null,
      updatedAt: now,
    })),
  );
}

const CORE = [
  'pitch',
  'intervals',
  'theory',
  'chords',
  'scales',
  'degrees',
  'harmony',
  'by-ear',
  'rhythm',
  'melody',
  'singing',
  'pruefung',
];
const EXTRA = ['absolute', 'polyphony', 'engineering'];

test.describe('Startseite', () => {
  test('merkt den neuen Tag, auch wenn die App über Nacht offen bleibt', async ({
    page,
    consoleErrors,
  }) => {
    await page.clock.install({ time: new Date('2026-12-19T21:00:00+01:00') });
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    // Heute zwei Lektionen: Tagesziel (2) erreicht, Streak 1 Tag.
    await putRows(page, 'daily', [
      { day: '2026-12-19', seconds: 600, questions: 24, correct: 22, lessons: 2 },
    ]);
    await expect(page.getByText('Tagesziel erreicht. Stark!')).toBeVisible();
    await expect(page.getByText('1 Tag', { exact: true })).toBeVisible();

    // Die Seite bleibt offen; am nächsten Morgen ist das Tagesziel wieder offen,
    // der Streak läuft weiter (er reißt erst, wenn heute nichts kommt).
    await page.clock.fastForward('12:00:00');
    await expect(page.getByText('0 von 2 Lektionen')).toBeVisible();
    await expect(page.getByText('Tagesziel erreicht. Stark!')).toHaveCount(0);
    await expect(page.getByText('1 Tag', { exact: true })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Pausentag: Nach sieben Lerntagen hält ein verpasster Tag die Serie', async ({
    page,
    consoleErrors,
  }) => {
    await page.clock.install({ time: new Date('2026-12-18T10:00:00+01:00') });
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    // 10. bis 16. gelernt, am 17. nicht, heute (18.) noch nichts.
    const days = ['10', '11', '12', '13', '14', '15', '16'].map((d) => ({
      day: `2026-12-${d}`,
      seconds: 300,
      questions: 10,
      correct: 9,
      lessons: 1,
    }));
    await putRows(page, 'daily', days);
    await expect(page.getByText('7 Tage in Folge')).toBeVisible();
    await expect(page.getByText('Gestern hat ein Pausentag deine Serie gehalten.')).toBeVisible();
    await expect(page.getByText('Mach heute eine Lektion, damit die Serie hält.')).toBeVisible();
    await expect(
      page.getByText('Lerntage in den letzten 7 Tagen: 5. Von Pausentagen gehalten: 1'),
    ).toBeAttached();
    await expectNoA11yViolations(page);
    expect(consoleErrors).toEqual([]);
  });

  test('alle Kernkurse fertig: nennt die offenen Zusatzkurse statt „alles geschafft“', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(90_000);
    await completeCourses(page, CORE);
    await page.goto('./');
    await expect(
      page.getByText(
        'Alle Kernkurse sind geschafft – großartig! Wenn du magst, geht es in den Zusatzkursen weiter: Absolutes Gehör, Mehrstimmiges Hören und Tontechnisches Hören.',
      ),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Zu den Kursen' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Lernen' })).toBeVisible();

    await completeCourses(page, EXTRA);
    await page.goto('./');
    await expect(page.getByText(/^Alle Kurse sind geschafft/)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Zu den Kursen' })).toHaveCount(0);
    expect(consoleErrors).toEqual([]);
  });
});
