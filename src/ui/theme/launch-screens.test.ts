import { afterEach, describe, expect, it } from 'vitest';
import html from '../../../index.html?raw';
import { LAUNCH_MARKER, launchFile, launchHref, launchImages, launchLinks } from './launch-screens';
import { THEME_COLORS } from './theme-colors';

const MEDIA =
  /^\(device-width: (\d+)px\) and \(device-height: (\d+)px\) and \(-webkit-device-pixel-ratio: ([23])\) and \(orientation: (portrait|landscape)\)$/;

describe('Startbilder der installierten App (D-185)', () => {
  const images = launchImages();

  it('gibt es für das iPhone 14 Pro Max und die aktuellen iPhones und iPads, hochkant und quer', () => {
    expect(images.flatMap((image) => image.media)).toEqual(
      expect.arrayContaining([
        '(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)',
        '(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)',
        '(device-width: 932px) and (device-height: 430px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)',
      ]),
    );
    const sizes = images.map((image) => `${image.width}x${image.height}`);
    expect(sizes).toEqual(
      expect.arrayContaining([
        '1290x2796', // iPhone 14 Pro Max hochkant
        '2796x1290', // und quer, etwa für die Klaviatur
        '1320x2868', // iPhone 16 und 17 Pro Max
        '1206x2622', // iPhone 17
        '1179x2556', // iPhone 15
        '1170x2532', // iPhone 14
        '750x1334', // iPhone SE
        '2064x2752', // iPad Pro 13" hochkant
        '2752x2064', // und quer
      ]),
    );
    expect(new Set(sizes).size).toBe(sizes.length);
  });

  it('jede Abfrage passt aufs Pixel zu ihrem Bild und trifft nur eines', () => {
    const seen = new Set<string>();
    for (const image of images) {
      for (const media of image.media) {
        const m = MEDIA.exec(media);
        if (!m) throw new Error(`Abfrage unerwartet: ${media}`);
        const [w, h, ratio] = [Number(m[1]), Number(m[2]), Number(m[3])];
        const short = Math.min(w, h) * ratio;
        const long = Math.max(w, h) * ratio;
        expect([image.width, image.height]).toEqual(
          m[4] === 'portrait' ? [short, long] : [long, short],
        );
        expect(seen.has(media), media).toBe(false);
        seen.add(media);
      }
    }
  });

  it('Dateinamen nennen Darstellung und Pixel; der Tausch ändert nur die Darstellung', () => {
    expect(launchFile({ width: 1290, height: 2796 }, 'dark')).toBe('launch/dark-1290x2796.png');
    expect(launchHref('./launch/dark-1290x2796.png', 'light')).toBe('./launch/light-1290x2796.png');
    expect(launchHref('./launch/light-1290x2796.png', 'dark')).toBe('./launch/dark-1290x2796.png');
    expect(launchHref('./launch/dark-1290x2796.png', 'dark')).toBe('./launch/dark-1290x2796.png');
  });

  it('index.html hat den Platz für die Links vor dem Skript, das die Darstellung setzt', () => {
    expect(html.split(LAUNCH_MARKER)).toHaveLength(2);
    expect(html.indexOf(LAUNCH_MARKER)).toBeLessThan(html.indexOf('<script>'));
    expect(html).toContain(`<meta name="theme-color" content="${THEME_COLORS.dark}" />`);
  });
});

describe('Skript im Kopf von index.html (D-185)', () => {
  const script = /<script>([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '';

  afterEach(() => {
    document.head.innerHTML = '';
    localStorage.clear();
  });

  function run(theme: string | undefined): void {
    document.head.innerHTML = `<meta name="theme-color" content="" />\n${launchLinks('')}`;
    localStorage.setItem('ohrwerk.settings', JSON.stringify({ state: theme ? { theme } : {} }));
    // Genau das Skript aus index.html, wie es der Browser vor dem ersten Zeichnen ausführt.
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const execute = new Function(script) as () => void;
    execute();
  }

  const hrefs = () =>
    [...document.querySelectorAll('link[rel="apple-touch-startup-image"]')].map(
      (link) => link.getAttribute('href') ?? '',
    );

  it.each([
    ['dark', 'dark'],
    [undefined, 'dark'],
    ['light', 'light'],
    // Die Vorgabe des Systems ist im Test hell (matchMedia trifft nie).
    ['system', 'light'],
  ] as const)('Einstellung %s: Startbilder und Leiste %s', (theme, expected) => {
    run(theme);
    const links = hrefs();
    expect(links.length).toBe(launchImages().flatMap((image) => image.media).length);
    for (const href of links)
      expect(href).toMatch(new RegExp(`^\\./launch/${expected}-\\d+x\\d+\\.png$`));
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe(
      THEME_COLORS[expected],
    );
    expect(document.documentElement.dataset.theme).toBe(expected);
  });
});
