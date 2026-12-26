import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { passDayMoment, unlockAudio, useDebugMode } from './helpers';

useDebugMode();

/** Platz des Grundtons unter den Tönen zur Wahl (der Debug-Schalter verrät ihn), ab 0. */
async function target(page: Page): Promise<number> {
  const value = await page
    .locator('[data-song-tonic-answer]')
    .getAttribute('data-song-tonic-answer');
  expect(value, 'Lösung der Stelle').toBeTruthy();
  return Number(value);
}

/** Wie viele Töne gerade zur Wahl stehen. */
async function optionCount(page: Page): Promise<number> {
  return page.locator('[data-song-tonic-option]').count();
}

const option = (page: Page, index: number) =>
  page.locator(`[data-song-tonic-option="${String(index)}"]`);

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

test.describe('Grundton im Lied (D-146)', () => {
  test('vom Üben zur Runde: ausprobieren, verpassen, Ergebnis, Tagesziel', async ({ page }) => {
    await page.goto('./#/ueben');
    await page.getByRole('link', { name: /Grundton im Lied/ }).click();
    await unlockAudio(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Grundton im Lied' })).toBeVisible();
    await expect(page.locator('[data-song-tonic-pool]')).toContainText(
      'Die Hälfte endet nicht auf dem Grundton',
    );
    // Anfangs drei Töne zur Wahl, nur die Melodie.
    const level = page.getByRole('radiogroup', { name: 'Töne zur Wahl' });
    await expect(level.getByRole('radio', { name: '3 Töne' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page.getByRole('switch', { name: 'Mit Begleitung' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    await level.getByRole('radio', { name: '5 Töne' }).click();
    await expect(page.locator('[data-song-tonic-level-text]')).toContainText('Fünf Töne');
    await level.getByRole('radio', { name: '3 Töne' }).click();
    await expect(page.locator('[data-song-tonic-level-text]')).toContainText('♭3');

    await page.getByRole('button', { name: 'Los geht’s' }).click();
    const count = page.locator('[data-song-tonic-count]');
    await expect(count).toHaveText('0/8');
    await expect(page.getByRole('button', { name: 'Prüfen' })).toBeDisabled();
    // Vor dem Prüfen keine Tonart (ihr Name verriete den Grundton), die Punkte auf einer Linie.
    const part = page.locator('[data-song-tonic-part]');
    await expect(part).toHaveText(/^Abschnitt/);
    await expect(part).not.toHaveText(/-(Dur|Moll)/);
    await expect(page.locator('[data-song-tonic-line]')).toHaveAttribute(
      'data-song-tonic-line',
      'flat',
    );

    for (let i = 0; i < 8; i++) {
      const solution = await target(page);
      expect(await optionCount(page)).toBe(3);
      const choice = i === 0 ? (solution + 1) % 3 : solution;
      // Erst einen anderen Ton ausprobieren, dann umentscheiden: Das ist hier ausdrücklich erlaubt.
      await option(page, (choice + 2) % 3).click();
      await option(page, choice).click();
      await expect(option(page, choice)).toHaveAttribute('aria-checked', 'true');
      await expect(page.locator('[data-song-tonic-option][aria-checked="true"]')).toHaveCount(1);
      await page.getByRole('button', { name: 'Prüfen' }).click();
      const title = page.locator('#feedback-title');
      if (i === 0) {
        // Lösung mit Ton, Tonart und Schluss der Stelle; die Stelle entfaltet sich zur Melodie.
        await expect(title).toHaveText('Leider falsch');
        await expect(page.locator('[data-feedback-solution]')).toHaveText(
          /^Der Grundton ist \S+: Die Stelle steht in \S+-(Dur|Moll)\. Sie endet (auch auf dem Grundton|aber auf Stufe \S+)\.$/,
        );
        await expect(page.locator('[data-feedback-answer]')).toContainText(
          `Du hast Ton ${String(choice + 1)} gewählt, Stufe`,
        );
        await expect(option(page, solution)).toHaveAttribute('data-state', 'target');
        await expect(option(page, choice)).toHaveAttribute('data-state', 'wrong');
        await expect(part).toHaveText(/-(Dur|Moll)$/);
        await expect(page.locator('[data-song-tonic-line]')).toHaveAttribute(
          'data-song-tonic-line',
          'melody',
        );
        await expect(page.getByRole('button', { name: 'Unterschied hören' })).toBeVisible();
        await expect(page.locator('[data-song-tonic-confirm]')).toBeVisible();
        await expect(page.locator('[data-song-tonic-whole]')).toBeVisible();
      } else {
        await expect(title).not.toHaveText('Leider falsch');
      }
      await expect(count).toHaveText(`${String(i + 1)}/8`);
      await page.getByRole('button', { name: i === 7 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }

    await expect(page.locator('[data-song-tonic-done]')).toBeVisible();
    await expect(page.locator('[data-song-tonic-score]')).toHaveText('7 von 8 Grundtönen gefunden');
    await expect(page.locator('[data-song-tonic-try-next="three"]')).toContainText('5 Töne');
    await expect(page.locator('[data-song-tonic-review="wrong"]')).toHaveCount(1);
    await expect(page.locator('[data-song-tonic-review="right"]')).toHaveCount(7);
    // Jeder Titel in der Rückschau führt zu seinem Lied (D-154).
    await expect(page.locator('[data-song-tonic-review] a[href*="#/ueben/lieder/"]')).toHaveCount(
      8,
    );
    // Die Hälfte endet auf dem Grundton, die andere nicht; die eine Verwechslung steht dabei.
    const home = page.locator('[data-song-tonic-tally="home"]');
    const away = page.locator('[data-song-tonic-tally="away"]');
    await expect(home).toContainText('von 4');
    await expect(away).toContainText('von 4');
    await expect(page.locator('[data-song-tonic-tally="mixed"]')).toContainText('einmal Stufe');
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
    await page.goto('./#/ueben/lieder/grundton?seed=1');
    await unlockAudio(page);
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    const song = page.locator('[data-song-tonic-song]');
    await expect(song).toBeFocused();
    const firstSong = await song.getAttribute('data-song-tonic-song');
    const checked = page.locator('[data-song-tonic-option][aria-checked="true"]');

    // Eine Ziffer über der Zahl der Töne tut nichts, die Ziffer des Grundtons wählt ihn.
    await page.keyboard.press('4');
    await expect(checked).toHaveCount(0);
    const solution = await target(page);
    await page.keyboard.press(String(solution + 1));
    await expect(option(page, solution)).toHaveAttribute('aria-checked', 'true');

    // Pfeile und Pos1/Ende wandern durch die Töne, ohne etwas zu wählen.
    const focused = () =>
      page.evaluate(() => document.activeElement?.getAttribute('data-song-tonic-option') ?? null);
    await option(page, 0).focus();
    await page.keyboard.press('ArrowRight');
    expect(await focused()).toBe('1');
    await page.keyboard.press('ArrowUp');
    expect(await focused()).toBe('2');
    await page.keyboard.press('Home');
    expect(await focused()).toBe('0');
    await page.keyboard.press('End');
    expect(await focused()).toBe('2');
    await expect(checked).toHaveCount(1);
    await expect(option(page, solution)).toHaveAttribute('aria-checked', 'true');

    // Enter auf dem gewählten Ton prüft, Enter auf „Weiter“ führt zur nächsten Stelle.
    await option(page, solution).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#feedback-title')).not.toHaveText('Leider falsch');
    await expect(page.getByRole('button', { name: 'Weiter' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-song-tonic-count]')).toHaveText('1/8');
    await expect(song).toBeFocused();
    await expect(song).not.toHaveAttribute('data-song-tonic-song', String(firstSong));
  });

  test('Fünf Töne mit Begleitung: fünf Knöpfe, Einstellung bleibt', async ({ page }) => {
    await page.goto('./#/ueben/lieder/grundton');
    await unlockAudio(page);
    const level = page.getByRole('radiogroup', { name: 'Töne zur Wahl' });
    await level.getByRole('radio', { name: '5 Töne' }).click();
    const chords = page.getByRole('switch', { name: 'Mit Begleitung' });
    await chords.click();
    await expect(chords).toHaveAttribute('aria-checked', 'true');

    await page.reload();
    await unlockAudio(page);
    await expect(level.getByRole('radio', { name: '5 Töne' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(chords).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    await expect(page.locator('[data-song-tonic-option]')).toHaveCount(5);
    // Die Knöpfe nennen Platz und Lage auch für Screenreader.
    await expect(page.getByRole('radio', { name: 'Ton 1 von 5, der tiefste' })).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Ton 5 von 5, der höchste' })).toBeVisible();
    // Nach dem Prüfen nennen sie Stufe und Ton.
    const solution = await target(page);
    await option(page, solution).click();
    await page.getByRole('button', { name: 'Prüfen' }).click();
    await expect(option(page, solution)).toHaveAccessibleName(
      new RegExp(`^Ton ${String(solution + 1)}: Stufe 1, \\S+, der Grundton$`),
    );
  });

  test('Barrierefreiheit: Liederbuch, Start, Frage, Rückmeldung und Ergebnis', async ({ page }) => {
    await page.goto('./#/ueben/lieder');
    await expect(
      page.getByRole('link', { name: /Grundton im Lied/ }),
      'Eintrag im Liederbuch',
    ).toBeVisible();
    await page.goto('./#/ueben/lieder/grundton?seed=1');
    await unlockAudio(page);
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    await expect(page.locator('[data-song-tonic-song]')).toBeVisible();
    await expectNoA11yViolations(page);
    for (let i = 0; i < 8; i++) {
      const solution = await target(page);
      const choice = i === 0 ? (solution + 1) % 3 : solution;
      await option(page, choice).click();
      if (i === 0) await expectNoA11yViolations(page);
      await page.getByRole('button', { name: 'Prüfen' }).click();
      await expect(page.locator('#feedback-title')).toBeVisible();
      if (i === 0) await expectNoA11yViolations(page);
      await page.getByRole('button', { name: i === 7 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }
    await expect(page.locator('[data-song-tonic-done]')).toBeVisible();
    await expectNoA11yViolations(page);
  });
});
