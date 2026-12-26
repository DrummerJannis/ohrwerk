import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { passDayMoment, unlockAudio, useDebugMode } from './helpers';

useDebugMode();

/** Die Lösung der Stelle (der Debug-Schalter verrät sie): Ton ab 0 oder `none`. */
async function target(page: Page): Promise<string> {
  const value = await page
    .locator('[data-wrong-note-answer]')
    .getAttribute('data-wrong-note-answer');
  expect(value, 'Lösung der Stelle').toBeTruthy();
  return String(value);
}

/** Ein wählbarer Ton, der nicht die Lösung ist. */
async function wrongOption(page: Page, solution: string): Promise<string> {
  const options = await page
    .locator('[data-wrong-note-option]')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-wrong-note-option') ?? ''));
  const wrong = options.find((o) => o !== solution && o !== 'none');
  expect(wrong, 'falsche Wahl').toBeTruthy();
  return String(wrong);
}

/** Liest Tageswerte und Liederbuch-Sitzungen direkt aus IndexedDB. */
async function readStore(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ lessons: number; sessions: { questions: number; correct: number }[] }>(
        (resolve, reject) => {
          const request = indexedDB.open('ohrwerk');
          request.onerror = () => {
            reject(new Error('Datenbank nicht geöffnet'));
          };
          request.onsuccess = () => {
            const tx = request.result.transaction(['daily', 'sessions'], 'readonly');
            const days = tx.objectStore('daily').getAll();
            const sessions = tx.objectStore('sessions').getAll();
            tx.oncomplete = () => {
              request.result.close();
              const rows = days.result as { lessons: number }[];
              resolve({
                lessons: rows.reduce((sum, d) => sum + d.lessons, 0),
                sessions: (
                  sessions.result as {
                    type: string;
                    passed: boolean | null;
                    questions: number;
                    correct: number;
                  }[]
                )
                  .filter((s) => s.type === 'songbook' && s.passed === true)
                  .map((s) => ({ questions: s.questions, correct: s.correct })),
              });
            };
          };
        },
      ),
  );
}

test.describe('Falscher Ton (D-144)', () => {
  test('vom Üben zur Runde: finden, verpassen, Ergebnis, Tagesziel', async ({ page }) => {
    await page.goto('./#/ueben');
    await page.getByRole('link', { name: /Falscher Ton im Lied/ }).click();
    await unlockAudio(page);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Falscher Ton im Lied' }),
    ).toBeVisible();
    // Neu dabei: nur die leichten Lieder, die man ohnehin im Ohr hat.
    await expect(page.locator('[data-wrong-note-pool]')).toContainText('Dabei sind 10 Lieder.');
    const level = page.getByRole('radiogroup', { name: 'Schwierigkeit' });
    await expect(level.getByRole('radio', { name: 'Deutlich' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await level.getByRole('radio', { name: 'Fein' }).click();
    await expect(page.locator('[data-wrong-note-level-text]')).toContainText('in der Tonart');
    await level.getByRole('radio', { name: 'Deutlich' }).click();
    await expect(page.locator('[data-wrong-note-level-text]')).toContainText('Halbton daneben');

    await page.getByRole('button', { name: 'Los geht’s' }).click();
    const count = page.locator('[data-wrong-note-count]');
    await expect(count).toHaveText('0/6');
    await expect(page.getByRole('button', { name: 'Prüfen' })).toBeDisabled();

    for (let i = 0; i < 6; i++) {
      const solution = await target(page);
      const choice = i === 0 ? await wrongOption(page, solution) : solution;
      await page.locator(`[data-wrong-note-option="${choice}"]`).click();
      await expect(page.locator(`[data-wrong-note-option="${choice}"]`)).toHaveAttribute(
        'aria-checked',
        'true',
      );
      await page.getByRole('button', { name: 'Prüfen' }).click();
      const title = page.locator('#feedback-title');
      if (i === 0) {
        // Die erste Stelle hat immer einen Fehler: Lösung mit Ton und Richtung, Wahl markiert.
        await expect(title).toHaveText('Leider falsch');
        await expect(page.locator('[data-feedback-solution]')).toHaveText(
          /^Der \d+\. Ton war einen (Halbton|Ganzton) zu (hoch|tief): \S+ statt \S+\.$/,
        );
        await expect(page.locator(`[data-wrong-note-option="${solution}"]`)).toHaveAttribute(
          'data-state',
          'target',
        );
        await expect(page.locator(`[data-wrong-note-option="${choice}"]`)).toHaveAttribute(
          'data-state',
          'wrong',
        );
        await expect(page.getByRole('button', { name: 'Unterschied hören' })).toBeVisible();
      } else {
        await expect(title).not.toHaveText('Leider falsch');
      }
      await expect(count).toHaveText(`${String(i + 1)}/6`);
      await page.getByRole('button', { name: i === 5 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }

    const done = page.locator('[data-wrong-note-done]');
    await expect(done).toBeVisible();
    await expect(page.locator('[data-wrong-note-score]')).toHaveText('5 von 6 gefunden');
    await expect(page.locator('[data-wrong-note-try-fine]')).toBeVisible();
    await expect(page.locator('[data-wrong-note-review="wrong"]')).toHaveCount(1);
    await expect(page.locator('[data-wrong-note-review="right"]')).toHaveCount(5);
    // Jeder Titel in der Rückschau führt zu seinem Lied (D-154).
    await expect(page.locator('[data-wrong-note-review] a[href*="#/ueben/lieder/"]')).toHaveCount(
      6,
    );
    // Eine Runde zählt wie ein Lied fürs Tagesziel; die Sitzung kennt Stellen und Treffer.
    await expect
      .poll(async () => (await readStore(page)).sessions)
      .toEqual([{ questions: 6, correct: 5 }]);
    expect((await readStore(page)).lessons).toBe(1);
    await page.getByRole('link', { name: 'Zum Liederbuch' }).click();
    await passDayMoment(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Liederbuch' })).toBeVisible();
  });

  test('Tastatur und „Kein falscher Ton“: wandern, wählen, prüfen, weiter', async ({ page }) => {
    // Feste Runde: Die zweite Stelle („Alle meine Entchen“) stimmt ganz.
    await page.goto('./#/ueben/lieder/falscher-ton?seed=1');
    await unlockAudio(page);
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    const song = page.locator('[data-wrong-note-song]');
    await expect(song).toBeFocused();

    const options = page.locator('[data-wrong-note-option]');
    const first = options.first();
    await first.focus();
    const focused = () =>
      page.evaluate(() => document.activeElement?.getAttribute('data-wrong-note-option') ?? null);
    await page.keyboard.press('ArrowRight');
    expect(await focused()).toBe(await options.nth(1).getAttribute('data-wrong-note-option'));
    await page.keyboard.press('End');
    expect(await focused()).toBe('none');
    await page.keyboard.press('Home');
    expect(await focused()).toBe(await first.getAttribute('data-wrong-note-option'));
    // Wandern wählt nichts aus; die Leertaste wählt.
    await expect(page.locator('[data-wrong-note-option][aria-checked="true"]')).toHaveCount(0);
    const solution = await target(page);
    await page.locator(`[data-wrong-note-option="${solution}"]`).focus();
    await page.keyboard.press(' ');
    await expect(page.locator(`[data-wrong-note-option="${solution}"]`)).toHaveAttribute(
      'aria-checked',
      'true',
    );
    // Enter auf dem gewählten Ton prüft, Enter auf „Weiter“ führt zur nächsten Stelle.
    await page.keyboard.press('Enter');
    await expect(page.locator('#feedback-title')).not.toHaveText('Leider falsch');
    await expect(page.getByRole('button', { name: 'Weiter' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(song).toHaveAttribute('data-wrong-note-song', 'entchen');
    await expect(song).toBeFocused();

    expect(await target(page)).toBe('none');
    await page.getByRole('radio', { name: 'Kein falscher Ton' }).click();
    await page.getByRole('button', { name: 'Prüfen' }).click();
    await expect(page.locator('[data-feedback-solution]')).toHaveText('Diesmal stimmte jeder Ton.');
    await expect(page.locator('[data-wrong-note-option="none"]')).toHaveAttribute(
      'data-state',
      'target',
    );
  });

  test('Barrierefreiheit: Liederbuch, Start, Frage, Rückmeldung und Ergebnis', async ({ page }) => {
    await page.goto('./#/ueben/lieder');
    await expect(
      page.getByRole('link', { name: /Falscher Ton im Lied/ }),
      'Eintrag im Liederbuch',
    ).toBeVisible();
    await page.goto('./#/ueben/lieder/falscher-ton?seed=1');
    await unlockAudio(page);
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    await expect(page.locator('[data-wrong-note-song]')).toBeVisible();
    await expectNoA11yViolations(page);
    for (let i = 0; i < 6; i++) {
      const solution = await target(page);
      const choice = i === 0 ? await wrongOption(page, solution) : solution;
      await page.locator(`[data-wrong-note-option="${choice}"]`).click();
      if (i === 0) await expectNoA11yViolations(page);
      await page.getByRole('button', { name: 'Prüfen' }).click();
      await expect(page.locator('#feedback-title')).toBeVisible();
      if (i === 0) await expectNoA11yViolations(page);
      await page.getByRole('button', { name: i === 5 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }
    await expect(page.locator('[data-wrong-note-done]')).toBeVisible();
    await expectNoA11yViolations(page);
  });
});
