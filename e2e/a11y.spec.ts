import { expect, expectNoA11yViolations, test } from './fixtures';
import { skipHearing, summaryHeading, unlockAudio, useDebugMode } from './helpers';

/** Alle Seiten, die man ohne Vorarbeit erreicht. */
const PAGES: [path: string, heading: string | RegExp][] = [
  ['./', 'Willkommen bei Ohrwerk'],
  ['./#/training', 'Tagestraining'],
  ['./#/lernen', 'Lernen'],
  ['./#/lernen/intervals', 'Intervalle'],
  ['./#/lernen/einstufung', 'Einstufungstest'],
  ['./#/ueben', 'Üben'],
  ['./#/ueben/intervalle', 'Intervalle frei üben'],
  ['./#/suche', 'Suchen'],
  ['./#/ueben/pruefung', /Prüfung/],
  ['./#/ueben/eselsbruecken', 'Eselsbrücken'],
  ['./#/ueben/nebenbei?kurs=intervals&einheit=r8-r5-up', 'Nebenbei hören'],
  ['./#/ueben/klaenge', 'Klangbibliothek'],
  ['./#/ueben/klaenge/stufen', 'Stufen'],
  ['./#/ueben/klaenge/klangtechnik', 'Klangtechnik'],
  ['./#/ueben/lieder', 'Liederbuch'],
  ['./#/ueben/lieder/greensleeves', 'Greensleeves'],
  ['./#/ueben/lieder/mary', 'Mary Had a Little Lamb'],
  ['./#/ueben/heraushoeren', 'Heraushören'],
  ['./#/statistik', 'Statistik'],
  ['./#/einstellungen', 'Einstellungen'],
  ['./#/sound-check', 'Sound-Check'],
  ['./#/ueber', 'Über Ohrwerk'],
];

for (const theme of ['dark', 'light'] as const) {
  test.describe(`Barrierefreiheit (${theme === 'dark' ? 'dunkel' : 'hell'})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((value) => {
        localStorage.setItem('ohrwerk.settings', JSON.stringify({ state: { theme: value } }));
      }, theme);
    });

    test('alle Seiten ohne axe-Befund', async ({ page, consoleErrors }) => {
      test.setTimeout(90_000);
      for (const [path, heading] of PAGES) {
        await page.goto(path);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
        // Tonsperre schließen, damit axe die Seite darunter prüft.
        const gate = page.getByRole('dialog', { name: 'Ton einschalten' });
        if (await gate.isVisible())
          await gate.getByRole('button', { name: 'Tippe zum Starten' }).click();
        await expectNoA11yViolations(page);
      }
      expect(consoleErrors).toEqual([]);
    });
  });
}

test.describe('Tastatur', () => {
  useDebugMode();

  test('Sprunglink führt zum Inhalt', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('heading', { level: 1 }).waitFor();
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Zum Inhalt springen' });
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    // Der Fokus landet auf der Seitenüberschrift, die Adresse bleibt (Hash-Routing).
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await expect(page).toHaveURL(/\/$/);
  });

  test('eine ganze Lektion nur mit der Tastatur', async ({ page, consoleErrors }) => {
    test.setTimeout(90_000);
    await page.goto('./#/lernen/intervals/r8-r5-up/1');
    await unlockAudio(page);
    await skipHearing(page);
    for (let i = 0; i < 30; i++) {
      const question = page.locator('[data-solution]');
      await expect(question.or(summaryHeading(page)).first()).toBeVisible();
      if (await summaryHeading(page).isVisible()) break;
      // Die richtige Antwort hat ein Tastenkürzel (1, 2 …): Taste drücken, dann Enter für „Weiter“.
      const key = await page.locator('button[data-correct]').getAttribute('aria-keyshortcuts');
      expect(key).toMatch(/^[0-9QWERTZUIOP]$/i);
      const counter = page.getByText(/^Frage \d+ von \d+$/);
      const before = await counter.textContent();
      await page.keyboard.press(key ?? '');
      await expect(page.getByRole('heading', { level: 2, name: /^Richtig/ })).toBeVisible();
      // Während der Rückmeldung zählt noch die beantwortete Frage; der Weiter-Knopf heißt nur
      // „Weiter“ (das Tastensymbol ist für Screenreader ausgeblendet).
      await expect(counter).toHaveText(before ?? '');
      await expect(page.getByRole('button', { name: 'Weiter', exact: true })).toBeFocused();
      await page.keyboard.press('Enter');
    }
    await expect(summaryHeading(page)).toHaveText(/^(Bestanden|Geschafft)$/);
    expect(consoleErrors).toEqual([]);
  });
});
