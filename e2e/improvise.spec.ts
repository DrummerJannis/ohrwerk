import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { expectAllKeysOnScreen, unlockAudio } from './helpers';

/**
 * Improvisieren (D-155): Eine kleine Band spielt eine Akkordfolge im Kreis, man spielt frei dazu.
 * Die Klaviatur zeigt Tonleiter und Akkordtöne, nach dem Anhalten kommt eine ruhige Auswertung.
 */

declare global {
  interface Window {
    __ohrwerkJamAt?: (beat: number) => number;
    __ohrwerkJamPlanned?: () => number;
  }
}

/** Einstellungen vorab (Testmodus an, damit die Seite verrät, wann ein Schlag zu hören ist). */
async function seed(page: Page, state: Record<string, unknown> = {}) {
  await page.addInitScript((value) => {
    localStorage.setItem('ohrwerk.debug', '1');
    localStorage.setItem('ohrwerk.settings', JSON.stringify({ state: value, version: 14 }));
  }, state);
}

async function open(page: Page) {
  await page.goto('./#/ueben/improvisieren');
  await expect(page.getByRole('heading', { level: 1, name: 'Improvisieren' })).toBeVisible();
  await unlockAudio(page);
}

const startButton = (page: Page) => page.locator('[data-jam-start]');
const chords = (page: Page) =>
  page
    .locator('[data-jam-bar]')
    .evaluateAll((bars) => bars.map((b) => b.querySelector('span')?.textContent ?? ''));
const summary = (page: Page) => page.locator('[data-jam-summary]');
/** Wert einer Zeile der Auswertung. */
const row = (page: Page, label: string) =>
  summary(page)
    .locator('div')
    .filter({ has: page.locator('dt', { hasText: label }) })
    .locator('dd');

/**
 * Tasten mit Markierung, wie der Screenreader sie hört, aufsteigend (auf dem Handy stehen die
 * hohen Töne in der oberen Reihe zuerst).
 */
const marked = (page: Page, mark: string) =>
  page.locator('[data-midi]').evaluateAll(
    (keys, m) =>
      keys
        .filter((k) => (k.getAttribute('aria-label') ?? '').endsWith(m))
        .map((k) => Number(k.getAttribute('data-midi')))
        .sort((x, y) => x - y),
    mark,
  );

/** Spielt Töne genau auf bestimmte Schläge der laufenden Band (Zeitpunkt aus dem Testmodus). */
async function playOnBeats(page: Page, notes: readonly (readonly [beat: number, midi: number])[]) {
  await page.evaluate(async (list) => {
    for (const [beat, midi] of list) {
      const at = window.__ohrwerkJamAt?.(beat) ?? performance.now();
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, at - performance.now())));
      const key = document.querySelector(`[data-midi="${String(midi)}"]`);
      if (!key) throw new Error(`Taste ${String(midi)} fehlt`);
      const init = {
        bubbles: true,
        pointerId: 7,
        pointerType: 'mouse',
        button: 0,
        isPrimary: true,
      };
      key.dispatchEvent(new PointerEvent('pointerdown', init));
      await new Promise((resolve) => setTimeout(resolve, 60));
      key.dispatchEvent(new PointerEvent('pointerup', init));
    }
  }, notes);
}

test('vom Üben-Bereich zur Band: Akkordblatt, Tonleiter, Start und mitlaufender Takt', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await seed(page, { jamTempo: 'lively' });
  await page.goto('./#/ueben');
  await page.getByRole('link', { name: /Improvisieren/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Improvisieren' })).toBeVisible();
  await unlockAudio(page);

  // Pop in C: vier Takte mit Stufen, die Klaviatur zeigt die Dur-Pentatonik.
  expect(await chords(page)).toEqual(['C', 'G', 'Am', 'F']);
  await expect(page.getByRole('list', { name: 'Akkordfolge' }).getByRole('listitem')).toHaveCount(
    4,
  );
  await expect(page.locator('[data-jam-bar="2"]')).toHaveAttribute(
    'aria-label',
    'Takt 3: Am, Stufe vi',
  );
  expect(await marked(page, 'passt fast immer')).toEqual([
    60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84,
  ]);
  // Ohne Band klingt kein Akkord: noch keine Punkte.
  await expect(page.locator('[data-key-dot]')).toHaveCount(0);

  await startButton(page).click();
  await expect(startButton(page)).toHaveAttribute('data-playing', '');
  await expect(startButton(page)).toHaveText('Anhalten');
  await expect(page.locator('[data-jam-round]')).toHaveText('Runde 1');
  // Takt 1 ist C-Dur: Punkte auf C, E und G.
  await expect.poll(() => marked(page, 'Ton des Akkords')).toEqual([60, 64, 67, 72, 76, 79, 84]);
  // Die Band läuft weiter: Takt 2 (G-Dur) kommt, die Punkte wandern mit.
  await expect(page.locator('[data-jam-bar][data-current]')).toHaveAttribute('data-jam-bar', '1', {
    timeout: 6000,
  });
  await expect.poll(() => marked(page, 'Ton des Akkords')).toEqual([62, 67, 71, 74, 79, 83]);
  // Begleitung, Tonart und Tempo warten, bis die Band pausiert.
  await expect(page.locator('[data-jam-settings]')).toHaveCount(0);
  await expect(page.getByText('lassen sich ändern, wenn die Band pausiert')).toBeVisible();
});

test('Auswertung: passende Töne, Akkordtöne auf der Eins und der Vorschlag „weniger Hilfe“', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await seed(page, { jamTempo: 'lively' });
  await open(page);
  await startButton(page).click();
  // Auf jede Eins ein Ton des neuen Akkords (G, Am, F, wieder C), dazwischen Töne der Tonart:
  // auch das H zu F-Dur, das keine Taste hervorhebt.
  await playOnBeats(page, [
    [4.1, 71],
    [5.5, 62],
    [8.1, 69],
    [9.5, 64],
    [12.1, 65],
    [13.5, 71],
    [14.5, 72],
    [16.1, 64],
  ]);
  await startButton(page).click();
  await expect(summary(page)).toBeVisible();
  await expect(summary(page)).toHaveAttribute('data-jam-tip', 'lessHelp');
  await expect(row(page, 'Gespielte Töne')).toHaveText('8');
  await expect(row(page, 'Passend zur Band')).toHaveText('8 (100 %)');
  await expect(row(page, 'Takte mit Akkordton auf der Eins')).toHaveText('4 von 4');
  await expect(summary(page).locator('[data-jam-tip-text]')).toContainText('Hilfe „Tonleiter“');
  await expect(startButton(page)).toHaveText('Weiterspielen');

  // Weniger Hilfe: nur noch die Tonleiter, und die Band spielt gleich weiter.
  await summary(page).getByRole('button', { name: 'Mit weniger Hilfe weiterspielen' }).click();
  await expect(startButton(page)).toHaveAttribute('data-playing', '');
  await expect(summary(page)).toHaveCount(0);
  await expect(page.getByRole('radio', { name: 'Tonleiter', exact: true })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await page.waitForTimeout(400);
  await expect(page.locator('[data-key-dot]')).toHaveCount(0);
  expect(await marked(page, 'passt fast immer')).toContain(60);
  const stored = await page.evaluate(
    () =>
      (
        JSON.parse(localStorage.getItem('ohrwerk.settings') ?? '{}') as {
          state: { jamHelp: string };
        }
      ).state.jamHelp,
  );
  expect(stored).toBe('scale');
});

test('Töne neben der Tonart: ruhiger Hinweis; ohne Töne nur die Einladung mitzuspielen', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await seed(page, { jamTempo: 'lively' });
  await open(page);
  await startButton(page).click();
  await playOnBeats(
    page,
    [61, 63, 66, 68, 70, 73, 75, 78].map((midi, i) => [1 + i * 0.5, midi] as const),
  );
  await startButton(page).click();
  await expect(summary(page)).toHaveAttribute('data-jam-tip', 'stay');
  await expect(row(page, 'Passend zur Band')).toHaveText('0 (0 %)');
  await expect(summary(page)).toContainText('blau getönten Tasten');

  await startButton(page).click();
  await expect(startButton(page)).toHaveAttribute('data-playing', '');
  await page.waitForTimeout(500);
  await startButton(page).click();
  await expect(summary(page)).toHaveAttribute('data-jam-tip', 'more');
  await expect(summary(page).locator('dl')).toHaveCount(0);
  await expect(summary(page)).toContainText('ein Ton pro Takt');
});

test('Einstellungen: Blues in zwölf Takten, Tonart, Moll, Hilfe aus, Schlagzeug im Spiel', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await seed(page);
  await open(page);

  await page.getByRole('radio', { name: 'Blues', exact: true }).click();
  await expect(page.locator('[data-jam-chart]')).toHaveAttribute('data-bars', '12');
  expect(await chords(page)).toEqual([
    'C7',
    'C7',
    'C7',
    'C7',
    'F7',
    'F7',
    'C7',
    'C7',
    'G7',
    'F7',
    'C7',
    'G7',
  ]);
  await expect(page.locator('[data-jam-style-text]')).toContainText('Zwölf Takte Blues');
  const keySelect = page.getByLabel('Tonart', { exact: true });
  await keySelect.selectOption({ label: 'F-Dur' });
  expect((await chords(page))[0]).toBe('F7');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Improvisieren');
  await expect(page.getByText('Blues in F-Dur')).toBeVisible();
  // Blues-Tonleiter auf F: F, As, B, Ces/H, C, Es.
  expect(await marked(page, 'passt fast immer')).toEqual([
    60, 63, 65, 68, 70, 71, 72, 75, 77, 80, 82, 83, 84,
  ]);

  // Moll spielt in der Paralleltonart: Die Auswahl nennt Molltonarten.
  await page.getByRole('radio', { name: 'Moll', exact: true }).click();
  await expect(keySelect).toHaveValue('F');
  await expect(keySelect.locator('option:checked')).toHaveText('d-Moll');
  expect(await chords(page)).toEqual(['Dm', 'B', 'F', 'C']);

  // Hilfe aus: keine Markierung, keine Legende.
  await page.getByRole('radio', { name: 'Ohne', exact: true }).click();
  expect(await marked(page, 'passt fast immer')).toEqual([]);
  await expect(page.locator('[data-jam-legend]')).toHaveCount(0);
  await expect(page.locator('[data-jam-help-text]')).toHaveText(
    'Keine Markierung: Du hörst selbst, was passt.',
  );

  // Schlagzeug lässt sich umschalten, ohne dass die Band aufhört.
  await startButton(page).click();
  await expect(startButton(page)).toHaveAttribute('data-playing', '');
  const drums = page.getByRole('switch', { name: 'Schlagzeug' });
  await expect(drums).toBeChecked();
  await drums.click();
  await expect(drums).not.toBeChecked();
  await page.waitForTimeout(300);
  await expect(startButton(page)).toHaveAttribute('data-playing', '');
});

test('die Band spielt im Kreis weiter und verstummt beim Verlassen; Übungszeit zählt', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await seed(page, { jamTempo: 'lively' });
  await open(page);
  await startButton(page).click();
  // Pop bei 112 Schlägen: eine Runde dauert gut acht Sekunden.
  await expect(page.locator('[data-jam-round]')).toHaveText('Runde 2', { timeout: 12_000 });
  expect(await page.evaluate(() => window.__ohrwerkJamPlanned?.() ?? 0)).toBeGreaterThan(4);

  await page.getByRole('button', { name: 'Zurück zu Üben' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Üben' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => typeof window.__ohrwerkJamPlanned)).toBe('undefined');

  const read = () =>
    page.evaluate(
      () =>
        new Promise<{ type: string; durationMs: number; questions: number }[]>(
          (resolve, reject) => {
            const request = indexedDB.open('ohrwerk');
            request.onerror = () => {
              reject(new Error('DB'));
            };
            request.onsuccess = () => {
              const db = request.result;
              const all = db.transaction('sessions', 'readonly').objectStore('sessions').getAll();
              all.onsuccess = () => {
                resolve(all.result as { type: string; durationMs: number; questions: number }[]);
                db.close();
              };
              all.onerror = () => {
                reject(new Error('Sitzungen'));
              };
            };
          },
        ),
    );
  await expect
    .poll(async () => (await read()).filter((s) => s.type === 'improvise').length)
    .toBe(1);
  const [session] = (await read()).filter((s) => s.type === 'improvise');
  expect(session?.questions).toBe(0);
  expect(session?.durationMs).toBeGreaterThanOrEqual(7000);
});

for (const theme of ['light', 'dark'] as const) {
  const label = theme === 'light' ? 'hellen' : 'dunklen';
  test(`im ${label} Design ohne axe-Befund: bereit, spielend und nach der Runde`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await seed(page, { theme, jamTempo: 'lively' });
    await open(page);
    await expectNoA11yViolations(page);
    await expectAllKeysOnScreen(page);
    await startButton(page).click();
    await playOnBeats(page, [
      [0.5, 60],
      [1, 64],
      [1.5, 67],
      [2, 69],
      [2.5, 72],
      [3, 67],
      [3.5, 64],
      [4.1, 71],
    ]);
    await expectNoA11yViolations(page);
    await startButton(page).click();
    await expect(summary(page)).toBeVisible();
    await expectNoA11yViolations(page);
  });
}
