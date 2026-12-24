import { expect, expectNoA11yViolations, test } from './fixtures';
import { answerAllCorrectly, summaryHeading, unlockAudio, useDebugMode } from './helpers';

useDebugMode();

test.describe('Eigene Übungen', () => {
  test('anlegen, starten, bearbeiten und löschen', async ({ page, consoleErrors }) => {
    test.setTimeout(180_000);
    await page.goto('./#/ueben');
    await expect(page.getByText(/^Noch keine eigene Übung/)).toBeVisible();
    await page.getByRole('link', { name: 'Neue Übung' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Neue eigene Übung' })).toBeVisible();
    await expect(page.getByText('Gib der Übung einen Namen.')).toBeVisible();
    const startButton = page.getByRole('button', { name: 'Speichern und starten' });
    await expect(startButton).toBeDisabled();

    await page.getByRole('textbox', { name: 'Name' }).fill('Mein Mix');
    await expect(page.getByText('Wähle mindestens eine Einheit als Baustein.')).toBeVisible();

    // Bausteine aus zwei Kursen.
    await page.locator('summary', { hasText: /^Intervalle/ }).click();
    await page.getByRole('button', { name: 'Oktave und Quinte' }).click();
    await page.locator('summary', { hasText: /^Akkorde/ }).click();
    await page.getByRole('button', { name: 'Dur oder Moll?' }).click();
    await expect(page.locator('summary', { hasText: /^Intervalle/ })).toContainText('1 gewählt');

    // Feinauswahl: alle Karten eines Teils ab- und eine wieder anwählen.
    const fine = page.getByRole('region', { name: 'Feinauswahl' });
    await expect(fine).toBeVisible();
    const groups = fine.getByRole('group');
    await expect(groups).toHaveCount(2);
    await fine.getByRole('button', { name: 'Keine' }).nth(0).click();
    await fine.getByRole('button', { name: 'Keine' }).nth(1).click();
    await expect(page.getByText(/^Alle Karten sind abgewählt/)).toBeVisible();
    const firstChip = groups.nth(0).locator('button[aria-pressed]').first();
    await firstChip.click();
    await expect(firstChip).toHaveAttribute('aria-pressed', 'true');

    await page.getByRole('radio', { name: '10' }).click();
    await expectNoA11yViolations(page);
    await startButton.click();

    await unlockAudio(page);
    await expect(page.getByText('Eigene Übung · Mein Mix')).toBeVisible();
    await answerAllCorrectly(page, 30);
    await expect(summaryHeading(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Noch eine Runde' })).toBeVisible();

    await page.getByRole('link', { name: 'Zurück zum Üben' }).click();
    await expect(page.getByText(/^1 Teil\s· 10 Fragen\s· zuletzt am /)).toBeVisible();

    // Bearbeiten: Umbenennen bleibt gespeichert.
    await page.getByRole('link', { name: 'Mein Mix bearbeiten' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Übung bearbeiten' })).toBeVisible();
    await expect(page.locator('summary', { hasText: /^Akkorde/ })).toContainText('1 gewählt');
    await page.getByRole('textbox', { name: 'Name' }).fill('Mix zwei');
    await page.getByRole('button', { name: 'Speichern', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Mix zwei starten' })).toBeVisible();

    // Löschen mit Rückfrage.
    await page.getByRole('link', { name: 'Mix zwei bearbeiten' }).click();
    await page.getByRole('button', { name: 'Löschen' }).click();
    const dialog = page.getByRole('dialog', { name: 'Übung löschen?' });
    await expect(dialog).toContainText('„Mix zwei“ wird gelöscht.');
    await dialog.getByRole('button', { name: 'Löschen' }).click();
    await expect(page.getByText(/^Noch keine eigene Übung/)).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
});
