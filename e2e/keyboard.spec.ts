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

  test('nach zwei Oktaven höher bleibt eine Taste per Tab erreichbar (D-157)', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./#/sound-check');
    await unlockAudio(page);
    const up = page.getByRole('button', { name: 'Eine Oktave höher' });
    await up.click();
    await up.click();
    await expect(up).toBeDisabled();
    // Die Taste für Tab war c¹; sie liegt jetzt unterhalb der Klaviatur (c² bis c⁵). Trotzdem
    // steht genau eine Taste in der Tab-Reihenfolge, und die Pfeiltasten gehen von ihr aus.
    const tabbable = page.locator('[data-midi][tabindex="0"]');
    await expect(tabbable).toHaveCount(1);
    await expect(tabbable).toHaveAttribute('data-midi', '72');
    await tabbable.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-midi="73"]')).toBeFocused();
    await expect(tabbable).toHaveAttribute('data-midi', '73');
    expect(consoleErrors).toEqual([]);
  });

  test('alle Tasten in einer Lektion erreichbar', async ({ page, consoleErrors }) => {
    await page.goto('./#/lernen/by-ear/einen-ton-nachspielen/1');
    await unlockAudio(page);
    await skipHearing(page);
    await expectAllKeysOnScreen(page);
    const raw = await page.locator('[data-solution]').getAttribute('data-solution');
    const melody = JSON.parse(raw ?? '[]') as number[];
    // Am Handy hochkant zeigt die Klaviatur nur Melodie und Grundton-Oktave, in einer Reihe:
    // Höher liegt dann immer rechts (D-158). Am Mac passt die ganze Klaviatur in eine Reihe.
    const mobile = (page.viewportSize()?.width ?? 1000) < 600;
    await expect(page.locator('[data-core]')).toHaveCount(mobile ? 1 : 0);
    await expect(page.locator('[data-rows]')).toHaveCount(0);
    const keys = await page
      .locator('[data-midi]')
      .evaluateAll((list) => list.map((k) => Number(k.getAttribute('data-midi'))));
    for (const note of melody) expect(keys).toContain(note);
    // Eine Oktave, auf weiße Tasten gerundet (bisher mindestens anderthalb Oktaven).
    if (mobile) expect(Math.max(...keys) - Math.min(...keys)).toBeLessThanOrEqual(14);
    // Die Seite scrollt nie seitlich (oben geprüft): Klicks treffen die Tasten direkt.
    for (const note of melody) await page.locator(`[data-midi="${String(note)}"]`).click();
    await page.getByRole('button', { name: 'Prüfen' }).click();
    await expect(page.getByRole('heading', { level: 2, name: /^Richtig/ })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});
