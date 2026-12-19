import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import {
  answerAllCorrectly,
  skipHearing,
  summaryHeading,
  unlockAudio,
  useDebugMode,
} from './helpers';

declare global {
  interface Window {
    __ohrwerkFakeMic?: { sing(midi: number | null): void };
  }
}

useDebugMode();

// Test-Mikrofon: Ein Oszillator „singt“, was der Test über `__ohrwerkFakeMic` vorgibt.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('ohrwerk.fakeMic', '1');
  });
});

async function sing(page: Page, midi: number | null) {
  await expect
    .poll(() => page.evaluate(() => typeof window.__ohrwerkFakeMic === 'object'))
    .toBe(true);
  await page.evaluate((m) => window.__ohrwerkFakeMic?.sing(m), midi);
}

/** Zieltöne der aktuellen Frage aus der Testmodus-Lösung. */
async function targets(page: Page): Promise<number[]> {
  const raw = await page.locator('[data-solution]').getAttribute('data-solution');
  const solution = JSON.parse(raw ?? 'null') as { notes: { midi: number }[] };
  return solution.notes.map((n) => n.midi);
}

/** Frei singen: „Singen“ drücken, jeden Ton gut eine halbe Sekunde halten, dann still sein. */
async function singFree(page: Page, notes: readonly number[]) {
  await page.getByRole('button', { name: 'Singen', exact: true }).click();
  await expect(page.locator('[data-sing="recording"]')).toBeVisible();
  for (const midi of notes) {
    await sing(page, midi + 0.1);
    await page.waitForTimeout(700);
    await sing(page, null);
    await page.waitForTimeout(150);
  }
}

/** Einen Ton aufnehmen lassen, bis der Assistent ihn erkannt hat. */
async function captureNote(page: Page, midi: number) {
  await page.getByRole('button', { name: 'Aufnehmen' }).click();
  await expect(page.getByText('Halte den Ton …')).toBeVisible();
  await sing(page, midi);
  await expect(page.locator(`[data-found="${midi}"]`)).toBeVisible({ timeout: 10_000 });
  await sing(page, null);
}

test.describe('Singen', () => {
  test('Stimmumfang messen, speichern und in den Einstellungen sehen', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(90_000);
    await page.goto('./#/ueben');
    await page.getByRole('link', { name: 'Stimmumfang messen' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Stimmumfang messen' })).toBeVisible();
    await expect(page.getByText(/^Noch nicht gemessen\./)).toBeVisible();
    await unlockAudio(page);
    await expect(page.getByText('Am besten mit Kopfhörern')).toBeVisible();
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Mikrofon einschalten' }).click();

    // Tief: G (43), live angezeigt und nach einer Sekunde Halten erkannt.
    await expect(page.getByRole('heading', { name: 'Dein tiefster bequemer Ton' })).toBeVisible();
    await sing(page, 43.2);
    await expect(page.locator('[data-sung="43"]')).toBeVisible();
    await sing(page, null);
    await captureNote(page, 43);
    await expect(page.getByText(/^Erkannt: /)).toBeVisible();
    await page.getByRole('button', { name: 'Übernehmen' }).click();

    // Hoch: e¹ (64).
    await expect(page.getByRole('heading', { name: 'Dein höchster bequemer Ton' })).toBeVisible();
    await captureNote(page, 64);
    await page.getByRole('button', { name: 'Übernehmen' }).click();

    const result = page.locator('[data-range]');
    await expect(result).toHaveAttribute('data-range', '43-64');
    await expect(result).toContainText('21 Halbtöne');
    await expect(page.getByText(/^Grob eingeordnet: /)).toBeVisible();
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByText('Gespeichert.', { exact: false })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Bisherige Messungen' })).toBeVisible();

    const stored = await page.evaluate(
      () =>
        (
          JSON.parse(localStorage.getItem('ohrwerk.settings') ?? '{}') as {
            state?: { voiceRange?: unknown };
          }
        ).state?.voiceRange,
    );
    expect(stored).toEqual({ low: 43, high: 64 });

    await page.goto('./#/einstellungen');
    const setting = page.locator('[data-voice-range-setting]');
    await expect(setting).toContainText('21 Halbtöne');
    await expect(setting.getByRole('link', { name: 'Neu messen' })).toBeVisible();
    await page.getByRole('radio', { name: '± 25 Cent' }).click();
    await expect(page.getByRole('radio', { name: '± 25 Cent' })).toBeChecked();
    await page.getByRole('switch', { name: 'Oktave egal' }).click();
    await expect(page.getByRole('switch', { name: 'Oktave egal' })).not.toBeChecked();
    const daily = page.getByRole('switch', { name: 'Singen im Tagestraining' });
    await expect(daily).toBeChecked();
    await daily.click();
    await expect(daily).not.toBeChecked();
    expect(consoleErrors).toEqual([]);
  });

  test('zu enger Umfang: freundlicher Hinweis und neu anfangen', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(60_000);
    await page.goto('./#/ueben/stimmumfang');
    await unlockAudio(page);
    await page.getByRole('button', { name: 'Mikrofon einschalten' }).click();
    await captureNote(page, 55);
    await page.getByRole('button', { name: 'Übernehmen' }).click();
    await captureNote(page, 59);
    await page.getByRole('button', { name: 'Übernehmen' }).click();
    await expect(page.getByText('Das ist noch zu eng')).toBeVisible();
    await page.getByRole('button', { name: 'Nochmal' }).click();
    await expect(page.getByRole('heading', { name: 'Dein tiefster bequemer Ton' })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Kurs „Singen“: Ton nachsingen, richtig und daneben, Rest im Testmodus', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(120_000);
    await page.goto('./#/lernen/singing/stimmumfang/1');
    await unlockAudio(page);
    await skipHearing(page);
    await expect(page.getByText('Hör zu und sing den Ton nach.')).toBeVisible();
    await expect(page.getByText('Am besten mit Kopfhörern')).toBeVisible();
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Mikrofon einschalten' }).click();

    // Richtig: genau den Zielton singen; nach einer Sekunde Stille wertet Ohrwerk aus.
    await singFree(page, await targets(page));
    await expect(page.getByRole('heading', { level: 2, name: 'Richtig', exact: true })).toBeVisible(
      {
        timeout: 10_000,
      },
    );
    await expect(page.locator('[data-note-ok="true"]')).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Deine Aufnahme' })).toBeVisible();
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Weiter' }).click();

    // Daneben: eine kleine Terz zu hoch (keine Oktave, zählt also nicht).
    const [target] = await targets(page);
    await singFree(page, [(target ?? 60) + 3]);
    await expect(page.getByRole('heading', { level: 2, name: 'Leider falsch' })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.locator('[data-note-ok="false"]')).toHaveCount(1);
    await expect(page.getByText(/Etwas zu hoch|Cent/).first()).toBeVisible();
    await page.getByRole('button', { name: 'Weiter' }).click();

    await answerAllCorrectly(page, 20);
    await expect(summaryHeading(page)).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Fünftonraum: drei Töne der Reihe nach', async ({ page, consoleErrors }) => {
    test.setTimeout(120_000);
    // Springen bis „Fünftonraum nachsingen“ (Einheiten 1 und 2 im Testmodus).
    await page.goto('./#/lernen/singing');
    await expect(page.getByRole('heading', { level: 1, name: 'Singen' })).toBeVisible();
    const unit = page.locator('li', { has: page.getByText('Einheit 3 ·') }).first();
    await unit.locator('summary').click();
    await unit.getByRole('link', { name: 'Springen' }).click();
    await unlockAudio(page);
    await skipHearing(page);
    await answerAllCorrectly(page, 20);
    await expect(page.getByText('Geschafft! Alles davor ist jetzt abgeschlossen.')).toBeVisible();

    await page.goto('./#/lernen/singing/fuenftonraum/1');
    await skipHearing(page);
    await expect(page.getByText('Hör zu und sing die 3 Töne nach.')).toBeVisible();
    await page.getByRole('button', { name: 'Mikrofon einschalten' }).click();
    const notes = await targets(page);
    expect(notes).toHaveLength(3);
    await singFree(page, notes);
    await expect(page.getByRole('heading', { level: 2, name: 'Richtig', exact: true })).toBeVisible(
      {
        timeout: 10_000,
      },
    );
    await expect(page.locator('[data-note-ok="true"]')).toHaveCount(3);
    expect(consoleErrors).toEqual([]);
  });

  test('Unterstimme mit Einzähler: Kopfhörer-Hinweis, nichts gehört, als falsch werten', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(180_000);
    await page.goto('./#/lernen/singing');
    const unit = page.locator('li', { has: page.getByText('Einheit 13 ·') }).first();
    await unit.locator('summary').click();
    await unit.getByRole('link', { name: 'Springen' }).click();
    await unlockAudio(page);
    await skipHearing(page);
    await answerAllCorrectly(page, 20);
    await expect(page.getByText('Geschafft! Alles davor ist jetzt abgeschlossen.')).toBeVisible();

    await page.goto('./#/lernen/singing/unterstimme/1');
    await skipHearing(page);
    await expect(page.getByText(/Bitte nimm kabelgebundene Kopfhörer/)).toBeVisible();
    await page.getByRole('button', { name: 'Mikrofon einschalten' }).click();
    await page.getByRole('button', { name: 'Start mit Einzähler' }).click();
    await expect(page.locator('[data-sing="countIn"]')).toBeVisible();
    await expect(page.locator('[data-sing="recording"]')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('Nichts gehört')).toBeVisible({ timeout: 30_000 });
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Als falsch werten' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Leider falsch' })).toBeVisible();
    await expect(page.locator('[data-note-ok="false"]').first()).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});
