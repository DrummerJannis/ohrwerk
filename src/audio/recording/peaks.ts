/**
 * Heraushören (D-142): Wellenform einer eigenen Aufnahme. Gespeichert werden nur Spitzenwerte
 * (ein paar Hundert Zahlen), nicht der Ton selbst.
 */

/** So viele Spitzenwerte je Aufnahme werden gespeichert. */
export const PEAK_COUNT = 1000;
/** Abtastrate zum Dekodieren: genug für die Hüllkurve, spart Speicher am iPhone. */
const PEAK_RATE = 8000;
/**
 * Länger dekodiert Ohrwerk nicht: Der Browser dekodiert intern zuerst in voller Abtastrate
 * (10 Minuten Stereo sind dann gut 200 MB), das soll auch ein kleineres iPhone schaffen. Längere
 * Stücke bekommen die Leiste ohne Wellenform.
 */
export const MAX_PEAK_SECONDS = 10 * 60;

/**
 * Spitzenwerte je Abschnitt (größter Betrag über alle Kanäle), auf 0–1 normiert. Eine leichte
 * Kurve hebt leise Stellen an, damit man die Form auch bei zurückhaltenden Aufnahmen sieht.
 */
export function computePeaks(channels: readonly Float32Array[], buckets = PEAK_COUNT): number[] {
  const length = channels.reduce((max, c) => Math.max(max, c.length), 0);
  if (length === 0 || buckets <= 0) return [];
  const count = Math.min(buckets, length);
  const raw = new Array<number>(count).fill(0);
  for (let b = 0; b < count; b++) {
    const from = Math.floor((b * length) / count);
    const to = Math.max(from + 1, Math.floor(((b + 1) * length) / count));
    let peak = 0;
    for (const channel of channels) {
      const end = Math.min(to, channel.length);
      for (let i = from; i < end; i++) {
        const v = Math.abs(channel[i] ?? 0);
        if (v > peak) peak = v;
      }
    }
    raw[b] = peak;
  }
  const max = raw.reduce((m, v) => Math.max(m, v), 0);
  if (max <= 0) return raw.map(() => 0);
  return raw.map((v) => Math.round((v / max) ** 0.7 * 1000) / 1000);
}

/** Für die Anzeige auf n Balken zusammenfassen (Maximum je Gruppe). */
export function rebucket(peaks: readonly number[], n: number): number[] {
  if (n <= 0 || peaks.length === 0) return [];
  if (peaks.length <= n) return [...peaks];
  const out = new Array<number>(n).fill(0);
  for (let b = 0; b < n; b++) {
    const from = Math.floor((b * peaks.length) / n);
    const to = Math.max(from + 1, Math.floor(((b + 1) * peaks.length) / n));
    let peak = 0;
    for (let i = from; i < to; i++) peak = Math.max(peak, peaks[i] ?? 0);
    out[b] = peak;
  }
  return out;
}

/** Gültige gespeicherte Spitzenwerte (z. B. nach einem Absturz beim Berechnen)? */
export function validPeaks(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= PEAK_COUNT &&
    value.every((v) => typeof v === 'number' && v >= 0 && v <= 1)
  );
}

type OfflineCtor = new (
  channels: number,
  length: number,
  sampleRate: number,
) => OfflineAudioContext;

/**
 * Datei dekodieren und Spitzenwerte berechnen. Gibt null zurück, wenn der Browser die Datei nicht
 * dekodieren kann (manche Videos) oder sie zu lang ist; abspielen lässt sie sich dann trotzdem.
 */
export async function decodePeaks(blob: Blob, duration: number): Promise<number[] | null> {
  if (!(duration > 0) || duration > MAX_PEAK_SECONDS) return null;
  const Ctor =
    (window as unknown as { OfflineAudioContext?: OfflineCtor }).OfflineAudioContext ??
    (window as unknown as { webkitOfflineAudioContext?: OfflineCtor }).webkitOfflineAudioContext;
  if (!Ctor) return null;
  try {
    const context = new Ctor(1, 1, PEAK_RATE);
    const buffer = await context.decodeAudioData(await blob.arrayBuffer());
    const channels: Float32Array[] = [];
    for (let c = 0; c < buffer.numberOfChannels; c++) channels.push(buffer.getChannelData(c));
    const peaks = computePeaks(channels);
    return peaks.length > 0 ? peaks : null;
  } catch {
    return null;
  }
}
