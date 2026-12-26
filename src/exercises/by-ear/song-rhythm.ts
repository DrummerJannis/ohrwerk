/**
 * Rhythmus im Lied (D-147): Eine Stelle aus einem Lied des Liederbuchs klingt über einem leisen
 * Puls. Nach einem Einzähler klopft man ihren Rhythmus aus dem Kopf, der Puls hält den Takt.
 * Bewertet werden die Einsätze der Töne wie beim Rhythmusdiktat: Abweichung, fehlende und
 * überzählige Tipps. Keine Klaviatur nötig, also auch unterwegs.
 *
 * Zeit: Schlag 0 ist der Beginn des Einzählers. Er beginnt einen ganzen Takt vor dem ersten Ton
 * (bei einem Auftakt also mitten im Vortakt, wie man vor einem Lied einzählt).
 */

import type { Musical, MusicalNote } from '@/audio/plan';
import { pulseNotes } from '@/exercises/rhythm/shared';
import {
  beatSeconds,
  gradeLane,
  laneScore,
  tapReview,
  type LaneGrade,
} from '@/exercises/rhythm/tapping';
import type { TapAnswer, TapReview, TapTask } from '@/exercises/types';
import type { Rng } from '@/generators/rng';
import type { KeyRef } from '@/theory/keys';
import { barTicks, meterDef, meterPulses } from '@/theory/rhythm';
import { timingStats, type Alignment, type TimingStats } from '@/theory/timing';
import { AGAIN_MAX, mixIn, pickAgain, type SongLine } from './song-misses';
import type { SongProgress } from './song-progress';
import type { SongRhythmSound, SongRhythmTempo } from './song-rhythm-options';
import { keyRotation, snippetSongWeight } from './song-snippet';
import { songInKey, songMusical, songSections, type SongSection } from './songbook';
import { requireSong, songById, SONGS, type ParsedSong, type SongDef } from './songs';

/** Stellen je Runde: Klopfen ist anstrengender als Antippen, darum weniger als sonst. */
export const SONG_RHYTHM_ROUND = 6;

/** „Langsamer“: drei Viertel des Liedtempos. */
export const SLOWER_FACTOR = 0.75;

/** Geschafft, wenn höchstens so viele Töne danebenliegen (ein Tipp zu viel zählt wie ein Ton). */
export const RHYTHM_SLIPS = 1;

/** Toleranz: ein Drittel des kürzesten Abstands zweier Einsätze, in diesen Grenzen (Sekunden). */
const TOLERANCE_MIN = 0.06;
const TOLERANCE_MAX = 0.12;

/** Lautstärke des Pulses unter der Stelle (der Einzähler klingt voll). */
const PULSE_VELOCITY = 0.45;

/** Nach dem letzten Einsatz wird noch so lange aufgenommen (Schläge). */
const TAIL_BEATS = 1;

/** Pause zwischen deiner Fassung und dem Original beim Unterschied (Schläge). */
export const DIFFERENCE_GAP = 1.5;

/** Ein übrig gebliebener Tipp gehört einem Ton höchstens so weit (Sekunden) daneben … */
const LOCAL_WINDOW_MAX = 0.25;
/** … und höchstens so weit, gemessen am Abstand zum näheren Nachbarton. */
const LOCAL_WINDOW_SHARE = 0.45;

const EPS = 1e-9;

export interface RhythmSnippet {
  songId: string;
  key: KeyRef;
  /** Abschnitt des Liedes (ab 0). */
  section: number;
  range: SongSection;
  /** Schlag im Lied, mit dem der Einzähler beginnt: ein ganzer Takt vor dem ersten Ton. */
  countFrom: number;
  /** Kommt wieder, weil sie beim letzten Mal danebenlag (D-148). */
  again?: boolean;
}

/** Wie man einen Ton geklopft hat. */
export type NoteMark = 'hit' | 'early' | 'late' | 'missed';

export interface RhythmResult {
  grade: LaneGrade;
  /** Anteil wie `laneScore`: Treffer geteilt durch Töne plus überzählige Tipps. */
  score: number;
  /** Töne neben dem Takt (zu früh, zu spät, fehlt) plus überzählige Tipps. */
  slips: number;
  passed: boolean;
  /** Je Ton der Stelle. */
  marks: NoteMark[];
  /** Abweichung je Ton in Sekunden (null = kein Tipp dazu). */
  offsets: (number | null)[];
  tolerance: number;
  review: TapReview;
}

function parsed(snippet: Pick<RhythmSnippet, 'songId'>): ParsedSong {
  return requireSong(snippet.songId);
}

/** Töne der Stelle mit ihren Einsätzen im Lied. */
function snippetNotes(snippet: Pick<RhythmSnippet, 'songId' | 'range'>) {
  return parsed(snippet).notes.slice(snippet.range.start, snippet.range.end);
}

/**
 * Taktstrich, mit dem der Einzähler beginnt: der letzte, der mindestens einen ganzen Takt vor
 * dem ersten Ton liegt. Beginnt die Stelle mit einem Auftakt, zählt man den Vortakt weiter, bis
 * er einsetzt („1 2 3 4, 1 2 3“ und auf „4“ der erste Ton).
 */
export function countInStart(firstBeat: number, bar: number): number {
  return Math.floor((firstBeat - bar) / bar + EPS) * bar;
}

export function makeSnippet(songId: string, section: number, key: KeyRef): RhythmSnippet {
  const song = requireSong(songId);
  const range = songSections(song.def)[section];
  if (!range) throw new Error(`${songId}: kein Abschnitt ${String(section + 1)}`);
  const first = song.notes[range.start];
  if (!first) throw new Error(`${songId}: leerer Abschnitt ${String(section + 1)}`);
  return { songId, key, section, range, countFrom: countInStart(first.beat, song.bar) };
}

/** Einsätze der Töne in Schlägen ab dem Einzähler. */
export function snippetTargets(snippet: RhythmSnippet): number[] {
  return snippetNotes(snippet).map((n) => n.beat - snippet.countFrom);
}

/** Tempo in BPM (Viertel), mit dem man hört und klopft. */
export function rhythmTempo(snippet: Pick<RhythmSnippet, 'songId'>, tempo: SongRhythmTempo) {
  const base = parsed(snippet).def.tempo;
  return tempo === 'slower' ? Math.round(base * SLOWER_FACTOR) : base;
}

/** Zählzeiten des Einzählers (vier bei 4/4, drei bei 3/4, zwei bei 6/8). */
export function countInPulses(def: Pick<SongDef, 'meter'>): number {
  return meterPulses(meterDef(def.meter)).length;
}

/** Ende der Aufnahme in Schlägen ab dem Einzähler. */
function untilBeat(targets: readonly number[]): number {
  return (targets.at(-1) ?? 0) + TAIL_BEATS;
}

/** Einzähler (voll) und leiser Puls, der vor `until` (Schläge ab dem Einzähler) endet. */
function pulseTrack(snippet: RhythmSnippet, countInVelocity: number, until: number): MusicalNote[] {
  const song = parsed(snippet);
  const meter = song.def.meter;
  const bars = Math.ceil((until - song.bar) / song.bar - EPS);
  return [
    ...pulseNotes(meter, 1, 0, countInVelocity),
    ...pulseNotes(meter, Math.max(1, bars), barTicks(meterDef(meter)), PULSE_VELOCITY),
  ].filter((n) => n.beat < until - EPS);
}

/** Ende des letzten Tons in Schlägen ab dem Einzähler. */
function snippetEnd(snippet: RhythmSnippet): number {
  const last = snippetNotes(snippet).at(-1);
  return last ? last.beat + last.beats - snippet.countFrom : parsed(snippet).bar;
}

/** Die Melodie der Stelle an ihrem Platz nach dem Einzähler. */
function melodyNotes(snippet: RhythmSnippet): MusicalNote[] {
  const sk = songInKey(snippet.songId, snippet.key);
  const offset = snippetTargets(snippet)[0] ?? 0;
  return songMusical(sk, snippet.range, false).notes.map((n) => ({
    ...n,
    beat: n.beat + offset,
  }));
}

/** Zum Hören: leiser Einzähler, die Melodie über dem Puls, der mit dem letzten Ton endet. */
export function questionMusical(snippet: RhythmSnippet): Musical {
  const length = snippetEnd(snippet);
  return { notes: [...pulseTrack(snippet, 0.6, length), ...melodyNotes(snippet)], length };
}

/** Zum Klopfen: Einzähler und leiser Puls, auf Wunsch die Melodie dazu. */
export function rhythmTapTask(
  snippet: RhythmSnippet,
  options: { sound: SongRhythmSound; tempo: SongRhythmTempo },
): TapTask {
  const targets = snippetTargets(snippet);
  const until = untilBeat(targets);
  const notes = [
    ...pulseTrack(snippet, 1, until),
    ...(options.sound === 'melody' ? melodyNotes(snippet) : []),
  ];
  return {
    backing: { notes, length: until },
    tempo: rhythmTempo(snippet, options.tempo),
    from: (targets[0] ?? 0) - 0.5,
    until,
    hands: 1,
    countIn: countInPulses(parsed(snippet).def),
    ...(pulseBeats(parsed(snippet).def) === 1
      ? {}
      : { countStep: pulseBeats(parsed(snippet).def) }),
  };
}

/** Toleranz in Sekunden: ein Drittel des kürzesten Abstands, 60 bis 120 ms. */
export function rhythmTolerance(snippet: RhythmSnippet, tempo: number): number {
  const sec = beatSeconds(tempo);
  const targets = snippetTargets(snippet);
  let shortest = Infinity;
  for (let k = 1; k < targets.length; k++) {
    shortest = Math.min(shortest, ((targets[k] ?? 0) - (targets[k - 1] ?? 0)) * sec);
  }
  return Math.min(TOLERANCE_MAX, Math.max(TOLERANCE_MIN, shortest / 3));
}

/** Bewertung der Tipps einer Stelle. */
/**
 * Das gemeinsame Zuordnungsfenster richtet sich nach den zwei engsten Tönen der Zeile. Liegt ein
 * Ton weit von seinen Nachbarn, gehört ihm ein übrig gebliebener Tipp in seiner Nähe trotzdem:
 * Er kam zu früh oder zu spät, nicht „Ton fehlt“ und „ein Tipp zu viel“. Die Reihenfolge der
 * Tipps bleibt dabei gewahrt.
 */
export function pairLeftovers(
  targets: readonly number[],
  taps: readonly number[],
  alignment: Alignment,
): Alignment {
  if (alignment.missed.length === 0 || alignment.extra.length === 0) return alignment;
  const pairs = [...alignment.pairs];
  const extra = new Set(alignment.extra);
  const missed: number[] = [];
  for (const i of alignment.missed) {
    const target = targets[i] ?? 0;
    const before = i > 0 ? target - (targets[i - 1] ?? 0) : Infinity;
    const after = i + 1 < targets.length ? (targets[i + 1] ?? 0) - target : Infinity;
    const window = Math.min(LOCAL_WINDOW_MAX, LOCAL_WINDOW_SHARE * Math.min(before, after));
    let low = -1;
    let high = Infinity;
    for (const pair of pairs) {
      if (pair.targetIndex < i) low = Math.max(low, pair.tapIndex);
      else high = Math.min(high, pair.tapIndex);
    }
    let best: number | null = null;
    let bestOffset = Infinity;
    for (const j of extra) {
      const offset = Math.abs((taps[j] ?? 0) - target);
      if (j > low && j < high && offset <= window && offset < bestOffset) {
        best = j;
        bestOffset = offset;
      }
    }
    if (best === null) {
      missed.push(i);
      continue;
    }
    extra.delete(best);
    const tap = taps[best] ?? 0;
    pairs.push({ targetIndex: i, tapIndex: best, target, tap, offset: tap - target });
  }
  pairs.sort((a, b) => a.targetIndex - b.targetIndex);
  return { pairs, missed, extra: [...extra].sort((a, b) => a - b) };
}

export function gradeRhythm(
  snippet: RhythmSnippet,
  answer: TapAnswer,
  tempoChoice: SongRhythmTempo,
): RhythmResult {
  const song = parsed(snippet);
  const tempo = rhythmTempo(snippet, tempoChoice);
  const sec = beatSeconds(tempo);
  const targets = snippetTargets(snippet);
  const tolerance = rhythmTolerance(snippet, tempo);
  const targetTimes = targets.map((b) => b * sec);
  const lane = gradeLane(targetTimes, answer.taps, tolerance);
  const alignment = pairLeftovers(targetTimes, answer.taps, lane.lane.alignment);
  const grade: LaneGrade = {
    lane: { ...lane.lane, alignment },
    within: alignment.pairs.filter((p) => Math.abs(p.offset) <= tolerance).length,
    total: lane.total,
    extra: alignment.extra.length,
  };
  const offsets: (number | null)[] = targets.map(() => null);
  for (const pair of grade.lane.alignment.pairs) offsets[pair.targetIndex] = pair.offset;
  const marks = offsets.map((offset): NoteMark => {
    if (offset === null) return 'missed';
    if (Math.abs(offset) <= tolerance) return 'hit';
    return offset < 0 ? 'early' : 'late';
  });
  const score = laneScore([grade]);
  const slips = marks.filter((m) => m !== 'hit').length + grade.extra;
  const first = targets[0] ?? 0;
  const review = tapReview(
    {
      tempo,
      from: Math.max(0, Math.floor(first / song.bar) * song.bar),
      until: untilBeat(targets),
      beatStep: pulseBeats(song.def),
      barLength: song.bar,
    },
    [grade],
    tolerance,
  );
  return { grade, score, slips, passed: slips <= RHYTHM_SLIPS, marks, offsets, tolerance, review };
}

/**
 * So hast du geklopft: jeder getroffene Ton der Melodie dort, wo dein Tipp lag (auch knapp
 * daneben), mit Einzähler und Puls wie beim Klopfen. Fehlende Töne bleiben stumm.
 */
export function yoursMusical(
  snippet: RhythmSnippet,
  result: Pick<RhythmResult, 'offsets'>,
  tempoChoice: SongRhythmTempo,
): Musical {
  const sec = beatSeconds(rhythmTempo(snippet, tempoChoice));
  const targets = snippetTargets(snippet);
  const melody = melodyNotes(snippet);
  const placed = melody.flatMap((note, i) => {
    const offset = result.offsets[i];
    if (offset === null || offset === undefined) return [];
    return [{ ...note, beat: Math.max(0, (targets[i] ?? note.beat) + offset / sec) }];
  });
  // Kein Ton klingt in den nächsten hinein: Dauer höchstens bis zum folgenden Einsatz.
  const sorted = [...placed].sort((a, b) => a.beat - b.beat);
  const notes = sorted.map((note, i) => {
    const next = sorted[i + 1];
    return next
      ? { ...note, beats: Math.max(0.1, Math.min(note.beats, next.beat - note.beat)) }
      : note;
  });
  const length = snippetEnd(snippet);
  return { notes: [...pulseTrack(snippet, 0.6, length), ...notes], length };
}

/** Wie im Lied: dieselbe Länge und derselbe Puls wie „So hast du geklopft“. */
export function originalMusical(snippet: RhythmSnippet): Musical {
  return questionMusical(snippet);
}

/** Wie abwechslungsreich ein Abschnitt ist: verschiedene Abstände zwischen den Einsätzen (1 bis 3). */
export function rhythmVariety(song: ParsedSong, range: SongSection): number {
  const notes = song.notes.slice(range.start, range.end);
  const gaps = new Set<number>();
  for (let i = 1; i < notes.length; i++) {
    gaps.add(Math.round(((notes[i]?.beat ?? 0) - (notes[i - 1]?.beat ?? 0)) * 1000));
  }
  return Math.min(3, Math.max(1, gaps.size));
}

/** Kann diese Stelle drankommen? Lied und Abschnitt gibt es noch (D-148). */
export function rhythmLineFits(line: SongLine): boolean {
  const song = songById(line.songId);
  return song !== null && line.section < songSections(song.def).length;
}

/**
 * Eine Runde: Stellen aus verschiedenen Liedern, geübte Lieder öfter. Innerhalb eines Liedes
 * kommen Abschnitte mit abwechslungsreichem Rhythmus öfter dran als solche aus lauter gleichen
 * Notenwerten. Die Tonarten wechseln reihum (der Rhythmus soll nicht an einem Ton hängen).
 * Bis zu zwei Stellen, die beim letzten Mal danebenlagen (`again`, die ältesten zuerst), kommen
 * an zufälligen Plätzen wieder, in einer anderen Tonart als damals (D-148).
 */
export function planRound(
  progress: ReadonlyMap<string, SongProgress>,
  rng: Rng,
  size = SONG_RHYTHM_ROUND,
  again: readonly SongLine[] = [],
): RhythmSnippet[] {
  const drawKey = keyRotation(rng);
  const back = pickAgain(again, rhythmLineFits, Math.min(AGAIN_MAX, size));
  const used = new Set<string>(back.map((line) => line.songId));
  const out: RhythmSnippet[] = [];
  for (let i = 0; i < size - back.length; i++) {
    const fresh = SONGS.filter((def) => !used.has(def.id));
    const pool = fresh.length > 0 ? fresh : SONGS;
    const def = rng.weighted(
      pool,
      pool.map((d) => snippetSongWeight(progress.get(d.id))),
    );
    used.add(def.id);
    const song = requireSong(def.id);
    const sections = songSections(def);
    const section = rng.weighted(
      sections.map((_, index) => index),
      sections.map((range) => rhythmVariety(song, range)),
    );
    out.push(makeSnippet(def.id, section, drawKey(def.mode)));
  }
  if (back.length === 0) return out;
  const returning = back.map((line) => ({
    ...makeSnippet(line.songId, line.section, drawKey(requireSong(line.songId).def.mode, line.key)),
    again: true,
  }));
  return mixIn(out, returning, rng);
}

export interface RhythmTally {
  passed: number;
  total: number;
  /** Kennzahlen aller getroffenen Töne der Runde (null ohne Treffer). */
  timing: TimingStats | null;
  /** Töne insgesamt und davon im Takt. */
  notes: { hit: number; total: number };
}

/** Bilanz einer Runde aus den Ergebnissen je Stelle. */
export function rhythmTally(results: readonly RhythmResult[]): RhythmTally {
  const offsets = results.flatMap((r) => r.offsets.filter((o): o is number => o !== null));
  return {
    passed: results.filter((r) => r.passed).length,
    total: results.length,
    timing: timingStats(offsets),
    notes: {
      hit: results.reduce((n, r) => n + r.marks.filter((m) => m === 'hit').length, 0),
      total: results.reduce((n, r) => n + r.marks.length, 0),
    },
  };
}

/** Das Lied einer Stelle. */
export function snippetSong(snippet: Pick<RhythmSnippet, 'songId'>): SongDef {
  return parsed(snippet).def;
}

/** Zählzeit in Schlägen: Viertel, bei 6/8 punktierte Viertel. */
export function pulseBeats(def: Pick<SongDef, 'meter'>): number {
  return def.meter === '6/8' ? 1.5 : 1;
}

export interface RhythmSpan {
  /** Von der Zählzeit des ersten Tons bis zum Taktende nach dem letzten (Schläge ab Einzähler). */
  from: number;
  to: number;
  bar: number;
  pulse: number;
}

/** Ausschnitt für das Rhythmusbild. Taktstriche liegen bei Vielfachen von `bar`. */
export function snippetSpan(snippet: RhythmSnippet): RhythmSpan {
  const song = parsed(snippet);
  const pulse = pulseBeats(song.def);
  const first = snippetTargets(snippet)[0] ?? song.bar;
  const end = snippetEnd(snippet);
  const from = Math.floor(first / pulse + EPS) * pulse;
  const to = Math.max(from + pulse, Math.ceil(end / song.bar - EPS) * song.bar);
  return { from, to, bar: song.bar, pulse };
}

/** Einsatz und Ende jedes Tons (Schläge ab Einzähler), höchstens bis zum nächsten Einsatz. */
export function snippetRhythm(snippet: RhythmSnippet): { start: number; end: number }[] {
  const notes = snippetNotes(snippet);
  return notes.map((note, i) => {
    const start = note.beat - snippet.countFrom;
    const next = notes[i + 1];
    const end = note.beat + note.beats - snippet.countFrom;
    return { start, end: next ? Math.min(end, next.beat - snippet.countFrom) : end };
  });
}
