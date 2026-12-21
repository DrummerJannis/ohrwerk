import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import {
  answerAllCorrectly,
  skipHearing,
  summaryHeading,
  unlockAudio,
  useDebugMode,
} from './helpers';

useDebugMode();

async function startFirstLesson(page: Page, courseId: string) {
  await page.goto(`./#/lernen/${courseId}`);
  await page
    .getByRole('link', { name: /: Starten$/ })
    .first()
    .click();
  await unlockAudio(page);
  await skipHearing(page);
}

test.describe('Mehrstimmiges Hören', () => {
  test('erste Lektion: Töne im Klang zählen', async ({ page, consoleErrors }) => {
    await startFirstLesson(page, 'polyphony');
    await expect(page.getByText('Wie viele verschiedene Töne klingen?')).toBeVisible();
    await expectNoA11yViolations(page);
    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toHaveText('Bestanden');
    expect(consoleErrors).toEqual([]);
  });
});

test.describe('Tontechnisches Hören', () => {
  test('A/B-Vergleich: Vorspiel, selbst umschalten, Lektion bestehen', async ({
    page,
    consoleErrors,
  }) => {
    await startFirstLesson(page, 'engineering');
    await expect(page.getByText('Ist B lauter oder leiser als A?')).toBeVisible();
    const sideA = page.locator('[data-side="a"]');
    const sideB = page.locator('[data-side="b"]');
    await expect(page.getByRole('group', { name: 'Vergleich A und B' })).toBeVisible();
    // Das Vorspiel beginnt mit A …
    await expect(sideA).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Du hörst A')).toBeVisible();
    // … und wechselt nach 2,5 s zu B.
    await expect(sideB).toHaveAttribute('aria-pressed', 'true', { timeout: 6000 });
    // Selbst umschalten, per Knopf und per Taste.
    await sideA.click();
    await expect(sideA).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('b');
    await expect(sideB).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Du hörst B')).toBeVisible();
    // Freies Hören bleibt auf B, auch über das Ende des Vorspiels hinaus.
    await page.waitForTimeout(1500);
    await expect(sideB).toHaveAttribute('aria-pressed', 'true');
    await expectNoA11yViolations(page);

    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toHaveText('Bestanden');
    expect(consoleErrors).toEqual([]);
  });

  test('Lösung nennt den Effekt, Lernheft spielt Beispiele als Vergleich', async ({
    page,
    consoleErrors,
  }) => {
    await startFirstLesson(page, 'engineering');
    await page.locator('[data-correct="true"]').click();
    await expect(
      page.getByRole('heading', { level: 2, name: 'Richtig', exact: true }),
    ).toBeVisible();
    await expect(page.getByText(/B ist \d dB (lauter|leiser) als A/)).toBeVisible();

    await page.goto('./#/lernen/engineering');
    await page
      .getByRole('link', { name: /Lernheft/ })
      .first()
      .click();
    await expect(page.getByRole('heading', { name: 'Lauter oder leiser?' })).toBeVisible();
    const example = page.getByRole('button', { name: /6 dB Pegelunterschied/ });
    await example.click();
    await expect(example).toHaveClass(/bg-accent-soft/);
    await expectNoA11yViolations(page);
    expect(consoleErrors).toEqual([]);
  });
});
