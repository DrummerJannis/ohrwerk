import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/**
 * Debug-Schalter an (markiert richtige Antworten mit `data-correct` und `data-solution`),
 * „Automatisch weiter“ aus: So bleibt jeder Schritt vorhersehbar.
 */
export function useDebugMode() {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('ohrwerk.debug', '1');
      if (!localStorage.getItem('ohrwerk.settings')) {
        localStorage.setItem(
          'ohrwerk.settings',
          JSON.stringify({ state: { autoAdvance: false }, version: 4 }),
        );
      }
    });
  });
}

export async function unlockAudio(page: Page) {
  const gate = page.getByRole('dialog', { name: 'Ton einschalten' });
  await expect(gate).toBeVisible();
  await gate.getByRole('button', { name: 'Tippe zum Starten' }).click();
  await expect(gate).toBeHidden();
}

export const summaryHeading = (page: Page) =>
  page.getByRole('heading', { level: 2, name: /^(Bestanden|Noch nicht ganz|Geschafft)$/ });

/** Überspringt die Hörphase, falls die Lektion eine hat. */
export async function skipHearing(page: Page) {
  const start = page.getByRole('button', { name: 'Los geht’s' });
  await expect(start.or(page.locator('[data-solution]')).first()).toBeVisible();
  if (!(await start.isVisible())) return;
  // Unter Last kann der erste Klick mit dem Aufbau der Sitzung zusammenfallen: notfalls erneut.
  await expect(async () => {
    if (await start.isVisible()) await start.click({ timeout: 2000 });
    await expect(page.locator('[data-solution]')).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 15_000 });
}

/** Beantwortet eine Frage falsch (nur Auswahl-Fragen). */
export async function answerWrong(page: Page) {
  await page.locator('[data-solution]').waitFor();
  await page.locator('button[data-value]:not([data-correct])').first().click();
  await expect(page.getByRole('heading', { level: 2, name: 'Leider falsch' })).toBeVisible();
  await page.getByRole('button', { name: 'Weiter' }).click();
}

/** Beantwortet alle Fragen richtig (Auswahl, Klaviatur oder Kette) bis zur Zusammenfassung. */
export async function answerAllCorrectly(page: Page, max = 40) {
  for (let i = 0; i < max; i++) {
    const next = page.getByRole('button', { name: 'Weiter' });
    const question = page.locator('[data-solution]');
    await expect(question.or(summaryHeading(page)).first()).toBeVisible();
    if (await summaryHeading(page).isVisible()) return;

    const solution = JSON.parse(
      (await question.getAttribute('data-solution')) ?? 'null',
    ) as unknown;
    if (typeof solution === 'number') {
      await page.locator(`[data-midi="${String(solution)}"]`).click();
      await page.getByRole('button', { name: 'Prüfen' }).click();
    } else if (Array.isArray(solution)) {
      for (let left = solution.length; left > 0; left--) {
        await page.locator('[data-correct="true"]').first().click();
      }
      await page.getByRole('button', { name: 'Prüfen' }).click();
    } else {
      await page.locator('[data-correct="true"]').click();
    }
    await expect(page.getByRole('heading', { level: 2, name: 'Richtig' })).toBeVisible();
    await next.click();
  }
  await expect(summaryHeading(page)).toBeVisible();
}
