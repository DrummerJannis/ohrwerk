import { readFileSync } from 'node:fs';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { seedStats } from './stats-seed';

test.describe('Statistik-Dashboard', () => {
  test('ohne Daten: freundliche Hinweise in allen Reitern', async ({ page }) => {
    await page.goto('./#/statistik');
    await expect(page.getByRole('heading', { level: 1, name: 'Statistik' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Überblick' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByText(/In den letzten 7 Tagen war es ruhig/)).toBeVisible();
    await expect(page.getByText(/Noch zu wenige Versuche/)).toBeVisible();
    await expectNoA11yViolations(page);

    await page.getByRole('tab', { name: 'Kurse' }).click();
    await expect(page.getByText(/noch keinen Kurs begonnen/)).toBeVisible();
    await page.getByRole('tab', { name: 'Details' }).click();
    await expect(page.getByText(/Noch keine Versuche\. Nach deiner ersten Lektion/)).toBeVisible();
    await page.getByRole('tab', { name: 'Karten' }).click();
    await expect(page.getByText(/Noch keine Lernkarten/)).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test('mit Übungsgeschichte: Woche, Stärken, Kurse, Verwechslungen, Karten', async ({ page }) => {
    await page.goto('./#/statistik');
    await expect(page.getByRole('heading', { name: 'Deine Woche' })).toBeVisible();
    await seedStats(page);
    await page.reload();

    // Überblick
    const panel = page.getByRole('tabpanel', { name: 'Überblick' });
    await expect(panel.getByRole('heading', { name: 'Deine Woche' })).toBeVisible();
    await expect(panel.getByRole('heading', { name: 'Das sitzt' })).toBeVisible();
    const strong = panel.getByRole('region', { name: 'Das sitzt' });
    await expect(strong.getByText('reine Quinte', { exact: false }).first()).toBeVisible();
    const weak = panel.getByRole('region', { name: 'Hier lohnt sich Üben' });
    await expect(weak.getByText(/kleine Terz/).first()).toBeVisible();
    await expect(weak.getByRole('link', { name: 'Im Tagestraining üben' })).toBeVisible();
    await expect(panel.getByRole('heading', { name: 'Erfolge' })).toBeVisible();
    await expect(panel.getByText('Aufnahmeprüfung Klassik')).toBeVisible();
    await panel.getByText('Werte als Tabelle').first().click();
    await expect(panel.getByRole('table', { name: 'Letzte 7 Tage' })).toBeVisible();
    await expectNoA11yViolations(page);

    // Kurse
    await page.getByRole('tab', { name: 'Kurse' }).click();
    await expect(page).toHaveURL(/ansicht=kurse/);
    const courses = page.getByRole('tabpanel', { name: 'Kurse' });
    await expect(courses.getByRole('heading', { level: 3, name: 'Intervalle' })).toBeVisible();
    await expect(courses.getByText(/1 von \d+ Einheiten/)).toBeVisible();
    await expect(courses.getByText('85 %').first()).toBeVisible();
    await expect(courses.getByRole('link', { name: 'Zum Kurs Intervalle' })).toBeVisible();
    await expectNoA11yViolations(page);

    // Details: einzelne Übung mit Verwechslungsraster, Hörschwelle
    await page.getByRole('tab', { name: 'Details' }).click();
    const details = page.getByRole('tabpanel', { name: 'Details' });
    await expect(details.getByRole('combobox', { name: 'Übung' })).toHaveValue('interval.identify');
    const heat = details.getByRole('table', { name: /Verwechslungen: Intervalle bestimmen/ });
    await expect(heat).toBeVisible();
    await expect(heat.getByRole('rowheader').first()).toBeVisible();
    await expect(details.getByRole('heading', { name: 'Trefferquote je Intervall' })).toBeVisible();
    await expect(details.getByRole('heading', { name: 'Hörschwelle im Verlauf' })).toBeVisible();
    await expect(details.getByText(/Noch keine getappten Rhythmen/)).toBeVisible();
    await expectNoA11yViolations(page);

    // Karten: Filter, Sortierung
    await page.getByRole('tab', { name: 'Karten' }).click();
    const cards = page.getByRole('tabpanel', { name: 'Karten' });
    await expect(cards.getByText('6 Karten · 2 fällig · 1 pausiert')).toBeVisible();
    await cards.getByRole('radio', { name: 'Schwächste' }).click();
    await expect(cards.getByRole('listitem').first()).toContainText(/Sexte|Terz/);
    await expect(cards.getByText('pausiert', { exact: true })).toBeVisible();
    await expect(cards.getByText('jetzt fällig').first()).toBeVisible();
    await expectNoA11yViolations(page);

    // Reiter bleibt nach dem Neuladen erhalten.
    await page.reload();
    await expect(page.getByRole('tab', { name: 'Karten' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    // Alle Versuche als CSV-Datei.
    await page.goto('./#/einstellungen');
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Versuche als CSV' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^ohrwerk-versuche-\d{4}-\d{2}-\d{2}\.csv$/);
    const csv = readFileSync(await download.path(), 'utf8');
    const lines = csv.trimEnd().split('\r\n');
    expect(lines[0]).toMatch(/^\uFEFFZeitpunkt;Tag;Übung;/);
    expect(lines).toHaveLength(71);
    expect(csv).toContain(
      'Intervalle bestimmen;interval.identify;kleine Terz aufwärts;interval:k3:up;nein',
    );
  });
});
