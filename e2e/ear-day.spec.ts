import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { expectStartCard, unlockAudio } from './helpers';

// Tage, Abend und Übungszeit in deutscher Ortszeit.
test.use({ timezoneId: 'Europe/Berlin' });

/** Einstellungen vor dem Laden setzen (gilt für jedes Neuladen). */
async function settings(page: Page, state: Record<string, unknown>) {
  await page.addInitScript((value) => {
    if (localStorage.getItem('ohrwerk.settings')) return;
    localStorage.setItem(
      'ohrwerk.settings',
      JSON.stringify({ state: { autoAdvance: false, ...value }, version: 14 }),
    );
  }, state);
}

/** Eine heute geübte Intervallkarte direkt in IndexedDB ablegen und neu laden. */
async function cardFromToday(page: Page, day: string) {
  await page.evaluate(
    (day) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('ohrwerk');
        request.onerror = () => {
          reject(new Error('Datenbank nicht geöffnet'));
        };
        request.onsuccess = () => {
          const tx = request.result.transaction('cards', 'readwrite');
          const now = Date.now();
          for (const item of ['interval:r5:up', 'interval:r8:up']) {
            tx.objectStore('cards').put({
              item,
              exercise: 'interval.identify',
              courseId: 'intervals',
              params: null,
              introducedAt: now - 3 * 86_400_000,
              due: now + 86_400_000,
              stability: 2,
              difficulty: 5,
              scheduledDays: 1,
              reps: 3,
              lapses: 0,
              state: 'review',
              lastReview: now,
              lastReviewDay: day,
              paused: false,
            });
          }
          tx.oncomplete = () => {
            request.result.close();
            resolve();
          };
        };
      }),
    day,
  );
  await page.reload();
}

const block = (page: Page) => page.locator('section[aria-labelledby="ear-day-title"]');

test.describe('Heute fürs Ohr', () => {
  test('Ton des Tages, Alltags-Ohr, Übungszeit und Abendrunde', async ({ page, consoleErrors }) => {
    await page.clock.install({ time: new Date('2026-12-23T20:15:00+01:00') });
    await settings(page, { practiceTime: '19:00' });
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 2, name: 'Heute fürs Ohr' })).toBeVisible();
    await expect(block(page).getByText('Deine Übungszeit heute: 19:00 Uhr')).toBeVisible();
    await expectStartCard(page, block(page));

    // Ton des Tages: am 23.12.2026 ist es D (wechselt täglich, alle 12 Tage jeder Ton einmal).
    await expect(page.getByRole('heading', { level: 3, name: 'Ton des Tages: D' })).toBeVisible();
    await block(page).getByRole('button', { name: 'Ton anhören' }).click();

    // Alltags-Ohr: eine andere Aufgabe ziehen, dann abhaken – der Haken hält bis morgen.
    const task = page.locator('[data-ear-day="task"] p');
    const first = await task.textContent();
    await block(page).getByRole('button', { name: 'Andere Aufgabe' }).click();
    await expect(task).not.toHaveText(first ?? '');
    const done = block(page).getByRole('button', { name: 'Alltagsaufgabe gemacht' });
    await expect(done).toHaveAttribute('aria-pressed', 'false');
    await done.click();
    await expect(done).toHaveAttribute('aria-pressed', 'true');
    await expect(block(page).getByRole('button', { name: 'Andere Aufgabe' })).toHaveCount(0);
    const chosen = await task.textContent();

    // Ohne heute geübte Klänge gibt es keine Abendrunde.
    await expect(page.locator('[data-ear-day="evening"]')).toHaveCount(0);
    await cardFromToday(page, '2026-12-23');
    await expect(done).toHaveAttribute('aria-pressed', 'true');
    await expect(task).toHaveText(chosen ?? '');
    await expectNoA11yViolations(page);

    // Abendrunde: drei Minuten mit den Klängen von heute, ohne Dauer-Auswahl.
    await page.getByRole('link', { name: 'Abendrunde starten' }).click();
    await unlockAudio(page);
    await expect(page.getByText('Abendrunde', { exact: true })).toBeVisible();
    await expect(page.getByText(/^Aus: /)).toBeVisible();
    await expect(page.getByRole('radio', { name: '5 min' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Nebenbei hören beenden' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Heute fürs Ohr' })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('morgens ohne Abendrunde, Übungszeit nur an Übungstagen, abschaltbar', async ({
    page,
    consoleErrors,
  }) => {
    // Samstag, 26.12.2026, 10 Uhr; geübt wird nur montags bis freitags.
    await page.clock.install({ time: new Date('2026-12-26T10:00:00+01:00') });
    await settings(page, { practiceTime: '07:30', practiceDays: [0, 1, 2, 3, 4] });
    // Abendrunde direkt aufgerufen, aber heute noch nichts geübt: Hinweis statt leerer Runde.
    await page.goto('./#/ueben/nebenbei?heute=1');
    await expect(page.getByText(/^Heute hast du noch keine Klänge geübt/)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Zu den Kursen' })).toBeVisible();

    await page.goto('./');
    await expect(page.getByRole('heading', { level: 2, name: 'Heute fürs Ohr' })).toBeVisible();
    await cardFromToday(page, '2026-12-26');
    await expect(page.getByRole('heading', { level: 3, name: /^Ton des Tages: / })).toBeVisible();
    await expect(page.locator('[data-practice-today]')).toHaveCount(0);
    await expect(page.locator('[data-ear-day="evening"]')).toHaveCount(0);

    await page.goto('./#/einstellungen');
    await page.getByRole('switch', { name: 'Heute fürs Ohr' }).click();
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Heute fürs Ohr' })).toHaveCount(0);
    expect(consoleErrors).toEqual([]);
  });

  test('Übungszeit festlegen und als Kalendertermin herunterladen', async ({
    page,
    consoleErrors,
  }) => {
    await page.clock.install({ time: new Date('2026-12-23T20:15:00+01:00') });
    await settings(page, {});
    await page.goto('./#/einstellungen');
    await page.getByRole('button', { name: 'Übungszeit festlegen' }).click();
    const time = page.getByLabel('Uhrzeit');
    await expect(time).toHaveValue('19:00');
    await time.fill('07:30');
    await expect(time).toHaveValue('07:30');
    for (const day of ['Sa', 'So']) {
      await page.getByRole('button', { name: day, exact: true }).click();
    }
    await expect(page.getByRole('button', { name: 'Sa', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    // Prüfung von oben: Sonst verdeckt die mitlaufende Abschnittsleiste einen Schalter halb.
    await page.evaluate(() => window.scrollTo(0, 0));
    await expectNoA11yViolations(page);

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'In den Kalender eintragen' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('ohrwerk-uebungszeit.ics');
    const path = await file.path();
    const ics = await readFile(path, 'utf8');
    expect(ics).toContain('BEGIN:VCALENDAR\r\n');
    expect(ics).toContain('DTSTART:20261224T073000\r\n');
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR\r\n');
    expect(ics).toContain('SUMMARY:Ohrwerk: Zeit fürs Ohr\r\n');
    expect(ics).toContain('BEGIN:VALARM\r\n');
    await expect(page.getByText(/^Kalenderdatei erstellt/)).toBeVisible();

    // Die Startseite nennt die Zeit am Übungstag.
    await page.goto('./');
    await expect(page.getByText('Deine Übungszeit heute: 07:30 Uhr')).toBeVisible();

    await page.goto('./#/einstellungen');
    await page.getByRole('button', { name: 'Entfernen' }).click();
    await expect(page.getByRole('button', { name: 'Übungszeit festlegen' })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});
