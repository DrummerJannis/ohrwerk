import type { Page } from '@playwright/test';
import { expect, expectNoA11yViolations, mainNav, test } from './fixtures';
import {
  answerAllCorrectly,
  answerCurrent,
  expectStartCard,
  skipHearing,
  summaryHeading,
  unlockAudio,
  useDebugMode,
} from './helpers';

useDebugMode();

interface StoredSession {
  type: string;
  questions: number;
  correct: number;
  passed: boolean | null;
  endedAt: number | null;
}

/** Sitzungen direkt aus IndexedDB (älteste zuerst). */
async function storedSessions(page: Page): Promise<StoredSession[]> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('ohrwerk');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('IndexedDB nicht erreichbar'));
    });
    const rows = await new Promise<StoredSession[]>((resolve, reject) => {
      const request = db.transaction('sessions').objectStore('sessions').getAll();
      request.onsuccess = () => resolve(request.result as StoredSession[]);
      request.onerror = () => reject(new Error('Sitzungen nicht lesbar'));
    });
    db.close();
    return rows;
  });
}

/** „Frage n von m“ im Kopf der Sitzung. */
async function progress(page: Page): Promise<{ current: number; total: number }> {
  const text = page.getByText(/^Frage \d+ von \d+$/);
  await expect(text).toBeVisible();
  const [, current, total] = /^Frage (\d+) von (\d+)$/.exec((await text.textContent()) ?? '') ?? [];
  return { current: Number(current), total: Number(total) };
}

/** Erste Intervall-Lektion starten und ein paar Fragen richtig beantworten. */
async function startAndAnswer(page: Page, answers: number): Promise<number> {
  await page.goto('./#/lernen/intervals');
  await page.getByRole('link', { name: 'Kennenlernen: Starten' }).click();
  await unlockAudio(page);
  await skipHearing(page);
  const { total } = await progress(page);
  for (let i = 0; i < answers; i++) await answerCurrent(page);
  await expect(page.getByText(`Frage ${String(answers + 1)} von ${String(total)}`)).toBeVisible();
  return total;
}

test.describe('Weitermachen, wo du warst (D-163)', () => {
  test('Lektion übersteht einen Neustart: Startseite, gleiche Frage, alles gezählt', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(120_000);
    const total = await startAndAnswer(page, 3);

    // Neu laden wie nach einem Neustart im Hintergrund: Die Lektion fragt, ob es weitergeht.
    await page.reload();
    await expect(
      page.getByRole('heading', { level: 2, name: 'Hier hast du aufgehört' }),
    ).toBeVisible();
    await expect(
      page.getByText(`3 von ${String(total)} Fragen hast du schon beantwortet.`, { exact: false }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Bei Frage 4 weitermachen' })).toBeVisible();
    await expectNoA11yViolations(page);

    // Auf der Startseite steht sie vor dem Vorschlag.
    await page.goto('./');
    const block = page.getByRole('region', { name: 'Weitermachen, wo du warst' });
    await expect(block).toBeVisible();
    await expect(block.getByText(`3 von ${String(total)} Fragen beantwortet`)).toBeVisible();
    await expect(block.getByText('Lektion: Kennenlernen')).toBeVisible();
    await expectStartCard(page, block);
    await expectNoA11yViolations(page);
    await block.getByRole('link', { name: 'Weitermachen' }).click();

    // Ohne Nachfrage und ohne Hörphase an derselben Stelle weiter.
    await expect(mainNav(page)).toBeHidden();
    await unlockAudio(page);
    await expect(page.getByText(`Frage 4 von ${String(total)}`)).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Hörphase' })).toBeHidden();
    await answerAllCorrectly(page);
    await expect(summaryHeading(page)).toHaveText('Bestanden');

    // Beide Teile zusammen zählen jede Frage genau einmal; bestanden ist der zweite Teil.
    await expect
      .poll(async () => (await storedSessions(page)).filter((s) => s.endedAt !== null).length)
      .toBe(2);
    const [first, second] = await storedSessions(page);
    expect(first).toMatchObject({ type: 'lesson', questions: 3, correct: 3, passed: null });
    expect(second).toMatchObject({ type: 'lesson', questions: total - 3, passed: true });

    // Danach ist nichts mehr offen.
    await page.goto('./');
    await expect(page.getByRole('link', { name: 'Lektion starten' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Weitermachen, wo du warst' })).toBeHidden();
    expect(consoleErrors).toEqual([]);
  });

  test('von vorn beginnen, verwerfen und der Hinweis beim Beenden', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(120_000);
    const total = await startAndAnswer(page, 2);

    // Beenden: Der Dialog sagt, dass es später weitergeht.
    await page.getByRole('button', { name: 'Beenden' }).click();
    const dialog = page.getByRole('dialog', { name: 'Lektion beenden?' });
    await expect(dialog.getByText('Später kannst du bei Frage 3 weitermachen.')).toBeVisible();
    await dialog.getByRole('button', { name: 'Beenden' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Intervalle' })).toBeVisible();

    // Von vorn: wieder mit Hörphase und Frage 1.
    await page.getByRole('link', { name: 'Kennenlernen: Starten' }).click();
    await expect(page.getByRole('button', { name: 'Bei Frage 3 weitermachen' })).toBeVisible();
    // Der Ton ist in diesem Fenster schon an.
    await page.getByRole('button', { name: 'Von vorn beginnen' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Hörphase' })).toBeVisible();
    await skipHearing(page);
    await expect(page.getByText(`Frage 1 von ${String(total)}`)).toBeVisible();
    await answerCurrent(page);

    // Verwerfen auf der Startseite: Dann steht wieder der Vorschlag da.
    await page.goto('./');
    const block = page.getByRole('region', { name: 'Weitermachen, wo du warst' });
    await expect(block.getByText(`1 von ${String(total)} Fragen beantwortet`)).toBeVisible();
    await block.getByRole('button', { name: 'Verwerfen' }).click();
    await expect(block).toBeHidden();
    await expect(page.getByRole('link', { name: 'Lektion starten' })).toBeVisible();

    // Keine Sitzung bleibt offen. Die verworfene schließt im Hintergrund; erst danach neu laden,
    // denn das Neuladen bricht einen laufenden Schreibvorgang ab.
    const allEnded = async () => (await storedSessions(page)).every((s) => s.endedAt !== null);
    await expect.poll(allEnded).toBe(true);
    await page.reload();
    await expect(page.getByRole('link', { name: 'Lektion starten' })).toBeVisible();
    expect(await allEnded()).toBe(true);
    expect(consoleErrors).toEqual([]);
  });

  test('Tagestraining geht am selben Tag weiter', async ({ page, consoleErrors }) => {
    test.setTimeout(150_000);
    await startAndAnswer(page, 0);
    await answerAllCorrectly(page);

    await page.goto('./');
    await page
      .getByRole('region', { name: 'Tagestraining' })
      .getByRole('link', { name: 'Training starten' })
      .click();
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    await unlockAudio(page);
    const { total } = await progress(page);
    await answerCurrent(page);
    await answerCurrent(page);

    await page.reload();
    await expect(
      page.getByRole('heading', { level: 2, name: 'Hier hast du aufgehört' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Neu zusammenstellen' })).toBeVisible();
    await expectNoA11yViolations(page);

    await page.goto('./');
    const card = page.getByRole('region', { name: 'Tagestraining' });
    await expect(card.getByText(`Unterbrochen bei Frage 3 von ${String(total)}`)).toBeVisible();
    await expectNoA11yViolations(page);
    await card.getByRole('link', { name: 'Weitermachen' }).click();
    await unlockAudio(page);
    await expect(page.getByText(`Frage 3 von ${String(total)}`)).toBeVisible();
    await answerAllCorrectly(page, 80);
    await expect(summaryHeading(page)).toHaveText('Geschafft');
    await expect(page.getByText(/^Training geschafft/)).toBeVisible();

    await page.goto('./');
    await expect(
      page.getByRole('region', { name: 'Tagestraining' }).getByText(/^Unterbrochen bei Frage/),
    ).toBeHidden();
    expect(consoleErrors).toEqual([]);
  });
});
