import { expect, expectNoA11yViolations, test } from './fixtures';
import { useDebugMode } from './helpers';

useDebugMode();

test.describe('Klanglexikon', () => {
  test('anhören, Art wechseln, zwei Klänge vergleichen', async ({ page, consoleErrors }) => {
    await page.goto('./#/ueben');
    await page.getByRole('link', { name: /^Klanglexikon/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Klanglexikon' })).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Intervalle' })).toBeChecked();
    await expect(page.getByRole('heading', { level: 2, name: 'Bis zur Oktave' })).toBeVisible();

    // Eintrag mit Hörmerkmal und Eselsbrücken (vorinstallierte Liedtitel).
    const fifth = page.locator('[data-lexicon-item="interval:r5:up"]');
    await expect(fifth).toContainText('Weit, leer und stabil');
    await expect(fifth).toContainText('Eselsbrücken:');
    await fifth.getByRole('button', { name: 'reine Quinte anhören' }).click();

    // Zusammen gespielt: keine Eselsbrücken (die gelten für Melodien).
    await page.getByRole('radio', { name: 'zusammen' }).click();
    await expect(page.locator('[data-lexicon-item="interval:r5:harmonic"]')).not.toContainText(
      'Eselsbrücken:',
    );

    // Akkorde: eigene Adresse, Gruppen nach Familie, Vergleich auf demselben Grundton.
    await page.getByRole('radio', { name: 'Akkorde' }).click();
    await expect(page).toHaveURL(/klaenge\?art=akkorde$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Dreiklänge' })).toBeVisible();
    await expect(page.getByLabel('Erst')).toHaveValue('chord:dur');
    await expect(page.getByLabel('Dann')).toHaveValue('chord:moll');
    await page.getByRole('button', { name: 'Nacheinander anhören' }).click();
    const now = page.locator('[data-compare-now]');
    await expect(now).toHaveText('Jetzt: Dur');
    await expect(now).toHaveText('Jetzt: Moll', { timeout: 15_000 });

    await page.getByLabel('Dann').selectOption('chord:dur');
    await expect(page.getByRole('button', { name: 'Nacheinander anhören' })).toBeDisabled();
    await expect(now).toHaveText('Wähle zwei verschiedene Klänge.');

    // Stufen in Moll: leitereigene und chromatische Stufen.
    await page.getByRole('radio', { name: 'Stufen' }).click();
    await page.getByRole('radio', { name: 'Moll' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Leitereigen' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Chromatisch' })).toBeVisible();
    await expectNoA11yViolations(page);
    expect(consoleErrors).toEqual([]);
  });

  test('über die Suche zu finden', async ({ page, consoleErrors }) => {
    await page.goto('./#/suche');
    await page.getByRole('searchbox').fill('lexikon');
    await page
      .getByRole('link', { name: /Klanglexikon/ })
      .first()
      .click();
    await expect(page.getByRole('heading', { level: 1, name: 'Klanglexikon' })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});
