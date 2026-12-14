import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, mainNav, test } from './fixtures';

/** Aktueller Ausschlag der Pegelanzeige in dBFS (−60 = Stille). */
async function level(page: Page): Promise<number> {
  const value = await page.getByRole('meter', { name: 'Pegel' }).getAttribute('aria-valuenow');
  return Number(value);
}

async function expectSound(page: Page) {
  await expect.poll(() => level(page), { message: 'Pegel steigt' }).toBeGreaterThan(-40);
}

async function expectSilence(page: Page, timeout = 8000) {
  await expect
    .poll(() => level(page), { message: 'Pegel fällt', timeout })
    .toBeLessThanOrEqual(-60);
}

async function unlock(page: Page) {
  await page.goto('./#/sound-check');
  const gate = page.getByRole('dialog', { name: 'Ton einschalten' });
  await expect(gate).toBeVisible();
  await gate.getByRole('button', { name: 'Tippe zum Starten' }).click();
  await expect(gate).toBeHidden();
  await expect(page.getByText('läuft', { exact: true })).toBeVisible();
  await expect(page.getByText('alle 30 geladen')).toBeVisible({ timeout: 20_000 });
}

test.describe('Sound-Check', () => {
  test('ist über die Navigation erreichbar und wartet auf einen Fingertipp', async ({
    page,
    consoleErrors,
  }) => {
    await page.goto('./');
    await mainNav(page).getByRole('link', { name: 'Einstellungen' }).click();
    await page.getByRole('link', { name: 'Sound-Check', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Sound-Check' })).toBeFocused();
    await expect(page.getByRole('dialog', { name: 'Ton einschalten' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Alles stoppen' })).toBeDisabled();
    await expectNoA11yViolations(page);
    expect(consoleErrors).toEqual([]);
  });

  test('spielt Intervalle, Akkorde und Kadenzen hörbar ab', async ({ page, consoleErrors }) => {
    await unlock(page);
    await expectNoA11yViolations(page);

    await page.getByRole('button', { name: 'Intervall spielen' }).click();
    await expectSound(page);
    await expect(page.getByText(/^Gespielt: /).first()).toBeVisible();

    await page.getByRole('radio', { name: 'Arpeggiert' }).click();
    await page.getByRole('button', { name: 'Akkord spielen' }).click();
    await expectSound(page);

    await page.getByRole('button', { name: 'Kadenz spielen' }).click();
    await expect(page.getByText(/^Analyse: /)).toBeVisible();
    await expectSound(page);

    await page.getByRole('button', { name: 'Alles stoppen' }).click();
    await expectSilence(page);
    expect(consoleErrors).toEqual([]);
  });

  test('Metronom und Drone laufen, bis „Alles stoppen“ sie beendet', async ({ page }) => {
    await unlock(page);

    await page.getByRole('button', { name: 'Metronom starten' }).click();
    await expect(page.getByRole('button', { name: 'Metronom stoppen' })).toBeVisible();
    await page.getByRole('button', { name: 'Drone starten' }).click();
    await expect(page.getByRole('button', { name: 'Drone stoppen' })).toBeVisible();
    await expectSound(page);

    await page.getByRole('button', { name: 'Alles stoppen' }).click();
    await expect(page.getByRole('button', { name: 'Metronom starten' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Drone starten' })).toBeVisible();
    await expectSilence(page);
  });

  test('Klaviatur spielt per Tastatur, solange die Taste gehalten wird', async ({ page }) => {
    await unlock(page);
    const keyboard = page.getByRole('group', { name: 'Klaviatur' });
    const c1 = keyboard.getByRole('button', { name: 'c¹', exact: true });
    await c1.focus();
    await page.keyboard.press('ArrowRight');
    await expect(keyboard.getByRole('button', { name: 'cis¹', exact: true })).toBeFocused();

    await page.keyboard.down('Space');
    await expectSound(page);
    await page.keyboard.up('Space');
    // Ein Klavierton klänge ohne Loslassen noch Sekunden nach.
    await expectSilence(page, 2000);
  });
});

test.describe('Einstellungen: Namen und Klang', () => {
  test('Tonnamen, Kammerton und Lautstärke werden übernommen und gespeichert', async ({ page }) => {
    await page.goto('./#/einstellungen');
    const preview = page.getByText(/^Beispiel: /);
    await expect(preview).toHaveText('Beispiel: fis¹, b, h¹, es² · kleine Sexte');

    // Tonstufen: Zahlen, Solmisation (do- und la-basiertes Moll) oder Tonnamen.
    const degrees = page.getByText(/^Tonstufen: /);
    const degreeNames = page.getByRole('radiogroup', { name: 'Tonstufen' });
    await expect(degrees).toHaveText('Tonstufen: 1 2 3 4 5 6 7 · 1 2 ♭3 4 5 ♭6 ♭7');
    await degreeNames.getByRole('radio', { name: 'Solmisation' }).click();
    await expect(degrees).toHaveText('Tonstufen: do re mi fa sol la ti · do re me fa sol le te');
    await page.getByRole('radio', { name: 'la-basiert' }).click();
    await expect(degrees).toHaveText('Tonstufen: do re mi fa sol la ti · la ti do re mi fa sol');
    await degreeNames.getByRole('radio', { name: 'Tonnamen' }).click();
    await expect(degrees).toHaveText('Tonstufen: C D E F G A H · C D Es F G As B');

    // Akkorde in Folgen: Stufen oder Funktionstheorie.
    const chords = page.getByText(/^Akkorde: /);
    await expect(chords).toHaveText('Akkorde: I ii iii IV V vi vii° · i ii° III iv V VI VII');
    await page.getByRole('radio', { name: 'Funktionen' }).click();
    await expect(chords).toHaveText('Akkorde: T Sp Dp S D Tp Đ⁷ · t s⁶ tP s D sP dP');

    await page.getByRole('radio', { name: 'International' }).click();
    await page.getByRole('radio', { name: 'Wissenschaftlich (C4)' }).click();
    await page.getByRole('radio', { name: 'Kurz' }).click();
    await expect(preview).toHaveText('Beispiel: F♯4, B♭3, B4, E♭5 · k6');

    const a4 = page.getByRole('slider', { name: 'Kammerton a¹' });
    await a4.focus();
    await a4.press('ArrowRight');
    await a4.press('ArrowRight');
    await expect(a4).toHaveAttribute('aria-valuetext', '442 Hz');

    const music = page.getByRole('slider', { name: 'Lautstärke Musik' });
    await music.focus();
    await music.press('ArrowLeft');
    await expect(music).toHaveAttribute('aria-valuetext', '80 %');
    await expectNoA11yViolations(page);

    await page.reload();
    await expect(preview).toHaveText('Beispiel: F♯4, B♭3, B4, E♭5 · k6');
    await expect(degrees).toHaveText('Tonstufen: C D E F G A B · C D E♭ F G A♭ B♭');
    await expect(chords).toHaveText('Akkorde: T Sp Dp S D Tp Đ⁷ · t s⁶ tP s D sP dP');
    await expect(a4).toHaveAttribute('aria-valuetext', '442 Hz');
    await expect(music).toHaveAttribute('aria-valuetext', '80 %');

    // Der Sound-Check zeigt die neue Stimmung.
    await page.getByRole('link', { name: 'Zum Sound-Check' }).click();
    await page.getByRole('button', { name: 'Tippe zum Starten' }).click();
    await expect(page.getByRole('link', { name: 'a¹ = 442 Hz' })).toBeVisible();

    await page.goBack();
    await page.getByRole('button', { name: 'Klang zurücksetzen' }).click();
    await expect(a4).toHaveAttribute('aria-valuetext', '440 Hz');
    await expect(music).toHaveAttribute('aria-valuetext', '85 %');
  });
});
