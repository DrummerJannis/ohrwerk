import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { expectStartCard } from './helpers';

const DAY = 24 * 60 * 60 * 1000;

/** Übungstage so viele Kalendertage zurück direkt in IndexedDB anlegen. Danach neu laden. */
async function seedDays(page: Page, back: number[]): Promise<void> {
  await page.evaluate(async (back) => {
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
    const now = new Date();
    const tx = db.transaction('daily', 'readwrite');
    for (const b of back) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - b, 12);
      const day = `${String(d.getFullYear())}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      tx.objectStore('daily').put({ day, seconds: 480, questions: 20, correct: 16, lessons: 1 });
    }
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve();
    });
    db.close();
  }, back);
}

/** Mittag des Kalendertags so viele Tage zurück (ms): unabhängig von der Zeitumstellung. */
function noonBack(page: Page, back: number): Promise<number> {
  return page.evaluate((back) => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() - back, 12).getTime();
  }, back);
}

async function setLocal(page: Page, key: string, value: string | null): Promise<void> {
  await page.evaluate(
    ([key, value]) => {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    },
    [key, value] as const,
  );
}

const reminder = (page: Page) => page.locator('[data-backup-reminder]');

/** Die Startseite hat ihre Übungstage gelesen und zeigt keine Erinnerung. */
async function expectQuiet(page: Page): Promise<void> {
  // Das Tagesziel erscheint erst, wenn die Tage geladen sind; die Erinnerung liest dieselbe
  // Tabelle zur selben Zeit. Eine kurze Pause schließt ein spätes Auftauchen aus.
  await expect(page.locator('section[aria-labelledby="today-title"]')).toBeVisible();
  await page.waitForTimeout(300);
  await expect(reminder(page)).toHaveCount(0);
}

test.describe('Fortschritt sichern (D-149)', () => {
  test('erinnert nach fünf Übungstagen, speichert direkt am Start und schweigt dann', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./');
    await seedDays(page, [1, 2, 4, 6]);
    await page.reload();
    await expectQuiet(page);

    await seedDays(page, [0]);
    await page.reload();
    const block = reminder(page);
    await expect(block).toHaveAttribute('data-backup-reminder', 'due');
    await expect(
      block.getByRole('heading', { level: 2, name: 'Fortschritt sichern' }),
    ).toBeVisible();
    await expect(block).toContainText('5 Übungstage liegen bisher nur in diesem Browser.');
    await expectStartCard(page, block);
    await expectNoA11yViolations(page);

    const downloadPromise = page.waitForEvent('download');
    await block.getByRole('button', { name: 'Backup speichern' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^ohrwerk-backup-\d{4}-\d{2}-\d{2}\.json$/);
    const file = JSON.parse(readFileSync(await download.path(), 'utf8')) as {
      format: string;
      data: { daily: unknown[] };
    };
    expect(file.format).toBe('ohrwerk-backup');
    expect(file.data.daily).toHaveLength(5);
    // Die Knöpfe sind weg, der Fokus steht auf der Zeile an ihrer Stelle.
    await expect(block).toHaveAttribute('data-backup-reminder', 'saved');
    await expect(block.getByText(/^Gespeichert\. Am sichersten/)).toBeFocused();
    await expect(block.getByRole('button')).toHaveCount(0);
    await expectNoA11yViolations(page);

    await page.reload();
    await expectQuiet(page);
    await page.goto('./#/einstellungen');
    await expect(page.getByText('Letztes Backup: heute.')).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('„Später“ hält die Erinnerung zwei Wochen zurück', async ({ page, consoleErrors }) => {
    await page.goto('./');
    await seedDays(page, [0, 1, 2, 3, 5, 8]);
    await page.reload();
    const block = reminder(page);
    await expect(block).toContainText('6 Übungstage');

    // Mit der Tastatur: „Später“ auslösen, der Fokus landet auf dem Hinweis.
    await block.getByRole('button', { name: 'Später' }).focus();
    await page.keyboard.press('Enter');
    await expect(block).toHaveAttribute('data-backup-reminder', 'snoozed');
    await expect(block.getByText(/^In zwei Wochen erinnert Ohrwerk wieder\./)).toBeFocused();
    const [until, now] = await page.evaluate(() => [
      Number(localStorage.getItem('ohrwerk.backupSnooze')),
      Date.now(),
    ]);
    expect(Math.abs(until - (now + 14 * DAY))).toBeLessThan(60_000);

    await page.reload();
    await expectQuiet(page);

    // Abgelaufen: Die Erinnerung ist wieder da.
    await setLocal(page, 'ohrwerk.backupSnooze', String(now - 1000));
    await page.reload();
    await expect(block).toHaveAttribute('data-backup-reminder', 'due');
    expect(consoleErrors).toEqual([]);
  });

  test('nach einem Backup erst nach einem Monat, mit den Übungstagen seitdem', async ({ page }) => {
    await page.goto('./');
    await seedDays(page, [0, 1, 2, 3, 4, 5, 6, 7, 35, 36, 40]);
    await setLocal(page, 'ohrwerk.lastBackup', String(await noonBack(page, 20)));
    await page.reload();
    await expectQuiet(page);

    await setLocal(page, 'ohrwerk.lastBackup', String(await noonBack(page, 31)));
    await page.reload();
    await expect(reminder(page)).toContainText(
      'Letztes Backup vor 31 Tagen, seitdem 8 Übungstage. Ein neues Backup bewahrt auch sie.',
    );
  });

  test('„Ersetzen“ beim Laden zählt als Backup, „Zusammenführen“ nicht', async ({ page }) => {
    await page.goto('./');
    await seedDays(page, [0, 1, 2, 3, 4, 6]);
    await page.reload();
    await page.goto('./#/einstellungen');
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Backup speichern' }).click();
    const path = await (await downloadPromise).path();
    const exportedAt = Date.parse(
      (JSON.parse(readFileSync(path, 'utf8')) as { exportedAt: string }).exportedAt,
    );

    // Wie auf einem neuen Gerät: Hier wurde noch nie gesichert.
    await setLocal(page, 'ohrwerk.lastBackup', null);
    await page.goto('./');
    await expect(reminder(page)).toContainText('6 Übungstage liegen bisher nur in diesem Browser.');

    await page.goto('./#/einstellungen');
    const dialog = page.getByRole('dialog', { name: 'Backup laden?' });
    await page.getByTestId('backup-file').setInputFiles(path);
    await dialog.getByRole('button', { name: 'Zusammenführen' }).click();
    await expect(page.getByRole('status', { name: 'Hinweise' })).toContainText(
      'Backup zusammengeführt',
    );
    await expect(page.getByText('Noch kein Backup gespeichert.')).toBeVisible();

    await page.getByTestId('backup-file').setInputFiles(path);
    await dialog.getByRole('radio', { name: 'Ersetzen' }).click();
    await dialog.getByRole('button', { name: 'Ersetzen' }).click();
    await expect(page.getByRole('status', { name: 'Hinweise' })).toContainText('Backup geladen.');
    await expect(page.getByText('Letztes Backup: heute.')).toBeVisible();
    expect(await page.evaluate(() => Number(localStorage.getItem('ohrwerk.lastBackup')))).toBe(
      exportedAt,
    );

    await page.goto('./');
    await expectQuiet(page);
  });
});
