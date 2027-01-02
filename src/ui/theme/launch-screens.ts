import type { ResolvedTheme } from './theme-colors';

/**
 * Startbilder der installierten App am iPhone und iPad (D-185). Ohne sie zeigt iOS beim Öffnen
 * vom Home-Bildschirm eine weiße Fläche, bis die Seite steht: Abends im dunklen Grund blitzt es
 * dann hell auf. iOS nimmt ein Startbild nur, wenn es aufs Pixel zum Bildschirm passt, daher eins
 * je Größe, hochkant und quer. Es zeigt nur den leeren Grund in seiner Farbe, wie Apple es für
 * Startbilder verlangt: so, wie die App aussieht, bevor ihr Inhalt steht. Jede Datei wiegt unter
 * einem Kilobyte. Die Bilder entstehen beim Bauen (`scripts/launch-screens.ts`); das Skript im
 * Kopf von index.html und `applyAppearance` nehmen bei heller Darstellung die hellen.
 */

interface Screen {
  /** Bildschirm hochkant, in Punkten. */
  width: number;
  height: number;
  /** Pixel je Punkt. */
  ratio: 2 | 3;
}

const SCREENS: readonly Screen[] = [
  { width: 440, height: 956, ratio: 3 }, // iPhone 16 Pro Max, 17 Pro Max
  { width: 420, height: 912, ratio: 3 }, // iPhone Air
  { width: 402, height: 874, ratio: 3 }, // iPhone 16 Pro, 17, 17 Pro
  { width: 430, height: 932, ratio: 3 }, // iPhone 14 Pro Max, 15 Plus, 15 Pro Max, 16 Plus
  { width: 393, height: 852, ratio: 3 }, // iPhone 14 Pro, 15, 15 Pro, 16
  { width: 428, height: 926, ratio: 3 }, // iPhone 12 Pro Max, 13 Pro Max, 14 Plus
  { width: 390, height: 844, ratio: 3 }, // iPhone 12, 12 Pro, 13, 13 Pro, 14, 16e
  { width: 375, height: 812, ratio: 3 }, // iPhone X, XS, 11 Pro, 12 mini, 13 mini
  { width: 414, height: 896, ratio: 3 }, // iPhone XS Max, 11 Pro Max
  { width: 414, height: 896, ratio: 2 }, // iPhone XR, 11
  { width: 414, height: 736, ratio: 3 }, // iPhone 6 Plus bis 8 Plus
  { width: 375, height: 667, ratio: 2 }, // iPhone 6 bis 8, SE (2. und 3. Generation)
  { width: 320, height: 568, ratio: 2 }, // iPhone SE (1. Generation), iPod touch
  { width: 1032, height: 1376, ratio: 2 }, // iPad Pro 13" (M4)
  { width: 1024, height: 1366, ratio: 2 }, // iPad Pro 12,9", iPad Air 13"
  { width: 834, height: 1210, ratio: 2 }, // iPad Pro 11" (M4)
  { width: 834, height: 1194, ratio: 2 }, // iPad Pro 11"
  { width: 820, height: 1180, ratio: 2 }, // iPad Air 10,9" und 11", iPad 10,9"
  { width: 834, height: 1112, ratio: 2 }, // iPad Air 10,5", iPad Pro 10,5"
  { width: 810, height: 1080, ratio: 2 }, // iPad 10,2"
  { width: 768, height: 1024, ratio: 2 }, // iPad 9,7", iPad mini bis 5. Generation
  { width: 744, height: 1133, ratio: 2 }, // iPad mini (6. und 7. Generation)
];

export interface LaunchImage {
  /** Größe des Bildes in Pixeln; quer ist es breiter als hoch. */
  width: number;
  height: number;
  /** Medienabfragen, unter denen iOS es zeigt; eine reicht. */
  media: readonly string[];
}

function query(width: number, height: number, ratio: number, orientation: string): string {
  return [
    `(device-width: ${width}px)`,
    `(device-height: ${height}px)`,
    `(-webkit-device-pixel-ratio: ${ratio})`,
    `(orientation: ${orientation})`,
  ].join(' and ');
}

/**
 * Alle Startbilder, hochkant und quer: Die App dreht sich mit (im Manifest `orientation: any`),
 * und wer das iPhone für die Klaviatur quer hält, öffnet sie auch quer. Ob iOS quer die Maße
 * tauscht, sagt Apple nicht; die Anleitungen im Netz widersprechen sich. Das Querbild gilt deshalb
 * für beide Schreibweisen.
 */
export function launchImages(): LaunchImage[] {
  return SCREENS.flatMap(({ width, height, ratio }) => [
    {
      width: width * ratio,
      height: height * ratio,
      media: [query(width, height, ratio, 'portrait')],
    },
    {
      width: height * ratio,
      height: width * ratio,
      media: [query(width, height, ratio, 'landscape'), query(height, width, ratio, 'landscape')],
    },
  ]);
}

/** Datei im Build, z. B. `launch/dark-1290x2796.png`. */
export function launchFile(image: Pick<LaunchImage, 'width' | 'height'>, theme: ResolvedTheme) {
  return `launch/${theme}-${image.width}x${image.height}.png`;
}

/** Dasselbe Startbild in der anderen Darstellung (für index.html und `applyAppearance`). */
export function launchHref(href: string, theme: ResolvedTheme): string {
  return href.replace(/launch\/(?:dark|light)-/, `launch/${theme}-`);
}

/** Platzhalter in index.html, den der Build durch die Links ersetzt. */
export const LAUNCH_MARKER = '<!-- launch-screens -->';

/** Die Links für den Kopf von index.html, dunkel (das Skript dort tauscht bei hell). */
export function launchLinks(indent = '    '): string {
  return launchImages()
    .flatMap((image) =>
      image.media.map(
        (media) =>
          `<link rel="apple-touch-startup-image" href="./${launchFile(image, 'dark')}" media="${media}" />`,
      ),
    )
    .join(`\n${indent}`);
}
