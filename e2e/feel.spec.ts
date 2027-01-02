import type { Locator, Page } from '@playwright/test';
import { expect, expectNoA11yViolations, test } from './fixtures';
import { answerWrong, skipHearing, unlockAudio, useDebugMode } from './helpers';

/**
 * Bedienung wie in einer iOS-App (D-181): Art des Seitenwechsels, echte Schritte im Verlauf mit
 * Scrollstelle, Tabs mit Gedächtnis, Lektion als Blatt, kleiner Titel oben, Blätter zum
 * Herunterziehen und gleitende Segmente.
 */

const root = (page: Page) => page.locator('html');
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name });
const historyIndex = (page: Page) =>
  page.evaluate(() => (window.history.state as { idx: number }).idx);
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

test.describe('Bedienung wie in iOS (D-181)', () => {
  test('tiefer hinein und zurück: Art des Wechsels, ein Schritt im Verlauf, alte Scrollstelle', async ({
    page,
  }) => {
    await page.goto('./#/lernen');
    await expect(title(page, 'Lernen')).toBeVisible();
    const learn = await historyIndex(page);
    // Die letzte Kurszeile, wenn die Liste steht (sie kommt aus der Datenbank).
    const course = page.locator('main a[href^="#/lernen/"]').last();
    await expect(page.locator('main a[href="#/lernen/intervals"]')).toBeVisible();
    await course.evaluate((el) => {
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
    const y = await scrollY(page);
    expect(y).toBeGreaterThan(0);
    await course.click();
    await expect(page.getByRole('link', { name: 'Alle Kurse' })).toBeVisible();
    await expect(root(page)).toHaveAttribute('data-nav', 'forward');
    expect(await historyIndex(page)).toBe(learn + 1);
    await expect.poll(() => scrollY(page)).toBe(0);

    await page.getByRole('link', { name: 'Alle Kurse' }).click();
    await expect(title(page, 'Lernen')).toBeVisible();
    await expect(root(page)).toHaveAttribute('data-nav', 'back');
    // Zurück ist ein echter Schritt im Verlauf, kein neuer Eintrag obendrauf.
    expect(await historyIndex(page)).toBe(learn);
    await expect.poll(() => scrollY(page)).toBe(y);
  });

  test('Lektion kommt als Blatt und geht wieder, ohne den Verlauf zu füllen', async ({ page }) => {
    await page.goto('./#/lernen/intervals');
    await expect(title(page, 'Intervalle')).toBeVisible();
    const course = await historyIndex(page);
    await page.locator('main a[href="#/lernen/intervals/r8-r5-up/1"]').first().click();
    await unlockAudio(page);
    await expect(root(page)).toHaveAttribute('data-nav', 'up');
    await page.getByRole('button', { name: 'Beenden' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Beenden' }).click();
    await expect(title(page, 'Intervalle')).toBeVisible();
    await expect(root(page)).toHaveAttribute('data-nav', 'down');
    expect(await historyIndex(page)).toBe(course);
  });

  test('Tabs merken sich ihre Seite, noch einmal angetippt geht es zum Anfang', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Die Tab-Leiste gibt es nur am Handy.');
    const tabs = page.getByRole('navigation', { name: 'Hauptnavigation' });
    await page.goto('./#/lernen/intervals');
    await expect(title(page, 'Intervalle')).toBeVisible();
    await expect(
      page.locator('main a[href="#/lernen/intervals/r8-r5-up/1"]').first(),
    ).toBeVisible();
    await tabs.getByRole('link', { name: 'Statistik' }).click();
    await expect(title(page, 'Statistik')).toBeVisible();
    // Zwischen den Tabs wechselt die Seite sofort, ohne Schieben.
    await expect(root(page)).toHaveAttribute('data-nav', 'tab');
    await tabs.getByRole('link', { name: 'Lernen' }).click();
    await expect(title(page, 'Intervalle')).toBeVisible();
    await tabs.getByRole('link', { name: 'Lernen' }).click();
    await expect(title(page, 'Lernen')).toBeVisible();
    await page.evaluate(() => {
      window.scrollTo(0, 400);
    });
    await expect.poll(() => scrollY(page)).toBe(400);
    await tabs.getByRole('link', { name: 'Lernen' }).click();
    await expect.poll(() => scrollY(page)).toBe(0);
    await expect(title(page, 'Lernen')).toBeVisible();
  });

  test('kleiner Titel oben beim Scrollen, mit Zurück-Winkel', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Am Mac steht der Titel in der Seitenleiste.');
    await page.goto('./#/lernen/intervals');
    await expect(title(page, 'Intervalle')).toBeVisible();
    await expect(
      page.locator('main a[href="#/lernen/intervals/r8-r5-up/1"]').first(),
    ).toBeVisible();
    const bar = page.locator('#kompakter-titel');
    await expect(bar).not.toHaveAttribute('data-collapsed');
    await page.evaluate(() => {
      window.scrollTo(0, 800);
    });
    await expect.poll(() => scrollY(page)).toBe(800);
    await expect(bar).toHaveAttribute('data-collapsed');
    await expect(bar).toContainText('Intervalle');
    await expect(bar).toContainText('Alle Kurse');
    await expectNoA11yViolations(page);
    await bar.locator('[data-compact-back]').click();
    await expect(title(page, 'Lernen')).toBeVisible();
    await expect(root(page)).toHaveAttribute('data-nav', 'back');
    await expect(bar).not.toHaveAttribute('data-collapsed');
  });

  test('Blatt am Handy: kurz gezogen federt es zurück, weit gezogen geht es', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Nur am Handy erscheinen Dialoge als Blatt.');
    await page.goto('./#/einstellungen');
    await expect(title(page, 'Einstellungen')).toBeVisible();
    await page.keyboard.press('?');
    const dialog = page.getByRole('dialog', { name: 'Tastenkürzel' });
    await expect(dialog).toBeVisible();
    await page.evaluate(() =>
      Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))),
    );
    const handle = await dialog.elementHandle();
    const box = await dialog.getByRole('heading', { name: 'Tastenkürzel' }).boundingBox();
    if (!box) throw new Error('Blatt nicht gefunden');
    const cdp = await page.context().newCDPSession(page);
    const x = box.x + 20;
    const y = box.y + box.height / 2;
    const drag = async (distance: number, steps: number, pause: number) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let i = 1; i <= steps; i++) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x, y: y + (distance * i) / steps }],
        });
        await page.waitForTimeout(pause);
      }
    };
    const release = () =>
      cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

    await drag(60, 6, 30);
    expect(await handle.evaluate((el) => (el as HTMLElement).style.translate)).toMatch(/60/);
    await page.waitForTimeout(150);
    await release();
    await expect(dialog).toBeVisible();
    await expect.poll(() => handle.evaluate((el) => (el as HTMLElement).style.translate)).toBe('');
    // Mitten im Zurückfedern wieder gegriffen: Es bleibt unter dem Finger und geht mit.
    await page.waitForTimeout(60);
    await drag(420, 10, 16);
    await release();
    await expect(dialog).toBeHidden();
    // Die Seite darunter ist danach wieder bedienbar.
    await page.getByRole('radio', { name: '3 Lektionen' }).click();
    await expect(page.getByRole('radio', { name: '3 Lektionen' })).toBeChecked();
  });

  test('große Überschrift wächst beim Herunterziehen am oberen Rand (D-182)', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Am Mac steht der Titel in der Seitenleiste.');
    await page.goto('./#/lernen');
    const heading = title(page, 'Lernen');
    await expect(heading).toBeVisible();
    // Chromium federt nicht nach; iOS meldet dabei ein negatives scrollY.
    const pull = (y: number) =>
      page.evaluate((top) => {
        Object.defineProperty(window, 'scrollY', { configurable: true, get: () => top });
        window.dispatchEvent(new Event('scroll'));
      }, y);
    const scale = () => heading.evaluate((el) => Number(getComputedStyle(el).scale) || 1);
    await pull(-120);
    await expect.poll(scale).toBeGreaterThan(1.04);
    expect(await scale()).toBeLessThan(1.1);
    expect(await heading.evaluate((el) => getComputedStyle(el).transformOrigin)).toMatch(/^0px /);
    await pull(0);
    await expect.poll(scale).toBe(1);
    // Mit „Bewegung reduzieren“ bleibt sie ruhig.
    await page.evaluate(() => {
      document.documentElement.dataset.motion = 'reduced';
    });
    await pull(-120);
    await page.waitForTimeout(100);
    expect(await scale()).toBe(1);
  });

  test('Segmente: der Knopf gleitet zur neuen Wahl', async ({ page }) => {
    await page.goto('./#/einstellungen');
    const group = page.getByRole('radiogroup', { name: 'Tagesziel' });
    await expect(group).toBeVisible();
    const thumb = group.locator('.seg-thumb');
    const target = group.getByRole('radio', { name: '3 Lektionen' });
    await target.click();
    await expect(target).toBeChecked();
    const chosen = await target.boundingBox();
    await expect
      .poll(async () => {
        const at = await thumb.boundingBox();
        return at && chosen ? Math.round(at.x - chosen.x) + Math.round(at.y - chosen.y) : null;
      })
      .toBe(0);
  });
});

/** iPhone mit Safari: kein `navigator.vibrate`, fühlbar nur über den iOS-Schalter. */
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1';

test.describe('Am iPhone fühlbar (D-182)', () => {
  useDebugMode();
  test.use({ userAgent: IPHONE });
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Ticks gibt es nur am Handy.');
    await page.addInitScript(() => {
      Reflect.deleteProperty(Navigator.prototype, 'vibrate');
    });
  });

  const ticker = (page: Page) => page.locator('#ohrwerk-tick');

  /**
   * Zählt mit, wie oft eine Tick-Fläche auf den Schalter zeigt, also ein Tick vom Finger kommt.
   * (Die übrigen Ticks eines Musters gehen per Skript und sind ab iOS 26.5 still.)
   */
  const countFingerTicks = (page: Page) =>
    page.evaluate(() => {
      const w = window as unknown as { fingerTicks: number };
      w.fingerTicks = 0;
      new MutationObserver((records) => {
        for (const record of records) {
          if ((record.target as Element).getAttribute('for')) w.fingerTicks++;
        }
      }).observe(document.body, { attributeFilter: ['for'], subtree: true });
    });
  const fingerTicks = (page: Page) =>
    page.evaluate(() => (window as unknown as { fingerTicks: number }).fingerTicks);

  test('eine richtige Antwort tickt beim Antippen, eine falsche nicht', async ({ page }) => {
    await page.goto('./#/lernen/intervals/r8-r5-up/1');
    await unlockAudio(page);
    await skipHearing(page);
    // Jede Antwort trägt eine unsichtbare Tick-Fläche, die erst beim Antippen zum Schalter zeigt.
    const choices = page.locator('button[data-value]');
    await expect(choices.first()).toBeVisible();
    await expect(page.locator('button[data-value] > label[data-tap-tick]')).toHaveCount(
      await choices.count(),
    );
    await expect(page.locator('label[data-tap-tick][for]')).toHaveCount(0);
    await countFingerTicks(page);
    await page.locator('[data-correct="true"]').click();
    await expect(page.getByRole('heading', { level: 2, name: /^Richtig/ })).toBeVisible();
    // Der Finger selbst hat den Schalter umgelegt (kein Skript): Das tickt auch ab iOS 26.5.
    await expect(ticker(page)).toBeChecked();
    expect(await fingerTicks(page)).toBe(1);
    await expect(page.locator('label[data-tap-tick][for]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Weiter' }).click();
    await answerWrong(page);
    expect(await fingerTicks(page)).toBe(1);
  });

  test('„Prüfen“ tickt nur, wenn es stimmt', async ({ page }) => {
    await page.goto('./#/ueben');
    await page.getByRole('link', { name: /Grundton im Lied/ }).click();
    await unlockAudio(page);
    await page.getByRole('button', { name: 'Los geht’s' }).click();
    const check = page.getByRole('button', { name: 'Prüfen' });
    const solution = async () =>
      Number(await page.locator('[data-song-tonic-answer]').getAttribute('data-song-tonic-answer'));
    const option = (index: number) => page.locator(`[data-song-tonic-option="${String(index)}"]`);
    const right = await solution();
    await option(right).click();
    await expect(check.locator('label[data-tap-tick]')).toHaveCount(1);
    await countFingerTicks(page);
    await check.click();
    await expect(page.locator('#feedback-title')).not.toHaveText('Leider falsch');
    await expect(ticker(page)).toBeChecked();
    expect(await fingerTicks(page)).toBe(1);
    await page.getByRole('button', { name: 'Weiter' }).click();
    await option(((await solution()) + 1) % 3).click();
    await check.click();
    await expect(page.locator('#feedback-title')).toHaveText('Leider falsch');
    expect(await fingerTicks(page)).toBe(1);
  });

  test('Schalter sind echte iOS-Schalter, mit „Vibration“ aus stille Kästchen', async ({
    page,
  }) => {
    await page.goto('./#/einstellungen');
    const motion = page.getByRole('switch', { name: 'Bewegung reduzieren' });
    const vibration = page.getByRole('switch', { name: 'Vibration' });
    await expect(motion).toHaveAttribute('switch', '');
    await motion.click();
    await expect(motion).toBeChecked();
    await vibration.click();
    await expect(vibration).not.toBeChecked();
    await expect(motion).not.toHaveAttribute('switch');
    await expect(vibration).not.toHaveAttribute('switch');
  });
});

test.describe('Installierte App (D-182)', () => {
  test('geht nach dem Neustart weiter, wo man war, mit der Scrollstelle', async ({ page }) => {
    // Vom Home-Bildschirm gestartet (Safari meldet das mit navigator.standalone).
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'standalone', {
        configurable: true,
        get: () => true,
      });
    });
    await page.goto('./#/lernen/intervals');
    await expect(title(page, 'Intervalle')).toBeVisible();
    await expect(
      page.locator('main a[href="#/lernen/intervals/r8-r5-up/1"]').first(),
    ).toBeVisible();
    await page.evaluate(() => {
      window.scrollTo({ top: 800, behavior: 'instant' });
    });
    await expect.poll(() => scrollY(page)).toBe(800);
    // App weg und wieder da: Sie startet ohne Adresse, wie vom Symbol auf dem Home-Bildschirm.
    await page.goto('./');
    await expect(title(page, 'Intervalle')).toBeVisible();
    expect(new URL(page.url()).hash).toBe('#/lernen/intervals');
    await expect.poll(() => scrollY(page)).toBe(800);
    // Zurück führt nicht ins Leere: Der Kurs ist der erste Schritt dieses Starts.
    await expect(page.getByRole('link', { name: 'Alle Kurse' })).toBeVisible();
  });

  test('im Browser-Tab startet sie wie immer vorne', async ({ page }) => {
    await page.goto('./#/lernen/intervals');
    await expect(title(page, 'Intervalle')).toBeVisible();
    await page.goto('./');
    await expect(page.locator('main')).toBeVisible();
    expect(['', '#/']).toContain(new URL(page.url()).hash);
    expect(await page.evaluate(() => localStorage.getItem('ohrwerk.relaunch'))).toBeNull();
  });
});

test.describe('Textgröße wie am iPhone (D-183)', () => {
  test.use({ userAgent: IPHONE });
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Die Textgröße des Systems gibt es am iPhone.');
    // Safari am iPhone nachstellen: Die Systemschrift (`-apple-system-body`) misst so viele Pixel,
    // wie die Textgröße in den iPhone-Einstellungen vorgibt (17 px ist die Standardgröße).
    await page.addInitScript(() => {
      const w = window as unknown as { systemBodyPx: number; earlyScale: string };
      w.systemBodyPx = 21;
      const supports = CSS.supports.bind(CSS);
      CSS.supports = (property: string, value?: string) =>
        property === 'font' && value === '-apple-system-body'
          ? true
          : value === undefined
            ? supports(property)
            : supports(property, value);
      const computed = window.getComputedStyle.bind(window);
      window.getComputedStyle = (element: Element, pseudo?: string | null) => {
        const style = computed(element, pseudo);
        // Die Sonde in der Systemschrift (im Kopf der Seite und in der App).
        if (!element.hasAttribute('data-system-text')) return style;
        return new Proxy(style, {
          get: (target, key) => {
            if (key === 'fontSize') return `${w.systemBodyPx}px`;
            const value: unknown = Reflect.get(target, key);
            return typeof value === 'function' ? (value as () => unknown).bind(target) : value;
          },
        });
      };
      // Was das Skript im Kopf vor dem ersten Zeichnen setzt, noch bevor die App läuft.
      document.addEventListener('readystatechange', () => {
        if (document.readyState === 'interactive') {
          w.earlyScale = document.documentElement.style.getPropertyValue('--font-scale');
        }
      });
    });
  });

  const rootPx = (page: Page) =>
    page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).fontSize));
  const setSystemPx = (page: Page, px: number) =>
    page.evaluate((value) => {
      (window as unknown as { systemBodyPx: number }).systemBodyPx = value;
      // Zurück aus den Einstellungen des iPhones: Die App wird wieder sichtbar.
      document.dispatchEvent(new Event('visibilitychange'));
    }, px);

  test('größere Schrift am iPhone macht die App größer, schon vor dem ersten Bild', async ({
    page,
  }) => {
    await page.goto('./#/einstellungen');
    await expect(title(page, 'Einstellungen')).toBeVisible();
    // 21 px statt 17 px: 124 %, schon bevor die App läuft (kein Sprung beim Start).
    expect(
      await page.evaluate(() => (window as unknown as { earlyScale: string }).earlyScale),
    ).toBe('1.235');
    await expect.poll(() => rootPx(page)).toBeCloseTo(16 * 1.235, 1);
    const size = page.getByRole('slider', { name: 'Textgröße' });
    await expect(size).toHaveValue('1');
    await expect(
      page.getByText('zusätzlich zur Textgröße deines iPhones. Zusammen gerade 124 %.'),
    ).toBeVisible();

    // Die eigene Einstellung kommt dazu, höchstens bis 150 %.
    await size.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(size).toHaveValue('1.2');
    await expect.poll(() => rootPx(page)).toBeCloseTo(16 * 1.482, 1);
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => rootPx(page)).toBeCloseTo(16 * 1.5, 1);
    await expect(page.getByText('Zusammen gerade 150 %.', { exact: false })).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(size).toHaveValue('1');

    // Am iPhone wieder die Standardgröße eingestellt: alles wie bisher.
    await setSystemPx(page, 17);
    await expect.poll(() => rootPx(page)).toBeCloseTo(16, 1);
    await expect(page.getByText('Vergrößert alle Texte und Bedienelemente.')).toBeVisible();
    await expect(page.getByText('zusätzlich zur Textgröße deines iPhones')).toHaveCount(0);

    // Kleinere Schrift am iPhone macht die App nicht kleiner als bisher.
    await setSystemPx(page, 14);
    await expect.poll(() => rootPx(page)).toBeCloseTo(16, 1);
    await expect(page.locator('[data-system-text]')).toHaveCount(1);
    await expect(page.locator('[data-system-text]')).toHaveAttribute('aria-hidden', 'true');
  });
});

test.describe('Bildschirm bleibt an, solange geübt wird (D-184)', () => {
  test.beforeEach(async ({ page }) => {
    // Screen Wake Lock zum Mitzählen: Anfragen und gerade gehaltene Sperren.
    await page.addInitScript(() => {
      const w = window as unknown as { screenLock: { requests: number; held: number } };
      w.screenLock = { requests: 0, held: 0 };
      const wakeLock = {
        request: () => {
          w.screenLock.requests++;
          w.screenLock.held++;
          const sentinel = new EventTarget() as EventTarget & {
            released: boolean;
            type: 'screen';
            release: () => Promise<void>;
          };
          sentinel.released = false;
          sentinel.type = 'screen';
          sentinel.release = () => {
            if (!sentinel.released) {
              sentinel.released = true;
              w.screenLock.held--;
              sentinel.dispatchEvent(new Event('release'));
            }
            return Promise.resolve();
          };
          return Promise.resolve(sentinel);
        },
      };
      Object.defineProperty(Navigator.prototype, 'wakeLock', {
        configurable: true,
        get: () => wakeLock,
      });
    });
  });

  const held = (page: Page) =>
    page.evaluate(() => (window as unknown as { screenLock: { held: number } }).screenLock.held);

  test('in Übungen an, bis drei Minuten lang nichts passiert, draußen beim iPhone', async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto('./#/ueben');
    await expect(title(page, 'Üben')).toBeVisible();
    expect(await held(page)).toBe(0);

    await page.goto('./#/ueben/improvisieren');
    await expect(page.getByRole('dialog', { name: 'Ton einschalten' })).toBeVisible();
    await expect.poll(() => held(page)).toBe(1);
    await page.clock.fastForward('02:50');
    expect(await held(page)).toBe(1);
    await page.clock.fastForward('00:20');
    await expect.poll(() => held(page)).toBe(0);
    // Eine Taste oder Berührung, und er bleibt wieder an.
    await page.keyboard.press('Shift');
    await expect.poll(() => held(page)).toBe(1);

    await page.goto('./#/ueben');
    await expect(title(page, 'Üben')).toBeVisible();
    await expect.poll(() => held(page)).toBe(0);
  });

  test('auf anderen Seiten nur, solange etwas klingt: Metronom im Sound-Check', async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto('./#/sound-check');
    const gate = page.getByRole('dialog', { name: 'Ton einschalten' });
    await gate.getByRole('button', { name: 'Tippe zum Starten' }).click();
    await expect(gate).toBeHidden();
    await page.clock.fastForward('00:20');
    expect(await held(page)).toBe(0);

    await page.getByRole('button', { name: 'Metronom starten' }).click();
    await expect.poll(() => held(page)).toBe(1);
    await page.clock.fastForward('05:00');
    expect(await held(page)).toBe(1);
    await page.getByRole('button', { name: 'Metronom stoppen' }).click();
    await page.clock.fastForward('00:16');
    await expect.poll(() => held(page)).toBe(0);
  });
});

test.describe('Startbild wie eine App (D-185)', () => {
  const launchLinks = (page: Page) =>
    page
      .locator('link[rel="apple-touch-startup-image"]')
      .evaluateAll((links) => links.map((link) => (link as HTMLLinkElement).href));

  test('die installierte App öffnet im Grund statt weiß, und das Korn legt sich weich darauf', async ({
    page,
  }) => {
    await page.goto('./');
    const hrefs = await launchLinks(page);
    // Alle iPhones und iPads, hochkant und quer, zunächst dunkel wie die Voreinstellung.
    expect(hrefs.length).toBeGreaterThanOrEqual(60);
    expect(hrefs.filter((href) => !/\/launch\/dark-\d+x\d+\.png$/.test(href))).toEqual([]);
    for (const href of new Set(hrefs)) {
      const response = await page.request.get(href);
      expect(response.status(), href).toBe(200);
      expect(response.headers()['content-type'], href).toContain('image/png');
    }
    // iOS holt die Bilder selbst: Im Offline-Speicher belegen sie keinen Platz.
    expect(await (await page.request.get('sw.js')).text()).not.toContain('launch/');
    // Das Sandkorn blendet beim Öffnen ein und steht danach in gewohnter Stärke.
    const grain = () =>
      page.evaluate(() => {
        const style = getComputedStyle(document.body, '::after');
        return { name: style.animationName, opacity: style.opacity };
      });
    expect((await grain()).name).toBe('grain-settle');
    await expect.poll(async () => (await grain()).opacity).toBe('0.24');
  });

  test('bei heller Darstellung nimmt sie die hellen Startbilder', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'ohrwerk.settings',
        JSON.stringify({ state: { theme: 'light' }, version: 14 }),
      );
    });
    await page.goto('./');
    const hrefs = await launchLinks(page);
    expect(hrefs.filter((href) => !/\/launch\/light-\d+x\d+\.png$/.test(href))).toEqual([]);
    const first = hrefs[0] ?? '';
    expect((await page.request.get(first)).status()).toBe(200);
    // Zurück auf dunkel in den Einstellungen: Die Links folgen sofort.
    await page.goto('./#/einstellungen');
    await page
      .getByRole('radiogroup', { name: 'Farbschema' })
      .getByRole('radio', { name: 'Dunkel' })
      .click();
    await expect
      .poll(async () => (await launchLinks(page)).every((href) => href.includes('/launch/dark-')))
      .toBe(true);
  });
});

test.describe('Tastatur wie am iPhone (D-186)', () => {
  test.use({ userAgent: IPHONE });
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Die Lupe oben rechts gibt es nur am Handy.');
    // Welche Felder und Überschriften der Reihe nach den Fokus bekommen.
    await page.addInitScript(() => {
      const w = window as unknown as { focusTrail: string[] };
      w.focusTrail = [];
      document.addEventListener('focusin', (event) => {
        const element = event.target as HTMLElement;
        if (element.dataset.keyboardHandoff !== undefined) w.focusTrail.push('übergabe');
        else if (element instanceof HTMLInputElement) w.focusTrail.push(element.type);
        else if (element.tagName === 'H1') w.focusTrail.push('überschrift');
      });
    });
  });

  const focusTrail = (page: Page) =>
    page.evaluate(() => (window as unknown as { focusTrail: string[] }).focusTrail.splice(0));

  /** Ein Finger wischt über das Element nach oben (wie beim Scrollen). */
  const drag = (target: Locator, distance: number) =>
    target.evaluate((element, dy) => {
      const box = element.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      const at = (clientY: number) =>
        new Touch({ identifier: 1, target: element, clientX: x, clientY });
      const send = (type: string, touches: Touch[], changed: Touch) =>
        element.dispatchEvent(
          new TouchEvent(type, { bubbles: true, touches, changedTouches: [changed] }),
        );
      send('touchstart', [at(y)], at(y));
      send('touchmove', [at(y - dy)], at(y - dy));
      send('touchend', [], at(y - dy));
    }, distance);

  test('die Lupe öffnet die Suche mit offener Tastatur, und schon Getipptes kommt mit', async ({
    page,
  }) => {
    await page.goto('./#/lernen');
    await expect(title(page, 'Lernen')).toBeVisible();
    await focusTrail(page);
    // Die Suchseite lädt hier absichtlich langsam. So lange hält ein unsichtbares Feld die Tastatur.
    await page.route(/SearchPage-[\w-]+\.js$/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 600));
      await route.continue();
    });
    await page.getByRole('link', { name: 'Suchen', exact: true }).tap();
    const handoff = page.locator('[data-keyboard-handoff]');
    await expect(handoff).toBeFocused();
    await page.keyboard.type('quin');

    const field = page.getByRole('searchbox', { name: 'Suchbegriff' });
    await expect(field).toBeFocused();
    await expect(field).toHaveValue('quin');
    await expect(page).toHaveURL(/#\/suche\?q=quin$/);
    await expect(handoff).toHaveCount(0);
    // Vom Antippen direkt ins Suchfeld, nie über die Überschrift: Dort ginge die Tastatur zu.
    expect(await focusTrail(page)).toEqual(['übergabe', 'search']);
  });

  test('ein Vorschlag mit dem Finger und Wischen über die Treffer schließen die Tastatur', async ({
    page,
  }) => {
    await page.goto('./#/suche');
    const field = page.getByRole('searchbox', { name: 'Suchbegriff' });
    await expect(field).toBeFocused();
    await page.getByRole('button', { name: 'Metronom' }).tap();
    await expect(field).toHaveValue('Metronom');
    await expect(field).not.toBeFocused();
    const hit = page.getByRole('link', { name: /^Sound-Check/ });
    await expect(hit).toBeVisible();

    await field.tap();
    await expect(field).toBeFocused();
    // Ein kurzes Zucken schließt nichts, ein Wischen über die Treffer schon.
    await drag(hit, 4);
    await expect(field).toBeFocused();
    await drag(hit, 40);
    await expect(field).not.toBeFocused();
    // Im Feld selbst (etwa um den Cursor zu setzen) bleibt die Tastatur.
    await field.tap();
    await drag(field, 40);
    await expect(field).toBeFocused();
  });
});
