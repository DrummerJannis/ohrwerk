import { deflateSync } from 'node:zlib';
import type { Plugin } from 'vite';
import {
  LAUNCH_MARKER,
  launchFile,
  launchImages,
  launchLinks,
} from '../src/ui/theme/launch-screens';
import type { ResolvedTheme } from '../src/ui/theme/theme-colors';

/**
 * Baut die Startbilder der installierten App (D-185, `src/ui/theme/launch-screens.ts`): Der Build
 * legt für jede Bildschirmgröße ein dunkles und ein helles Bild ab und setzt die Links in den Kopf
 * von index.html. Nichts davon liegt im Projekt und nichts im Offline-Speicher: iOS holt die
 * Bilder selbst, wenn jemand die App zum Home-Bildschirm hinzufügt.
 */
export function launchScreens(colors: Readonly<Record<ResolvedTheme, string>>): Plugin {
  return {
    name: 'ohrwerk-launch-screens',
    transformIndexHtml: {
      // Nach Vite: Es soll die Links nicht als eigene Dateien auflösen wollen.
      order: 'post',
      handler(html) {
        if (!html.includes(LAUNCH_MARKER)) {
          throw new Error(`index.html: Platzhalter ${LAUNCH_MARKER} für die Startbilder fehlt`);
        }
        return html.replace(LAUNCH_MARKER, launchLinks());
      },
    },
    generateBundle() {
      for (const image of launchImages()) {
        for (const theme of ['dark', 'light'] as const) {
          this.emitFile({
            type: 'asset',
            fileName: launchFile(image, theme),
            source: solidPng(image.width, image.height, colors[theme]),
          });
        }
      }
    },
  };
}

const SIGNATURE = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of bytes) c = (CRC_TABLE[(c ^ byte) & 0xff] ?? 0) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'latin1');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}

/**
 * Ein PNG in einer einzigen Farbe: Palette mit einem Eintrag und einem Bit je Pixel, in sRGB wie
 * die Farben der Seite. Alle Zeilen sind Nullen und packen sich auf wenige hundert Byte.
 */
export function solidPng(width: number, height: number, hex: string): Buffer {
  const rgb = Buffer.from(hex.replace('#', ''), 'hex');
  if (rgb.length !== 3) throw new Error(`Farbe ${hex} ist kein #rrggbb`);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 1; // Bittiefe
  header[9] = 3; // Palette; Kompression, Filter und Zeilensprung bleiben 0
  // Je Zeile ein Filter-Byte und die Pixel; alles 0 heißt: ohne Filter, Farbe 0.
  const rows = Buffer.alloc(height * (1 + Math.ceil(width / 8)));
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', header),
    chunk('sRGB', Uint8Array.of(0)),
    chunk('PLTE', rgb),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', new Uint8Array(0)),
  ]);
}
