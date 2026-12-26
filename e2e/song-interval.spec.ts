import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { passDayMoment, unlockAudio, useDebugMode } from './helpers';

useDebugMode();

/** Die Lösung der Stelle (der Debug-Schalter verrät sie): ein Intervall wie `k3` oder `r5`. */
async function target(page: Page): Promise<string> {
  const value = await page
    .locator('[data-song-interval-answer]')
    .getAttribute('data-song-interval-answer');
  expect(value, 'Lösung der Stelle').toBeTruthy();
  return String(value);
}

/** Alle Intervalle, die gerade zur Wahl stehen, vom kleinsten zum größten. */
async function options(page: Page): Promise<string[]> {
  return page
    .locator('[data-song-interval-option]')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-song-interval-option') ?? ''));
}

const option = (page: Page, id: string) => page.locator(`[data-song-interval-option="${id}"]`);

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

test.describe('Intervall im Lied (D-150)', () => {
  test('vom Üben zur Runde: knapp daneben, die zwei Töne, Ergebnis, Tagesziel', async ({
    page,
  }) => {
    await page.goto('./#/ueben');
    await page.getByRole('link', { name: /Intervall im Lied/ }).click();
    await unlockAudio(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Intervall im Lied' })).toBeVisible();
    await expect(page.locator('[data-song-interval-pool]')).toContainText(
      '8 Stellen aus verschiedenen Liedern',
    );
    // Anfangs Sekunden und Terzen, nur die Melodie.
    const level = page.getByRole('radiogroup', { name: 'Intervalle' });
    await expect(level.getByRole('radio', { name: 'bis Terz' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page.getByRole('switch', { name: 'Mit Begleitung' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    await level.getByRole('radio', { name: 'bis Oktave' }).click();
    await expect(page.locator('[data-song-interval-level-text]')).toContainText('Oktave');
    await level.getByRole('radio', { name: 'bis Terz' }).click();
    await expect(page.locator('[data-song-interval-level-text]')).toContainText('Terzen');

    await page.getByRole('button', { name: 'Los geht’s' }).click();
    const count = page.locator('[data-song-interval-count]');
    await expect(count).toHaveText('0/8');
    await expect(page.getByRole('button', { name: 'Prüfen' })).toBeDisabled();
    // Vor dem Prüfen liegen die Punkte auf einer Linie: Die Höhe verriete den Sprung.
    await expect(page.locator('[data-song-interval-line]')).toHaveAttribute(
      'data-song-interval-line',
      'flat',
    );
    await expect(page.locator('[data-song-interval-label="target"]')).toHaveText('?');

    for (let i = 0; i < 8; i++) {
      const solution = await target(page);
      const all = await options(page);
      expect(all).toEqual(['k2', 'g2', 'k3', 'g3']);
      // Beim ersten Mal knapp daneben: das Nachbarintervall, einen Halbton kleiner oder größer.
      const at = all.indexOf(solution);
      const choice = i === 0 ? String(all[at > 0 ? at - 1 : 1]) : solution;
      await option(page, choice).click();
      await expect(option(page, choice)).toHaveAttribute('aria-checked', 'true');
      await page.getByRole('button', { name: 'Prüfen' }).click();
      const title = page.locator('#feedback-title');
      if (i === 0) {
        await expect(title).toHaveText('Leider falsch');
        // Gleich danach klingen die zwei Töne für sich.
        await expect(page.locator('[data-song-interval-step]')).toHaveText('Anhalten');
        await expect(page.locator('[data-feedback-solution]')).toHaveText(
          /^Der letzte Schritt war eine (kleine|große) (Sekunde|Terz) (aufwärts|abwärts), von \S+ nach \S+\.$/,
        );
        await expect(page.locator('[data-feedback-answer]')).toContainText(
          at > 0
            ? 'Knapp daneben: Der Schritt war einen Halbton größer.'
            : 'Knapp daneben: Der Schritt war einen Halbton kleiner.',
        );
        await expect(option(page, solution)).toHaveAttribute('data-state', 'target');
        await expect(option(page, choice)).toHaveAttribute('data-state', 'wrong');
        // Die Stelle entfaltet sich zur Melodie, unter jedem Ton der Schritt in ihn hinein.
        await expect(page.locator('[data-song-interval-line]')).toHaveAttribute(
          'data-song-interval-line',
          'melody',
        );
        await expect(page.locator('[data-song-interval-label="target"]')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Unterschied hören' })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Mit deinem Intervall' })).toBeVisible();
        await expect(page.locator('[data-song-interval-whole]')).toHaveText('Ganze Stelle');
        // Die Eselsbrücke zum richtigen Intervall in seiner Richtung.
        await expect(page.getByText(/^Merkhilfe:/)).toBeVisible();
      } else {
        await expect(title).not.toHaveText('Leider falsch');
      }
      await expect(count).toHaveText(`${String(i + 1)}/8`);
      await page.getByRole('button', { name: i === 7 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }

    await expect(page.locator('[data-song-interval-done]')).toBeVisible();
    await expect(page.locator('[data-song-interval-score]')).toHaveText(
      '7 von 8 Intervallen erkannt',
    );
    await expect(page.locator('[data-song-interval-try-next]')).toContainText('bis Quinte');
    await expect(page.locator('[data-song-interval-review="wrong"]')).toHaveCount(1);
    await expect(page.locator('[data-song-interval-review="right"]')).toHaveCount(7);
    // Jeder Titel in der Rückschau führt zu seinem Lied (D-154).
    await expect(
      page.locator('[data-song-interval-review] a[href*="#/ueben/lieder/"]'),
    ).toHaveCount(8);
    // Jedes Intervall der Stufe kam zweimal dran.
    await expect(page.locator('[data-song-interval-tally]')).toHaveCount(4);
    // Eine Runde zählt wie ein Lied fürs Tagesziel; die Sitzung kennt Stellen und Treffer.
    await expect
      .poll(async () => (await readStore(page)).sessions)
      .toEqual([{ questions: 8, correct: 7 }]);
    expect((await readStore(page)).lessons).toBe(1);
    await page.getByRole('link', { name: 'Zum Liederbuch' }).click();
    await passDayMoment(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Liederbuch' })).toBeVisible();
  });

  test('Tastatur: Leertaste, Ziffern, Pfeile, Enter prüft und geht weiter', async ({ page }) => {
    await page.goto('./#/ueben/lieder/intervall?seed=1');
    await unlockAudio(page);
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    const song = page.locator('[data-song-interval-song]');
    await expect(song).toBeFocused();
    const firstSong = await song.getAttribute('data-song-interval-song');

    // Die Stelle klingt sofort; die Leertaste hält sie an und spielt sie wieder.
    const listen = page.locator('[data-song-interval-listen]');
    await expect(listen).toHaveText('Anhalten');
    await page.keyboard.press(' ');
    await expect(listen).toHaveText('Noch einmal');
    await page.keyboard.press(' ');
    await expect(listen).toHaveText('Anhalten');

    // Eine Ziffer außerhalb der Auswahl tut nichts, die Ziffer der Lösung wählt sie.
    const checked = page.locator('[data-song-interval-option][aria-checked="true"]');
    await page.keyboard.press('5');
    await expect(checked).toHaveCount(0);
    const solution = await target(page);
    const all = await options(page);
    await page.keyboard.press(String(all.indexOf(solution) + 1));
    await expect(option(page, solution)).toHaveAttribute('aria-checked', 'true');

    // Pfeile und Pos1/Ende wandern durch die Intervalle, ohne etwas zu wählen.
    const focused = () =>
      page.evaluate(
        () => document.activeElement?.getAttribute('data-song-interval-option') ?? null,
      );
    await option(page, String(all[0])).focus();
    await page.keyboard.press('ArrowRight');
    expect(await focused()).toBe(all[1]);
    await page.keyboard.press('End');
    expect(await focused()).toBe(all.at(-1));
    await page.keyboard.press('Home');
    expect(await focused()).toBe(all[0]);
    await expect(checked).toHaveCount(1);
    await expect(option(page, solution)).toHaveAttribute('aria-checked', 'true');

    // Enter auf dem gewählten Intervall prüft, Enter auf „Weiter“ führt zur nächsten Stelle.
    await option(page, solution).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#feedback-title')).not.toHaveText('Leider falsch');
    await expect(page.getByRole('button', { name: 'Weiter' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-song-interval-count]')).toHaveText('1/8');
    await expect(song).toBeFocused();
    await expect(song).not.toHaveAttribute('data-song-interval-song', String(firstSong));
  });

  test('Bis Oktave mit Begleitung: zehn Knöpfe, die 0 wählt die Oktave, Einstellung bleibt', async ({
    page,
  }) => {
    await page.goto('./#/ueben/lieder/intervall');
    await unlockAudio(page);
    const level = page.getByRole('radiogroup', { name: 'Intervalle' });
    await level.getByRole('radio', { name: 'bis Oktave' }).click();
    const chords = page.getByRole('switch', { name: 'Mit Begleitung' });
    await chords.click();
    await expect(chords).toHaveAttribute('aria-checked', 'true');

    await page.reload();
    await unlockAudio(page);
    await expect(level.getByRole('radio', { name: 'bis Oktave' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(chords).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    expect(await options(page)).toEqual([
      'k2',
      'g2',
      'k3',
      'g3',
      'r4',
      'r5',
      'k6',
      'g6',
      'k7',
      'r8',
    ]);
    // Die Knöpfe nennen das Intervall auch für Screenreader.
    await expect(page.getByRole('radio', { name: 'kleine Sexte' })).toBeVisible();
    await page.keyboard.press('0');
    await expect(option(page, 'r8')).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('1');
    await expect(option(page, 'k2')).toHaveAttribute('aria-checked', 'true');
    await expect(option(page, 'r8')).toHaveAttribute('aria-checked', 'false');
  });

  test('Große Schrift am kleinen Handy: nichts ragt aus Knöpfen oder Punktreihe', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.addInitScript(() => {
      localStorage.setItem(
        'ohrwerk.settings',
        JSON.stringify({
          state: { autoAdvance: false, fontScale: 1.5, songIntervalLevel: 'octave' },
          version: 12,
        }),
      );
    });
    await page.goto('./#/ueben/lieder/intervall?seed=4');
    await unlockAudio(page);
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    /** Inhalt, der über seinen Knopf oder seine Spalte hinausragt. */
    const overflow = () =>
      page.evaluate(() => {
        const out: string[] = [];
        for (const button of document.querySelectorAll<HTMLElement>(
          '[data-song-interval-option]',
        )) {
          const box = button.getBoundingClientRect();
          for (const part of button.querySelectorAll('span, svg')) {
            const r = part.getBoundingClientRect();
            if (r.width > 0 && (r.left < box.left - 0.5 || r.right > box.right + 0.5)) {
              out.push(`Knopf ${String(button.dataset.songIntervalOption)}`);
            }
          }
        }
        for (const label of document.querySelectorAll<HTMLElement>(
          '[data-song-interval-line] .grid > span',
        )) {
          if (!label.textContent) continue;
          const range = document.createRange();
          range.selectNodeContents(label);
          if (range.getBoundingClientRect().width > label.getBoundingClientRect().width + 0.5) {
            out.push(`„${label.textContent}“`);
          }
        }
        return out;
      });
    for (let i = 0; i < 3; i++) {
      // Zehn Knöpfe stehen hier zu viert, die letzten zwei in der Mitte.
      await expect(option(page, 'k7')).toHaveCSS('grid-column-start', '2');
      const solution = await target(page);
      const wrong = solution === 'g6' ? 'g2' : 'g6';
      await option(page, wrong).click();
      expect(await overflow()).toEqual([]);
      await page.getByRole('button', { name: 'Prüfen' }).click();
      await expect(page.locator('[data-song-interval-line]')).toHaveAttribute(
        'data-song-interval-line',
        'melody',
      );
      // Haken und Kreuz rücken unter das Kürzel, nichts läuft ineinander.
      expect(await overflow()).toEqual([]);
      await page.getByRole('button', { name: 'Weiter' }).click();
    }
  });

  test('Barrierefreiheit: Liederbuch, Start, Frage, Rückmeldung und Ergebnis', async ({ page }) => {
    await page.goto('./#/ueben/lieder');
    await expect(
      page.getByRole('link', { name: /Intervall im Lied/ }),
      'Eintrag im Liederbuch',
    ).toBeVisible();
    await page.goto('./#/ueben/lieder/intervall?seed=1');
    await unlockAudio(page);
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    await expect(page.locator('[data-song-interval-song]')).toBeVisible();
    await expectNoA11yViolations(page);
    for (let i = 0; i < 8; i++) {
      const solution = await target(page);
      const choice = i === 0 ? String((await options(page)).find((o) => o !== solution)) : solution;
      await option(page, choice).click();
      if (i === 0) await expectNoA11yViolations(page);
      await page.getByRole('button', { name: 'Prüfen' }).click();
      await expect(page.locator('#feedback-title')).toBeVisible();
      if (i === 0) await expectNoA11yViolations(page);
      await page.getByRole('button', { name: i === 7 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }
    await expect(page.locator('[data-song-interval-done]')).toBeVisible();
    await expectNoA11yViolations(page);
  });
});
