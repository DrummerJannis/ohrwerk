import { expect, expectNoA11yViolations, mainNav, test } from './fixtures';

test.describe('Grundgerüst', () => {
  test('Startseite lädt ohne Fehler und ist barrierefrei', async ({ page, consoleErrors }) => {
    await page.goto('./');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Willkommen bei Ohrwerk' }),
    ).toBeVisible();
    await expect(page).toHaveTitle('Willkommen bei Ohrwerk · Ohrwerk');
    await expect(mainNav(page)).toBeVisible();
    await expectNoA11yViolations(page);
    expect(consoleErrors).toEqual([]);
  });

  test('Navigation erreicht alle Seiten', async ({ page, consoleErrors }) => {
    await page.goto('./');
    await mainNav(page).getByRole('link', { name: 'Einstellungen' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Einstellungen' })).toBeFocused();
    await expect(page).toHaveURL(/#\/einstellungen$/);
    await expectNoA11yViolations(page);

    await page.getByRole('link', { name: 'Über Ohrwerk' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Über Ohrwerk' })).toBeVisible();
    await expect(page.getByText(/^Version \d+\.\d+\.\d+ vom/)).toBeVisible();
    await expectNoA11yViolations(page);

    await page.getByRole('link', { name: 'Gestaltung und Bedienelemente ansehen' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Gestaltung' })).toBeVisible();
    await expectNoA11yViolations(page);

    await mainNav(page).getByRole('link', { name: 'Start' }).click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Willkommen bei Ohrwerk' }),
    ).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('unbekannte Adresse zeigt eine Fehlerseite', async ({ page }) => {
    await page.goto('./#/gibt-es-nicht');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Seite nicht gefunden' }),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Zur Startseite' }).click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Willkommen bei Ohrwerk' }),
    ).toBeVisible();
  });
});

test.describe('Einstellungen', () => {
  test('Farbschema, Textgröße und Bewegung werden übernommen und gespeichert', async ({ page }) => {
    await page.goto('./#/einstellungen');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'dark');

    await page.getByRole('radio', { name: 'Hell' }).click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expectNoA11yViolations(page);

    // Pfeiltasten wechseln die Auswahl im Segment.
    await page.getByRole('radio', { name: 'Hell' }).press('ArrowRight');
    await expect(page.getByRole('radio', { name: 'System' })).toBeChecked();
    await expect(page.getByRole('radio', { name: 'System' })).toBeFocused();
    await page.getByRole('radio', { name: 'System' }).press('ArrowLeft');
    await expect(page.getByRole('radio', { name: 'Hell' })).toBeChecked();

    const slider = page.getByRole('slider', { name: 'Textgröße' });
    await slider.focus();
    await slider.press('ArrowRight');
    await slider.press('ArrowRight');
    await expect(slider).toHaveAttribute('aria-valuetext', '120 %');
    await expect(html).toHaveAttribute('style', /--font-scale:\s*1\.2/);

    const motion = page.getByRole('switch', { name: 'Bewegung reduzieren' });
    await motion.click();
    await expect(motion).toHaveAttribute('aria-checked', 'true');
    await expect(html).toHaveAttribute('data-motion', 'reduced');

    // Nach dem Neuladen ist alles noch da – und zwar schon vor dem ersten Rendern.
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(html).toHaveAttribute('data-motion', 'reduced');
    await expect(html).toHaveAttribute('style', /--font-scale:\s*1\.2/);

    await page.getByRole('button', { name: 'Darstellung zurücksetzen' }).click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('status', { name: 'Hinweise' })).toContainText(
      'Darstellung zurückgesetzt.',
    );
  });
});

test.describe('Bedienung', () => {
  test('Tastenkürzel-Übersicht öffnet mit ? und schließt mit Esc', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('heading', { level: 1 }).waitFor();
    await page.keyboard.press('?');
    const dialog = page.getByRole('dialog', { name: 'Tastenkürzel' });
    await expect(dialog).toBeVisible();
    await expectNoA11yViolations(page);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('Dialog und Hinweis auf der Gestaltungsseite', async ({ page }) => {
    await page.goto('./#/gestaltung');
    await page.getByRole('button', { name: 'Dialog öffnen' }).click();
    const dialog = page.getByRole('dialog', { name: 'Beispieldialog' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Schließen' }).first().click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: 'Hinweis anzeigen' }).click();
    await expect(page.getByRole('status', { name: 'Hinweise' })).toContainText(
      'Das ist ein dezenter Hinweis.',
    );
  });

  test('keine horizontale Scrollleiste', async ({ page }) => {
    for (const path of [
      './',
      './#/lernen',
      './#/lernen/intervals',
      './#/lernen/intervals/r8-r5-up',
      './#/ueben',
      './#/ueben/eselsbruecken',
      './#/statistik',
      './#/sound-check',
      './#/einstellungen',
      './#/ueber',
      './#/gestaltung',
    ]) {
      await page.goto(path);
      await page.getByRole('heading', { level: 1 }).waitFor();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `Überlauf auf ${path}`).toBeLessThanOrEqual(0);
    }
  });
});

test.describe('Offline (PWA)', () => {
  test.use({ serviceWorkers: 'allow' });

  test('läuft nach dem ersten Laden auch ohne Netz', async ({ page, context }) => {
    await page.goto('./');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    // Einmal neu laden, damit der Service Worker die Seite kontrolliert.
    await page.reload();
    await expect
      .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
      .toBe(true);

    await context.setOffline(true);
    await page.reload();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Willkommen bei Ohrwerk' }),
    ).toBeVisible();
    await mainNav(page).getByRole('link', { name: 'Einstellungen' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Einstellungen' })).toBeVisible();
    await context.setOffline(false);
  });
});
