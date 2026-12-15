import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { skipHearing, unlockAudio, useDebugMode } from './helpers';

useDebugMode();

/** Jede Taste liegt ganz im sichtbaren Bereich – ohne seitliches Scrollen. */
async function expectAllKeysOnScreen(page: Page) {
  const keys = page.locator('[data-midi]');
  await expect(keys.first()).toBeVisible();
  const outside = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    return [...document.querySelectorAll<HTMLElement>('[data-midi]')]
      .filter((k) => {
        const r = k.getBoundingClientRect();
        return r.left < -0.5 || r.right > vw + 0.5;
      })
      .map((k) => k.dataset.midi);
  });
  expect(outside, 'Tasten außerhalb des Bildschirms').toEqual([]);
  const pageScroll = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(pageScroll).toBeLessThanOrEqual(0);
}

test.describe('Klaviatur', () => {
  test('alle Tasten erreichbar (Sound-Check, drei Oktaven)', async ({ page, consoleErrors }) => {
    await page.goto('./#/sound-check');
    await unlockAudio(page);
    await expectAllKeysOnScreen(page);
    const mobile = (page.viewportSize()?.width ?? 1000) < 600;
    // Hochkant auf dem Handy bricht die Klaviatur in Reihen um, am Desktop bleibt eine Reihe.
    if (mobile) {
      expect(Number(await page.locator('[data-rows]').getAttribute('data-rows'))).toBeGreaterThan(
        1,
      );
    } else expect(await page.locator('[data-rows]').count()).toBe(0);
    // Tiefste und höchste Taste antippen: beide reagieren (aktive Markierung beim Halten).
    const low = page.locator('[data-midi]').first();
    const high = page.locator('[data-midi]').last();
    await low.click();
    await high.click();
    expect(consoleErrors).toEqual([]);
  });

  test('alle Tasten in einer Lektion erreichbar', async ({ page, consoleErrors }) => {
    await page.goto('./#/lernen/by-ear/einen-ton-nachspielen/1');
    await unlockAudio(page);
    await skipHearing(page);
    await expectAllKeysOnScreen(page);
    const raw = await page.locator('[data-solution]').getAttribute('data-solution');
    const melody = JSON.parse(raw ?? '[]') as number[];
    // Die Seite scrollt nie seitlich (oben geprüft): Klicks treffen die Tasten direkt.
    for (const note of melody) await page.locator(`[data-midi="${String(note)}"]`).click();
    await page.getByRole('button', { name: 'Prüfen' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Richtig' })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});
