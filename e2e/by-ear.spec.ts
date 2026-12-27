import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import {
  answerCurrent,
  completeUnits,
  expectAllKeysOnScreen,
  expectKeyboardInOneRow,
  expectKeysAboveBar,
  skipHearing,
  submitCurrent,
  summaryHeading,
  unlockAudio,
  useDebugMode,
} from './helpers';

useDebugMode();

const BY_EAR = [
  'einen-ton-nachspielen',
  'drei-ton-motive',
  'melodien-fuenftonraum',
  'volkslied-anfaenge',
  'melodien-dur',
  'grundtoene-bass',
  'begleiten-145',
  'pop-folgen',
  'moll-melodien',
  'melodie-und-akkorde',
];

/**
 * Beantwortet die Lektion richtig und zählt, welche Antwortarten vorkamen. Mit `keysOnScreen`
 * wird vor jeder Antwort geprüft, dass alle Tasten ohne seitliches Scrollen erreichbar sind.
 */
async function playLesson(page: Page, keysOnScreen = false) {
  const kinds: string[] = [];
  for (let i = 0; i < 20; i++) {
    const question = page.locator('[data-solution]');
    await expect(question.or(summaryHeading(page)).first()).toBeVisible();
    if (await summaryHeading(page).isVisible()) break;
    if (keysOnScreen && (await page.locator('[data-midi]').count()) > 0) {
      await expectAllKeysOnScreen(page);
    }
    kinds.push(await answerCurrent(page));
  }
  await expect(page.getByRole('heading', { level: 2, name: 'Bestanden' })).toBeVisible();
  return kinds;
}

test.describe('Nach Gehör spielen', () => {
  test('Begleiten: Akkorde der Reihe nach greifen', async ({ page, consoleErrors }) => {
    test.setTimeout(120_000);
    await completeUnits(
      page,
      BY_EAR.slice(0, 6).map((s) => `by-ear.${s}`),
    );
    await page.goto('./#/lernen/by-ear/begleiten-145/1');
    await unlockAudio(page);
    await skipHearing(page);

    // Erst ein falscher Griff, dann „Zurück“: Der Akkord verschwindet wieder.
    await expect(page.getByText('Deine Akkorde')).toBeVisible();
    await expectKeyboardInOneRow(page);
    await expectNoA11yViolations(page);
    const take = page.getByRole('button', { name: 'Akkord übernehmen' });
    await expect(take).toBeDisabled();
    const firstKey = page.locator('[data-midi]').first();
    await firstKey.click();
    await take.click();
    await expect(page.getByRole('button', { name: 'Prüfen' })).toBeDisabled();
    await page.getByRole('button', { name: 'Zurück' }).click();

    const kinds = await playLesson(page);
    expect(kinds.every((k) => k === 'chords')).toBe(true);
    expect(kinds.length).toBeGreaterThanOrEqual(6);
    expect(consoleErrors).toEqual([]);
  });

  test('Grundtöne im Bass nach Gehör', async ({ page, consoleErrors }) => {
    test.setTimeout(120_000);
    await completeUnits(page, [
      ...BY_EAR.slice(0, 5).map((s) => `by-ear.${s}`),
      'harmony.basslinie-145',
    ]);
    await page.goto('./#/lernen/by-ear/grundtoene-bass/1');
    await unlockAudio(page);
    await skipHearing(page);
    await expectKeyboardInOneRow(page);
    const kinds = await playLesson(page);
    expect(kinds.length).toBeGreaterThanOrEqual(8);
    expect(consoleErrors).toEqual([]);
  });

  test('Am kleinen Handy: Klaviatur ohne Scrollen, Abspielen auch unten (D-161)', async ({
    page,
    consoleErrors,
  }, testInfo) => {
    test.setTimeout(150_000);
    const mobile = testInfo.project.name === 'mobile';
    // iPhone 12 bis 16 in Safari mit eingeblendeten Leisten: die knappste Höhe.
    if (mobile) await page.setViewportSize({ width: 390, height: 664 });
    await completeUnits(page, [
      ...BY_EAR.slice(0, 5).map((s) => `by-ear.${s}`),
      'harmony.basslinie-145',
    ]);
    await page.goto('./#/lernen/by-ear/grundtoene-bass/1');
    await unlockAudio(page);
    await skipHearing(page);

    const replay = page.locator('[data-bar-replay]');
    if (!mobile) {
      // Am Rechner reichen Klangplatte und Leertaste.
      await expect(replay).toBeHidden();
      expect(consoleErrors).toEqual([]);
      return;
    }
    await expectKeysAboveBar(page);
    // Abspielen in der Daumenzone, mit demselben Namen wie die Klangplatte.
    await expect(replay).toBeVisible();
    const listening = page.getByText('Hör genau hin …');
    await expect(listening).toBeHidden({ timeout: 20_000 });
    await expect(replay).toHaveAccessibleName('Nochmal');
    await replay.click();
    await expect(listening).toBeVisible();
    await expectNoA11yViolations(page);

    // Auch jede weitere Frage steht gleich nach „Weiter“ über der Leiste.
    for (let i = 0; i < 3; i++) {
      await answerCurrent(page);
      await expect(page.locator('[data-solution]')).toBeVisible();
      await expectKeysAboveBar(page);
    }
    expect(consoleErrors).toEqual([]);
  });

  test('Melodie und Akkorde: zwei Hände', async ({ page, consoleErrors }) => {
    test.setTimeout(150_000);
    await completeUnits(
      page,
      BY_EAR.slice(0, 9).map((s) => `by-ear.${s}`),
    );
    await page.goto('./#/lernen/by-ear/melodie-und-akkorde/1');
    await unlockAudio(page);
    await skipHearing(page);
    await expect(page.getByText('Rechte Hand: Melodie')).toBeVisible();
    await expect(page.getByText('Linke Hand: Grundtöne (Oktave egal)')).toBeVisible();
    await expectNoA11yViolations(page);

    // Eine falsche Antwort zeigt die Lösung für beide Hände.
    const raw = await page.locator('[data-solution]').getAttribute('data-solution');
    const solution = JSON.parse(raw ?? '{}') as { melody: number[]; bass: number[] };
    for (const midi of solution.melody) {
      await page.locator(`section[data-hand="right"] [data-midi="${String(midi)}"]`).click();
    }
    const wrongBass = (solution.bass[0] ?? 48) + 2;
    for (const midi of solution.bass) {
      const pick = midi === solution.bass[0] ? wrongBass : midi;
      await page.locator(`section[data-hand="left"] [data-midi="${String(pick)}"]`).click();
    }
    await page.getByRole('button', { name: 'Prüfen' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Leider falsch' })).toBeVisible();
    await page.getByRole('button', { name: 'Weiter' }).click();

    // Die falsche Frage kommt noch einmal; dank Teilpunkten (nur ein Grundton falsch) reicht es.
    const kinds = await playLesson(page, true);
    expect(kinds.filter((k) => k === 'hands').length).toBeGreaterThanOrEqual(3);
    expect(consoleErrors).toEqual([]);
  });

  test('Lead Sheet: beide Klaviaturen ganz sichtbar, auch auf dem Handy', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(150_000);
    // Alle Einheiten vor dem Lead Sheet (die letzte des Kurses) gelten als geschafft.
    await completeUnits(
      page,
      [...BY_EAR, 'transponieren', 'ganze-volkslieder', 'ii-v-i-voicings'].map(
        (s) => `by-ear.${s}`,
      ),
    );
    await page.goto('./#/lernen/by-ear/lead-sheet/1');
    await unlockAudio(page);
    await skipHearing(page);
    await expect(page.locator('section[data-hand="left"] [data-midi]').first()).toBeVisible();

    // Nach dem Prüfen steht das Stück als Lead Sheet da: Noten mit Akkordsymbolen darüber, und
    // es ist über der Rückmeldung sichtbar (D-170). Vorher gibt es kein Lead Sheet.
    const sheet = page.locator('[data-lead-sheet]');
    await expect(sheet).toHaveCount(0);
    await expectAllKeysOnScreen(page);
    expect(await submitCurrent(page)).toBe('hands');
    await expect(page.getByRole('heading', { level: 2, name: /^Richtig/ })).toBeVisible();
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('img')).toHaveAccessibleName(
      /^Lead Sheet in .+-Dur, 4 Takte im [34]\/4-Takt\.$/,
    );
    // VexFlow zeichnet nachgeladen: erst warten, bis die Akkordsymbole dastehen. Das letzte ist
    // die Tonika wie das erste, denn unter dem Schlusston klingt I.
    const symbols = sheet.locator('.vf-score-text text');
    await expect.poll(() => symbols.count()).toBeGreaterThanOrEqual(3);
    const texts = await symbols.allTextContents();
    expect(texts.at(0)).toBe(texts.at(-1));
    await expectNoA11yViolations(page);
    await page.getByRole('button', { name: 'Weiter' }).click();
    await expect(sheet).toHaveCount(0);

    const kinds = await playLesson(page, true);
    expect(kinds.every((k) => k === 'hands')).toBe(true);
    expect(consoleErrors).toEqual([]);
  });
});
