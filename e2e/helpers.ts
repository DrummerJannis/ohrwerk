import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/**
 * Debug-Schalter an (markiert richtige Antworten mit `data-correct` und `data-solution`),
 * „Automatisch weiter“ aus: So bleibt jeder Schritt vorhersehbar.
 */
export function useDebugMode() {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('ohrwerk.debug', '1');
      if (!localStorage.getItem('ohrwerk.settings')) {
        localStorage.setItem(
          'ohrwerk.settings',
          JSON.stringify({ state: { autoAdvance: false }, version: 4 }),
        );
      }
    });
  });
}

export async function unlockAudio(page: Page) {
  const gate = page.getByRole('dialog', { name: 'Ton einschalten' });
  await expect(gate).toBeVisible();
  await gate.getByRole('button', { name: 'Tippe zum Starten' }).click();
  await expect(gate).toBeHidden();
}

export const summaryHeading = (page: Page) =>
  page.getByRole('heading', { level: 2, name: /^(Bestanden|Noch nicht ganz|Geschafft)$/ });

/**
 * Überspringt die Hörphase, falls die Lektion eine hat. Wiederholt, bis die erste Frage da ist:
 * Unter Last baut sich die Sitzung manchmal erst nach dem ersten Blick auf.
 */
export async function skipHearing(page: Page) {
  const start = page.getByRole('button', { name: 'Los geht’s' });
  const question = page.locator('[data-solution]');
  await expect(async () => {
    if (await question.isVisible()) return;
    if (await start.isVisible()) await start.click({ timeout: 2000 });
    await expect(question).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 20_000 });
}

/** Beantwortet eine Frage falsch (nur Auswahl-Fragen). */
export async function answerWrong(page: Page) {
  await page.locator('[data-solution]').waitFor();
  await page.locator('button[data-value]:not([data-correct])').first().click();
  await expect(page.getByRole('heading', { level: 2, name: 'Leider falsch' })).toBeVisible();
  await page.getByRole('button', { name: 'Weiter' }).click();
}

/** Art der zuletzt beantworteten Frage. */
export type AnswerKind = 'key' | 'chord' | 'sequence' | 'choice';

/** Beantwortet die aktuelle Frage richtig (Auswahl, Klaviatur, Akkord, Kette oder Bausteine). */
export async function answerCurrent(page: Page): Promise<AnswerKind> {
  const question = page.locator('[data-solution]');
  const solution = JSON.parse((await question.getAttribute('data-solution')) ?? 'null') as unknown;
  let kind: AnswerKind;
  if (typeof solution === 'number') {
    await page.locator(`[data-midi="${String(solution)}"]`).click();
    await page.getByRole('button', { name: 'Prüfen' }).click();
    kind = 'key';
  } else if (Array.isArray(solution) && solution.every((v) => typeof v === 'number')) {
    // Akkord greifen: alle Akkordtöne antippen (der vorgegebene Grundton wird ignoriert).
    for (const midi of solution) await page.locator(`[data-midi="${String(midi)}"]`).click();
    await page.getByRole('button', { name: 'Prüfen' }).click();
    kind = 'chord';
  } else if (Array.isArray(solution)) {
    for (let left = solution.length; left > 0; left--) {
      await page.locator('[data-correct="true"]').first().click();
    }
    await page.getByRole('button', { name: 'Prüfen' }).click();
    kind = 'sequence';
  } else {
    await page.locator('[data-correct="true"]').click();
    kind = 'choice';
  }
  await expect(page.getByRole('heading', { level: 2, name: 'Richtig' })).toBeVisible();
  await page.getByRole('button', { name: 'Weiter' }).click();
  return kind;
}

/**
 * Beantwortet alle Fragen richtig bis zur Zusammenfassung.
 * Gibt zurück, wie viele Akkorde gegriffen und wie viele Folgen benannt wurden.
 */
export async function answerAllCorrectly(
  page: Page,
  max = 40,
): Promise<{ chords: number; sequences: number }> {
  let chords = 0;
  let sequences = 0;
  for (let i = 0; i < max; i++) {
    const question = page.locator('[data-solution]');
    await expect(question.or(summaryHeading(page)).first()).toBeVisible();
    if (await summaryHeading(page).isVisible()) return { chords, sequences };
    const kind = await answerCurrent(page);
    if (kind === 'chord') chords++;
    if (kind === 'sequence') sequences++;
  }
  await expect(summaryHeading(page)).toBeVisible();
  return { chords, sequences };
}

/**
 * Tippt per Leertaste mit: plant echte `keydown`-Ereignisse zu den gegebenen Zeiten (Sekunden ab
 * jetzt, plus Versatz in ms). Läuft im Browser, damit die Abstände nicht vom Testlauf abhängen.
 */
export async function scheduleSpaceTaps(page: Page, seconds: readonly number[], shiftMs = 20) {
  await page.evaluate(
    ({ seconds, shiftMs }) => {
      for (const time of seconds) {
        setTimeout(
          // Wie eine echte Taste: am fokussierten Element, mit Bubbling (nicht direkt am window).
          () =>
            (document.activeElement ?? document.body).dispatchEvent(
              new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }),
            ),
          time * 1000 + shiftMs,
        );
      }
    },
    { seconds: [...seconds], shiftMs },
  );
}

/** Ideale Tipp-Zeiten der aktuellen Tapp-Frage (Testmodus: steht in `data-solution`). */
export async function solutionTaps(page: Page): Promise<number[]> {
  const raw = await page.locator('[data-solution]').getAttribute('data-solution');
  const solution = JSON.parse(raw ?? 'null') as { taps?: number[] } | null;
  return solution?.taps ?? [];
}
