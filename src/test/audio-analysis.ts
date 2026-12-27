/** Signalanalyse für Audio-Tests (läuft im Browser auf gerenderten Puffern). */

export function channels(buffer: AudioBuffer): Float32Array[] {
  return Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
}

export function peak(buffer: AudioBuffer, from = 0, to = buffer.duration): number {
  const sr = buffer.sampleRate;
  let max = 0;
  for (const data of channels(buffer)) {
    for (let i = Math.floor(from * sr); i < Math.min(data.length, Math.floor(to * sr)); i++) {
      max = Math.max(max, Math.abs(data[i] ?? 0));
    }
  }
  return max;
}

export function hasNaN(buffer: AudioBuffer): boolean {
  return channels(buffer).some((data) => data.some((x) => !Number.isFinite(x)));
}

export function toDb(x: number): number {
  return x > 0 ? 20 * Math.log10(x) : -Infinity;
}

/** Größte Änderung zwischen zwei Abtastwerten in einem Zeitfenster (Kanal 0). */
export function maxSlope(buffer: AudioBuffer, from: number, to: number): number {
  const data = buffer.getChannelData(0);
  const sr = buffer.sampleRate;
  let max = 0;
  const start = Math.max(1, Math.floor(from * sr));
  const end = Math.min(data.length, Math.floor(to * sr));
  for (let i = start; i < end; i++)
    max = Math.max(max, Math.abs((data[i] ?? 0) - (data[i - 1] ?? 0)));
  return max;
}

export function rms(data: Float32Array, from: number, to: number, sampleRate: number): number {
  const start = Math.max(0, Math.floor(from * sampleRate));
  const end = Math.min(data.length, Math.floor(to * sampleRate));
  let sum = 0;
  for (let i = start; i < end; i++) sum += (data[i] ?? 0) ** 2;
  return Math.sqrt(sum / Math.max(1, end - start));
}

/** K-gewichteter Pegel (vereinfacht nach ITU-R BS.1770) in dB, Kanal 0. */
export async function kWeightedLevel(
  buffer: AudioBuffer,
  from: number,
  to: number,
): Promise<number> {
  const ctx = new OfflineAudioContext(1, buffer.length, buffer.sampleRate);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const shelf = ctx.createBiquadFilter();
  shelf.type = 'highshelf';
  shelf.frequency.value = 1681;
  shelf.gain.value = 4;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 38;
  hp.Q.value = 0.5;
  src.connect(shelf);
  shelf.connect(hp);
  hp.connect(ctx.destination);
  src.start(0);
  const out = await ctx.startRendering();
  return toDb(rms(out.getChannelData(0), from, to, out.sampleRate));
}

/** Grundfrequenz per normierter Autokorrelation (Kanal 0, Fenster ab `from`). */
export function estimatePitch(
  buffer: AudioBuffer,
  from: number,
  windowSize = 8192,
  minHz = 50,
  maxHz = 2000,
): number {
  const data = buffer.getChannelData(0);
  const sr = buffer.sampleRate;
  const start = Math.floor(from * sr);
  const frame = data.subarray(start, start + windowSize);
  const minLag = Math.floor(sr / maxHz);
  const maxLag = Math.ceil(sr / minHz);
  const corr = new Float64Array(maxLag + 2);
  for (let lag = minLag; lag <= maxLag + 1; lag++) {
    let num = 0;
    let e1 = 0;
    let e2 = 0;
    for (let i = 0; i + lag < frame.length; i++) {
      const a = frame[i] ?? 0;
      const b = frame[i + lag] ?? 0;
      num += a * b;
      e1 += a * a;
      e2 += b * b;
    }
    corr[lag] = num / Math.sqrt(e1 * e2 || 1);
  }
  // Erstes deutliches Maximum (≥ 90 % des globalen) – vermeidet Oktavfehler nach unten.
  let globalMax = 0;
  for (let lag = minLag; lag <= maxLag; lag++) globalMax = Math.max(globalMax, corr[lag] ?? 0);
  for (let lag = minLag + 1; lag <= maxLag; lag++) {
    const c = corr[lag] ?? 0;
    if (c >= 0.9 * globalMax && c >= (corr[lag - 1] ?? 0) && c >= (corr[lag + 1] ?? 0)) {
      // Parabolische Interpolation
      const y0 = corr[lag - 1] ?? 0;
      const y2 = corr[lag + 1] ?? 0;
      const shift = (y0 - y2) / (2 * (y0 - 2 * c + y2) || 1);
      return sr / (lag + shift);
    }
  }
  return 0;
}

/** Zeitpunkte, an denen das Signal nach Stille die Schwelle überschreitet. */
export function onsets(buffer: AudioBuffer, threshold = 0.02, minGap = 0.05): number[] {
  const data = buffer.getChannelData(0);
  const sr = buffer.sampleRate;
  const result: number[] = [];
  let last = -Infinity;
  for (let i = 0; i < data.length; i++) {
    if (Math.abs(data[i] ?? 0) > threshold && i / sr - last > minGap) {
      result.push(i / sr);
      last = i / sr;
    }
    if (Math.abs(data[i] ?? 0) > threshold) last = i / sr;
  }
  return result;
}

/** Leistung bei genau einer Frequenz (Hann-Fenster) im Abschnitt ab `from`, für Teiltonverhältnisse. */
export function powerAt(buffer: AudioBuffer, from: number, seconds: number, hz: number): number {
  const data = buffer.getChannelData(0);
  const sr = buffer.sampleRate;
  const start = Math.floor(from * sr);
  const n = Math.min(Math.floor(seconds * sr), data.length - start);
  const w = (2 * Math.PI * hz) / sr;
  let re = 0;
  let im = 0;
  for (let i = 0; i < n; i++) {
    const x = (data[start + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
    re += x * Math.cos(w * i);
    im -= x * Math.sin(w * i);
  }
  return re * re + im * im;
}

/**
 * Genaue Grundfrequenz in der Nähe einer Erwartung: Goertzel-Suche mit Hann-Fenster
 * (grob 2 Cent, fein 0,1 Cent, ±`rangeCents`). Robust gegen Inharmonizität der Obertöne.
 */
export function fundamentalNear(
  buffer: AudioBuffer,
  from: number,
  expectedHz: number,
  seconds = 0.6,
  rangeCents = 60,
): number {
  const data = buffer.getChannelData(0);
  const sr = buffer.sampleRate;
  const start = Math.floor(from * sr);
  const n = Math.min(Math.floor(seconds * sr), data.length - start);
  const windowed = new Float64Array(n);
  for (let i = 0; i < n; i++)
    windowed[i] = (data[start + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
  const power = (f: number): number => {
    const w = (2 * Math.PI * f) / sr;
    let re = 0;
    let im = 0;
    for (let i = 0; i < n; i++) {
      re += (windowed[i] ?? 0) * Math.cos(w * i);
      im -= (windowed[i] ?? 0) * Math.sin(w * i);
    }
    return re * re + im * im;
  };
  // Grob (2 Cent), dann fein (0,1 Cent).
  let bestCents = 0;
  let bestPower = -1;
  for (let cents = -rangeCents; cents <= rangeCents; cents += 2) {
    const p = power(expectedHz * Math.pow(2, cents / 1200));
    if (p > bestPower) {
      bestPower = p;
      bestCents = cents;
    }
  }
  const coarse = bestCents;
  for (let cents = coarse - 2; cents <= coarse + 2; cents += 0.1) {
    const p = power(expectedHz * Math.pow(2, cents / 1200));
    if (p > bestPower) {
      bestPower = p;
      bestCents = cents;
    }
  }
  const bestHz = expectedHz * Math.pow(2, bestCents / 1200);
  return bestHz;
}
