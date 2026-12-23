import { expect, expectNoA11yViolations, test } from './fixtures';
import { unlockAudio, useDebugMode } from './helpers';

useDebugMode();

test.describe('Nebenbei hören', () => {
  test('Einheit: Klang, stilles Raten, Name; Pause, weiter, zurück', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./#/lernen/intervals/r8-r5-up');
    await page.getByRole('link', { name: 'Nebenbei hören' }).click();
    await expect(page).toHaveURL(/#\/ueben\/nebenbei\?kurs=intervals&einheit=r8-r5-up$/);
    await unlockAudio(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Nebenbei hören' })).toBeVisible();
    await expect(page.getByText(/^Aus: Oktave aufwärts, reine Quinte aufwärts$/)).toBeVisible();
    await expect(page.getByRole('radio', { name: '5 min' })).toBeChecked();

    await page.getByRole('button', { name: 'Los geht’s' }).click();
    await expect(page.getByText('Was hörst du?')).toBeVisible();
    // Erst nach dem Klang und der Ratepause erscheint der Name, mit Hörmerkmal.
    const name = page.locator('[data-listen-name]');
    await expect(name).toHaveText(/^(Oktave aufwärts|reine Quinte aufwärts)$/, {
      timeout: 15_000,
    });
    await expect(page.getByText('1 Klang gehört')).toBeVisible();
    await expect(page.locator('[data-remaining]')).toHaveText(/^noch [45]:\d\d$/);

    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(page.getByRole('button', { name: 'Weiter' })).toBeVisible();
    await expectNoA11yViolations(page);
    await page.keyboard.press('Space');
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();

    await page.getByRole('button', { name: 'Nebenbei hören beenden' }).click();
    await expect(page).toHaveURL(/#\/lernen\/intervals\/r8-r5-up$/);
    expect(consoleErrors).toEqual([]);
  });

  test('ohne gelernte Klänge: Hinweis und Weg zu den Kursen', async ({ page, consoleErrors }) => {
    await page.goto('./#/ueben');
    await page.getByRole('link', { name: /^Nebenbei hören/ }).click();
    await expect(page.getByText(/^Hier gibt es noch nichts zum Nebenbei-Hören/)).toBeVisible();
    await expectNoA11yViolations(page);
    await page.getByRole('link', { name: 'Zu den Kursen' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Lernen' })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('unbekannte Einheit: Hinweis', async ({ page }) => {
    await page.goto('./#/ueben/nebenbei?kurs=intervals&einheit=gibt-es-nicht');
    await expect(page.getByText('Diese Einheit gibt es nicht.')).toBeVisible();
  });
});
