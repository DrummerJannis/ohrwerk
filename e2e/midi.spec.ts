import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { skipHearing, solutionTaps, unlockAudio, useDebugMode } from './helpers';

declare global {
  interface Window {
    __ohrwerkFakeMidi?: {
      play(note: number, velocity?: number, at?: number): void;
      release(note: number): void;
      chord(notes: readonly number[]): void;
    };
    __ohrwerkTapAt?: (seconds: number) => number;
  }
}

useDebugMode();

/** Test-Keyboard: Töne kommen wie von einem echten MIDI-Gerät (`__ohrwerkFakeMidi`). */
function useFakeMidi() {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('ohrwerk.fakeMidi', '1');
    });
  });
}

async function midiReady(page: Page) {
  await expect
    .poll(() => page.evaluate(() => typeof window.__ohrwerkFakeMidi === 'object'))
    .toBe(true);
}

async function playNote(page: Page, note: number) {
  await page.evaluate((n) => {
    window.__ohrwerkFakeMidi?.play(n, 100);
    window.setTimeout(() => window.__ohrwerkFakeMidi?.release(n), 120);
  }, note);
}

async function connect(page: Page) {
  await page.goto('./#/einstellungen');
  const card = page.locator('[data-midi-status]');
  await card.getByRole('button', { name: 'MIDI-Keyboard verbinden' }).click();
  await expect(card).toHaveAttribute('data-midi-status', 'ready');
  await midiReady(page);
}

test.describe('MIDI-Keyboard', () => {
  test.describe('mit Test-Keyboard', () => {
    useFakeMidi();

    test('verbinden, Gerät wählen, Ton anzeigen, Klang abschalten', async ({
      page,
      consoleErrors,
    }) => {
      await page.goto('./#/einstellungen');
      await expect(page.getByRole('heading', { name: 'MIDI-Keyboard' })).toBeVisible();
      await expectNoA11yViolations(page);
      await connect(page);
      const device = page.getByLabel('Gerät');
      await expect(device).toHaveValue('all');
      await device.selectOption({ label: 'Test-Keyboard' });
      await expect(device).toHaveValue('fake');
      await expect(page.getByText('Spiel einen Ton auf deinem Keyboard')).toBeVisible();
      await playNote(page, 60);
      await expect(page.locator('[data-midi-last="60"]')).toHaveText('Zuletzt gespielt: c¹');
      const sound = page.getByRole('switch', { name: 'Töne über Ohrwerk abspielen' });
      await expect(sound).toBeChecked();
      await sound.click();
      await expect(sound).not.toBeChecked();
      await expectNoA11yViolations(page);

      // Nach dem Neuladen verbindet sich Ohrwerk von selbst wieder.
      await page.reload();
      await expect(page.locator('[data-midi-status]')).toHaveAttribute('data-midi-status', 'ready');
      expect(consoleErrors).toEqual([]);
    });

    test('Melodie nachspielen und Akkorde greifen mit dem Keyboard', async ({
      page,
      consoleErrors,
    }) => {
      test.setTimeout(120_000);
      await connect(page);

      // Nach Gehör: die Töne der Reihe nach auf dem Keyboard spielen.
      await page.goto('./#/lernen/by-ear/einen-ton-nachspielen/1');
      await unlockAudio(page);
      await skipHearing(page);
      const raw = await page.locator('[data-solution]').getAttribute('data-solution');
      const melody = JSON.parse(raw ?? '[]') as number[];
      for (const note of melody) await playNote(page, note);
      await page.getByRole('button', { name: 'Prüfen' }).click();
      await expect(page.getByRole('heading', { level: 2, name: /^Richtig/ })).toBeVisible();

      // Akkorde greifen (Springen-Test): Alle Töne zusammen anschlagen ersetzt die Auswahl.
      await page.goto('./#/lernen/chords');
      const unit7 = page.locator('li', { has: page.getByText('Einheit 7 ·') }).first();
      await unit7.locator('summary').click();
      await unit7.getByRole('link', { name: 'Springen' }).click();
      await skipHearing(page);
      let chords = 0;
      const done = page.getByText('Geschafft! Alles davor ist jetzt abgeschlossen.');
      const question = page.locator('[data-solution]');
      for (let i = 0; i < 40; i++) {
        await expect(question.or(done)).toBeVisible();
        if (await done.isVisible()) break;
        const solution = JSON.parse((await question.getAttribute('data-solution')) ?? 'null') as
          number[] | string;
        if (Array.isArray(solution)) {
          // Erst ein falscher Griff, dann der richtige: Der zweite ersetzt den ersten. Unter Last
          // hört die Klaviatur direkt nach dem Erscheinen der Frage evtl. noch nicht zu: dann
          // denselben Griff noch einmal (er ersetzt sich selbst, zählt also nicht als Umentscheidung).
          await expect(async () => {
            await page.evaluate(() => window.__ohrwerkFakeMidi?.chord([50, 53]));
            await expect(page.getByText(/^Gewählt: /)).toBeVisible({ timeout: 1500 });
          }).toPass({ timeout: 10_000 });
          await page.waitForTimeout(450);
          await page.evaluate((notes) => window.__ohrwerkFakeMidi?.chord(notes), solution);
          await page.waitForTimeout(200);
          await page.getByRole('button', { name: 'Prüfen' }).click();
          chords += 1;
        } else {
          await page.locator('[data-correct="true"]').click();
        }
        await expect(page.getByRole('heading', { level: 2, name: /^Richtig/ })).toBeVisible();
        await page.getByRole('button', { name: 'Weiter' }).click();
      }
      expect(chords).toBeGreaterThan(0);
      await expect(done).toBeVisible();
      expect(consoleErrors).toEqual([]);
    });
  });

  test.describe('Rhythmus mit Test-Keyboard', () => {
    useFakeMidi();

    test('Tappen mit Tasten oder Pads', async ({ page, consoleErrors }) => {
      test.setTimeout(90_000);
      await connect(page);
      await page.goto('./#/lernen/rhythm/puls-finden/1');
      await unlockAudio(page);
      await skipHearing(page);
      const taps = await solutionTaps(page);
      expect(taps.length).toBeGreaterThanOrEqual(16);
      await expect(page.getByText('Am MIDI-Keyboard zählt jede Taste.')).toBeVisible();
      await page.getByRole('button', { name: 'Tappen starten' }).click();
      await page.waitForFunction(() => window.__ohrwerkTapAt !== undefined);
      await page.evaluate((seconds) => {
        // Jede Note trägt ihren Zeitstempel wie bei einem echten Gerät, gerechnet ab dem
        // tatsächlichen Start der Aufnahme: kein Versatz, auch wenn der Rechner ausgelastet ist.
        const tapAt = window.__ohrwerkTapAt;
        if (!tapAt) return;
        for (const time of seconds) {
          const at = tapAt(time + 0.02);
          window.setTimeout(
            () => window.__ohrwerkFakeMidi?.play(38, 100, at),
            Math.max(0, at - performance.now()),
          );
        }
      }, taps);
      await expect(page.getByText('Jetzt!')).toBeVisible({ timeout: 10_000 });
      await expect(page.getByRole('heading', { level: 2, name: /^Richtig/ })).toBeVisible({
        timeout: 30_000,
      });
      expect(consoleErrors).toEqual([]);
    });
  });

  test('ohne Web MIDI (Safari, iPhone) gibt es keine MIDI-Einstellungen', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'requestMIDIAccess', { value: undefined });
    });
    await page.goto('./#/einstellungen');
    await expect(page.getByRole('heading', { name: 'Singen' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'MIDI-Keyboard' })).toHaveCount(0);
  });
});
