import { expect, test } from './fixtures';
import { expectAllKeysOnScreen, skipHearing, unlockAudio, useDebugMode } from './helpers';

useDebugMode();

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
    await expect(
      page.getByRole('heading', { level: 2, name: 'Richtig', exact: true }),
    ).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});
