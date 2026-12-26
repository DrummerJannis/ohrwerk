import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { passDayMoment, unlockAudio, useDebugMode } from './helpers';

useDebugMode();

/** Die Lösung der Stelle (der Debug-Schalter verrät sie): eine Stufe wie `5` oder `b3`. */
async function target(page: Page): Promise<string> {
  const value = await page
    .locator('[data-song-degrees-answer]')
    .getAttribute('data-song-degrees-answer');
  expect(value, 'Lösung der Stelle').toBeTruthy();
  return String(value);
}

/** Alle Stufen, die gerade zur Wahl stehen. */
async function options(page: Page): Promise<string[]> {
  return page
    .locator('[data-song-degrees-option]')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-song-degrees-option') ?? ''));
}

/** Eine wählbare Stufe, die nicht die Lösung ist. */
async function wrongOption(page: Page, solution: string): Promise<string> {
  const wrong = (await options(page)).find((o) => o !== solution);
  expect(wrong, 'falsche Wahl').toBeTruthy();
  return String(wrong);
}

/** Ziffer einer Stufe auf der Tastatur: `b3` liegt auf der 3. */
const digitOf = (degree: string) => degree.replace(/[b#]/, '');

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

test.describe('Stufen im Lied (D-145)', () => {
  test('vom Üben zur Runde: wählen, verpassen, Ergebnis, Tagesziel', async ({ page }) => {
    await page.goto('./#/ueben');
    await page.getByRole('link', { name: /Stufen im Lied/ }).click();
    await unlockAudio(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Stufen im Lied' })).toBeVisible();
    await expect(page.locator('[data-song-degrees-pool]')).toContainText(
      '8 Stellen aus verschiedenen Liedern',
    );
    // Anfangs nur die Töne des Grundakkords, mit Begleitung.
    const level = page.getByRole('radiogroup', { name: 'Stufen' });
    await expect(level.getByRole('radio', { name: '1 · 3 · 5' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page.getByRole('switch', { name: 'Mit Begleitung' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await level.getByRole('radio', { name: '1–7' }).click();
    await expect(page.locator('[data-song-degrees-level-text]')).toContainText('Leitton 7');
    await level.getByRole('radio', { name: '1 · 3 · 5' }).click();
    await expect(page.locator('[data-song-degrees-level-text]')).toContainText('Grundakkords');

    await page.getByRole('button', { name: 'Los geht’s' }).click();
    const count = page.locator('[data-song-degrees-count]');
    await expect(count).toHaveText('0/8');
    await expect(page.getByRole('button', { name: 'Prüfen' })).toBeDisabled();
    // Vor dem Prüfen liegen die Punkte auf einer Linie: Die Höhe verriete die Stufe.
    await expect(page.locator('[data-song-degrees-line]')).toHaveAttribute(
      'data-song-degrees-line',
      'flat',
    );

    for (let i = 0; i < 8; i++) {
      const solution = await target(page);
      expect(await options(page)).toHaveLength(3);
      const choice = i === 0 ? await wrongOption(page, solution) : solution;
      await page.locator(`[data-song-degrees-option="${choice}"]`).click();
      await expect(page.locator(`[data-song-degrees-option="${choice}"]`)).toHaveAttribute(
        'aria-checked',
        'true',
      );
      await page.getByRole('button', { name: 'Prüfen' }).click();
      const title = page.locator('#feedback-title');
      if (i === 0) {
        // Lösung mit Stufe, Ton und Tonart; die Stelle entfaltet sich zur Melodie mit Stufen.
        await expect(title).toHaveText('Leider falsch');
        await expect(page.locator('[data-feedback-solution]')).toHaveText(
          /^Die Melodie blieb auf Stufe \S+ stehen: \S+ in \S+-(Dur|Moll)\.$/,
        );
        await expect(page.locator(`[data-song-degrees-option="${solution}"]`)).toHaveAttribute(
          'data-state',
          'target',
        );
        await expect(page.locator(`[data-song-degrees-option="${choice}"]`)).toHaveAttribute(
          'data-state',
          'wrong',
        );
        await expect(page.locator('[data-song-degrees-line]')).toHaveAttribute(
          'data-song-degrees-line',
          'melody',
        );
        await expect(page.locator('[data-song-degrees-label="target"]')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Unterschied hören' })).toBeVisible();
        await expect(page.locator('[data-song-degrees-whole]')).toBeVisible();
      } else {
        await expect(title).not.toHaveText('Leider falsch');
      }
      await expect(count).toHaveText(`${String(i + 1)}/8`);
      await page.getByRole('button', { name: i === 7 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }

    await expect(page.locator('[data-song-degrees-done]')).toBeVisible();
    await expect(page.locator('[data-song-degrees-score]')).toHaveText('7 von 8 Stufen erkannt');
    await expect(page.locator('[data-song-degrees-try-next]')).toContainText('1–5');
    await expect(page.locator('[data-song-degrees-review="wrong"]')).toHaveCount(1);
    await expect(page.locator('[data-song-degrees-review="right"]')).toHaveCount(7);
    // Jeder Titel in der Rückschau führt zu seinem Lied (D-154).
    await expect(page.locator('[data-song-degrees-review] a[href*="#/ueben/lieder/"]')).toHaveCount(
      8,
    );
    expect(await page.locator('[data-song-degrees-tally]').count()).toBeGreaterThan(0);
    // Eine Runde zählt wie ein Lied fürs Tagesziel; die Sitzung kennt Stellen und Treffer.
    await expect
      .poll(async () => (await readStore(page)).sessions)
      .toEqual([{ questions: 8, correct: 7 }]);
    expect((await readStore(page)).lessons).toBe(1);
    await page.getByRole('link', { name: 'Zum Liederbuch' }).click();
    await passDayMoment(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Liederbuch' })).toBeVisible();
  });

  test('Tastatur: Ziffern wählen, Pfeile wandern, Enter prüft und geht weiter', async ({
    page,
  }) => {
    await page.goto('./#/ueben/lieder/stufen?seed=1');
    await unlockAudio(page);
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    const song = page.locator('[data-song-degrees-song]');
    await expect(song).toBeFocused();
    const firstSong = await song.getAttribute('data-song-degrees-song');
    const checked = page.locator('[data-song-degrees-option][aria-checked="true"]');

    // Eine Ziffer außerhalb der Auswahl tut nichts, die Ziffer der Lösung wählt sie.
    await page.keyboard.press('2');
    await expect(checked).toHaveCount(0);
    const solution = await target(page);
    await page.keyboard.press(digitOf(solution));
    await expect(page.locator(`[data-song-degrees-option="${solution}"]`)).toHaveAttribute(
      'aria-checked',
      'true',
    );

    // Pfeile und Pos1/Ende wandern durch die Stufen, ohne etwas zu wählen.
    const all = await options(page);
    const focused = () =>
      page.evaluate(() => document.activeElement?.getAttribute('data-song-degrees-option') ?? null);
    await page.locator(`[data-song-degrees-option="${String(all[0])}"]`).focus();
    await page.keyboard.press('ArrowRight');
    expect(await focused()).toBe(all[1]);
    await page.keyboard.press('End');
    expect(await focused()).toBe(all.at(-1));
    await page.keyboard.press('Home');
    expect(await focused()).toBe(all[0]);
    await expect(checked).toHaveCount(1);
    await expect(page.locator(`[data-song-degrees-option="${solution}"]`)).toHaveAttribute(
      'aria-checked',
      'true',
    );

    // Enter auf der gewählten Stufe prüft, Enter auf „Weiter“ führt zur nächsten Stelle.
    await page.locator(`[data-song-degrees-option="${solution}"]`).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#feedback-title')).not.toHaveText('Leider falsch');
    await expect(page.getByRole('button', { name: 'Weiter' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-song-degrees-count]')).toHaveText('1/8');
    await expect(song).toBeFocused();
    await expect(song).not.toHaveAttribute('data-song-degrees-song', String(firstSong));
  });

  test('Alle Stufen ohne Begleitung: sieben Knöpfe, Einstellung bleibt', async ({ page }) => {
    await page.goto('./#/ueben/lieder/stufen');
    await unlockAudio(page);
    const level = page.getByRole('radiogroup', { name: 'Stufen' });
    await level.getByRole('radio', { name: '1–7' }).click();
    const chords = page.getByRole('switch', { name: 'Mit Begleitung' });
    await chords.click();
    await expect(chords).toHaveAttribute('aria-checked', 'false');

    await page.reload();
    await unlockAudio(page);
    await expect(level.getByRole('radio', { name: '1–7' })).toHaveAttribute('aria-checked', 'true');
    await expect(chords).toHaveAttribute('aria-checked', 'false');
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    await expect(page.locator('[data-song-degrees-option]')).toHaveCount(7);
    // Die Knöpfe nennen die Stufe auch für Screenreader.
    await expect(page.getByRole('radio', { name: 'Stufe 1' })).toBeVisible();
  });

  test('Barrierefreiheit: Liederbuch, Start, Frage, Rückmeldung und Ergebnis', async ({ page }) => {
    await page.goto('./#/ueben/lieder');
    await expect(
      page.getByRole('link', { name: /Stufen im Lied/ }),
      'Eintrag im Liederbuch',
    ).toBeVisible();
    await page.goto('./#/ueben/lieder/stufen?seed=1');
    await unlockAudio(page);
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    await expect(page.locator('[data-song-degrees-song]')).toBeVisible();
    await expectNoA11yViolations(page);
    for (let i = 0; i < 8; i++) {
      const solution = await target(page);
      const choice = i === 0 ? await wrongOption(page, solution) : solution;
      await page.locator(`[data-song-degrees-option="${choice}"]`).click();
      if (i === 0) await expectNoA11yViolations(page);
      await page.getByRole('button', { name: 'Prüfen' }).click();
      await expect(page.locator('#feedback-title')).toBeVisible();
      if (i === 0) await expectNoA11yViolations(page);
      await page.getByRole('button', { name: i === 7 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }
    await expect(page.locator('[data-song-degrees-done]')).toBeVisible();
    await expectNoA11yViolations(page);
  });
});
