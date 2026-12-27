import type { BusId, PitchedVoice, VoiceId } from './types';

/** Ein Ton im Abspielplan. Zeiten in Sekunden relativ zum Start. */
export interface PlanEvent {
  at: number;
  /** Dauer bis zum Loslassen; der Ausklang des Instruments kommt dazu. */
  dur: number;
  /** MIDI-Tonhöhe; Nachkommastellen = Verstimmung (0,01 = 1 Cent). Bei Schlagzeug ignoriert. */
  pitch: number;
  /** Anschlagstärke 0–1. */
  vel: number;
  /** Pegel ohne Einfluss auf die Klangfarbe (Ausgleich bei Akkorden), Standard 1. */
  gain?: number;
  voice: VoiceId;
  bus?: BusId;
  tag?: string;
}

export interface PlanMarker {
  at: number;
  id: string;
}

export interface PlaybackPlan {
  events: PlanEvent[];
  /** Musikalisches Ende in Sekunden (ohne Ausklang). */
  duration: number;
  markers?: PlanMarker[];
}

/** Musikalische Beschreibung in Schlägen (Viertel bei 4/4). */
export interface MusicalNote {
  beat: number;
  beats: number;
  pitch: number;
  vel?: number;
  /**
   * Eigener Pegel ohne Einfluss auf die Klangfarbe. Fehlt er, klingen gleichzeitige Töne
   * zusammen so laut wie einer (1/√n, D-166); ist er gesetzt, gilt er so.
   */
  gain?: number;
  voice?: VoiceId;
  bus?: BusId;
  /** Rolle des Tons, etwa `melody`, `bass` oder `chord` (für Hervorhebung und Ausgleich). */
  tag?: string;
}

/**
 * Rolle der Melodie. Melodietöne sind eine eigene Stimme: Beim Ausgleich gleichzeitiger Töne
 * zählen sie nicht zum Akkord der Begleitung (D-168).
 */
export const MELODY_TAG = 'melody';

export interface Musical {
  notes: MusicalNote[];
  /** Gesamtlänge in Schlägen; Standard: Ende der letzten Note. */
  length?: number;
  markers?: { beat: number; id: string }[];
}

export interface RenderOptions {
  /** Schläge pro Minute (Standard 90). */
  tempo?: number;
  /** Klangfarbe für Noten ohne eigene Angabe (Standard Klavier). */
  voice?: PitchedVoice;
  /** Langsamer abspielen (Tempo × 0,67). */
  slower?: boolean;
  /** Gleichzeitige Töne nacheinander von unten nach oben. */
  arpeggiate?: boolean;
  /** Gleichzeitige Töne leicht versetzt wie auf der Gitarre. */
  strum?: boolean;
  /** Abstand beim Arpeggio in Sekunden (Standard 0,32). */
  arpeggioGap?: number;
  /** Abstand beim Strumming in Sekunden (Standard 0,025). */
  strumGap?: number;
  /** Anschlagstärke für Noten ohne eigene Angabe (Standard 0,8). */
  velocity?: number;
  /** Anteil der Notenlänge, die gehalten wird (Standard 0,95). */
  legato?: number;
}

export const SLOWER_FACTOR = 0.67;

/** Wandelt musikalische Daten (Schläge) in einen Abspielplan (Sekunden). Rein und deterministisch. */
export function render(musical: Musical, options: RenderOptions = {}): PlaybackPlan {
  const tempo = (options.tempo ?? 90) * (options.slower ? SLOWER_FACTOR : 1);
  if (!(tempo > 0)) throw new Error(`Ungültiges Tempo: ${String(tempo)}`);
  const spb = 60 / tempo;
  const defaultVoice = options.voice ?? 'piano';
  const defaultVel = options.velocity ?? 0.8;
  const legato = options.legato ?? 0.95;
  const arpGap = options.arpeggioGap ?? 0.32;
  const strumGap = options.strumGap ?? 0.025;

  // Gleichzeitige Töne derselben Klangfarbe bilden eine Gruppe, die Melodie eine eigene: Sonst
  // wäre jeder Melodieton, der mit der Begleitung kommt, leiser als die übrigen (D-168).
  const groups = new Map<string, MusicalNote[]>();
  for (const note of musical.notes) {
    const voice = note.voice ?? defaultVoice;
    const part = note.tag === MELODY_TAG ? MELODY_TAG : '';
    const key = `${String(note.beat)}|${voice}|${part}`;
    const group = groups.get(key);
    if (group) group.push(note);
    else groups.set(key, [note]);
  }
  const ordered = [...groups.values()].sort((a, b) => (a[0]?.beat ?? 0) - (b[0]?.beat ?? 0));

  // Arpeggien verlängern die Musik: alles Spätere rückt um die zusätzliche Zeit nach hinten.
  const extraAt = new Map<number, number>();
  if (options.arpeggiate) {
    for (const group of ordered) {
      const beat = group[0]?.beat ?? 0;
      if (group.length > 1)
        extraAt.set(beat, Math.max(extraAt.get(beat) ?? 0, (group.length - 1) * arpGap));
    }
  }
  const shiftBefore = (beat: number): number => {
    let s = 0;
    for (const [b, extra] of extraAt) if (b < beat) s += extra;
    return s;
  };

  const events: PlanEvent[] = [];
  for (const group of ordered) {
    const beat = group[0]?.beat ?? 0;
    const sorted = [...group].sort((a, b) => a.pitch - b.pitch);
    const n = sorted.length;
    // Akkorde: jeder Ton mit seinem Anschlag (Klangfarbe wie ein Einzelton), zusammen so laut
    // wie einer (D-166). Töne mit eigenem Pegel zählen nicht mit.
    const balanced = sorted.filter((note) => note.gain === undefined).length;
    const groupGain = balanced > 1 ? 1 / Math.sqrt(balanced) : 1;
    const start = beat * spb + shiftBefore(beat);
    const spread = n > 1 && options.arpeggiate ? arpGap : n > 1 && options.strum ? strumGap : 0;

    sorted.forEach((note, i) => {
      const baseDur = note.beats * spb * legato;
      // Beim Arpeggio enden alle Töne gemeinsam.
      const dur = options.arpeggiate && n > 1 ? baseDur + (n - 1 - i) * spread : baseDur;
      const event: PlanEvent = {
        at: start + i * spread,
        dur: Math.max(0.03, dur),
        pitch: note.pitch,
        vel: Math.min(1, Math.max(0, note.vel ?? defaultVel)),
        voice: note.voice ?? defaultVoice,
      };
      const gain = note.gain ?? groupGain;
      if (gain !== 1) event.gain = gain;
      if (note.bus !== undefined) event.bus = note.bus;
      if (note.tag !== undefined) event.tag = note.tag;
      events.push(event);
    });
  }

  const totalShift = [...extraAt.values()].reduce((sum, x) => sum + x, 0);
  const lastBeat = musical.notes.reduce((max, n) => Math.max(max, n.beat + n.beats), 0);
  const lengthBeats = musical.length ?? lastBeat;
  const duration = Math.max(
    lengthBeats * spb + totalShift,
    events.reduce((max, e) => Math.max(max, e.at + e.dur), 0),
  );

  const plan: PlaybackPlan = { events: events.sort((a, b) => a.at - b.at), duration };
  if (musical.markers) {
    plan.markers = musical.markers.map((m) => ({
      at: m.beat * spb + shiftBefore(m.beat),
      id: m.id,
    }));
  }
  return plan;
}

/** Hängt Pläne mit Pausen (Sekunden) dazwischen aneinander. */
export function concatPlans(plans: readonly PlaybackPlan[], gap = 0.5): PlaybackPlan {
  const events: PlanEvent[] = [];
  const markers: PlanMarker[] = [];
  let offset = 0;
  plans.forEach((plan, index) => {
    for (const e of plan.events) events.push({ ...e, at: e.at + offset });
    for (const m of plan.markers ?? []) markers.push({ ...m, at: m.at + offset });
    offset += plan.duration + (index < plans.length - 1 ? gap : 0);
  });
  const plan: PlaybackPlan = { events, duration: offset };
  if (markers.length > 0) plan.markers = markers;
  return plan;
}

/** Länge in Schlägen: `length` oder das Ende der letzten Note. */
export function musicalLength(musical: Musical): number {
  return musical.length ?? musical.notes.reduce((max, n) => Math.max(max, n.beat + n.beats), 0);
}

/** Hängt `next` direkt hinter `first` an (z. B. Störtöne vor der eigentlichen Frage). */
export function appendMusical(first: Musical, next: Musical): Musical {
  const offset = musicalLength(first);
  const result: Musical = {
    notes: [...first.notes, ...next.notes.map((n) => ({ ...n, beat: n.beat + offset }))],
    length: offset + musicalLength(next),
  };
  const markers = [
    ...(first.markers ?? []),
    ...(next.markers ?? []).map((m) => ({ ...m, beat: m.beat + offset })),
  ];
  if (markers.length > 0) result.markers = markers;
  return result;
}

/** Verstimmt alle Töne eines Plans um `cents`. */
export function detunePlan(plan: PlaybackPlan, cents: number): PlaybackPlan {
  return { ...plan, events: plan.events.map((e) => ({ ...e, pitch: e.pitch + cents / 100 })) };
}

// ── Bausteine ────────────────────────────────────────────────────────────────

export function toneMusical(pitch: number, beats = 2): Musical {
  return { notes: [{ beat: 0, beats, pitch, tag: 'tone' }] };
}

export function sequenceMusical(pitches: readonly number[], beats = 1): Musical {
  return {
    notes: pitches.map((pitch, i) => ({ beat: i * beats, beats, pitch, tag: `n${String(i)}` })),
    markers: pitches.map((_, i) => ({ beat: i * beats, id: `n${String(i)}` })),
  };
}

export type IntervalPlayback = 'up' | 'down' | 'harmonic';

/** Intervall: aufwärts (tief → hoch), abwärts (hoch → tief) oder harmonisch. */
export function intervalMusical(
  low: number,
  high: number,
  mode: IntervalPlayback,
  beats = 1.5,
): Musical {
  if (mode === 'harmonic') {
    return {
      notes: [
        { beat: 0, beats: beats * 2, pitch: low, tag: 'low' },
        { beat: 0, beats: beats * 2, pitch: high, tag: 'high' },
      ],
    };
  }
  const [first, second] = mode === 'up' ? [low, high] : [high, low];
  return sequenceMusical([first, second], beats);
}

export function chordMusical(pitches: readonly number[], beats = 2.5): Musical {
  return { notes: pitches.map((pitch) => ({ beat: 0, beats, pitch, tag: 'chord' })) };
}

/** Akkordfolge: jeder Akkord mit eigener Dauer in Schlägen. */
export function progressionMusical(
  chords: readonly { pitches: readonly number[]; beats: number }[],
): Musical {
  const notes: MusicalNote[] = [];
  const markers: { beat: number; id: string }[] = [];
  let beat = 0;
  chords.forEach((chord, i) => {
    markers.push({ beat, id: `c${String(i)}` });
    for (const pitch of chord.pitches)
      notes.push({ beat, beats: chord.beats, pitch, tag: `c${String(i)}` });
    beat += chord.beats;
  });
  return { notes, markers, length: beat };
}
