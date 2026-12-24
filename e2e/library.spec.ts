import { expect, expectNoA11yViolations, test } from './fixtures';
import { useDebugMode } from './helpers';

useDebugMode();

test.describe('Klangbibliothek', () => {
  test('vom Üben zum Bereich: anhören, anhalten, Richtung, Vergleich', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./#/ueben');
    await page.getByRole('link', { name: /^Klangbibliothek/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Klangbibliothek' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Töne und Harmonien' })).toBeVisible();
    await page.getByRole('link', { name: /^Intervalle/ }).click();
    await expect(page).toHaveURL(/klaenge\/intervalle$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Intervalle' })).toBeVisible();
    await expect(page.getByRole('radio', { name: 'aufwärts' })).toBeChecked();

    // Eintrag mit Hörmerkmal und Eselsbrücken; Antippen spielt, noch einmal hält an.
    const fifth = page.locator('[data-library-item="interval:r5:up"]');
    await expect(fifth).toContainText('Weit, leer und stabil');
    await expect(fifth).toContainText('Eselsbrücken:');
    await fifth.getByRole('button', { name: 'reine Quinte anhören' }).click();
    await expect(fifth).toHaveAttribute('data-active', '');
    await fifth.getByRole('button', { name: 'reine Quinte anhalten' }).click();
    await expect(fifth).not.toHaveAttribute('data-active');

    // Zusammen gespielt: keine Eselsbrücken (die gelten für Melodien).
    await page.getByRole('radio', { name: 'zusammen' }).click();
    await expect(page.locator('[data-library-item="interval:r5:harmonic"]')).not.toContainText(
      'Eselsbrücken:',
    );

    // Vergleich: aufgeklappt, zwei Klänge nacheinander.
    await page.getByText('Zwei Klänge vergleichen').click();
    await page.getByLabel('Erst').selectOption('interval:g3:harmonic');
    await page.getByLabel('Dann').selectOption('interval:k3:harmonic');
    await page.getByRole('button', { name: 'Nacheinander anhören' }).click();
    const now = page.locator('[data-compare-now]');
    await expect(now).toHaveText('Jetzt: große Terz');
    await expect(now).toHaveText('Jetzt: kleine Terz', { timeout: 15_000 });
    await page.getByLabel('Dann').selectOption('interval:g3:harmonic');
    await expect(page.getByRole('button', { name: 'Nacheinander anhören' })).toBeDisabled();
    await expect(now).toHaveText('Wähle zwei verschiedene Klänge.');
    await expectNoA11yViolations(page);
    expect(consoleErrors).toEqual([]);
  });

  test('Gruppe am Stück, Sprungmarken und A/B in der Klangtechnik', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./#/ueben/klaenge/akkorde');
    await page
      .getByRole('navigation', { name: 'Springen zu' })
      .getByRole('button', { name: 'Umkehrungen' })
      .click();
    await expect(page.getByRole('heading', { level: 2, name: 'Umkehrungen' })).toBeFocused();

    // Alle Dreiklänge nacheinander: Der klingende Eintrag ist markiert, Anhalten beendet.
    await page.getByRole('button', { name: 'Alle anhören: Dreiklänge' }).click();
    await expect(page.locator('[data-library-item="chord:dur"]')).toHaveAttribute(
      'data-active',
      '',
    );
    await expect(page.locator('[data-library-item="chord:moll"]')).toHaveAttribute(
      'data-active',
      '',
      { timeout: 15_000 },
    );
    await page.getByRole('button', { name: 'Anhalten: Dreiklänge' }).click();
    await expect(page.locator('[data-library-item][data-active]')).toHaveCount(0);

    // Tontechnik: A/B-Vergleich mit eigenem Umschalter.
    await page.goto('./#/ueben/klaenge/klangtechnik');
    const loud = page.locator('[data-library-item="level:6"]');
    await loud.getByRole('button', { name: 'B ist 6 dB lauter anhören' }).click();
    const sides = loud.getByRole('group', { name: 'A oder B hören: B ist 6 dB lauter' });
    await expect(sides).toBeVisible({ timeout: 15_000 });
    await sides.getByRole('button', { name: 'B' }).click();
    await expect(sides.getByRole('button', { name: 'B' })).toHaveAttribute('aria-pressed', 'true');
    await loud.getByRole('button', { name: 'B ist 6 dB lauter anhalten' }).click();
    await expect(loud).not.toHaveAttribute('data-active');
    await expectNoA11yViolations(page);
    expect(consoleErrors).toEqual([]);
  });

  test('alte Adressen, Suche und Kursseite führen in die Bibliothek', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./#/ueben/klaenge?art=kadenzen');
    await expect(page).toHaveURL(/klaenge\/harmonik$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Harmonik' })).toBeVisible();

    await page.goto('./#/suche');
    await page.getByRole('searchbox').fill('tonschritte');
    await page.getByRole('link', { name: /Klangbibliothek: Intervalle/ }).click();
    await expect(page).toHaveURL(/klaenge\/intervalle$/);

    await page.goto('./#/lernen/chords');
    await page.getByRole('link', { name: 'Klänge anhören' }).click();
    await expect(page).toHaveURL(/klaenge\/akkorde$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Dreiklänge' })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});
