/**
 * Improvisieren (D-155): Eine kleine Band (Schlagzeug, Bass, E-Piano) spielt eine Akkordfolge im
 * Kreis, und man spielt frei dazu. Hier stehen die Folgen, die Begleitung, der Tonvorrat für die
 * Klaviatur und die ruhige Auswertung, ohne Oberfläche und ohne Klänge.
 */

import type { Musical, MusicalNote } from '@/audio/plan';
import { tokenChord } from '@/generators/progression';
import { createRng } from '@/generators/rng';
import { voiceChords } from '@/generators/voice-leading';
import { chordPitchClasses, type ChordTypeId } from '@/theory/chords';
import type { KeyRef } from '@/theory/keys';
import { chromaOf, midiOf, type PitchClass } from '@/theory/pitch';
import { scalePitchClasses, type ScaleId } from '@/theory/scales';
import { chroma, placeAtOrAbove } from './accompany';
import type { JamHelp, JamKey, JamStyle, JamTempo } from './jam-options';

/** Schläge je Takt: Alle Folgen stehen im 4/4-Takt, ein Akkord je Takt. */
export const JAM_BEATS = 4;

/** Schläge pro Minute je Wahl. */
export const JAM_TEMPO_BPM: Record<JamTempo, number> = { calm: 72, medium: 92, lively: 112 };

interface StyleDef {
  mode: KeyRef['mode'];
  tokens: readonly string[];
  /** Tonvorrat auf der Klaviatur: Pentatonik, beim Blues die Blues-Tonleiter. */
  scale: ScaleId;
  /**
   * Töne der Tonart für die Auswertung: Sie klingen nicht falsch, auch wenn die Klaviatur sie nicht
   * hervorhebt (etwa das F in C-Dur). Beim Blues gehören Moll- und Dur-Blues-Tonleiter dazu.
   */
  key: readonly ScaleId[];
  /** Achtel im Shuffle (Blues) statt gerade. */
  swing: boolean;
}

const STYLES: Record<JamStyle, StyleDef> = {
  pop: {
    mode: 'major',
    tokens: ['I', 'V', 'vi', 'IV'],
    scale: 'pentaDur',
    key: ['dur'],
    swing: false,
  },
  cadence: {
    mode: 'major',
    tokens: ['I', 'IV', 'V', 'I'],
    scale: 'pentaDur',
    key: ['dur'],
    swing: false,
  },
  minor: {
    mode: 'minor',
    tokens: ['i', 'VI', 'III', 'VII'],
    scale: 'pentaMoll',
    key: ['moll'],
    swing: false,
  },
  blues: {
    mode: 'major',
    tokens: ['I7', 'I7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'],
    scale: 'blues',
    key: ['blues', 'durBlues'],
    swing: true,
  },
};

/** Paralleltonart in Moll zu jedem Dur-Grundton der Auswahl. */
const RELATIVE_MINOR: Record<JamKey, PitchClass> = {
  C: 'A',
  G: 'E',
  F: 'D',
  D: 'B',
  Bb: 'G',
  Eb: 'C',
};

/** Ein Akkord der Folge (einer je Takt). */
export interface JamChord {
  token: string;
  root: PitchClass;
  type: ChordTypeId;
  /** Tonklassen 0–11, Grundton zuerst. */
  tones: number[];
  /** Grundton als Tonklasse 0–11. */
  rootChroma: number;
}

/** Alles, was eine Begleitung ausmacht. */
export interface JamPlan {
  style: JamStyle;
  key: KeyRef;
  tempo: number;
  swing: boolean;
  scaleId: ScaleId;
  /** Tonvorrat als Tonklassen 0–11. */
  scale: number[];
  /** Töne der Tonart als Tonklassen 0–11, aufsteigend (enthält den Tonvorrat). */
  inKey: number[];
  chords: JamChord[];
}

export function jamKeyRef(style: JamStyle, key: JamKey): KeyRef {
  return STYLES[style].mode === 'minor'
    ? { tonic: RELATIVE_MINOR[key], mode: 'minor' }
    : { tonic: key, mode: 'major' };
}

export function jamPlan(style: JamStyle, key: JamKey, tempo: JamTempo): JamPlan {
  const def = STYLES[style];
  const keyRef = jamKeyRef(style, key);
  const chords = def.tokens.map((token): JamChord => {
    const { root, type } = tokenChord(keyRef, token);
    const tones = chordPitchClasses(root, type).map(chromaOf);
    return { token, root, type, tones, rootChroma: chromaOf(root) };
  });
  return {
    style,
    key: keyRef,
    tempo: JAM_TEMPO_BPM[tempo],
    swing: def.swing,
    scaleId: def.scale,
    scale: scalePitchClasses(keyRef.tonic, def.scale).map(chromaOf),
    inKey: [
      ...new Set(def.key.flatMap((id) => scalePitchClasses(keyRef.tonic, id).map(chromaOf))),
    ].sort((a, b) => a - b),
    chords,
  };
}

/** Takte einer Runde der Folge. */
export function jamBars(plan: JamPlan): number {
  return plan.chords.length;
}

// ── Begleitung ───────────────────────────────────────────────────────────────

/** Mitte der Akkorde (MIDI): unter der rechten Hand, über dem Bass. */
const CHORD_CENTER = 60;
/** Tiefster Grundton im Bass (B♭₁): So bleibt der Bass im Umfang seiner Klangfarbe. */
const BASS_LOW = 34;

const VEL = { kick: 0.5, snare: 0.3, hat: 0.15, hatBeat: 0.2, bass: 0.62, chord: 0.33 };

/**
 * Eine Runde der Folge als Musik: Akkorde mit glatter Stimmführung (immer dieselbe, damit die
 * Runden gleich klingen), Bass und auf Wunsch Schlagzeug. Gerade Folgen: Akkord auf 1 und 3, Bass
 * auf Grundton und Quinte, Achtel in der Hi-Hat. Blues im Shuffle: Akkord auf 2 und 4, Bass als
 * Boogie (Grundton, Terz, Quinte, Sexte), Hi-Hat in Triolen-Achteln.
 */
export function jamCycle(plan: JamPlan, options: { drums: boolean }): Musical {
  const notes: MusicalNote[] = [];
  const voiced = voiceChords(
    createRng(155),
    plan.chords.map((c) => ({ root: c.root, type: c.type })),
    { center: CHORD_CENTER, style: 'pop', beats: () => JAM_BEATS, label: `jam ${plan.style}` },
  );
  const markers: { beat: number; id: string }[] = [];
  plan.chords.forEach((chord, bar) => {
    const at = bar * JAM_BEATS;
    markers.push({ beat: at, id: `bar${String(bar)}` });
    const upper = (voiced[bar]?.upper ?? []).map(midiOf);
    const root = placeAtOrAbove(chord.rootChroma, BASS_LOW);
    const third = root + chroma((chord.tones[1] ?? 0) - chord.rootChroma);
    const fifth = root + chroma((chord.tones[2] ?? 0) - chord.rootChroma);

    const chordAt = (beat: number, beats: number, vel: number) => {
      for (const pitch of upper)
        notes.push({ beat: at + beat, beats, pitch, vel, voice: 'epiano', tag: 'chord' });
    };
    const bassAt = (beat: number, beats: number, pitch: number) => {
      notes.push({ beat: at + beat, beats, pitch, vel: VEL.bass, voice: 'bass', tag: 'bass' });
    };

    if (plan.swing) {
      chordAt(1, 0.6, VEL.chord);
      chordAt(3, 0.6, VEL.chord);
      bassAt(0, 1, root);
      bassAt(1, 1, third);
      bassAt(2, 1, fifth);
      bassAt(3, 1, root + 9);
    } else {
      chordAt(0, 2, VEL.chord);
      chordAt(2, 2, VEL.chord * 0.85);
      bassAt(0, 1.5, root);
      bassAt(1.5, 0.5, root);
      bassAt(2, 1.5, fifth);
      bassAt(3.5, 0.5, root);
    }

    if (!options.drums) return;
    const drum = (beat: number, voice: 'kick' | 'snare' | 'hihat', vel: number) => {
      notes.push({ beat: at + beat, beats: 0.25, pitch: 60, vel, voice, tag: 'drum' });
    };
    for (let beat = 0; beat < JAM_BEATS; beat++) {
      if (beat % 2 === 0) drum(beat, 'kick', VEL.kick);
      else drum(beat, 'snare', VEL.snare);
      drum(beat, 'hihat', VEL.hatBeat);
      drum(beat + (plan.swing ? 2 / 3 : 0.5), 'hihat', VEL.hat);
    }
  });
  return { notes, markers, length: jamBars(plan) * JAM_BEATS };
}

/**
 * Ein Takt aus einer Runde, auf den Taktanfang verschoben: Die Seite plant Takt für Takt, damit
 * etwa das Schlagzeug gleich im nächsten Takt still wird oder wiederkommt.
 */
export function jamSlice(cycle: Musical, bar: number): Musical {
  const from = bar * JAM_BEATS;
  const notes = cycle.notes
    .filter((n) => n.beat >= from && n.beat < from + JAM_BEATS)
    .map((n) => ({ ...n, beat: n.beat - from }));
  return { notes, length: JAM_BEATS };
}

// ── Wo die Musik gerade ist ──────────────────────────────────────────────────

/** Wie früh ein Ton vor dem Taktstrich schon zum nächsten Takt zählt (Vorhalt, in Schlägen). */
export const EARLY = 0.25;

/** Takt der Runde (ab 0) zu einem Zeitpunkt in Schlägen seit dem Start der Begleitung. */
export function jamBarAt(plan: JamPlan, beat: number): number {
  const bars = jamBars(plan);
  const bar = Math.floor(Math.max(0, beat) / JAM_BEATS);
  return ((bar % bars) + bars) % bars;
}

/**
 * Wie ein Ton zum Akkord eines Taktes passt: Akkordton, im Tonvorrat der Klaviatur, sonst in der
 * Tonart, sonst daneben. Nur „daneben“ zählt in der Auswertung als nicht passend.
 */
export type JamFit = 'chord' | 'scale' | 'key' | 'outside';

export function jamFit(plan: JamPlan, bar: number, pitch: number): JamFit {
  const chord = plan.chords[bar % plan.chords.length];
  const pc = chroma(pitch);
  if (chord?.tones.includes(pc)) return 'chord';
  if (plan.scale.includes(pc)) return 'scale';
  return plan.inKey.includes(pc) ? 'key' : 'outside';
}

/** Hervorhebung einer Taste: im Tonvorrat oder Ton des klingenden Akkords. */
export type JamMark = 'scale' | 'chord';

/**
 * Was die Klaviatur zwischen `low` und `high` zeigt. Bei „Akkordtöne“ kommen zum Tonvorrat die
 * Töne des Akkords dazu, auch solche außerhalb (etwa das F zu F-Dur in C).
 */
export function jamMarks(
  plan: JamPlan,
  bar: number,
  help: JamHelp,
  low: number,
  high: number,
): Map<number, JamMark> {
  const marks = new Map<number, JamMark>();
  if (help === 'none') return marks;
  const chord = plan.chords[bar % plan.chords.length];
  for (let midi = low; midi <= high; midi++) {
    const pc = chroma(midi);
    if (help === 'chord' && chord?.tones.includes(pc)) marks.set(midi, 'chord');
    else if (plan.scale.includes(pc)) marks.set(midi, 'scale');
  }
  return marks;
}

// ── Auswertung ───────────────────────────────────────────────────────────────

/** Ein gespielter Ton: Zeitpunkt in Schlägen seit dem Start der Begleitung, Tonhöhe. */
export interface JamNote {
  beat: number;
  pitch: number;
}

export interface JamSummary {
  /** Gespielte Töne. */
  notes: number;
  /** Davon im Tonvorrat oder im Akkord ihres Taktes. */
  fitting: number;
  /** Takte, in denen zur Eins ein Ton kam (knapp davor zählt mit). */
  landings: number;
  /** Davon mit einem Akkordton des neuen Akkords. */
  landed: number;
}

/** Fenster um die Eins: knapp davor (Vorhalt) bis ein halber Schlag danach. */
const ONE_AFTER = 0.5;

/** Takt (ab 0, über die Runden weiterzählend), zu dem ein Ton gehört: knapp davor zählt zum nächsten. */
function absoluteBar(beat: number): number {
  return Math.max(0, Math.floor((beat + EARLY) / JAM_BEATS));
}

export function jamSummary(plan: JamPlan, played: readonly JamNote[]): JamSummary {
  const bars = jamBars(plan);
  let fitting = 0;
  const ones = new Map<number, boolean>();
  for (const note of played) {
    const bar = absoluteBar(note.beat);
    const fit = jamFit(plan, bar % bars, note.pitch);
    if (fit !== 'outside') fitting++;
    const fromOne = note.beat - bar * JAM_BEATS;
    if (fromOne >= -EARLY && fromOne < ONE_AFTER) {
      ones.set(bar, (ones.get(bar) ?? false) || fit === 'chord');
    }
  }
  let landed = 0;
  for (const hit of ones.values()) if (hit) landed++;
  return { notes: played.length, fitting, landings: ones.size, landed };
}

/** Der nächste Schritt nach einer Runde Improvisieren. */
export type JamTip = 'more' | 'stay' | 'land' | 'lessHelp' | 'other';

/** Ab so vielen Tönen sagt die Auswertung etwas. */
export const JAM_MIN_NOTES = 8;

export function jamTip(summary: JamSummary, help: JamHelp): JamTip {
  if (summary.notes < JAM_MIN_NOTES) return 'more';
  if (summary.fitting < summary.notes * 0.7) return 'stay';
  if (summary.landings >= 4 && summary.landed * 2 < summary.landings) return 'land';
  return help === 'none' ? 'other' : 'lessHelp';
}
