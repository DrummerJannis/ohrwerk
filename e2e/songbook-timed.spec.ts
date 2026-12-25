import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { passDayMoment, unlockAudio, useDebugMode } from './helpers';

declare global {
  interface Window {
    __ohrwerkChordAt?: (beat: number) => number;
  }
}

useDebugMode();

const trainer = (page: Page) => page.locator('[data-timed-trainer]');

/** Ereigniszeit (ms), zu der ein Anschlag genau auf Liedschlag `beat` liegt (nur im Testmodus). */
async function chordAt(page: Page, beat: number): Promise<number> {
  await expect.poll(() => page.evaluate(() => typeof window.__ohrwerkChordAt)).toBe('function');
  return page.evaluate((b) => window.__ohrwerkChordAt?.(b) ?? Number.NaN, beat);
}

/** Wartet, bis die Ereigniszeit `at` (ms) gleich da ist. */
async function waitUntil(page: Page, at: number, lead = 60) {
  await page.waitForFunction((t) => performance.now() >= t, at - lead, { polling: 10 });
}

/**
 * Greift auf dem Test-Keyboard einen Dreiklang mit Anschlag auf Liedschlag `beat` plus `offset`
 * ms und lässt ihn kurz danach los – die Terz zuerst, damit der Rest eindeutig bleibt.
 */
async function grab(page: Page, notes: [number, number, number], beat: number, offset = 0) {
  const at = (await chordAt(page, beat)) + offset;
  await waitUntil(page, at);
  await page.evaluate(
    ({ notes, at }) => {
      for (const note of notes) window.__ohrwerkFakeMidi?.play(note, 90, at);
    },
    { notes, at },
  );
  await page.waitForTimeout(150);
  await page.evaluate(([root, third, fifth]) => {
    for (const note of [third, root, fifth]) window.__ohrwerkFakeMidi?.release(note);
  }, notes);
}

/** Tippt einen Akkord der Auswahl, sobald Liedschlag `beat` da ist. */
async function tapAt(page: Page, token: string, beat: number) {
  await waitUntil(page, await chordAt(page, beat), 0);
  await page.locator(`[data-timed-palette] [data-chord-value="${token}"]`).click();
}

async function connectMidi(page: Page) {
  await page.goto('./#/einstellungen');
  const card = page.locator('[data-midi-status]');
  await card.getByRole('button', { name: 'MIDI-Keyboard verbinden' }).click();
  await expect(card).toHaveAttribute('data-midi-status', 'ready');
  await expect
    .poll(() => page.evaluate(() => typeof window.__ohrwerkFakeMidi === 'object'))
    .toBe(true);
}

/** Was aus der Seite oder aus seinem Kasten ragt (wie im Test für große Schrift). */
function overflowing(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const out: string[] = [];
    if (doc.scrollWidth > doc.clientWidth) out.push(`Seite ${String(doc.scrollWidth)} px`);
    for (const el of document.querySelectorAll<HTMLElement>('main *')) {
      const text = [...el.childNodes].some(
        (n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== '',
      );
      const style = getComputedStyle(el);
      if (
        text &&
        style.display !== 'inline' &&
        style.overflowX === 'visible' &&
        el.clientWidth > 0 &&
        el.scrollWidth > el.clientWidth + 1
      ) {
        out.push(`„${el.innerText.trim().slice(0, 30)}“ ragt heraus`);
      }
    }
    return out;
  });
}

test.describe('Liederbuch: Im Takt begleiten', () => {
  test.describe('mit Test-Keyboard', () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => {
        localStorage.setItem('ohrwerk.fakeMidi', '1');
      });
    });

    test('gegriffene Akkorde zählen mit der Zeit ihres Anschlags', async ({
      page,
      consoleErrors,
    }) => {
      test.setTimeout(90_000);
      await connectMidi(page);
      // Row, Row, Row Your Boat: 6/8, Wechsel auf I (Schlag 0), V (18) und I (21).
      await page.goto('./#/ueben/lieder/row/akkorde/im-takt');
      await unlockAudio(page);
      await expect(trainer(page)).toHaveAttribute('data-timed-trainer', 'ready');
      await expect(page.locator('[data-timed-tempo]')).toHaveText('88 BPM');
      await page.locator('[data-timed-start]').click();
      await expect(trainer(page)).toHaveAttribute('data-timed-trainer', 'running');

      // Einzähler: zwei Takte zu je zwei Schlägen, groß gezählt.
      await expect(page.locator('[data-timed-count]')).toBeVisible();
      // I genau auf der Eins, V 60 ms spät (noch im Takt), I 300 ms zu früh.
      await grab(page, [60, 64, 67], 0);
      await expect(page.locator('[data-timed-sheet="live"] [data-cell="good"]')).toHaveCount(1);
      await grab(page, [55, 59, 62], 18, 60);
      await grab(page, [60, 64, 67], 21, -300);

      const done = page.locator('[data-timed-done]');
      await expect(done).toBeVisible({ timeout: 30_000 });
      await expect(page.locator('[data-timed-score]')).toHaveText('2 von 3 Wechseln im Takt');
      await expect(page.locator('[data-timed-details]')).toHaveText('1 zu früh');
      await expect(page.locator('[data-timed-tendency]')).toHaveAttribute(
        'data-timed-tendency',
        'early',
      );
      await expect(page.locator('[data-timed-verdict]')).toHaveText(
        'Die Begleitung sitzt im Takt.',
      );
      const review = page.locator('[data-timed-sheet="full"]');
      await expect(review.locator('[data-cell="good"]')).toHaveCount(2);
      await expect(review.locator('[data-cell="early"]')).toHaveCount(1);
      await expect(review.locator('[data-cell="early"]')).toContainText(/zu früh, −30\d ms/);

      // Sitzt in C-Dur: weiter in der nächsten Tonart, über den Lerntag-Moment.
      await page.getByRole('link', { name: 'In G-Dur im Takt begleiten' }).click();
      await passDayMoment(page);
      await expect(page).toHaveURL(/lieder\/row\/akkorde\/im-takt\?tonart=G$/);
      await expect(page.getByText('Row, Row, Row Your Boat · G-Dur')).toBeVisible();

      // Liedseite: Bestwert in C-Dur und der letzte Meilenstein.
      await page.goto('./#/ueben/lieder/row?tonart=C');
      await expect(page.getByRole('link', { name: /^Im Takt begleiten/ })).toContainText(
        'Sitzt im Takt in C-Dur',
      );
      const milestone = page.locator('[data-song-milestones] li').last();
      await expect(milestone).toContainText('Im Takt begleitet');
      await expect(milestone).toContainText('erreicht');
      await expect(milestone).toContainText('In C-Dur');
      expect(consoleErrors).toEqual([]);
    });

    for (const [theme, fontScale] of [
      ['dark', 1],
      ['light', 1.5],
    ] as const) {
      test(`alle Zeichen der Auswertung, ${theme === 'dark' ? 'dunkel' : 'hell mit großer Schrift'}: lesbar und ohne Überlauf`, async ({
        page,
        consoleErrors,
      }) => {
        test.setTimeout(90_000);
        await page.addInitScript(
          ({ theme, fontScale }) => {
            localStorage.setItem(
              'ohrwerk.settings',
              JSON.stringify({ state: { theme, fontScale, autoAdvance: false }, version: 4 }),
            );
          },
          { theme, fontScale },
        );
        await connectMidi(page);
        await page.goto('./#/ueben/lieder/row/akkorde/im-takt');
        await unlockAudio(page);
        await expect(trainer(page)).toHaveAttribute('data-timed-trainer', 'ready');
        expect(await overflowing(page)).toEqual([]);
        await expectNoA11yViolations(page);

        await page.locator('[data-timed-start]').click();
        // Im Takt, dazwischen ein falscher Akkord (F-Dur), dann zu spät, zuletzt verpasst.
        await grab(page, [60, 64, 67], 0);
        await expect(page.locator('[data-timed-sheet="live"] [data-cell="good"]')).toHaveCount(1);
        expect(await overflowing(page)).toEqual([]);
        await expectNoA11yViolations(page);
        await grab(page, [60, 65, 69], 9);
        await grab(page, [55, 59, 62], 18, 200);

        await expect(page.locator('[data-timed-done]')).toBeVisible({ timeout: 30_000 });
        const review = page.locator('[data-timed-sheet="full"]');
        await expect(review.locator('[data-cell="good"]')).toHaveAttribute('data-wrong', '1');
        await expect(review.locator('[data-cell="late"]')).toHaveCount(1);
        await expect(review.locator('[data-cell="missed"]')).toHaveCount(1);
        await expect(page.locator('[data-timed-details]')).toHaveText(
          '1 zu spät · 1 verpasst · 1 falscher Akkord',
        );
        await expect(page.locator('[data-timed-verdict]')).toHaveAttribute(
          'data-timed-verdict',
          'keepGoing',
        );
        expect(await overflowing(page)).toEqual([]);
        await expectNoA11yViolations(page);
        expect(consoleErrors).toEqual([]);
      });
    }
  });

  test('auf die Akkorde tippen: abbrechen, durchspielen, Auswertung, zum Lied', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(90_000);
    await page.goto('./#/ueben/lieder/row');
    await page.getByRole('link', { name: /^Im Takt begleiten/ }).click();
    await expect(page).toHaveURL(/lieder\/row\/akkorde\/im-takt\?tonart=C$/);
    await unlockAudio(page);
    await expect(page.locator('[data-timed-sheet="full"] [data-timed-line]')).not.toHaveCount(0);

    // Vorher ausprobieren: Ein Tipp lässt den Akkord klingen, zählt aber nichts.
    const tonic = page.locator('[data-timed-palette] [data-chord-value="I"]');
    await tonic.click();
    await expect(tonic).toHaveAttribute('aria-pressed', 'true');

    // Langsamer: drei Viertel des Tempos.
    await page.getByRole('switch', { name: /^Langsamer/ }).click();
    await expect(page.locator('[data-timed-tempo]')).toHaveText('66 BPM');
    await page.getByRole('switch', { name: /^Langsamer/ }).click();
    await expect(page.locator('[data-timed-tempo]')).toHaveText('88 BPM');

    // Starten mit Enter, abbrechen mit Escape: zurück auf „Los geht’s“.
    await page.locator('[data-timed-start]').focus();
    await page.keyboard.press('Enter');
    await expect(trainer(page)).toHaveAttribute('data-timed-trainer', 'running');
    await expect(page.locator('[data-timed-stop]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(trainer(page)).toHaveAttribute('data-timed-trainer', 'ready');
    await expect(page.locator('[data-timed-start]')).toBeFocused();

    // Jetzt ganz: drei Wechsel getippt.
    await page.locator('[data-timed-start]').click();
    await expect(trainer(page)).toHaveAttribute('data-timed-trainer', 'running');
    await tapAt(page, 'I', 0);
    await tapAt(page, 'V', 18);
    await tapAt(page, 'I', 21);
    const done = page.locator('[data-timed-done]');
    await expect(done).toBeVisible({ timeout: 30_000 });
    // Getippt wird von Hand: Wie genau, hängt am Rechner. Gezählt ist jeder Wechsel.
    await expect(page.locator('[data-timed-score]')).toContainText(
      /(von 3 Wechseln|Alle 3 Wechsel) im Takt/,
    );
    await expect(page.locator('[data-timed-done] [data-cell="missed"]')).toHaveCount(0);
    await expect(page.locator('[data-timed-verdict]')).not.toHaveAttribute(
      'data-timed-verdict',
      'few',
    );
    await expectNoA11yViolations(page);

    // Zum Lied (über den Lerntag-Moment): Der Durchgang steht auf der Liedseite.
    await page.getByRole('link', { name: 'Zum Lied', exact: true }).click();
    await passDayMoment(page);
    await expect(page).toHaveURL(/lieder\/row$/);
    await expect(page.getByRole('link', { name: /^Im Takt begleiten/ })).toContainText(
      /Sitzt im Takt in C-Dur|Bestes Ergebnis in C-Dur/,
    );
    expect(consoleErrors).toEqual([]);
  });

  test('zu wenig gespielt: zählt nicht, Vorschlag langsamer', async ({ page, consoleErrors }) => {
    test.setTimeout(60_000);
    await page.goto('./#/ueben/lieder/row/akkorde/im-takt?klick=aus');
    await unlockAudio(page);
    await expect(page.getByRole('switch', { name: /^Klick im Lied/ })).not.toBeChecked();
    await page.locator('[data-timed-start]').click();
    await expect(page.locator('[data-timed-done]')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('[data-timed-score]')).toHaveText('0 von 3 Wechseln im Takt');
    await expect(page.locator('[data-timed-details]')).toHaveText('3 verpasst');
    await expect(page.locator('[data-timed-verdict]')).toHaveAttribute('data-timed-verdict', 'few');
    await expect(page.locator('#day-moment-title')).toHaveCount(0);
    await page.getByRole('button', { name: 'Langsamer' }).click();
    await expect(page).toHaveURL(/im-takt\?tonart=C&tempo=langsam&klick=aus$/);
    await expect(trainer(page)).toHaveAttribute('data-timed-trainer', 'ready');
    await expect(page.getByRole('switch', { name: /^Langsamer/ })).toBeChecked();
    await expect(page.getByRole('switch', { name: /^Klick im Lied/ })).not.toBeChecked();
    expect(consoleErrors).toEqual([]);
  });

  test('Lieder ohne Begleitung und unbekannte Lieder führen zurück', async ({ page }) => {
    await page.goto('./#/ueben/lieder/jakob/akkorde/im-takt');
    await expect(page).toHaveURL(/lieder\/jakob$/);
    await page.goto('./#/ueben/lieder/gibtsnicht/akkorde/im-takt');
    await expect(page).toHaveURL(/ueben\/lieder$/);
  });

  test('Barrierefreiheit: bereit und beim Spielen', async ({ page }) => {
    await page.goto('./#/ueben/lieder/amazing/akkorde/im-takt?tonart=F');
    await unlockAudio(page);
    await expect(trainer(page)).toHaveAttribute('data-timed-trainer', 'ready');
    await expectNoA11yViolations(page);
    await page.locator('[data-timed-start]').click();
    await expect(page.locator('[data-timed-head]')).toBeVisible();
    await expectNoA11yViolations(page);
    await page.keyboard.press('Escape');
    await expect(trainer(page)).toHaveAttribute('data-timed-trainer', 'ready');
  });
});
