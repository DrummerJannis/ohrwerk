import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { passDayMoment, unlockAudio, useDebugMode } from './helpers';

declare global {
  interface Window {
    __ohrwerkTapAt?: (seconds: number) => number;
  }
}

useDebugMode();

/** Einsätze der aktuellen Zeile in Sekunden ab Beginn des Einzählers (verrät der Testmodus). */
async function targets(page: Page): Promise<number[]> {
  const raw = await page
    .locator('[data-song-rhythm-targets]')
    .getAttribute('data-song-rhythm-targets');
  expect(raw, 'Einsätze der Zeile').toBeTruthy();
  return (raw ?? '').split(',').map(Number);
}

/**
 * Klopft die Zeile wirklich: startet die Aufnahme und plant Leertasten-Ereignisse genau auf die
 * Einsätze (einzelne verschoben), gerechnet ab dem tatsächlichen Start im Browser.
 */
async function tapLine(page: Page, shift: Record<number, number> = {}): Promise<number[]> {
  const times = await targets(page);
  await page.locator('[data-song-rhythm-tap]').click();
  await page.waitForFunction(() => window.__ohrwerkTapAt !== undefined);
  await page.evaluate(
    ({ times, shift }) => {
      const tapAt = window.__ohrwerkTapAt;
      if (!tapAt) return;
      times.forEach((time, i) => {
        const at = tapAt(time + (shift[i] ?? 0));
        window.setTimeout(
          () =>
            (document.activeElement ?? document.body).dispatchEvent(
              new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }),
            ),
          Math.max(0, at - performance.now()),
        );
      });
    },
    { times, shift },
  );
  return times;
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

const solution = (page: Page) => page.locator('[data-feedback-solution]');
const title = (page: Page) => page.locator('#feedback-title');
const notes = (page: Page) => page.locator('[data-song-rhythm-note]');

test.describe('Rhythmus im Lied (D-147)', () => {
  test('vom Liederbuch zur Runde: im Takt, Ausrutscher, Übungsversuch, Ergebnis, Tagesziel', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./#/ueben/lieder');
    await page.getByRole('link', { name: /Rhythmus im Lied/ }).click();
    await unlockAudio(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Rhythmus im Lied' })).toBeVisible();
    await expect(page.locator('[data-song-rhythm-pool]')).toContainText(
      'höchstens ein Ton danebenliegt',
    );
    // Anfangs nur der Puls im Liedtempo; ohne gemessene Latenz der Hinweis zum Messen.
    const sound = page.getByRole('radiogroup', { name: 'Beim Klopfen' });
    const tempo = page.getByRole('radiogroup', { name: 'Tempo' });
    await expect(sound.getByRole('radio', { name: 'Nur Puls' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(tempo.getByRole('radio', { name: 'Wie im Lied' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(
      page.locator('[data-song-rhythm-latency]').getByRole('link', { name: 'Latenz messen' }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Los geht’s' }).click();
    const count = page.locator('[data-song-rhythm-count]');
    await expect(count).toHaveText('0/6');
    await expect(page.locator('[data-song-rhythm-song]')).toBeFocused();
    await expect(page.locator('[data-song-rhythm-part]')).toHaveText(
      /^Abschnitt \d+\s·\s(3\/4|4\/4|6\/8)-Takt$/,
    );
    // Vor dem Klopfen gleichmäßige Punkte: Wie lang die Töne sind, verrät erst das Ergebnis.
    const line = page.locator('[data-song-rhythm-line]');
    await expect(line).toHaveAttribute('data-song-rhythm-line', 'even');

    // Zeile 1: genau im Takt.
    let total = await notes(page).count();
    await page.locator('[data-correct="true"]').click();
    await expect(title(page)).not.toHaveText(/Tönen im Takt/);
    await expect(solution(page)).toHaveText(new RegExp(`^Alle ${String(total)} Töne im Takt\\.`));
    await expect(line).toHaveAttribute('data-song-rhythm-line', 'timed');
    await expect(page.locator('[data-song-rhythm-note="hit"]')).toHaveCount(total);
    await expect(page.locator('[data-song-rhythm-tap-mark]')).toHaveCount(total);
    await expect(count).toHaveText('1/6');
    await expect(page.getByRole('button', { name: 'Weiter' })).toBeFocused();
    await page.getByRole('button', { name: 'Weiter' }).click();

    // Zeile 2: zwei Töne ausgelassen, nicht geschafft.
    await expect(count).toHaveText('1/6');
    await expect(line).toHaveAttribute('data-song-rhythm-line', 'even');
    total = await notes(page).count();
    await page.locator('[data-song-rhythm-debug-slips]').click();
    await expect(title(page)).toHaveText(`${String(total - 2)} von ${String(total)} Tönen im Takt`);
    await expect(solution(page)).toHaveText('Daneben: Ton 2 fehlt, Ton 3 fehlt.');
    await expect(page.locator('[data-song-rhythm-note="missed"]')).toHaveCount(2);
    // Für Bildschirmleser beschreibt ein Satz das Rhythmusbild Ton für Ton.
    await expect(
      page.getByText(/^Die Zeile im Takt: Ton 1: im Takt, Ton 2: fehlt, Ton 3: fehlt/),
    ).toBeAttached();
    await expect(page.getByRole('button', { name: 'So hast du geklopft' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Wie im Lied' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Unterschied hören' })).toBeVisible();
    // Abweichungen auf Wunsch, als Grafik mit Werten.
    const details = page.locator('[data-song-rhythm-details]');
    await expect(details).toHaveAttribute('aria-expanded', 'false');
    await details.click();
    await expect(details).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText('Abweichung je Einsatz')).toBeVisible();

    // Noch einmal klopfen: abbrechen geht, der zweite Versuch zählt nur zur Übung.
    await page.locator('[data-song-rhythm-again]').click();
    await expect(page.locator('#feedback-title')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Abbrechen' })).toBeVisible();
    await page.getByRole('button', { name: 'Abbrechen' }).click();
    await expect(page.locator('[data-song-rhythm-state]')).toHaveAttribute(
      'data-song-rhythm-state',
      'idle',
    );
    await page.locator('[data-correct="true"]').click();
    await expect(solution(page)).toContainText('Übungsversuch: Für die Runde zählt der erste.');
    await expect(count).toHaveText('2/6');
    await page.getByRole('button', { name: 'Weiter' }).click();

    // Zeilen 3 bis 6: im Takt.
    for (let i = 2; i < 6; i++) {
      await expect(count).toHaveText(`${String(i)}/6`);
      await page.locator('[data-correct="true"]').click();
      await expect(solution(page)).toContainText('Töne im Takt');
      await page.getByRole('button', { name: i === 5 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }

    await expect(page.locator('[data-song-rhythm-done]')).toBeVisible();
    await expect(page.locator('[data-song-rhythm-score]')).toHaveText('5 von 6 Zeilen im Takt');
    await expect(page.locator('[data-song-rhythm-review="wrong"]')).toHaveCount(1);
    await expect(page.locator('[data-song-rhythm-review="right"]')).toHaveCount(5);
    // Jeder Titel in der Rückschau führt zu seinem Lied (D-154).
    await expect(page.locator('[data-song-rhythm-review] a[href*="#/ueben/lieder/"]')).toHaveCount(
      6,
    );
    await expect(page.locator('[data-song-rhythm-review="wrong"]')).toContainText(
      `${String(total - 2)} von ${String(total)} Tönen im Takt`,
    );
    await expect(page.locator('[data-song-rhythm-tally="timing"]')).toContainText('auf dem Schlag');
    // Schon im Liedtempo mit nur dem Puls: kein Vorschlag für den nächsten Schritt.
    await expect(page.locator('[data-song-rhythm-try-next]')).toHaveCount(0);
    // Eine Runde zählt wie ein Lied fürs Tagesziel; die Sitzung kennt Zeilen und Treffer.
    await expect
      .poll(async () => (await readStore(page)).sessions)
      .toEqual([{ questions: 6, correct: 5 }]);
    expect((await readStore(page)).lessons).toBe(1);
    await page.getByRole('link', { name: 'Zum Liederbuch' }).click();
    await passDayMoment(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Liederbuch' })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('echtes Klopfen: Einzähler, Tipps per Leertaste, Rhythmusbild und Vergleich', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./#/ueben/lieder/rhythmus?seed=3');
    await unlockAudio(page);
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    await expect(page.locator('[data-song-rhythm-song]')).toBeFocused();
    const state = page.locator('[data-song-rhythm-state]');
    const times = await tapLine(page);
    expect(times.length).toBeGreaterThanOrEqual(4);
    // Erst ein Takt Einzähler, dann zählt die Aufnahme jeden Tipp mit.
    await expect(state).toHaveAttribute('data-song-rhythm-state', /countIn|recording/);
    await expect(page.getByText('Klopf den Rhythmus!')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/^\d+ Tipps?$/)).toBeVisible();
    await expect(title(page)).toBeVisible({ timeout: 30_000 });

    // Jeder Tipp ist angekommen und einem Ton zugeordnet (auch wenn der Rechner kurz hakt).
    await expect(notes(page)).toHaveCount(times.length);
    await expect(page.locator('[data-song-rhythm-tap-mark]')).toHaveCount(times.length);
    await expect(page.locator('[data-song-rhythm-note="missed"]')).toHaveCount(0);
    await expect(solution(page)).not.toContainText('fehlt');
    await expect(solution(page)).not.toContainText('zu viel');

    // Erst die eigene Fassung, dann das Original: Die Anzeige sagt, was gerade klingt.
    await page.getByRole('button', { name: 'Unterschied hören' }).click();
    await expect(page.locator('[data-song-rhythm-now]')).toHaveText('Jetzt: dein Rhythmus');
    await expect(page.locator('[data-song-rhythm-now]')).toHaveText('Jetzt: wie im Lied', {
      timeout: 30_000,
    });
    expect(consoleErrors).toEqual([]);
  });

  test('Mit Melodie und langsamer: Einstellungen bleiben, Vorschlag für den nächsten Schritt', async ({
    page,
  }) => {
    await page.goto('./#/ueben/lieder/rhythmus?seed=2');
    await unlockAudio(page);
    const sound = page.getByRole('radiogroup', { name: 'Beim Klopfen' });
    const tempo = page.getByRole('radiogroup', { name: 'Tempo' });
    await sound.getByRole('radio', { name: 'Mit Melodie' }).click();
    await tempo.getByRole('radio', { name: 'Langsamer' }).click();
    await expect(page.locator('[data-song-rhythm-sound-text]')).toContainText(
      'Die Melodie klingt beim Klopfen mit.',
    );

    await page.reload();
    await unlockAudio(page);
    await expect(sound.getByRole('radio', { name: 'Mit Melodie' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(tempo.getByRole('radio', { name: 'Langsamer' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    await expect(page.locator('[data-song-rhythm-state]')).toContainText('zur Melodie mit');
    for (let i = 0; i < 6; i++) {
      await page.locator('[data-correct="true"]').click();
      await expect(title(page)).toBeVisible();
      await page.getByRole('button', { name: i === 5 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }
    await expect(page.locator('[data-song-rhythm-score]')).toHaveText('Alle 6 Zeilen im Takt');
    // Erst die Melodie weglassen, dann das Tempo.
    await expect(page.locator('[data-song-rhythm-try-next="melody"]')).toContainText('Nur Puls');
    // Vor der neuen Runde einmal die Tagesserie, dann geht es gleich mit Zeile 1 los.
    await page.getByRole('button', { name: 'Neue Runde' }).click();
    await passDayMoment(page);
    await expect(page.locator('[data-song-rhythm-count]')).toHaveText('0/6');
    await expect(page.locator('[data-song-rhythm-song]')).toBeFocused();
  });

  test('zu finden über Üben und die Suche', async ({ page }) => {
    await page.goto('./#/ueben');
    await expect(page.getByRole('link', { name: /Rhythmus im Lied/ })).toBeVisible();
    await page.goto('./#/suche?q=nachklopfen');
    await page.getByRole('link', { name: /^Rhythmus im Lied/ }).click();
    await expect(page).toHaveURL(/#\/ueben\/lieder\/rhythmus$/);
    await unlockAudio(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Rhythmus im Lied' })).toBeVisible();
  });

  test('Barrierefreiheit: Start, Frage, Klopfen, Rückmeldung und Ergebnis', async ({ page }) => {
    await page.goto('./#/ueben/lieder/rhythmus?seed=1');
    await unlockAudio(page);
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    await expect(page.locator('[data-song-rhythm-song]')).toBeVisible();
    await expectNoA11yViolations(page);
    // Beim Klopfen: Tippfeld und Abbrechen.
    await page.locator('[data-song-rhythm-tap]').click();
    await expect(page.getByRole('button', { name: 'Abbrechen' })).toBeVisible();
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Abbrechen' }).click();
    for (let i = 0; i < 6; i++) {
      if (i === 0) await page.locator('[data-song-rhythm-debug-slips]').click();
      else await page.locator('[data-correct="true"]').click();
      await expect(title(page)).toBeVisible();
      if (i === 0) {
        await page.locator('[data-song-rhythm-details]').click();
        await expectNoA11yViolations(page);
      }
      await page.getByRole('button', { name: i === 5 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }
    await expect(page.locator('[data-song-rhythm-done]')).toBeVisible();
    await expectNoA11yViolations(page);
  });
});
