/**
 * Lead Sheet nach dem Prüfen (D-170): Fragen mit Akkorden (Lead Sheet nach Gehör, beide Hände,
 * ganze Volkslieder) zeigen danach, wie man das Gehörte aufschreibt: die Melodie in Noten, darüber
 * die Akkorde. Derselbe Notensatz wie beim Mitlesen im Liederbuch (D-169).
 */

import { keyScale, keySignature, type KeyRef } from '@/theory/keys';
import { chromaOf, midiOf, midiToNote, withOctave, type NoteName } from '@/theory/pitch';
import type { MelodyQuestion } from './melody';
import { sheetOf, spellInKey, type SheetSpan, type SongSheet } from './song-sheet';
import { melodyTokens, songById, type SongDef } from './songs';

const EPS = 1e-9;

/** Taktart aus der Taktlänge, wenn die Frage kein Lied ist (erfundene Melodien: 4/4 oder 3/4). */
const METERS: Readonly<Record<number, string>> = { 2: '2/4', 3: '3/4', 4: '4/4' };

/**
 * Das Lead Sheet zur Frage oder null, wenn sie keine Akkorde hat (oder nicht zusammenpasst). Ein
 * Lied steht in seiner eigenen Schreibweise in der Tonart der Frage, eine erfundene Melodie mit
 * den Tönen der Tonleiter.
 */
export function leadSheet(q: MelodyQuestion): SongSheet | null {
  const { chords, timing } = q;
  if (!chords?.length || timing?.length !== q.notes.length) return null;
  if (q.heard || q.notes.length === 0) return null;
  const song = q.song ? songById(q.song) : null;
  if (q.song && !song) return null;
  const bar = song?.bar ?? q.bar ?? 4;
  const meter = song?.def.meter ?? METERS[bar];
  if (!meter) return null;
  const names = (song ? songNames(q, song.def) : null) ?? scaleNames(q.notes, q.key);

  // Taktstriche bei Vielfachen des Takts: Beginnt der erste Ton mitten im ersten Takt, ist das
  // der Auftakt. Lücken zwischen den Tönen werden Pausen, der letzte Takt wird aufgefüllt.
  const first = timing[0]?.beat ?? 0;
  const lead = first > EPS && first < bar - EPS ? first : 0;
  const spans: SheetSpan[] = [];
  let at = lead;
  for (const [i, t] of timing.entries()) {
    if (t.beat < at - EPS || t.beats <= EPS) return null;
    if (t.beat > at + EPS) spans.push({ pitch: null, beat: at, beats: t.beat - at });
    spans.push({ pitch: names[i] ?? null, beat: t.beat, beats: t.beats });
    at = t.beat + t.beats;
  }
  const length = Math.ceil(at / bar - EPS) * bar;
  if (length > at + EPS) spans.push({ pitch: null, beat: at, beats: length - at });
  return sheetOf({ meter, bar, lead, length, spans, chords, key: q.key });
}

/**
 * Schreibweise der Töne einer Frage, wie im Lead Sheet: ein Lied wie im Liederbuch, sonst mit den
 * Tönen der Tonleiter (in a-Moll also gis, nicht as). Für die Lösungstexte (D-172).
 */
export function melodyNames(q: Pick<MelodyQuestion, 'notes' | 'key' | 'song'>): NoteName[] {
  const song = q.song ? songById(q.song) : null;
  return (song ? songNames(q, song.def) : null) ?? scaleNames(q.notes, q.key);
}

/**
 * Schreibweise eines Lieds in der Tonart der Frage: Ton für Ton wie im Liederbuch. Passt die
 * Frage nicht zum Lied (andere Töne), null.
 */
function songNames(q: Pick<MelodyQuestion, 'notes' | 'key'>, def: SongDef): NoteName[] | null {
  const tokens = melodyTokens(def).flatMap((t) => (t.name === null ? [] : [t.name]));
  const head = tokens[0];
  const start = q.notes[0];
  if (!head || start === undefined || tokens.length < q.notes.length) return null;
  const shift = start - midiOf(head);
  const names: NoteName[] = [];
  for (const [i, midi] of q.notes.entries()) {
    const name = tokens[i];
    if (!name || midiOf(name) + shift !== midi) return null;
    names.push(spellInKey(name, def.mode, q.key, shift));
  }
  return names;
}

/**
 * Schreibweise mit den Tönen der Tonleiter (in Moll auch die erhöhte sechste und siebte Stufe);
 * was nicht hineinpasst, mit Kreuzen oder Bs wie die Vorzeichen.
 */
export function scaleNames(notes: readonly number[], key: KeyRef): NoteName[] {
  const scale =
    key.mode === 'minor' ? [...keyScale(key), ...keyScale(key, 'melodic')] : keyScale(key);
  const spelling = keySignature(key) < 0 ? 'flats' : 'sharps';
  return notes.map((midi) => {
    const chroma = ((midi % 12) + 12) % 12;
    const pc = scale.find((p) => chromaOf(p) === chroma);
    if (!pc) return midiToNote(midi, spelling);
    // Die Oktave folgt dem Buchstaben: His klingt wie c, Ces wie h.
    for (const oct of [
      Math.floor(midi / 12) - 1,
      Math.floor(midi / 12),
      Math.floor(midi / 12) - 2,
    ]) {
      const name = withOctave(pc, oct);
      if (midiOf(name) === midi) return name;
    }
    return midiToNote(midi, spelling);
  });
}
