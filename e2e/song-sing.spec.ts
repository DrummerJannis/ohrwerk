import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { passDayMoment, unlockAudio, useDebugMode } from './helpers';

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

/** Zieltöne der aktuellen Zeile aus der Testmodus-Lösung, in der Lage für die Stimme. */
async function targets(page: Page): Promise<number[]> {
  const raw = await page.locator('[data-song-sing]').getAttribute('data-solution');
  const solution = JSON.parse(raw ?? 'null') as { notes: { midi: number }[] };
  return solution.notes.map((n) => n.midi);
}

/** Gleiche Töne hintereinander als einer: so, wie man sie gebunden singt. */
const legato = (notes: readonly number[]) => notes.filter((m, i) => m !== notes[i - 1]);

/** Frei singen: „Singen“ drücken, jeden Ton gut eine halbe Sekunde halten, dazwischen kurz still. */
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

async function perfect(page: Page) {
  await page.getByRole('button', { name: 'Perfekt singen (Test)' }).click();
}

/** Liest Tageswerte und das gesungene Ergebnis je Lied direkt aus IndexedDB. */
async function readStore(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ lessons: number; singBest: Record<string, Record<string, number>> }>(
        (resolve, reject) => {
          const request = indexedDB.open('ohrwerk');
          request.onerror = () => {
            reject(new Error('Datenbank nicht geöffnet'));
          };
          request.onsuccess = () => {
            const tx = request.result.transaction(['daily', 'songProgress'], 'readonly');
            const days = tx.objectStore('daily').getAll();
            const songs = tx.objectStore('songProgress').getAll();
            tx.oncomplete = () => {
              request.result.close();
              const singBest: Record<string, Record<string, number>> = {};
              for (const r of songs.result as {
                songId: string;
                singBest?: Record<string, number>;
              }[]) {
                if (r.singBest) singBest[r.songId] = r.singBest;
              }
              resolve({
                lessons: (days.result as { lessons: number }[]).reduce((s, d) => s + d.lessons, 0),
                singBest,
              });
            };
          };
        },
      ),
  );
}

const feedback = (page: Page) => page.locator('#feedback-title');
const solution = (page: Page) => page.locator('[data-feedback-solution]');

test.describe('Singen im Lied (D-152)', () => {
  test('Nachsingen: gebunden, daneben, nochmal, Ergebnis, Tagesziel und Stand auf der Liedseite', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(120_000);
    await page.goto('./#/ueben/lieder/entchen');
    const row = page.getByRole('link', { name: /^Nachsingen/ });
    await expect(row).toContainText('Ohrwerk spielt sie vor');
    await row.click();
    await unlockAudio(page);
    await expect(page.getByText('Alle meine Entchen · C-Dur')).toBeVisible();
    await expect(page.locator('[data-sing-message]')).toContainText('sing sie nach');
    await expect(page.getByText(/^Vorher klingt einmal der Grundakkord/)).toBeVisible();
    await page.getByRole('button', { name: 'Mikrofon einschalten' }).click();
    const count = page.locator('[data-sing-count]');
    await expect(count).toHaveText('0/5');
    await expect(page.locator('[data-sing-line]')).toHaveText('Zeile 1 von 5');
    await expectNoA11yViolations(page);

    // Zeile 1 gebunden: Die zwei g am Ende sind ein langer Ton und zählen doch als beide.
    const first = await targets(page);
    expect(first).toEqual([60, 62, 64, 65, 67, 67]);
    await singFree(page, legato(first));
    await expect(solution(page)).toHaveText('Zeile 1 sitzt auf Anhieb.');
    await expect(count).toHaveText('1/5');
    await expect(page.getByRole('button', { name: 'Weiter' })).toBeFocused();
    await page.keyboard.press('Enter');

    // Zeile 2 eine Quarte zu hoch: kein Ton getroffen, „Nochmal singen“ ist der nächste Schritt.
    await expect(page.locator('[data-sing-line]')).toHaveText('Zeile 2 von 5');
    await expect(page.locator('[data-sing-line]')).toBeFocused();
    const second = await targets(page);
    await singFree(
      page,
      legato(second).map((m) => m + 5),
    );
    await expect(feedback(page)).toHaveText('0 von 2 Tönen getroffen');
    await expect(solution(page)).toHaveText('Die Kurve zeigt Ton für Ton, wo es gewackelt hat.');
    await expect(page.getByRole('button', { name: 'So klingt die Zeile' })).toBeVisible();
    const retry = page.locator('[data-feedback-retry]');
    await expect(retry).toContainText('Nochmal singen');
    await expect(retry).toBeFocused();
    await expect(count).toHaveText('2/5');
    await expectNoA11yViolations(page);
    await page.keyboard.press('Enter');

    // Derselbe Versuch noch einmal: Jetzt Ton für Ton abgesetzt, die vier a zählen als einer.
    await expect(feedback(page)).toBeHidden();
    await expect(page.locator('[data-sing-line]')).toHaveText('Zeile 2 von 5');
    await expect(page.locator('[data-sing-line]')).toBeFocused();
    await singFree(page, second);
    await expect(solution(page)).toHaveText('Jetzt sitzt Zeile 2.');
    await expect(count).toHaveText('2/5');
    await page.getByRole('button', { name: 'Weiter' }).click();

    for (let line = 3; line <= 5; line++) {
      await expect(page.locator('[data-sing-line]')).toHaveText(`Zeile ${String(line)} von 5`);
      await perfect(page);
      await expect(solution(page)).toHaveText(`Zeile ${String(line)} sitzt auf Anhieb.`);
      await page.getByRole('button', { name: line === 5 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }

    const done = page.locator('[data-sing-done]');
    await expect(done).toBeVisible();
    await expect(done).toContainText('„Alle meine Entchen“ nachgesungen');
    await expect(page.locator('[data-sing-result]')).toHaveText('4 von 5 Zeilen auf Anhieb');
    await expect(page.locator('[data-sing-line-result="first"]')).toHaveCount(4);
    await expect(page.locator('[data-sing-line-result="later"]')).toHaveCount(1);
    await expect(page.locator('[data-sing-line-result="later"]')).toContainText(
      'Zeile 2 · beim Wiederholen',
    );
    const next = page.locator('[data-sing-next]');
    await expect(next).toHaveText('Jetzt aus dem Kopf singen');
    await expect(next).toBeFocused();
    await expect(next).toHaveAttribute('href', /\/singen\/aus-dem-kopf\?tonart=C$/);

    // Jede Zeile lässt sich im Ergebnis anhören; nur die klingende zeigt Anhalten.
    await page.getByRole('button', { name: 'Zeile 2 anhören' }).click();
    await expect(
      page.locator('[data-sing-lines]').getByRole('button', { name: 'Anhalten' }),
    ).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Zeile 1 anhören' })).toBeVisible();
    await expectNoA11yViolations(page);

    // Ein Lied zählt wie eine Lektion; das beste Ergebnis gilt für alle Tonarten.
    await expect
      .poll(async () => (await readStore(page)).singBest)
      .toEqual({ entchen: { echo: 1 } });
    expect((await readStore(page)).lessons).toBe(1);
    await page.getByRole('link', { name: 'Zum Lied' }).click();
    await passDayMoment(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Alle meine Entchen' })).toBeVisible();
    await expect(page.getByRole('link', { name: /^Nachsingen/ })).toContainText(
      'Bestes Ergebnis: 4 von 5 Zeilen auf Anhieb',
    );
    await expect(page.getByRole('link', { name: /^Aus dem Kopf singen/ })).toContainText(
      'Nur der erste Ton jeder Zeile klingt',
    );
    expect(consoleErrors).toEqual([]);
  });

  test('Aus dem Kopf: bessere Tonart, Anfangston, vorgespielt zählt nicht, stille Aufnahme', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.goto('./#/ueben/lieder/stille-nacht/singen/aus-dem-kopf?tonart=C');
    await unlockAudio(page);
    await page.getByRole('button', { name: 'Mikrofon einschalten' }).click();

    // In C liegt das Lied für eine mittlere Stimme unbequem: F passt besser.
    const hint = page.locator('[data-sing-key-hint]');
    await expect(hint).toContainText('in F-Dur bequemer');
    await expect(hint.getByRole('link', { name: 'Stimmumfang messen' })).toBeVisible();
    await hint.getByRole('link', { name: 'In F-Dur singen' }).click();
    await expect(page).toHaveURL(/\/singen\/aus-dem-kopf\?tonart=F$/);
    await expect(page.getByText('Stille Nacht · F-Dur')).toBeVisible();
    await expect(hint).toHaveCount(0);
    const count = page.locator('[data-sing-count]');
    await expect(count).toHaveText('0/6');

    // Von selbst klingen Grundakkord und erster Ton; danach heißt der Knopf „Anfangston“.
    const listen = page.locator('[data-sing-listen]');
    await expect(listen).toHaveText('Anfangston', { timeout: 15_000 });
    await expect(page.locator('[data-sing-message]')).toContainText('Du hörst den ersten Ton');
    await expect(page.getByRole('button', { name: 'Langsamer' })).toHaveCount(0);

    // Vorspielen hilft, zählt aber nicht als auf Anhieb.
    await page.locator('[data-sing-reveal]').click();
    await expect(page.locator('[data-sing-message]')).toHaveAttribute(
      'data-sing-message',
      'revealed',
    );
    await expect(page.locator('[data-sing-reveal]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Langsamer' })).toBeVisible();
    await expect(listen).toHaveText('Zeile anhören', { timeout: 15_000 });
    await perfect(page);
    await expect(solution(page)).toHaveText('Jetzt sitzt Zeile 1.');
    await page.getByRole('button', { name: 'Weiter' }).click();

    // Zeile 2 ohne Ton: erst der Hinweis der Aufnahme, dann als falsch gewertet.
    await expect(page.locator('[data-sing-line]')).toHaveText('Zeile 2 von 6');
    await page.getByRole('button', { name: 'Singen', exact: true }).click();
    await expect(page.locator('[data-sing="recording"]')).toBeVisible();
    await expect(listen).toBeDisabled();
    await page.getByRole('button', { name: 'Fertig' }).click();
    await page.getByRole('button', { name: 'Als falsch werten' }).click();
    await expect(feedback(page)).toHaveText('Diesmal ohne Ton');
    await expect(solution(page)).toHaveText(
      'Hör dir die Zeile an und versuch es dann noch einmal.',
    );
    await expect(page.locator('[data-feedback-retry]')).toBeFocused();
    await page.getByRole('button', { name: 'Weiter' }).click();

    for (let line = 3; line <= 6; line++) {
      await expect(page.locator('[data-sing-line]')).toHaveText(`Zeile ${String(line)} von 6`);
      await perfect(page);
      await expect(solution(page)).toHaveText(`Zeile ${String(line)} sitzt auf Anhieb.`);
      await page.getByRole('button', { name: line === 6 ? 'Zum Ergebnis' : 'Weiter' }).click();
    }

    await expect(page.locator('[data-sing-done]')).toContainText(
      '„Stille Nacht“ aus dem Kopf gesungen',
    );
    await expect(page.locator('[data-sing-result]')).toHaveText('4 von 6 Zeilen auf Anhieb');
    await expect(page.locator('[data-sing-line-result="first"]')).toHaveCount(4);
    await expect(page.locator('[data-sing-line-result="later"]')).toHaveCount(0);
    await expect(page.locator('[data-sing-line-result="shown"]')).toContainText(
      'Zeile 1 · nach dem Vorspielen',
    );
    await expect(page.locator('[data-sing-line-result="missed"]')).toContainText(
      'Zeile 2 · noch nicht getroffen',
    );
    // Wer das Lied aus dem Kopf singen kann, sucht es jetzt am Klavier.
    const next = page.locator('[data-sing-next]');
    await expect(next).toHaveText('Jetzt am Klavier heraushören');
    await expect(next).toHaveAttribute('href', /tonart=F$/);
    await expect
      .poll(async () => (await readStore(page)).singBest)
      .toEqual({ 'stille-nacht': { memory: 2 } });

    // „Noch einmal“ beginnt einen frischen Durchgang in derselben Tonart.
    await page.getByRole('button', { name: 'Noch einmal' }).click();
    await passDayMoment(page);
    await expect(count).toHaveText('0/6');
    await expect(page.locator('[data-sing-line]')).toHaveText('Zeile 1 von 6');
    await expect(page.getByText('Stille Nacht · F-Dur')).toBeVisible();
  });

  test('Unbekannte Art und unbekanntes Lied führen zurück', async ({ page }) => {
    await page.goto('./#/ueben/lieder/entchen/singen/gibt-es-nicht');
    await expect(page.getByRole('heading', { level: 1, name: 'Alle meine Entchen' })).toBeVisible();
    await page.goto('./#/ueben/lieder/gibt-es-nicht/singen/nachsingen');
    await expect(page.getByRole('heading', { level: 1, name: 'Liederbuch' })).toBeVisible();
  });
});
