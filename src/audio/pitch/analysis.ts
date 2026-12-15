/**
 * Reine Auswertung gesungener Töne: Frequenz → Ton und Cent, Glätten der Tonhöhenkurve,
 * Zerlegen in Noten, Stimmumfang und Transposition. Kein DOM, kein AudioContext.
 */

import type { Range } from '@/generators/register';

/** Ein Messpunkt der Tonhöhenkurve (ca. 60 pro Sekunde). */
export interface PitchFrame {
  /** Zeit in Sekunden ab Aufnahmebeginn. */
  t: number;
  /** Tonhöhe als MIDI-Zahl mit Nachkommastellen (Cent / 100); null = kein klarer Ton. */
  midi: number | null;
}

/** Ein gesungener Ton nach der Segmentierung. */
export interface SungNote {
  /** Beginn und Ende in Sekunden ab Aufnahmebeginn. */
  start: number;
  end: number;
  /** Tonhöhe (Median des stabilen Teils) als MIDI-Zahl mit Nachkommastellen. */
  midi: number;
}

/** Frequenz in Hz → MIDI-Zahl mit Nachkommastellen (Stimmung über a¹). */
export function hzToMidi(hz: number, a4 = 440): number {
  return 69 + 12 * Math.log2(hz / a4);
}

/** MIDI-Zahl → Frequenz in Hz. */
export function midiToHz(midi: number, a4 = 440): number {
  return a4 * Math.pow(2, (midi - 69) / 12);
}

/** Nächster Halbton und Abweichung in Cent (−50 bis +50). */
export function nearestPitch(midi: number): { midi: number; cents: number } {
  const nearest = Math.round(midi);
  return { midi: nearest, cents: Math.round((midi - nearest) * 100) };
}

/**
 * Abweichung in Cent von `sung` zu `target`. Mit `octave` zählt nur die Tonklasse: Wer eine
 * Oktave tiefer singt (z. B. Männerstimme zum Klavier), liegt richtig.
 */
export function centsOff(sung: number, target: number, octave = false): number {
  const cents = (sung - target) * 100;
  if (!octave) return cents;
  const folded = ((((cents + 600) % 1200) + 1200) % 1200) - 600;
  return folded;
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length === 0) return NaN;
  return sorted.length % 2 === 1
    ? (sorted[mid] ?? NaN)
    : ((sorted[mid - 1] ?? NaN) + (sorted[mid] ?? NaN)) / 2;
}

/**
 * Medianfilter über `size` Messpunkte (ungerade). Stille bleibt Stille; einzelne Ausreißer und
 * kurze Oktavsprünge der Erkennung verschwinden. Ein Punkt fast allein zwischen Stille gilt als
 * Störgeräusch.
 */
export function smoothTrack(frames: readonly PitchFrame[], size = 5): PitchFrame[] {
  const half = Math.floor(size / 2);
  return frames.map((frame, i) => {
    if (frame.midi === null) return frame;
    const window: number[] = [];
    for (let k = i - half; k <= i + half; k++) {
      const m = frames[k]?.midi;
      if (m !== null && m !== undefined) window.push(m);
    }
    if (window.length <= half) return { t: frame.t, midi: null };
    const center = median(window);
    // Oktavfehler: Werte auf die Oktave des Fenster-Medians ziehen.
    const fold = (value: number) => {
      let v = value;
      while (v - center > 9) v -= 12;
      while (center - v > 9) v += 12;
      return v;
    };
    return { t: frame.t, midi: median(window.map(fold)) };
  });
}

export interface SegmentOptions {
  /** Kürzere Töne werden verworfen (Sekunden). */
  minDuration?: number;
  /** Kürzere Lücken werden überbrückt (Sekunden). */
  maxGap?: number;
  /** Ab dieser Abweichung vom laufenden Ton (Halbtöne) beginnt vielleicht ein neuer Ton. */
  split?: number;
  /** So lange muss die Abweichung anhalten, damit wirklich ein neuer Ton beginnt (Sekunden). */
  settle?: number;
}

const SEGMENT_DEFAULTS: Required<SegmentOptions> = {
  minDuration: 0.12,
  maxGap: 0.1,
  split: 0.6,
  settle: 0.07,
};

/** Tonhöhe eines Abschnitts: Median ohne Einschwingen und Ausklingen. */
function notePitch(values: readonly number[]): number {
  const n = values.length;
  const from = Math.floor(n * 0.2);
  const to = Math.max(from + 1, Math.ceil(n * 0.85));
  return median(values.slice(from, to));
}

/**
 * Zerlegt eine (geglättete) Tonhöhenkurve in einzelne Töne. Ein neuer Ton beginnt nach einer
 * Pause oder wenn die Tonhöhe sich deutlich und dauerhaft ändert (Vibrato und Schleifer zählen
 * nicht). Sehr kurze Abschnitte werden verworfen.
 */
export function segmentNotes(
  frames: readonly PitchFrame[],
  options: SegmentOptions = {},
): SungNote[] {
  const o = { ...SEGMENT_DEFAULTS, ...options };
  const notes: SungNote[] = [];
  let current: { start: number; end: number; values: number[] } | null = null;
  // Möglicher neuer Ton: Messpunkte, die deutlich vom laufenden Ton abweichen.
  let pending: { start: number; end: number; values: number[] } | null = null;

  const close = () => {
    if (current && current.end - current.start >= o.minDuration && current.values.length > 0) {
      notes.push({ start: current.start, end: current.end, midi: notePitch(current.values) });
    }
    current = null;
    pending = null;
  };

  for (const frame of frames) {
    if (frame.midi === null) {
      if (current && frame.t - current.end > o.maxGap) close();
      continue;
    }
    if (!current) {
      current = { start: frame.t, end: frame.t, values: [frame.midi] };
      continue;
    }
    if (frame.t - current.end > o.maxGap) {
      close();
      current = { start: frame.t, end: frame.t, values: [frame.midi] };
      continue;
    }
    const reference = median(current.values.slice(-12));
    if (Math.abs(frame.midi - reference) <= o.split) {
      // Zurück beim laufenden Ton: Ausreißer gehören dazu.
      if (pending) current.values.push(...pending.values);
      pending = null;
      current.values.push(frame.midi);
      current.end = frame.t;
      continue;
    }
    const pendingRef = pending ? median(pending.values) : null;
    if (pending && pendingRef !== null && Math.abs(frame.midi - pendingRef) <= o.split) {
      pending.values.push(frame.midi);
      pending.end = frame.t;
    } else {
      pending = { start: frame.t, end: frame.t, values: [frame.midi] };
    }
    if (pending.end - pending.start >= o.settle) {
      const next = pending;
      current.end = Math.min(current.end, next.start);
      close();
      current = next;
    }
  }
  close();
  return notes;
}

/** Längster ruhiger Ton der Spur (für den Stimmumfang); null, wenn keiner lang genug ist. */
export function stableNote(notes: readonly SungNote[], minDuration = 0.5): number | null {
  let best: SungNote | null = null;
  for (const note of notes) {
    const length = note.end - note.start;
    if (length < minDuration) continue;
    if (!best || length > best.end - best.start) best = note;
  }
  return best ? Math.round(best.midi) : null;
}

/** Bequemer Stimmumfang aus tiefstem und höchstem gehaltenem Ton (mindestens eine Quinte). */
export function voiceRangeOf(low: number, high: number): Range | null {
  const lo = Math.min(low, high);
  const hi = Math.max(low, high);
  if (hi - lo < 7) return null;
  return { low: lo, high: hi };
}

/**
 * Verschiebung in Halbtönen, damit Töne von `low` bis `high` möglichst mittig im Stimmumfang
 * liegen. Passt die Folge nicht hinein, wird sie zentriert (der Rand ragt heraus).
 */
export function shiftIntoRange(low: number, high: number, range: Range): number {
  const span = high - low;
  const room = range.high - range.low;
  return Math.round(range.low + (room - span) / 2 - low);
}

export type VoiceType = 'bass' | 'baritone' | 'tenor' | 'alto' | 'mezzo' | 'soprano';

/**
 * Grobe Stimmlage aus der Mitte des bequemen Umfangs (nur zur Orientierung): Bass um e, Bariton
 * um fis, Tenor um a, Alt um es¹, Mezzosopran um g¹, Sopran um b¹.
 */
export function voiceTypeOf(range: Range): VoiceType {
  const center = (range.low + range.high) / 2;
  if (center < 52) return 'bass';
  if (center < 55.5) return 'baritone';
  if (center < 60.5) return 'tenor';
  if (center < 65) return 'alto';
  if (center < 69) return 'mezzo';
  return 'soprano';
}
