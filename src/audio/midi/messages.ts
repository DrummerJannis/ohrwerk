/**
 * Web MIDI als reine Daten: Nachrichten lesen und Akkorde zusammenfassen. Ohne Browser-APIs,
 * damit alles in Unit-Tests läuft.
 */

export interface MidiNoteEvent {
  type: 'on' | 'off';
  /** MIDI-Tonnummer 0–127 (60 = c¹). */
  note: number;
  /** Anschlagstärke 1–127 (bei „off“ 0). */
  velocity: number;
  /** Kanal 1–16. */
  channel: number;
  /** Zeitpunkt in ms (gleiche Zeitbasis wie `performance.now()`). */
  time: number;
}

/** Töne, die innerhalb dieser Zeit angeschlagen werden, bilden einen Akkord (ms). */
export const CHORD_WINDOW_MS = 60;

/**
 * Eine MIDI-Nachricht lesen. Nur Note-On und Note-Off zählen; Note-On mit Stärke 0 ist ein
 * Note-Off (so senden viele Keyboards). Alles andere (Pedal, Pitch-Bend, Clock) → null.
 */
export function parseMidiMessage(data: ArrayLike<number>, time: number): MidiNoteEvent | null {
  if (data.length < 3) return null;
  const status = data[0] ?? 0;
  const note = data[1] ?? -1;
  const velocity = data[2] ?? 0;
  const kind = status & 0xf0;
  const channel = (status & 0x0f) + 1;
  if (note < 0 || note > 127 || velocity < 0 || velocity > 127) return null;
  if (kind === 0x90 && velocity > 0) return { type: 'on', note, velocity, channel, time };
  if (kind === 0x80 || kind === 0x90) return { type: 'off', note, velocity: 0, channel, time };
  return null;
}

/** MIDI-Stärke (1–127) als Lautstärke für die Engine (0,15–1). */
export function velocityGain(velocity: number): number {
  const v = Math.min(127, Math.max(1, velocity)) / 127;
  return Math.round((0.15 + 0.85 * v) * 1000) / 1000;
}

/**
 * Anschläge zu Akkorden gruppieren: Ein Akkord beginnt mit dem ersten Ton; alle Töne bis
 * `windowMs` danach gehören dazu. Ergebnis: Tonnummern je Akkord, aufsteigend, ohne Doppelte.
 */
export function groupChords(
  onsets: readonly { note: number; time: number }[],
  windowMs = CHORD_WINDOW_MS,
): number[][] {
  const sorted = [...onsets].sort((a, b) => a.time - b.time);
  const groups: { start: number; notes: Set<number> }[] = [];
  for (const onset of sorted) {
    const current = groups.at(-1);
    if (current && onset.time - current.start <= windowMs) current.notes.add(onset.note);
    else groups.push({ start: onset.time, notes: new Set([onset.note]) });
  }
  return groups.map((g) => [...g.notes].sort((a, b) => a - b));
}

export interface ChordCollector {
  /** Einen Anschlag melden. */
  add(note: number): void;
  /** Offenen Akkord verwerfen (z. B. beim Verlassen der Frage). */
  cancel(): void;
}

/**
 * Sammelt Anschläge live zu Akkorden: Der erste Ton startet ein Zeitfenster; danach wird der
 * Akkord gemeldet. Die Zeitfunktionen sind austauschbar (Tests).
 */
export function createChordCollector(
  onChord: (notes: number[]) => void,
  windowMs = CHORD_WINDOW_MS,
  timers: {
    set: (fn: () => void, ms: number) => unknown;
    clear: (id: unknown) => void;
  } = {
    set: (fn, ms) => window.setTimeout(fn, ms),
    clear: (id) => window.clearTimeout(id as number),
  },
): ChordCollector {
  let notes = new Set<number>();
  let timer: unknown = null;
  return {
    add(note) {
      notes.add(note);
      if (timer !== null) return;
      timer = timers.set(() => {
        timer = null;
        const chord = [...notes].sort((a, b) => a - b);
        notes = new Set();
        onChord(chord);
      }, windowMs);
    },
    cancel() {
      if (timer !== null) timers.clear(timer);
      timer = null;
      notes = new Set();
    },
  };
}
