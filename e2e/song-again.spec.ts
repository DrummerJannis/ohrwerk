import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { passDayMoment, unlockAudio, useDebugMode } from './helpers';

useDebugMode();

interface Miss {
  tool: string;
  section: number;
  note?: number;
  key?: string;
  at?: number;
}

/** Gemerkte Stellen aus IndexedDB, je Lied ohne Zeitpunkt. */
async function readMisses(page: Page): Promise<Record<string, Miss[]>> {
  return page.evaluate(
    () =>
      new Promise<Record<string, Miss[]>>((resolve, reject) => {
        const request = indexedDB.open('ohrwerk');
        request.onerror = () => {
          reject(new Error('Datenbank nicht geöffnet'));
        };
        request.onsuccess = () => {
          const tx = request.result.transaction('songProgress', 'readonly');
          const all = tx.objectStore('songProgress').getAll();
          tx.oncomplete = () => {
            request.result.close();
            const out: Record<string, Miss[]> = {};
            for (const r of all.result as { songId: string; misses?: Miss[] }[]) {
              if (!r.misses) continue;
              out[r.songId] = r.misses.map(({ tool, section, note, key }) => ({
                tool,
                section,
                ...(note === undefined ? {} : { note }),
                ...(key === undefined ? {} : { key }),
              }));
            }
            resolve(out);
          };
        };
      }),
  );
}

/**
 * Legt eine gemerkte Stelle ab, als hätte man sie verpasst, und lädt neu: Die App liest den
 * Fortschritt der Lieder beim Start (direkte Schreibvorgänge in IndexedDB sieht sie sonst nicht).
 */
async function seedMiss(page: Page, path: string, songId: string, miss: Miss) {
  await page.goto(path);
  await unlockAudio(page);
  await expect(page.getByRole('button', { name: 'Los geht’s' })).toBeEnabled();
  await page.evaluate(
    ([id, entry]) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('ohrwerk');
        request.onerror = () => {
          reject(new Error('Datenbank nicht geöffnet'));
        };
        request.onsuccess = () => {
          const tx = request.result.transaction('songProgress', 'readwrite');
          tx.objectStore('songProgress').put({
            songId: id,
            foundAt: null,
            best: {},
            resume: null,
            updatedAt: 0,
            misses: [entry],
          });
          tx.oncomplete = () => {
            request.result.close();
            resolve();
          };
          tx.onerror = () => {
            reject(new Error('Schreiben fehlgeschlagen'));
          };
        };
      }),
    [songId, { ...miss, at: 1 }] as const,
  );
  await page.reload();
  await unlockAudio(page);
}

const marker = (page: Page) => page.locator('[data-song-again]');

/** Grundton der Tonart, in der die Stelle gerade klingt. */
async function keyOf(page: Page): Promise<string> {
  const key = await page.locator('[data-song-key]').getAttribute('data-song-key');
  expect(key).toMatch(/^[A-G][#b]?$/);
  return String(key);
}

test.describe('Daneben kommt wieder (D-148)', () => {
  test('Falscher Ton: verpasst, kommt in der nächsten Runde wieder, sitzt', async ({ page }) => {
    await page.goto('./#/ueben/lieder/falscher-ton?seed=1');
    await unlockAudio(page);
    await expect(page.locator('[data-song-again-start]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    const song = page.locator('[data-wrong-note-song]');
    const answer = () =>
      page.locator('[data-wrong-note-answer]').getAttribute('data-wrong-note-answer');

    // Erste Runde: die erste Stelle verpassen, alle anderen finden.
    let missed = '';
    let missedKey = '';
    for (let i = 0; i < 6; i++) {
      await expect(page.getByRole('button', { name: 'Prüfen' })).toBeDisabled();
      await expect(marker(page)).toHaveCount(0);
      const solution = String(await answer());
      let choice = solution;
      if (i === 0) {
        missed = String(await song.getAttribute('data-wrong-note-song'));
        missedKey = await keyOf(page);
        const options = await page
          .locator('[data-wrong-note-option]')
          .evaluateAll((els) => els.map((e) => e.getAttribute('data-wrong-note-option') ?? ''));
        choice = options.find((o) => o !== solution) ?? solution;
        expect(choice).not.toBe(solution);
      }
      await page.locator(`[data-wrong-note-option="${choice}"]`).click();
      await page.getByRole('button', { name: 'Prüfen' }).click();
      await page.getByRole('button', { name: i === 5 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }
    const done = page.locator('[data-song-again-done]');
    await expect(done).toHaveText(
      'Was danebenlag, kommt in den nächsten Runden wieder, bis es sitzt.',
    );
    await expect(done).toHaveAttribute('data-settled', '0');
    await expect
      .poll(async () =>
        Object.entries(await readMisses(page)).map(([id, list]) => [id, list.map((m) => m.tool)]),
      )
      .toEqual([[missed, ['wrongNote']]]);
    // Mit der Tonart, in der sie danebenlag.
    expect((await readMisses(page))[missed]?.[0]?.key).toBe(missedKey);

    // Nächste Runde: Die Stelle kommt genau einmal wieder, mit Hinweis, und sitzt jetzt.
    await page.getByRole('button', { name: 'Neue Runde' }).click();
    await passDayMoment(page);
    let seen = 0;
    for (let i = 0; i < 6; i++) {
      await expect(page.getByRole('button', { name: 'Prüfen' })).toBeDisabled();
      if ((await marker(page).count()) > 0) {
        seen += 1;
        await expect(marker(page)).toHaveText('Lag beim letzten Mal daneben');
        await expect(song).toHaveAttribute('data-wrong-note-song', missed);
        // Dieselbe Stelle, aber in einer anderen Tonart.
        expect(await keyOf(page)).not.toBe(missedKey);
      }
      await page.locator(`[data-wrong-note-option="${String(await answer())}"]`).click();
      await page.getByRole('button', { name: 'Prüfen' }).click();
      await page.getByRole('button', { name: i === 5 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }
    expect(seen).toBe(1);
    await expect(done).toHaveText('Eine Stelle, die beim letzten Mal danebenlag, sitzt jetzt.');
    await expect(done).toHaveAttribute('data-settled', '1');
    await expect(page.locator('[data-wrong-note-review]', { hasText: 'sitzt jetzt' })).toHaveCount(
      1,
    );
    // Geschafft fällt weg: Der leere Eintrag verschwindet ganz.
    await expect.poll(() => readMisses(page)).toEqual({});
    await page.reload();
    await unlockAudio(page);
    await expect(page.getByRole('button', { name: 'Los geht’s' })).toBeEnabled();
    await expect(page.locator('[data-song-again-start]')).toHaveCount(0);
  });

  test('Stufen im Lied: der gefragte Ton kommt wieder, Hinweis am Start und in der Frage', async ({
    page,
  }) => {
    await seedMiss(page, './#/ueben/lieder/stufen', 'entchen', {
      tool: 'degrees',
      section: 0,
      note: 4,
      key: 'C',
    });
    const start = page.locator('[data-song-again-start]');
    await expect(start).toHaveText(
      'Eine Stelle, die beim letzten Mal danebenlag, kommt in dieser Runde wieder.',
    );
    await expect(start).toHaveAttribute('data-song-again-start', '1');
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    const song = page.locator('[data-song-degrees-song]');
    let seen = 0;
    for (let i = 0; i < 8; i++) {
      await expect(page.getByRole('button', { name: 'Prüfen' })).toBeDisabled();
      const solution = String(
        await page.locator('[data-song-degrees-answer]').getAttribute('data-song-degrees-answer'),
      );
      if ((await marker(page).count()) > 0) {
        seen += 1;
        await expect(song).toHaveAttribute('data-song-degrees-song', 'entchen');
        // Gefragt ist derselbe Ton wie beim letzten Mal, die Quinte, in einer anderen Tonart.
        expect(solution).toBe('5');
        expect(await keyOf(page)).not.toBe('C');
        await expectNoA11yViolations(page);
      }
      await page.locator(`[data-song-degrees-option="${solution}"]`).click();
      await page.getByRole('button', { name: 'Prüfen' }).click();
      await page.getByRole('button', { name: i === 7 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }
    expect(seen).toBe(1);
    await expect(page.locator('[data-song-again-done]')).toHaveAttribute('data-settled', '1');
    await expect.poll(() => readMisses(page)).toEqual({});
  });

  test('Grundton im Lied: wieder daneben, kommt wieder', async ({ page }) => {
    await seedMiss(page, './#/ueben/lieder/grundton', 'entchen', {
      tool: 'tonic',
      section: 0,
      key: 'G',
    });
    await expect(page.locator('[data-song-again-start]')).toHaveAttribute(
      'data-song-again-start',
      '1',
    );
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    const song = page.locator('[data-song-tonic-song]');
    let seen = 0;
    let againKey = '';
    for (let i = 0; i < 8; i++) {
      await expect(page.getByRole('button', { name: 'Prüfen' })).toBeDisabled();
      const solution = Number(
        await page.locator('[data-song-tonic-answer]').getAttribute('data-song-tonic-answer'),
      );
      let choice = solution;
      if ((await marker(page).count()) > 0) {
        seen += 1;
        await expect(song).toHaveAttribute('data-song-tonic-song', 'entchen');
        // Nicht in G, wo die Lösung schon einmal zu sehen war.
        againKey = await keyOf(page);
        expect(againKey).not.toBe('G');
        // Diesmal wieder daneben.
        choice = (solution + 1) % (await page.locator('[data-song-tonic-option]').count());
      }
      await page.locator(`[data-song-tonic-option="${String(choice)}"]`).click();
      await page.getByRole('button', { name: 'Prüfen' }).click();
      await page.getByRole('button', { name: i === 7 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }
    expect(seen).toBe(1);
    const done = page.locator('[data-song-again-done]');
    await expect(done).toHaveAttribute('data-settled', '0');
    await expect(done).toHaveText(
      'Was danebenlag, kommt in den nächsten Runden wieder, bis es sitzt.',
    );
    await expect(page.locator('[data-song-tonic-review]', { hasText: 'kam wieder' })).toHaveCount(
      1,
    );
    // Gemerkt bleibt sie, jetzt mit der neuen Tonart.
    await expect
      .poll(() => readMisses(page))
      .toEqual({ entchen: [{ tool: 'tonic', section: 0, key: againKey }] });
  });

  test('Rhythmus im Lied: die Zeile kommt wieder und sitzt', async ({ page }) => {
    await seedMiss(page, './#/ueben/lieder/rhythmus', 'entchen', {
      tool: 'rhythm',
      section: 0,
      key: 'F',
    });
    await expect(page.locator('[data-song-again-start]')).toHaveText(
      'Eine Zeile, die beim letzten Mal danebenlag, kommt in dieser Runde wieder.',
    );
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    const song = page.locator('[data-song-rhythm-song]');
    let seen = 0;
    for (let i = 0; i < 6; i++) {
      await expect(page.locator('[data-correct="true"]')).toBeVisible();
      if ((await marker(page).count()) > 0) {
        seen += 1;
        await expect(song).toHaveAttribute('data-song-rhythm-song', 'entchen');
        await expect(page.locator('[data-song-rhythm-part]')).toContainText('Abschnitt 1');
        expect(await keyOf(page)).not.toBe('F');
      }
      await page.locator('[data-correct="true"]').click();
      await page.getByRole('button', { name: i === 5 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }
    expect(seen).toBe(1);
    await expect(page.locator('[data-song-again-done]')).toHaveText(
      'Eine Zeile, die beim letzten Mal danebenlag, sitzt jetzt.',
    );
    await expect(page.locator('[data-song-rhythm-review]', { hasText: 'sitzt jetzt' })).toHaveCount(
      1,
    );
    await expect.poll(() => readMisses(page)).toEqual({});
  });

  test('Intervall im Lied: derselbe Schritt kommt in einer anderen Tonart wieder', async ({
    page,
  }) => {
    // Hänschen klein, Abschnitt 1: Der Schritt in den fünften Ton ist eine kleine Terz abwärts.
    await seedMiss(page, './#/ueben/lieder/intervall', 'haenschen', {
      tool: 'interval',
      section: 0,
      note: 4,
      key: 'D',
    });
    await expect(page.locator('[data-song-again-start]')).toHaveText(
      'Eine Stelle, die beim letzten Mal danebenlag, kommt in dieser Runde wieder.',
    );
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    const song = page.locator('[data-song-interval-song]');
    let seen = 0;
    for (let i = 0; i < 8; i++) {
      await expect(page.getByRole('button', { name: 'Prüfen' })).toBeDisabled();
      const solution = String(
        await page.locator('[data-song-interval-answer]').getAttribute('data-song-interval-answer'),
      );
      if ((await marker(page).count()) > 0) {
        seen += 1;
        await expect(song).toHaveAttribute('data-song-interval-song', 'haenschen');
        expect(solution).toBe('k3');
        expect(await keyOf(page)).not.toBe('D');
        await expectNoA11yViolations(page);
      }
      await page.locator(`[data-song-interval-option="${solution}"]`).click();
      await page.getByRole('button', { name: 'Prüfen' }).click();
      await page.getByRole('button', { name: i === 7 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }
    expect(seen).toBe(1);
    await expect(page.locator('[data-song-again-done]')).toHaveAttribute('data-settled', '1');
    await expect.poll(() => readMisses(page)).toEqual({});
  });

  test('Welches Lied?: der Anfang kommt in einer anderen Tonart wieder und sitzt', async ({
    page,
  }) => {
    // Jingle Bells am Anfang, beim letzten Mal in D-Dur nicht erkannt.
    await seedMiss(page, './#/ueben/lieder/welches-lied', 'jingle', {
      tool: 'which',
      section: 0,
      key: 'D',
    });
    await expect(page.locator('[data-song-again-start]')).toHaveText(
      'Eine Stelle, die beim letzten Mal danebenlag, kommt in dieser Runde wieder.',
    );
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    let seen = 0;
    for (let i = 0; i < 8; i++) {
      await expect(page.getByRole('button', { name: 'Prüfen' })).toBeDisabled();
      // Vor dem Prüfen verrät auch der Hinweis nicht, welches Lied es ist.
      await expect(marker(page)).toHaveCount(0);
      const solution = String(
        await page.locator('[data-song-which-answer]').getAttribute('data-song-which-answer'),
      );
      await page.locator(`[data-song-which-option="${solution}"]`).click();
      await page.getByRole('button', { name: 'Prüfen' }).click();
      await expect(page.locator('#feedback-title')).toBeVisible();
      if ((await marker(page).count()) > 0) {
        seen += 1;
        expect(solution).toBe('jingle');
        await expect(page.locator('[data-song-which-part]')).toContainText('Anfang');
        expect(await keyOf(page)).not.toBe('D');
        await expectNoA11yViolations(page);
      }
      await page.getByRole('button', { name: i === 7 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }
    expect(seen).toBe(1);
    await expect(page.locator('[data-song-again-done]')).toHaveAttribute('data-settled', '1');
    await expect.poll(() => readMisses(page)).toEqual({});
  });
});
