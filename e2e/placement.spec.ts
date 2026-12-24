import type { Locator, Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { answerCurrent, passDayMoment, unlockAudio, useDebugMode } from './helpers';

useDebugMode();

/** Beantwortet Fragen, bis `done` erscheint: richtig oder (wo es geht) falsch. */
async function answerUntil(page: Page, done: Locator, wrong = false) {
  for (let i = 0; i < 30; i++) {
    const question = page.locator('[data-solution]');
    await expect(question.or(done).first()).toBeVisible();
    if (await done.isVisible()) return;
    const other = page.locator('button[data-value]:not([data-correct])').first();
    if (wrong && (await other.isVisible())) {
      await other.click();
      await expect(page.getByRole('heading', { level: 2, name: 'Leider falsch' })).toBeVisible();
      // Keine Wiederholung falscher Fragen in der Einstufung.
      await expect(page.getByText('Diese Aufgabe kommt gleich noch einmal.')).toHaveCount(0);
      await page.getByRole('button', { name: 'Weiter' }).click();
    } else {
      await answerCurrent(page);
    }
  }
  await expect(done).toBeVisible();
}

test.describe('Einstufungstest', () => {
  test('ein Kurs: Abschnitt bestanden, dann Einstieg im nächsten', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(180_000);
    await page.goto('./#/lernen');
    await page.getByRole('link', { name: 'Zum Einstufungstest' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Einstufungstest' })).toBeVisible();
    await expect(page.getByText(/^Jetzt: Einheit 1\s· /).first()).toBeVisible();
    await expectNoA11yViolations(page);

    await page.getByRole('button', { name: 'Intervalle einstufen' }).click();
    await unlockAudio(page);
    await expect(page.getByText(/^Einstufung, Abschnitt 1 \(Erste Schritte\)/)).toBeVisible();
    const passed = page.getByRole('heading', { level: 1, name: 'Abschnitt 1 sitzt!' });
    await answerUntil(page, passed);
    await expect(page.getByText('1 von 6 Abschnitten erledigt').first()).toBeVisible();
    await expectNoA11yViolations(page);

    await page.getByRole('button', { name: 'Weiter mit Abschnitt 2' }).click();
    const entry = page.getByRole('heading', { level: 1, name: 'Hier steigst du ein' });
    await answerUntil(page, entry, true);
    await expect(
      page.getByText(/In „Intervalle“ geht es für dich mit Einheit \d+ weiter/),
    ).toBeVisible();
    await expectNoA11yViolations(page);

    await page.getByRole('button', { name: 'Einstufung beenden' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Deine Einstiege' })).toBeVisible();
    await expect(
      page.getByText(/^ab Einheit \d+: .*\s· 1 von 6 Abschnitten erledigt$/),
    ).toBeVisible();
    await expectNoA11yViolations(page);

    // Erst nach der ganzen Einstufung: der Lerntag-Moment, dann der gewählte Weg.
    await page.getByRole('link', { name: 'Zum Kurs Intervalle' }).click();
    await passDayMoment(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Intervalle' })).toBeVisible();
    await expect(page.getByText('übersprungen').first()).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('alle Grundkurse: Einstieg, Kurs auslassen, beenden', async ({ page, consoleErrors }) => {
    test.setTimeout(180_000);
    await page.goto('./#/lernen/einstufung');
    await page.getByRole('button', { name: 'Einstufung starten' }).click();
    await unlockAudio(page);
    await expect(page.getByText('Einstufung · Intervalle')).toBeVisible();
    const entry = page.getByRole('heading', { level: 1, name: 'Hier steigst du ein' });
    await answerUntil(page, entry, true);
    await expect(page.getByText(/In „Intervalle“ startest du bei Einheit 1/)).toBeVisible();

    await expect(
      page.getByRole('heading', { level: 2, name: 'Als Nächstes: Tonhöhe' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Tonhöhe auslassen' }).click();
    await expect(
      page.getByRole('heading', { level: 2, name: 'Als Nächstes: Musiklehre' }),
    ).toBeVisible();
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Einstufung beenden' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Deine Einstiege' })).toBeVisible();
    await expect(
      page.getByText(/^ab Einheit 1: .*\s· 0 von 6 Abschnitten erledigt$/),
    ).toBeVisible();
    await expect(page.getByText('ausgelassen')).toBeVisible();
    await page.getByRole('link', { name: 'Zum Lernen' }).click();
    await passDayMoment(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Lernen' })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});
