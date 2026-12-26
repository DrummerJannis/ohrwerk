import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { expectAllKeysOnScreen, unlockAudio } from './helpers';

/**
 * Echo (D-156): Die Band spielt im Kreis, das Klavier spielt einen Takt lang eine kurze Melodie
 * vor, im Takt danach spielt man sie nach. Jede Melodie kommt zweimal; nach jedem Nachspielen
 * kommt eine kurze Rückmeldung, nach dem Anhalten eine ruhige Auswertung.
 */

interface PhraseNote {
  beat: number;
  beats: number;
  pitch: number;
}

declare global {
  interface Window {
    __ohrwerkJamAt?: (beat: number) => number;
    __ohrwerkEchoPhrase?: (index: number) => PhraseNote[];
  }
}

/** Einstellungen vorab (Testmodus an, damit die Seite ihre Melodien und Schläge verrät). */
async function seed(page: Page, state: Record<string, unknown> = {}) {
  await page.addInitScript((value) => {
    localStorage.setItem('ohrwerk.debug', '1');
    localStorage.setItem('ohrwerk.settings', JSON.stringify({ state: value, version: 14 }));
  }, state);
}

/** Echo öffnen; `seed` legt im Testmodus die Melodien fest. */
async function open(page: Page, phraseSeed?: number) {
  await page.goto(
    phraseSeed === undefined ? './#/ueben/echo' : `./#/ueben/echo?seed=${String(phraseSeed)}`,
  );
  await expect(page.getByRole('heading', { level: 1, name: 'Echo' })).toBeVisible();
  await unlockAudio(page);
}

const startButton = (page: Page) => page.locator('[data-echo-start]');
const status = (page: Page) => page.locator('[data-echo-status]');
const result = (page: Page) => page.locator('[data-echo-result]');
const summary = (page: Page) => page.locator('[data-echo-summary]');
/** Wert einer Zeile der Auswertung. */
const row = (page: Page, label: string) =>
  summary(page)
    .locator('dl > div')
    .filter({ has: page.locator('dt', { hasText: label }) })
    .locator('dd');

/** Eine Melodie der laufenden Sitzung (nur im Testmodus). */
const phrase = (page: Page, index: number) =>
  page.evaluate((i) => window.__ohrwerkEchoPhrase?.(i) ?? [], index);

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

/** Zwei Töne, die in keiner Melodie in C vorkommen (fis, gis), auf einen Nachspiel-Takt. */
const wrongIn = (bar: number) =>
  [
    [bar * 4 + 0.5, 66],
    [bar * 4 + 1.5, 68],
  ] as const;

/** Tiefste und höchste Taste, die die Klaviatur gerade zeigt. */
const shownRange = (page: Page) =>
  page
    .locator('[data-midi]')
    .evaluateAll((keys) => keys.map((k) => Number(k.getAttribute('data-midi'))))
    .then((all) => [Math.min(...all), Math.max(...all)] as const);

/** Von einer Liste von Tasten nur die, die zu sehen sind. */
async function inView(page: Page, list: readonly number[]) {
  const [low, high] = await shownRange(page);
  return list.filter((midi) => midi >= low && midi <= high);
}

const storedSettings = (page: Page) =>
  page.evaluate(
    () =>
      (
        JSON.parse(localStorage.getItem('ohrwerk.settings') ?? '{}') as {
          state: Record<string, unknown>;
        }
      ).state,
  );

test('vom Üben-Bereich zu Echo: Rollen im Akkordblatt, Tönung, die Vorlage leuchtet beim Klingen', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await seed(page, { jamTempo: 'lively' });
  await page.goto('./#/ueben');
  await page.getByRole('link', { name: /^Echo/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Echo' })).toBeVisible();
  await unlockAudio(page);

  // Vorspielen und Nachspielen wechseln Takt für Takt, das Akkordblatt sagt es an.
  await expect(
    page.getByRole('list', { name: 'Akkordfolge mit Vorspielen und Nachspielen' }),
  ).toBeVisible();
  await expect(page.locator('[data-jam-bar="0"]')).toHaveAttribute(
    'aria-label',
    'Takt 1: C, Stufe I, das Klavier spielt vor',
  );
  await expect(page.locator('[data-jam-bar="1"]')).toHaveAttribute(
    'aria-label',
    'Takt 2: G, Stufe V, du spielst nach',
  );
  await expect(page.locator('[data-jam-bar="1"] [data-jam-caption]')).toHaveText('Du');
  // Am Handy hochkant bräuchten zwei Oktaven zwei Reihen: Dann zeigt die Klaviatur nur die Lage
  // der Melodien (e¹ bis f²) in einer Reihe, und die erste Taste trägt ihren Namen.
  const keys = page.locator('[data-midi]');
  if (test.info().project.name === 'mobile') {
    await expect(page.locator('[data-core]')).toHaveCount(1);
    await expect(page.locator('[data-rows]')).toHaveCount(0);
    expect(await shownRange(page)).toEqual([64, 77]);
    await expect(keys.first()).toHaveText('e¹');
  } else {
    await expect(page.locator('[data-core]')).toHaveCount(0);
    expect(await shownRange(page)).toEqual([60, 84]);
  }
  // Die Melodien bestehen aus der Dur-Pentatonik: Sie ist getönt.
  expect(await marked(page, 'kommt in den Melodien vor')).toEqual(
    await inView(page, [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84]),
  );

  await startButton(page).click();
  await expect(startButton(page)).toHaveAttribute('data-playing', '');
  await expect(status(page)).toHaveText('Hör zu');
  await expect(status(page)).toHaveAttribute('data-role', 'call');
  await expect(page.locator('[data-echo-phrase]')).toHaveText('Melodie 1');
  const [first] = await phrase(page, 0);
  expect(first).toBeDefined();
  // Hilfe „Tasten“: Der Ton der Vorlage leuchtet, während er klingt.
  await expect
    .poll(() => marked(page, 'klingt gerade'), { intervals: [50], timeout: 8000 })
    .toEqual([first?.pitch]);

  // Dann ist man selbst dran, und keine Taste verrät mehr etwas.
  await expect(status(page)).toHaveText('Jetzt du', { timeout: 6000 });
  await expect(status(page)).toHaveAttribute('data-role', 'response');
  expect(await marked(page, 'klingt gerade')).toEqual([]);
  // Stufe, Begleitung, Tonart und Tempo warten, bis die Band pausiert.
  await expect(page.locator('[data-echo-level]')).toHaveCount(0);
  await expect(page.locator('[data-jam-settings]')).toHaveCount(0);
  await expect(page.getByText('lassen sich ändern, wenn die Band pausiert')).toBeVisible();
});

test('genau nachgespielt, dann daneben: Rückmeldung nach jedem Nachspielen', async ({ page }) => {
  test.setTimeout(60_000);
  await seed(page, { jamTempo: 'calm' });
  await open(page, 5);
  await startButton(page).click();
  const notes = await phrase(page, 0);
  expect(notes.length).toBeGreaterThanOrEqual(2);

  // Takt 2: genau so, wie es das Klavier vorgespielt hat.
  await playOnBeats(
    page,
    notes.map((n) => [4 + n.beat, n.pitch] as const),
  );
  await expect(result(page)).toHaveAttribute('data-echo-result', 'exact', { timeout: 6000 });
  await expect(result(page)).toHaveAttribute('data-in-time', '');
  await expect(result(page)).toHaveText('Genau. Auch im Rhythmus.');
  await expect(status(page)).toHaveText('Noch einmal hören');
  await expect(status(page)).toHaveAttribute('data-attempt', '2');

  // Takt 4: schon der erste Ton daneben. Beim Nachspielen ist der Platz der Rückmeldung frei.
  await expect(status(page)).toHaveText('Noch einmal du', { timeout: 6000 });
  await expect(result(page)).toHaveCount(0);
  await expect(page.locator('[data-echo-stage] [role="status"]')).toHaveText('');
  await playOnBeats(page, wrongIn(3));
  await expect(result(page)).toHaveAttribute('data-echo-result', 'miss', { timeout: 8000 });
  await expect(result(page)).toHaveText('Daneben. Schon der erste Ton war ein anderer.');
  await expect(status(page)).toHaveText('Hör zu');
  await expect(page.locator('[data-echo-phrase]')).toHaveText('Melodie 2');

  await startButton(page).click();
  await expect(summary(page)).toHaveAttribute('data-echo-tip', 'more');
  await expect(row(page, 'Nachgespielt')).toHaveText('2 von 2');
  await expect(row(page, 'Davon genau')).toHaveText('1 (50 %)');
  await expect(row(page, 'Genau und im Rhythmus')).toHaveText('1');
  await expect(summary(page).locator('[data-echo-tip-text]')).toContainText('Schon der erste Ton');
  await expect(startButton(page)).toHaveText('Weiterspielen');
  // Die Melodie saß einmal genau: nichts zum Nachhören.
  await expect(page.locator('[data-echo-missed]')).toHaveCount(0);
});

test('Auswertung: viel daneben führt zu „Leicht“, verpasste Melodien lassen sich nachhören', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await seed(page, { jamTempo: 'lively', echoLevel: 'medium' });
  await open(page, 7);
  await startButton(page).click();
  const first = await phrase(page, 0);
  const second = await phrase(page, 1);
  // In jedem der vier Nachspiel-Takte zwei Töne, die in keiner Melodie vorkommen.
  await playOnBeats(
    page,
    [1, 3, 5, 7].flatMap((bar) => wrongIn(bar)),
  );
  // Nach dem vierten Nachspielen beginnt Melodie 3: Alles ist bewertet.
  await expect(page.locator('[data-echo-phrase]')).toHaveText('Melodie 3', { timeout: 8000 });
  await startButton(page).click();

  await expect(summary(page)).toHaveAttribute('data-echo-tip', 'easier');
  await expect(row(page, 'Nachgespielt')).toHaveText('4 von 4');
  await expect(row(page, 'Davon genau')).toHaveText('0 (0 %)');
  await expect(row(page, 'Davon fast')).toHaveText('0');
  await expect(summary(page).locator('[data-echo-tip-text]')).toContainText('Stufe „Leicht“');

  // Zum Nachhören: beide Melodien, mit ihren Tönen und beiden Versuchen.
  const missed = page.locator('[data-echo-missed-phrase]');
  await expect(missed).toHaveCount(2);
  await expect(missed.nth(0)).toContainText('Melodie 1');
  await expect(missed.nth(1)).toContainText('Melodie 2');
  const names = (await missed.nth(0).locator('[data-echo-missed-notes]').textContent()) ?? '';
  expect(names.split('\u00a0– ')).toHaveLength(first.length);
  const names2 = (await missed.nth(1).locator('[data-echo-missed-notes]').textContent()) ?? '';
  expect(names2.split('\u00a0– ')).toHaveLength(second.length);
  await expect(missed.nth(0).getByRole('img', { name: '1. Versuch: daneben' })).toBeVisible();
  await expect(missed.nth(0).getByRole('img', { name: '2. Versuch: daneben' })).toBeVisible();

  const listen = page.getByRole('button', { name: 'Melodie 1 anhören' });
  await listen.click();
  await expect(listen).toHaveAttribute('aria-pressed', 'true');
  await listen.click();
  await expect(listen).toHaveAttribute('aria-pressed', 'false');

  // Der Vorschlag mit einem Tipp: leichter, und die Band spielt gleich weiter.
  await summary(page).getByRole('button', { name: 'Leichter weiterspielen' }).click();
  await expect(startButton(page)).toHaveAttribute('data-playing', '');
  await expect(summary(page)).toHaveCount(0);
  expect((await storedSettings(page)).echoLevel).toBe('easy');
});

test('Einstellungen: Hilfe, Stufe und Blues; auf „Leicht“ ohne die verminderte Quinte', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await seed(page);
  await open(page);

  const help = page.getByRole('radiogroup', { name: 'Hilfe auf der Klaviatur' });
  await help.getByRole('radio', { name: 'Tonleiter' }).click();
  await expect(page.locator('[data-echo-legend] li')).toHaveCount(1);
  await expect(page.locator('[data-echo-help-text]')).toContainText('hörst du selbst');
  await help.getByRole('radio', { name: 'Ohne' }).click();
  expect(await marked(page, 'kommt in den Melodien vor')).toEqual([]);
  await expect(page.locator('[data-echo-legend]')).toHaveCount(0);
  await help.getByRole('radio', { name: 'Tasten' }).click();
  await expect(page.locator('[data-echo-legend] li')).toHaveCount(2);

  // Blues in F: zwölf Takte, die Rollen wechseln auch über die Zeilen hinweg.
  await page.getByRole('radio', { name: 'Blues', exact: true }).click();
  await page.getByLabel('Tonart', { exact: true }).selectOption({ label: 'F-Dur' });
  await expect(page.locator('[data-jam-chart]')).toHaveAttribute('data-bars', '12');
  await expect(page.locator('[data-jam-bar="4"] [data-jam-caption]')).toHaveText('Hören');
  await expect(page.locator('[data-jam-bar="11"] [data-jam-caption]')).toHaveText('Du');
  await expect(page.getByText('Blues in F-Dur')).toBeVisible();
  // Blues-Tonleiter auf F ohne Ces/H: Auf „Leicht“ singen die Melodien nur, was gut klingt.
  expect(await marked(page, 'kommt in den Melodien vor')).toEqual(
    await inView(page, [60, 63, 65, 68, 70, 72, 75, 77, 80, 82, 84]),
  );

  const level = page.getByRole('radiogroup', { name: 'Stufe' });
  await level.getByRole('radio', { name: 'Mittel' }).click();
  await expect(page.locator('[data-echo-level-text]')).toContainText('Drei oder vier Töne');
  await level.getByRole('radio', { name: 'Schwer' }).click();
  await expect(page.locator('[data-echo-level-text]')).toContainText('Vier oder fünf Töne');
  expect(await marked(page, 'kommt in den Melodien vor')).toEqual(
    await inView(page, [60, 63, 65, 68, 70, 71, 72, 75, 77, 80, 82, 83, 84]),
  );

  expect(await storedSettings(page)).toMatchObject({
    echoLevel: 'hard',
    echoHelp: 'keys',
    jamStyle: 'blues',
    jamKey: 'F',
  });
});

test('Verlassen: die Band verstummt, die Übungszeit zählt als Echo', async ({ page }) => {
  test.setTimeout(60_000);
  await seed(page, { jamTempo: 'lively' });
  await open(page);
  await startButton(page).click();
  // Bei 112 Schlägen beginnt Melodie 2 nach gut acht Sekunden.
  await expect(page.locator('[data-echo-phrase]')).toHaveText('Melodie 2', { timeout: 12_000 });

  await page.getByRole('button', { name: 'Zurück zu Üben' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Üben' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => typeof window.__ohrwerkJamAt)).toBe('undefined');
  await expect.poll(() => page.evaluate(() => typeof window.__ohrwerkEchoPhrase)).toBe('undefined');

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
  await expect.poll(async () => (await read()).filter((s) => s.type === 'echo').length).toBe(1);
  const [session] = (await read()).filter((s) => s.type === 'echo');
  expect(session?.questions).toBe(0);
  expect(session?.durationMs).toBeGreaterThanOrEqual(7000);
});

for (const theme of ['light', 'dark'] as const) {
  const label = theme === 'light' ? 'hellen' : 'dunklen';
  test(`im ${label} Design ohne axe-Befund: bereit, mit Rückmeldung und nach der Runde`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await seed(page, { theme, jamTempo: 'lively' });
    await open(page, 5);
    await expectNoA11yViolations(page);
    await expectAllKeysOnScreen(page);
    await startButton(page).click();
    await playOnBeats(page, wrongIn(1));
    await expect(result(page)).toHaveAttribute('data-echo-result', 'miss', { timeout: 6000 });
    await expectNoA11yViolations(page);
    await startButton(page).click();
    await expect(page.locator('[data-echo-missed]')).toBeVisible();
    await expectNoA11yViolations(page);
  });
}
