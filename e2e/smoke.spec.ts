import { expect, expectNoA11yViolations, mainNav, test } from './fixtures';
import { seedStats } from './stats-seed';

test.describe('Grundgerüst', () => {
  test('Startseite lädt ohne Fehler und ist barrierefrei', async ({ page, consoleErrors }) => {
    await page.goto('./');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Willkommen bei Ohrwerk' }),
    ).toBeVisible();
    await expect(page).toHaveTitle('Willkommen bei Ohrwerk · Ohrwerk');
    await expect(mainNav(page)).toBeVisible();
    await expectNoA11yViolations(page);
    expect(consoleErrors).toEqual([]);
  });

  test('Navigation erreicht alle Seiten', async ({ page, consoleErrors }) => {
    await page.goto('./');
    await mainNav(page).getByRole('link', { name: 'Einstellungen' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Einstellungen' })).toBeFocused();
    await expect(page).toHaveURL(/#\/einstellungen$/);
    await expectNoA11yViolations(page);

    await page.getByRole('link', { name: 'Über Ohrwerk' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Über Ohrwerk' })).toBeVisible();
    await expect(page.getByText(/^Version \d+\.\d+\.\d+ vom/)).toBeVisible();
    await expectNoA11yViolations(page);

    await page.getByRole('link', { name: 'Gestaltung und Bedienelemente ansehen' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Gestaltung' })).toBeVisible();
    await expectNoA11yViolations(page);

    await mainNav(page).getByRole('link', { name: 'Start' }).click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Willkommen bei Ohrwerk' }),
    ).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('unbekannte Adresse zeigt eine Fehlerseite', async ({ page }) => {
    await page.goto('./#/gibt-es-nicht');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Seite nicht gefunden' }),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Zur Startseite' }).click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Willkommen bei Ohrwerk' }),
    ).toBeVisible();
  });
});

test.describe('Einstellungen', () => {
  test('Farbschema, Textgröße und Bewegung werden übernommen und gespeichert', async ({ page }) => {
    await page.goto('./#/einstellungen');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'dark');

    await page.getByRole('radio', { name: 'Hell' }).click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expectNoA11yViolations(page);

    // Pfeiltasten wechseln die Auswahl im Segment.
    await page.getByRole('radio', { name: 'Hell' }).press('ArrowRight');
    await expect(page.getByRole('radio', { name: 'System' })).toBeChecked();
    await expect(page.getByRole('radio', { name: 'System' })).toBeFocused();
    await page.getByRole('radio', { name: 'System' }).press('ArrowLeft');
    await expect(page.getByRole('radio', { name: 'Hell' })).toBeChecked();

    const slider = page.getByRole('slider', { name: 'Textgröße' });
    await slider.focus();
    await slider.press('ArrowRight');
    await slider.press('ArrowRight');
    await expect(slider).toHaveAttribute('aria-valuetext', '120 %');
    await expect(html).toHaveAttribute('style', /--font-scale:\s*1\.2/);

    const motion = page.getByRole('switch', { name: 'Bewegung reduzieren' });
    await motion.click();
    await expect(motion).toHaveAttribute('aria-checked', 'true');
    await expect(html).toHaveAttribute('data-motion', 'reduced');

    // Nach dem Neuladen ist alles noch da – und zwar schon vor dem ersten Rendern.
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(html).toHaveAttribute('data-motion', 'reduced');
    await expect(html).toHaveAttribute('style', /--font-scale:\s*1\.2/);

    await page.getByRole('button', { name: 'Darstellung zurücksetzen' }).click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('status', { name: 'Hinweise' })).toContainText(
      'Darstellung zurückgesetzt.',
    );
  });
});

test.describe('Bedienung', () => {
  test('Tastenkürzel-Übersicht öffnet mit ? und schließt mit Esc', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('heading', { level: 1 }).waitFor();
    await page.keyboard.press('?');
    const dialog = page.getByRole('dialog', { name: 'Tastenkürzel' });
    await expect(dialog).toBeVisible();
    await expectNoA11yViolations(page);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('Dialog und Hinweis auf der Gestaltungsseite', async ({ page }) => {
    await page.goto('./#/gestaltung');
    await page.getByRole('button', { name: 'Dialog öffnen' }).click();
    const dialog = page.getByRole('dialog', { name: 'Beispieldialog' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Schließen' }).first().click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: 'Hinweis anzeigen' }).click();
    await expect(page.getByRole('status', { name: 'Hinweise' })).toContainText(
      'Das ist ein dezenter Hinweis.',
    );
  });

  test('keine horizontale Scrollleiste', async ({ page }) => {
    for (const path of [
      './',
      './#/lernen',
      './#/lernen/intervals',
      './#/lernen/intervals/r8-r5-up',
      './#/ueben',
      './#/ueben/intervalle',
      './#/ueben/eselsbruecken',
      './#/suche',
      './#/suche?q=Akkorde',
      './#/statistik',
      './#/sound-check',
      './#/einstellungen',
      './#/ueber',
      './#/gestaltung',
    ]) {
      await page.goto(path);
      await page.getByRole('heading', { level: 1 }).waitFor();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `Überlauf auf ${path}`).toBeLessThanOrEqual(0);
    }
  });

  test('große Schrift (150 %): nichts ragt aus Seite oder Kasten', async ({ page }) => {
    test.setTimeout(90_000);
    await page.addInitScript(() => {
      if (!localStorage.getItem('ohrwerk.settings')) {
        localStorage.setItem(
          'ohrwerk.settings',
          JSON.stringify({ state: { fontScale: 1.5 }, version: 4 }),
        );
      }
    });
    await page.goto('./');
    await seedStats(page);
    await page.reload();
    const problems: string[] = [];
    for (const route of [
      '',
      'lernen',
      'lernen/einstufung',
      'lernen/intervals',
      'lernen/pruefung',
      'ueben',
      'ueben/intervalle',
      'suche?q=Akkorde',
      'statistik',
      'einstellungen',
    ]) {
      const before = await page.title();
      await page.goto(`./#/${route}`);
      // Erst prüfen, wenn die neue Seite wirklich da ist (jede hat ihren eigenen Titel).
      if (route !== '') await expect(page).not.toHaveTitle(before);
      await page.getByRole('heading', { level: 1 }).first().waitFor();
      await page.evaluate(() => {
        for (const details of document.querySelectorAll('details')) details.open = true;
      });
      const tabs = page.getByRole('tab');
      const views = route === 'statistik' ? await tabs.count() : 1;
      for (let i = 0; i < views; i++) {
        if (route === 'statistik') await tabs.nth(i).click();
        const found = await page.evaluate(() => {
          const doc = document.documentElement;
          const out: string[] = [];
          if (doc.scrollWidth > doc.clientWidth) out.push(`Seite ${String(doc.scrollWidth)} px`);
          // Text, der über seinen eigenen Kasten hinausläuft (z. B. unter einen Knopf).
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
        problems.push(
          ...found.map((f) => `/${route}${views > 1 ? ` (Reiter ${String(i + 1)})` : ''}: ${f}`),
        );
      }
    }
    expect(problems).toEqual([]);
  });
});
