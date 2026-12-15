import type { Musical, MusicalNote } from '@/audio/plan';
import { createRng, type Rng } from '@/generators/rng';
import { generateRhythm, type RhythmVocab } from '@/generators/rhythm';
import {
  barTicks,
  isCompound,
  isMeterId,
  meterDef,
  meterPulses,
  RHYTHM_METERS,
  soundEvents,
  timeSignature,
  TPQ,
  type MeterDef,
  type Rhythm,
} from '@/theory/rhythm';
import { pickItem, pickVoice, stringParam, unique } from '../shared';
import type { BaseQuestion, ExerciseConfig, ExerciseLogic, ItemKey } from '../types';
import { pulseNotes, ticksToBeats } from './shared';
import { drumNote, toneNote } from './sound';

/**
 * Taktart hören (Kurs „Rhythmus“): Eine kurze Phrase mit Bass auf jeder Eins und einer
 * Melodie im Rhythmus, ohne Einzähler. Karten `rmeter:<Taktart>` (z. B. `rmeter:7/8:322`).
 * Lektions-Parameter `accent: 'off'`: ohne dynamische Betonung, nur Harmoniewechsel und Rhythmus.
 */
export interface RhythmMeterQuestion extends BaseQuestion {
  meter: string;
  rhythm: Rhythm;
  /** Tempo in Viertel-Schlägen pro Minute. */
  tempo: number;
  accent: boolean;
  /** Grundton der Tonart (MIDI, eingestrichene Oktave). */
  key: number;
  /** Tonhöhe je Rhythmus-Einsatz. */
  pitches: number[];
}

export function meterItem(id: string): ItemKey {
  return `rmeter:${id}`;
}

export function parseMeterItem(item: ItemKey): string | null {
  if (!item.startsWith('rmeter:')) return null;
  const id = item.slice('rmeter:'.length);
  return isMeterId(id) ? id : null;
}

function requireMeter(item: ItemKey): string {
  const id = parseMeterItem(item);
  if (!id) throw new Error(`Keine Taktart-Karte: ${item}`);
  return id;
}

/** Länge eines Takts in Vierteln. */
function barQuarters(meter: MeterDef): number {
  return barTicks(meter) / TPQ;
}

/** Takte je Frage: etwa 16 Viertel, mindestens 3, höchstens 6 Takte. */
export function meterBars(meter: MeterDef): number {
  return Math.min(6, Math.max(3, Math.round(16 / barQuarters(meter))));
}

/** Bausteine ohne Pausen und Bindebögen; in Achteltakten nur eine Gruppe je Baustein. */
function meterVocab(meter: MeterDef): RhythmVocab {
  const cells = [
    { id: 'q', weight: 3 },
    { id: '88', weight: 3 },
    { id: 'c.q8', weight: 3 },
    { id: 'c.888', weight: 2 },
    { id: 'c.q.', weight: 1 },
    { id: 'c.8q', weight: 1 },
  ];
  if (meter.den === 4) cells.push({ id: 'h', weight: 1 }, { id: 'q.8', weight: 1 });
  return { cells, maxRestsPerBar: 0 };
}

/**
 * Tempo in Vierteln: x/4 80–112, zusammengesetzte Takte mit punktierter Viertel 54–76,
 * ungerade Achteltakte mit Achteln 180–250. So laufen die Achtel überall ähnlich schnell.
 */
function meterTempo(meter: MeterDef, rng: Rng): number {
  if (meter.den === 4) return rng.int(80, 112);
  if (isCompound(meter)) return Math.round(rng.int(54, 76) * 1.5);
  return Math.round(rng.int(180, 250) / 2);
}

/** Akkordfolge je Takt (Abstand vom Grundton): I – IV – V – I, wiederholt. */
const PROGRESSION = [0, 5, 7, 0];
const TRIAD = [0, 4, 7];
const KEYS = [60, 62, 65, 67, 57];

function chordRoot(key: number, bar: number): number {
  return key + (PROGRESSION[bar % PROGRESSION.length] ?? 0);
}

/** Melodie: Akkordtöne des Takts in c¹–e², in kleinen Schritten (deterministisch). */
function melodyPitches(rng: Rng, rhythm: Rhythm, key: number): number[] {
  const bar = barTicks(meterDef(rhythm.meter));
  let previous = key + 7;
  return soundEvents(rhythm).map((event) => {
    const root = chordRoot(key, Math.floor(event.at / bar));
    const options: number[] = [];
    for (let octave = -12; octave <= 12; octave += 12) {
      for (const step of TRIAD) {
        const pitch = root + step + octave;
        if (pitch >= 60 && pitch <= 76) options.push(pitch);
      }
    }
    const near = options.filter((p) => Math.abs(p - previous) <= 5 && p !== previous);
    const pool = near.length > 0 ? near : options;
    previous = rng.pick(pool);
    return previous;
  });
}

function build(
  item: ItemKey,
  rng: Rng,
  accent: boolean,
  voice: RhythmMeterQuestion['voice'],
): RhythmMeterQuestion {
  const meterId = requireMeter(item);
  const meter = meterDef(meterId);
  const bars = meterBars(meter);
  // Höchstens vier verschiedene Takte, danach wiederholt: Wiederholung macht den Takt hörbar.
  const made = generateRhythm(rng, {
    meter: meterId,
    bars: Math.min(4, bars),
    vocab: meterVocab(meter),
  });
  const rhythm: Rhythm = {
    meter: meterId,
    bars: Array.from({ length: bars }, (_, i) => made.bars[i % made.bars.length] ?? []),
  };
  const key = rng.pick(KEYS);
  return {
    item,
    voice,
    meter: meterId,
    rhythm,
    tempo: meterTempo(meter, rng),
    accent,
    key,
    pitches: melodyPitches(rng, rhythm, key),
  };
}

/** Gewicht einer Position im Takt: Eins, Gruppenanfang oder sonst. */
function weightAt(meter: MeterDef, ticks: number): 'accent' | 'group' | 'none' {
  const inBar = ticks % barTicks(meter);
  const pulse = meterPulses(meter).find((p) => p.at === inBar);
  if (!pulse) return 'none';
  return pulse.kind === 'accent' ? 'accent' : 'group';
}

/** Was erklingt: Bass auf jeder Eins, Melodie im Rhythmus; mit Betonung auch Bassdrum. */
export function meterMusical(q: RhythmMeterQuestion): Musical {
  const meter = meterDef(q.meter);
  const bar = barTicks(meter);
  const notes: MusicalNote[] = [];
  q.rhythm.bars.forEach((_, i) => {
    const beat = ticksToBeats(i * bar);
    const root = chordRoot(q.key, i) - 24;
    notes.push(toneNote(beat, ticksToBeats(bar) * 0.92, root, q.accent ? 0.75 : 0.6, 'bass'));
    if (q.accent) notes.push(drumNote(beat, 'kick', 0.7));
  });
  soundEvents(q.rhythm).forEach((event, i) => {
    const weight = weightAt(meter, event.at);
    const vel = q.accent ? (weight === 'accent' ? 1 : weight === 'group' ? 0.72 : 0.5) : 0.68;
    notes.push(
      toneNote(
        ticksToBeats(event.at),
        ticksToBeats(event.dur) * 0.85,
        q.pitches[i] ?? q.key,
        vel,
        undefined,
        `r${String(i)}`,
      ),
    );
  });
  return { notes, length: ticksToBeats(bar * q.rhythm.bars.length) };
}

/** Musik plus Klicks einer Taktart darüber (Lösung oder die eigene Antwort zum Vergleich). */
export function meterWithClicks(q: RhythmMeterQuestion, clickMeter: string): Musical {
  const music = meterMusical(q);
  const total = barTicks(meterDef(q.meter)) * q.rhythm.bars.length;
  const bars = Math.ceil(total / barTicks(meterDef(clickMeter)) - 1e-9);
  const clicks = pulseNotes(clickMeter, bars, 0, 0.9).filter(
    (n) => n.beat < ticksToBeats(total) - 1e-9,
  );
  return { notes: [...music.notes, ...clicks], length: music.length ?? 0 };
}

/** Taktarten in fester Reihenfolge (wie in der Theorie definiert). */
export function sortMeters(ids: readonly string[]): string[] {
  const order = RHYTHM_METERS.map((m) => m.id);
  return unique(ids).sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

/** Achtel je Takt (für Ähnlichkeit: 6/8 und 3/4 sind gleich lang). */
function eighths(meter: MeterDef): number {
  return (meter.num * 8) / meter.den;
}

export const rhythmMeter: ExerciseLogic<RhythmMeterQuestion, string> = {
  id: 'rhythm.meter',
  answerMode: 'choice',
  supportsHearing: true,

  allItems: () => RHYTHM_METERS.map((m) => meterItem(m.id)),
  isItem: (item) => parseMeterItem(item) !== null,

  generate(config, rng, ctx) {
    const item = pickItem(config, rng, ctx);
    const accent = stringParam(config, 'accent', 'on') !== 'off';
    return build(item, rng, accent, pickVoice(config, rng));
  },

  example(item) {
    return build(item, createRng(3), true, 'piano');
  },

  choices(config: ExerciseConfig) {
    return sortMeters(
      (config.answerItems ?? config.items)
        .map(parseMeterItem)
        .filter((id): id is string => id !== null),
    );
  },

  solution: (q) => q.meter,

  evaluate(q, answer) {
    const correct = answer === q.meter;
    if (correct) return { correct, score: 1 };
    if (!isMeterId(answer)) return { correct, score: 0 };
    return { correct, score: 0, confusion: { expected: q.item, given: meterItem(answer) } };
  },

  playback(q) {
    return {
      main: meterMusical(q),
      solution: meterWithClicks(q, q.meter),
      canArpeggiate: false,
      tempo: q.tempo,
    };
  },

  answerPlayback(q, answer) {
    if (!isMeterId(answer)) return null;
    return meterWithClicks(q, answer);
  },

  similarity(a, b) {
    const x = parseMeterItem(a);
    const y = parseMeterItem(b);
    if (!x || !y) return 0;
    if (x === y) return 1;
    const mx = meterDef(x);
    const my = meterDef(y);
    if (timeSignature(mx) === timeSignature(my)) return 0.8;
    if (eighths(mx) === eighths(my)) return 0.7;
    if (mx.den === my.den) return 0.4;
    return 0.2;
  },

  rtThresholdMs: () => 15_000,
};
