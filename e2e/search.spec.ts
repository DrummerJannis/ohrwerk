import { expect, expectNoA11yViolations, test } from './fixtures';

/** Die Suche: von überall erreichbar, findet Seiten, Kurse, Einheiten und Einstellungen. */
test.describe('Suche', () => {
  test('findet eine Einstellung und springt zum Bereich', async ({ page, consoleErrors }) => {
    await page.goto('./#/lernen');
    await expect(page.getByRole('heading', { level: 1, name: 'Lernen' })).toBeVisible();
    const wide = (page.viewportSize()?.width ?? 0) >= 1024;
    if (wide) {
      // Am Mac: Taste „/“ von jeder Seite aus.
      await page.keyboard.press('/');
    } else {
      // Am Handy: die Lupe oben rechts.
      await page.getByRole('link', { name: 'Suchen', exact: true }).click();
    }
    await expect(page.getByRole('heading', { level: 1, name: 'Suchen' })).toBeVisible();
    const field = page.getByRole('searchbox', { name: 'Suchbegriff' });
    await expect(field).toBeFocused();
    await expectNoA11yViolations(page);

    await field.fill('backup');
    await expect(page.getByText('1 Treffer')).toBeVisible();
    await expect(page).toHaveURL(/#\/suche\?q=backup$/);
    await page.getByRole('link', { name: /^Daten/ }).click();
    await expect(page).toHaveURL(/#\/einstellungen\?bereich=daten$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Daten' })).toBeInViewport();
    await expect(page.getByRole('button', { name: 'Backup speichern' })).toBeInViewport();
    expect(consoleErrors).toEqual([]);
  });

  test('findet Einheiten auch ohne Umlaute und öffnet sie im Kurs', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./#/suche?q=grosse%20kleine%20terz');
    const field = page.getByRole('searchbox', { name: 'Suchbegriff' });
    await expect(field).toHaveValue('grosse kleine terz');
    await expect(page.getByRole('heading', { level: 2, name: 'Einheiten' })).toBeVisible();
    await page
      .getByRole('link', { name: /^Große und kleine Terz Intervalle\s· Einheit 2/ })
      .click();
    await expect(page.getByRole('heading', { level: 1, name: 'Intervalle' })).toBeVisible();
    await expect(page).toHaveURL(/#\/lernen\/intervals#/);

    // Leeres Feld: Vorschläge und alle Bereiche auf einen Blick.
    await page.goto('./#/suche');
    await expect(page.getByRole('heading', { level: 2, name: 'Oft gesucht' })).toBeVisible();
    await page.getByRole('button', { name: 'Metronom' }).click();
    await expect(page.getByRole('searchbox', { name: 'Suchbegriff' })).toHaveValue('Metronom');
    // Mit der Maus geht es im Feld weiter (mit dem Finger geht die Tastatur zu, D-186).
    await expect(page.getByRole('searchbox', { name: 'Suchbegriff' })).toBeFocused();
    await expect(page.getByRole('link', { name: /^Sound-Check/ })).toBeVisible();

    await page.getByRole('searchbox', { name: 'Suchbegriff' }).fill('xyzq');
    await expect(page.getByText('Nichts gefunden für „xyzq“.', { exact: false })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});
