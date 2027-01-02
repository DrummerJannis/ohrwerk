import { inflateSync } from 'node:zlib';
import type {
  IndexHtmlTransformContext,
  MinimalPluginContextWithoutEnvironment,
  Rolldown,
} from 'vite';
import { describe, expect, it, vi } from 'vitest';
import { LAUNCH_MARKER, launchFile, launchImages } from '../src/ui/theme/launch-screens';
import { THEME_COLORS } from '../src/ui/theme/theme-colors';
import { crc32, launchScreens, solidPng } from './launch-screens';

/** Zerlegt ein PNG in seine Teile und prüft dabei jede Prüfsumme. */
function chunks(png: Buffer): [string, Buffer][] {
  expect([...png.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const parts: [string, Buffer][] = [];
  let at = 8;
  while (at < png.length) {
    const length = png.readUInt32BE(at);
    const type = png.toString('latin1', at + 4, at + 8);
    expect(png.readUInt32BE(at + 8 + length)).toBe(crc32(png.subarray(at + 4, at + 8 + length)));
    parts.push([type, png.subarray(at + 8, at + 8 + length)]);
    at += 12 + length;
  }
  return parts;
}

describe('Startbilder bauen (D-185)', () => {
  it('rechnet die Prüfsumme wie PNG', () => {
    // Bekannt aus jedem PNG: das leere Schlussstück „IEND“.
    expect(crc32(Buffer.from('IEND', 'latin1'))).toBe(0xae426082);
  });

  it('ein Bild ist ein gültiges PNG in genau der Farbe des Grunds und unter einem Kilobyte', () => {
    const png = solidPng(1290, 2796, THEME_COLORS.dark);
    const parts = chunks(png);
    expect(parts.map(([type]) => type)).toEqual(['IHDR', 'sRGB', 'PLTE', 'IDAT', 'IEND']);
    const header = parts[0]?.[1] ?? Buffer.alloc(0);
    expect([header.readUInt32BE(0), header.readUInt32BE(4)]).toEqual([1290, 2796]);
    expect([...header.subarray(8)]).toEqual([1, 3, 0, 0, 0]);
    expect([...(parts[2]?.[1] ?? [])]).toEqual([0x04, 0x1b, 0x1d]);
    const rows = inflateSync(parts[3]?.[1] ?? Buffer.alloc(0));
    expect(rows.length).toBe(2796 * (1 + Math.ceil(1290 / 8)));
    expect(rows.every((byte) => byte === 0)).toBe(true);
    expect(png.length).toBeLessThan(1024);
  });

  it('auch das größte Bild (iPad Pro 13" quer) bleibt unter einem Kilobyte', () => {
    const largest = Math.max(...launchImages().map((image) => image.width * image.height));
    const image = launchImages().find((i) => i.width * i.height === largest);
    expect(image).toBeDefined();
    if (!image) return;
    expect(solidPng(image.width, image.height, THEME_COLORS.light).length).toBeLessThan(1024);
  });

  it('lehnt Farben ab, die kein #rrggbb sind', () => {
    expect(() => solidPng(10, 10, '#abc')).toThrow(/#rrggbb/);
  });

  const plugin = launchScreens(THEME_COLORS);

  it('setzt die Links an den Platzhalter und bemerkt, wenn er fehlt', async () => {
    const hook = plugin.transformIndexHtml;
    if (!hook || typeof hook === 'function') throw new Error('Hook fehlt');
    expect(hook.order).toBe('post');
    const self = {} as MinimalPluginContextWithoutEnvironment;
    const ctx = {} as IndexHtmlTransformContext;
    const out = await hook.handler.call(self, `<head>\n    ${LAUNCH_MARKER}\n</head>`, ctx);
    if (typeof out !== 'string') throw new Error('Kein HTML zurück');
    const links = out.match(/rel="apple-touch-startup-image"/g) ?? [];
    expect(links.length).toBe(launchImages().flatMap((image) => image.media).length);
    expect(out).not.toContain(LAUNCH_MARKER);
    expect(() => hook.handler.call(self, '<head></head>', ctx)).toThrow(/Platzhalter/);
  });

  it('legt je Größe ein dunkles und ein helles Bild in der richtigen Farbe ab', () => {
    const hook = plugin.generateBundle;
    if (!hook) throw new Error('Hook fehlt');
    const emitFile = vi.fn();
    const handler = typeof hook === 'function' ? hook : hook.handler;
    void handler.call(
      { emitFile } as unknown as Rolldown.PluginContext,
      {} as Rolldown.NormalizedOutputOptions,
      {},
      true,
    );
    const emitted = emitFile.mock.calls.map(
      ([file]) => file as { type: string; fileName: string; source: Buffer },
    );
    const expected = launchImages().flatMap((image) => [
      launchFile(image, 'dark'),
      launchFile(image, 'light'),
    ]);
    expect(emitted.map((file) => file.fileName).sort()).toEqual(expected.sort());
    const light = emitted.find((file) => file.fileName === 'launch/light-1290x2796.png');
    expect(light?.type).toBe('asset');
    const palette = chunks(light?.source ?? Buffer.alloc(8)).find(([type]) => type === 'PLTE');
    expect(`#${palette?.[1].toString('hex') ?? ''}`).toBe(THEME_COLORS.light);
  });
});
