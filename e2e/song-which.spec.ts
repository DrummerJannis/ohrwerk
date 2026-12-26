import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { passDayMoment, unlockAudio, useDebugMode } from './helpers';

useDebugMode();

/** Das gesuchte Lied (der Debug-Schalter verrät es). */
async function target(page: Page): Promise<string> {
  const value = await page
    .locator('[data-song-which-answer]')
    .getAttribute('data-song-which-answer');
  expect(value, 'Lösung der Stelle').toBeTruthy();
  return String(value);
}

/** Die vier Lieder zur Wahl, in der Reihenfolge der Knöpfe. */
async function options(page: Page): Promise<string[]> {
  return page
    .locator('[data-song-which-option]')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-song-which-option') ?? ''));
}

const option = (page: Page, id: string) => page.locator(`[data-song-which-option="${id}"]`);

interface Store {
  lessons: number;
  sessions: { questions: number; correct: number }[];
  misses: Record<string, { tool: string; section: number; key?: string }[]>;
}

/** Tageswerte, Liederbuch-Sitzungen und gemerkte Stellen direkt aus IndexedDB. */
async function readStore(page: Page): Promise<Store> {
  return page.evaluate(
    () =>
      new Promise<Store>((resolve, reject) => {
        const request = indexedDB.open('ohrwerk');
        request.onerror = () => {
          reject(new Error('Datenbank nicht geöffnet'));
        };
        request.onsuccess = () => {
          const tx = request.result.transaction(['daily', 'sessions', 'songProgress'], 'readonly');
          const days = tx.objectStore('daily').getAll();
          const sessions = tx.objectStore('sessions').getAll();
          const songs = tx.objectStore('songProgress').getAll();
          tx.oncomplete = () => {
            request.result.close();
            const misses: Store['misses'] = {};
            for (const r of songs.result as {
              songId: string;
              misses?: { tool: string; section: number; key?: string }[];
            }[]) {
              if (r.misses)
                misses[r.songId] = r.misses.map(({ tool, section, key }) => ({
                  tool,
                  section,
                  ...(key === undefined ? {} : { key }),
                }));
            }
            resolve({
              lessons: (days.result as { lessons: number }[]).reduce((s, d) => s + d.lessons, 0),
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
              misses,
            });
          };
        };
      }),
  );
}

test.describe('Welches Lied? (D-153)', () => {
  test('vom Üben zur Runde: daneben, Unterschied, ganzes Lied, Ergebnis, Tagesziel', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.goto('./#/ueben');
    // Auf „Üben“ steht es im neuen Abschnitt „Mit Liedern“, gleich nach dem Liederbuch.
    const songs = page.locator('section', {
      has: page.getByRole('heading', { name: 'Mit Liedern' }),
    });
    await expect(songs.getByRole('link').nth(1)).toContainText('Welches Lied?');
    await songs.getByRole('link', { name: /Welches Lied\?/ }).click();
    await unlockAudio(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Welches Lied?' })).toBeVisible();
    await expect(page.locator('[data-song-which-pool]')).toContainText(
      '8 Stellen aus verschiedenen Liedern, je vier Lieder zur Wahl.',
    );
    // Anfangs die Melodie vom Anfang der Lieder.
    const sound = page.getByRole('radiogroup', { name: 'Was klingt' });
    const place = page.getByRole('radiogroup', { name: 'Stelle' });
    await expect(sound.getByRole('radio', { name: 'Melodie' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(place.getByRole('radio', { name: 'Anfang' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await sound.getByRole('radio', { name: 'Nur Rhythmus' }).click();
    await expect(page.locator('[data-song-which-sound-text]')).toContainText('auf einer Höhe');
    await sound.getByRole('radio', { name: 'Melodie' }).click();
    await expect(page.locator('[data-song-which-sound-text]')).toContainText('wie im Lied');

    await page.getByRole('button', { name: 'Los geht’s' }).click();
    const count = page.locator('[data-song-which-count]');
    await expect(count).toHaveText('0/8');
    await expect(page.getByRole('button', { name: 'Prüfen' })).toBeDisabled();
    // Vor dem Prüfen verrät nichts das Lied: keine Höhe, kein Titel, keine Tonart.
    const title = page.locator('[data-song-which-title]');
    await expect(title).toHaveText('Welches Lied ist das?');
    await expect(page.locator('[data-song-which-part]')).toHaveText('Anfang');
    await expect(page.locator('[data-song-which-line]')).toHaveAttribute(
      'data-song-which-line',
      'flat',
    );

    const seen = new Set<string>();
    let first = '';
    let firstChoice = '';
    for (let i = 0; i < 8; i++) {
      const solution = await target(page);
      const all = await options(page);
      expect(all).toHaveLength(4);
      expect(new Set(all).size).toBe(4);
      expect(all).toContain(solution);
      // Jede Stelle kommt aus einem anderen Lied.
      expect(seen.has(solution)).toBe(false);
      seen.add(solution);
      const choice = i === 0 ? String(all.find((o) => o !== solution)) : solution;
      await option(page, choice).click();
      await expect(option(page, choice)).toHaveAttribute('aria-checked', 'true');
      await page.getByRole('button', { name: 'Prüfen' }).click();
      const feedback = page.locator('#feedback-title');
      if (i === 0) {
        first = solution;
        firstChoice = choice;
        await expect(feedback).toHaveText('Leider falsch');
        await expect(page.locator('[data-feedback-solution]')).toHaveText(
          /^Das war „.+“, Anfang in [A-Ha-h][a-z]*-(Dur|Moll)\.$/,
        );
        await expect(page.locator('[data-feedback-answer]')).toHaveText(/^Du hast „.+“ gewählt\.$/);
        await expect(option(page, solution)).toHaveAttribute('data-state', 'target');
        await expect(option(page, choice)).toHaveAttribute('data-state', 'wrong');
        await expect(title).toHaveAttribute('data-song-which-title', solution);
        await expect(title).not.toHaveText('Welches Lied ist das?');
        // Gleich danach klingt die Stelle wie im Lied, und sie entfaltet sich zur Melodie.
        const root = page.locator('[data-song-which-playing]');
        await expect(root).toHaveAttribute('data-song-which-playing', 'whole');
        await expect(page.locator('[data-song-which-line]')).toHaveAttribute(
          'data-song-which-line',
          'melody',
        );
        await expect(page.getByRole('button', { name: 'Anfang deiner Wahl' })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Wie im Lied' })).toBeVisible();
        // „Wie gefragt“ gibt es nur, wenn die Frage anders klang als das Lied.
        await expect(page.locator('[data-song-which-asked]')).toHaveCount(0);
        // Das ganze Lied lässt sich anhören und anhalten.
        const whole = page.locator('[data-song-which-song]');
        await expect(whole).toHaveText('Ganzes Lied');
        await whole.click();
        await expect(whole).toHaveText('Anhalten');
        await whole.click();
        await expect(whole).toHaveText('Ganzes Lied');
        // Erst der Anfang der eigenen Wahl, dann die Stelle.
        await page.getByRole('button', { name: 'Unterschied hören' }).click();
        await expect(page.locator('[data-song-which-now]')).toHaveText(
          'Jetzt: der Anfang deiner Wahl',
        );
        await expect(page.locator('[data-song-which-now]')).toHaveText(
          'Jetzt: die Stelle wie im Lied',
          { timeout: 20_000 },
        );
      } else {
        await expect(feedback).not.toHaveText('Leider falsch');
        // Auch nach einem Treffer lässt sich die Stelle wie im Lied hören.
        await expect(page.getByRole('button', { name: 'Wie im Lied' })).toBeVisible();
      }
      await expect(count).toHaveText(`${String(i + 1)}/8`);
      await page.getByRole('button', { name: i === 7 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }

    await expect(page.locator('[data-song-which-done]')).toBeVisible();
    await expect(page.locator('[data-song-which-score]')).toHaveText('7 von 8 Liedern erkannt');
    await expect(page.locator('[data-song-which-try-next]')).toContainText('Nur Töne');
    await expect(page.locator('[data-song-which-review="wrong"]')).toHaveCount(1);
    await expect(page.locator('[data-song-which-review="right"]')).toHaveCount(7);
    await expect(page.locator('[data-song-which-review="wrong"]')).toContainText('deine Antwort:');
    // Was danebenlag, kommt wieder.
    await expect(page.locator('[data-song-again-done]')).toBeVisible();
    // Eine Runde zählt wie ein Lied fürs Tagesziel; die Sitzung kennt Stellen und Treffer.
    await expect
      .poll(async () => (await readStore(page)).sessions)
      .toEqual([{ questions: 8, correct: 7 }]);
    const store = await readStore(page);
    expect(store.lessons).toBe(1);
    expect(Object.keys(store.misses)).toEqual([first]);
    const misses = store.misses[first] ?? [];
    expect(misses).toHaveLength(1);
    expect(misses[0]).toMatchObject({ tool: 'which', section: 0 });
    expect(misses[0]?.key).toMatch(/^[A-G][#b]?$/);
    expect(firstChoice).not.toBe(first);
    // Jeder Titel in der Rückschau führt zu seinem Lied.
    await expect(
      page.locator('[data-song-which-review="wrong"]').getByRole('link'),
    ).toHaveAttribute('href', new RegExp(`#/ueben/lieder/${first}$`));
    await page.getByRole('link', { name: 'Zum Liederbuch' }).click();
    await passDayMoment(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Liederbuch' })).toBeVisible();
  });

  test('Tastatur: Leertaste, Ziffern, Pfeile, Enter prüft und geht weiter', async ({ page }) => {
    await page.goto('./#/ueben/lieder/welches-lied?seed=1');
    await unlockAudio(page);
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    const title = page.locator('[data-song-which-title]');
    await expect(title).toBeFocused();
    const firstSolution = await target(page);

    // Die Stelle klingt sofort; die Leertaste hält sie an und spielt sie wieder.
    const listen = page.locator('[data-song-which-listen]');
    await expect(listen).toHaveText('Anhalten');
    await page.keyboard.press(' ');
    await expect(listen).toHaveText('Noch einmal');
    await page.keyboard.press(' ');
    await expect(listen).toHaveText('Anhalten');

    // Eine Ziffer außerhalb der Auswahl tut nichts, die Ziffer der Lösung wählt sie.
    const checked = page.locator('[data-song-which-option][aria-checked="true"]');
    await page.keyboard.press('5');
    await expect(checked).toHaveCount(0);
    const all = await options(page);
    await page.keyboard.press(String(all.indexOf(firstSolution) + 1));
    await expect(option(page, firstSolution)).toHaveAttribute('aria-checked', 'true');

    // Pfeile und Pos1/Ende wandern durch die Lieder, ohne etwas zu wählen.
    const focused = () =>
      page.evaluate(() => document.activeElement?.getAttribute('data-song-which-option') ?? null);
    await option(page, String(all[0])).focus();
    await page.keyboard.press('ArrowDown');
    expect(await focused()).toBe(all[1]);
    await page.keyboard.press('End');
    expect(await focused()).toBe(all[3]);
    await page.keyboard.press('Home');
    expect(await focused()).toBe(all[0]);
    await expect(checked).toHaveCount(1);

    // Enter auf dem gewählten Lied prüft, Enter auf „Weiter“ führt zur nächsten Stelle.
    await option(page, firstSolution).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#feedback-title')).not.toHaveText('Leider falsch');
    await expect(page.getByRole('button', { name: 'Weiter' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-song-which-count]')).toHaveText('1/8');
    await expect(title).toBeFocused();
    expect(await target(page)).not.toBe(firstSolution);
  });

  test('Nur Rhythmus, mittendrin: Einstellung bleibt, „Wie gefragt“ nach dem Prüfen', async ({
    page,
  }) => {
    await page.goto('./#/ueben/lieder/welches-lied');
    await unlockAudio(page);
    await page
      .getByRole('radiogroup', { name: 'Was klingt' })
      .getByRole('radio', { name: 'Nur Rhythmus' })
      .click();
    await page
      .getByRole('radiogroup', { name: 'Stelle' })
      .getByRole('radio', { name: 'Mittendrin' })
      .click();
    await expect(page.locator('[data-song-which-place-text]')).toContainText('Mitte');

    await page.reload();
    await unlockAudio(page);
    await expect(page.getByRole('radio', { name: 'Nur Rhythmus' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page.getByRole('radio', { name: 'Mittendrin' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    // Mittendrin: nie der Anfang eines Liedes.
    await expect(page.locator('[data-song-which-part]')).toHaveText(/^Abschnitt \d+ und \d+$/);
    await expect(page.getByText('Nur der Rhythmus verrät das Lied.')).toBeVisible();
    const solution = await target(page);
    await option(page, solution).click();
    await page.getByRole('button', { name: 'Prüfen' }).click();
    await expect(page.locator('#feedback-title')).not.toHaveText('Leider falsch');
    await expect(page.locator('[data-feedback-solution]')).toHaveText(
      /^Das war „.+“, Abschnitt \d+ und \d+ in .+\.$/,
    );
    const asked = page.locator('[data-song-which-asked]');
    await expect(asked).toHaveText('Wie gefragt');
    await asked.click();
    await expect(asked).toHaveText('Anhalten');
    await expect(page.locator('[data-song-which-playing]')).toHaveAttribute(
      'data-song-which-playing',
      'question',
    );
  });

  test('Große Schrift am kleinen Handy: lange Titel brechen in ihren Knöpfen um', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.addInitScript(() => {
      localStorage.setItem(
        'ohrwerk.settings',
        JSON.stringify({ state: { autoAdvance: false, fontScale: 1.5 }, version: 12 }),
      );
    });
    await page.goto('./#/ueben/lieder/welches-lied?seed=4');
    await unlockAudio(page);
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    /** Inhalt, der über seinen Knopf hinausragt. */
    const overflow = () =>
      page.evaluate(() => {
        const out: string[] = [];
        for (const button of document.querySelectorAll<HTMLElement>('[data-song-which-option]')) {
          const box = button.getBoundingClientRect();
          for (const part of button.querySelectorAll('span, svg')) {
            const r = part.getBoundingClientRect();
            if (r.width > 0 && (r.left < box.left - 0.5 || r.right > box.right + 0.5)) {
              out.push(`Knopf ${String(button.dataset.songWhichOption)}`);
            }
          }
        }
        const doc = document.documentElement;
        if (doc.scrollWidth > doc.clientWidth) out.push(`Seite ${String(doc.scrollWidth)} px`);
        return out;
      });
    for (let i = 0; i < 3; i++) {
      const solution = await target(page);
      const wrong = String((await options(page)).find((o) => o !== solution));
      await option(page, wrong).click();
      expect(await overflow()).toEqual([]);
      await page.getByRole('button', { name: 'Prüfen' }).click();
      await expect(page.locator('[data-song-which-line]')).toHaveAttribute(
        'data-song-which-line',
        'melody',
      );
      // Haken und Kreuz stehen vor dem Titel, nichts ragt heraus.
      expect(await overflow()).toEqual([]);
      await page.getByRole('button', { name: 'Weiter' }).click();
    }
  });

  test('Barrierefreiheit: Liederbuch, Start, Frage, Rückmeldung und Ergebnis', async ({ page }) => {
    await page.goto('./#/ueben/lieder');
    // Im Liederbuch steht es bei „Ohne Klavier“ an erster Stelle.
    const noPiano = page.locator('section', {
      has: page.getByRole('heading', { name: 'Ohne Klavier' }),
    });
    await expect(noPiano.getByRole('link').first()).toContainText('Welches Lied?');
    await page.goto('./#/ueben/lieder/welches-lied?seed=1');
    await unlockAudio(page);
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    await expect(page.locator('[data-song-which-title]')).toBeVisible();
    await expectNoA11yViolations(page);
    for (let i = 0; i < 8; i++) {
      const solution = await target(page);
      const choice = i === 0 ? String((await options(page)).find((o) => o !== solution)) : solution;
      await option(page, choice).click();
      if (i === 0) await expectNoA11yViolations(page);
      await page.getByRole('button', { name: 'Prüfen' }).click();
      await expect(page.locator('#feedback-title')).toBeVisible();
      if (i === 0) {
        // Die Knöpfe nennen nach dem Prüfen, welches Lied richtig war und welches gewählt.
        await expect(page.getByRole('radio', { name: /, richtig$/ })).toHaveCount(1);
        await expect(page.getByRole('radio', { name: /, deine Wahl$/ })).toHaveCount(1);
        await expectNoA11yViolations(page);
      }
      await page.getByRole('button', { name: i === 7 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }
    await expect(page.locator('[data-song-which-done]')).toBeVisible();
    await expectNoA11yViolations(page);
  });
});
