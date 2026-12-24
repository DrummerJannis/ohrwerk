import { expect, expectNoA11yViolations, test } from './fixtures';
import {
  answerAllCorrectly,
  skipHearing,
  summaryHeading,
  unlockAudio,
  useDebugMode,
} from './helpers';

useDebugMode();

test.describe('Sicherheit vor „Prüfen“ (D-137)', () => {
  test('Umentscheidungen zählen, unsichere Treffer kommen in den Rückblick und die Statistik', async ({
    page,
    consoleErrors,
  }) => {
    // Erste Einheit „Nach Gehör spielen“: Ausprobieren ist erlaubt, gezählt wird trotzdem.
    await page.goto('./#/lernen/by-ear/einen-ton-nachspielen/1');
    await unlockAudio(page);
    await skipHearing(page);
    const key = (midi: number) => page.locator(`[data-midi="${String(midi)}"]`);
    const right = page.getByRole('heading', { level: 2, name: /^Richtig/ });
    const undo = page.getByRole('button', { name: 'Zurück' });

    /** Spielt die Melodie, verwirft aber vor dem letzten Ton `misses`-mal eine Taste daneben. */
    const playWithDetours = async (misses: number) => {
      const raw = await page.locator('[data-solution]').getAttribute('data-solution');
      const melody = JSON.parse(raw ?? '[]') as number[];
      const last = melody.at(-1);
      if (last === undefined) throw new Error('keine Melodie');
      for (const note of melody.slice(0, -1)) await key(note).click();
      const detours = [last + 1, last - 1, last + 2];
      let used = 0;
      for (const detour of detours) {
        if (used === misses) break;
        if ((await key(detour).count()) === 0) continue;
        await key(detour).click();
        await undo.click();
        used += 1;
      }
      expect(used).toBe(misses);
      await key(last).click();
      await page.getByRole('button', { name: 'Prüfen' }).click();
      await expect(right).toBeVisible();
    };
    const next = async () => {
      await page.getByRole('button', { name: 'Weiter' }).click();
      await expect(right).toBeHidden();
    };

    // Erste Frage: einmal daneben und zurückgenommen – leise vermerkt.
    await playWithDetours(1);
    await expect(page.locator('[data-decision="hesitant"]')).toHaveText('Einmal umentschieden.');
    await expectNoA11yViolations(page);
    await next();

    // Zweite Frage: zweimal daneben – unsicher, kommt früher wieder.
    await playWithDetours(2);
    await expect(page.locator('[data-decision="unsure"]')).toHaveText(
      '2-mal umentschieden: noch nicht ganz sicher. Das kommt früher wieder dran.',
    );
    await next();

    // Der Rest sicher und ohne Umweg: keine Zeile mehr.
    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toBeVisible();
    const review = page.getByRole('region', { name: 'Nochmal anhören' });
    await expect(review.getByText(/^Richtig, aber erst nach einigem Hin und Her/)).toBeVisible();
    const unsure = review.locator('[data-mistake="unsure"]');
    await expect(unsure).toHaveCount(1);
    await expect(unsure.getByText('richtig, aber unsicher')).toBeVisible();
    await expect(unsure.getByRole('button', { name: /Anhören/ })).toBeVisible();
    // Ein richtiger Treffer hat nichts zum Vergleichen.
    await expect(unsure.getByRole('button', { name: /Vergleichen/ })).toHaveCount(0);

    // Statistik: Anteil sicherer Treffer bei dieser Übung.
    await page.goto('./#/statistik');
    await page.getByRole('tab', { name: 'Details' }).click();
    const details = page.getByRole('tabpanel', { name: 'Details' });
    await expect(details.getByText('Sicher getroffen')).toBeVisible();
    // Alle Treffer bis auf die zwei mit Umweg waren sicher.
    await expect(details.getByText(/^\d+ von \d+ Treffern ohne Umentscheiden$/)).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});
