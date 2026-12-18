import AxeBuilder from '@axe-core/playwright';
import { test as base, expect, type Page } from '@playwright/test';

/** Sammelt Konsolenfehler und unbehandelte Ausnahmen; jeder Test muss ohne auskommen. */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));
    await use(errors);
    expect(errors, 'Konsolenfehler').toEqual([]);
  },
});

export { expect };

export async function expectNoA11yViolations(page: Page): Promise<void> {
  // Laufende Einblendungen abwarten, sonst misst axe Kontraste mitten in der Animation.
  // Abgebrochene Animationen (Element ersetzt) zählen als fertig.
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))),
  );
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const summary = results.violations.map(
    (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`,
  );
  expect(summary, 'Barrierefreiheit (axe)').toEqual([]);
}

export function mainNav(page: Page) {
  return page.getByRole('navigation', { name: 'Hauptnavigation' });
}
