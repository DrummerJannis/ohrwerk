/**
 * Echo (D-156): Die Band aus „Improvisieren“ spielt im Kreis, das Klavier spielt in einem Takt eine
 * kurze Phrase vor, und man spielt sie im nächsten Takt nach. Jede Phrase kommt zweimal. Hier
 * stehen die Phrasen, der Ablauf der Takte und die Bewertung, ohne Oberfläche und ohne Klänge.
 */

import type { Musical, MusicalNote } from '@/audio/plan';
import type { PitchedVoice } from '@/audio/types';
import { createRng, type Rng } from '@/generators/rng';
import { chromaOf } from '@/theory/pitch';
import { chroma } from './accompany';
import type { EchoHelp, EchoLevel } from './echo-options';
import { EARLY, JAM_BEATS, jamCycle, jamSlice, type JamNote, type JamPlan } from './jam';
import type { JamTempo } from './jam-options';

// ── Ablauf ───────────────────────────────────────────────────────────────────

/** Takte je Phrase: vorspielen, nachspielen, noch einmal vorspielen, noch einmal nachspielen. */
export const ECHO_BARS = 4;

/** Vorspielen (das Klavier) oder Nachspielen (man selbst). */
export type EchoRole = 'call' | 'response';

/** Rolle eines Taktes. Takte zählen über die Runden weiter, ab 0. */
export function echoRole(bar: number): EchoRole {
  return bar % 2 === 0 ? 'call' : 'response';
}

/** Welche Phrase ein Takt vorspielt oder nachspielen lässt (ab 0). */
export function echoPhraseAt(bar: number): number {
  return Math.floor(bar / ECHO_BARS);
}

/** Erster oder zweiter Versuch derselben Phrase. */
export function echoAttempt(bar: number): 1 | 2 {
  return bar % ECHO_BARS < 2 ? 1 : 2;
}

// ── Phrasen ──────────────────────────────────────────────────────────────────

/** Ein Ton der Vorlage. Schläge im Takt, gerade notiert: Beim Shuffle klingen die Achtel später. */
export interface EchoNote {
  beat: number;
  beats: number;
  pitch: number;
}

export interface EchoPhrase {
  notes: EchoNote[];
}

/**
 * Rhythmen je Stufe als [Schlag, Dauer]. Kein Ton beginnt nach Schlag 3, damit man den Anfang des
 * eigenen Taktes erwischt; mit dem Taktstrich ist jede Phrase zu Ende.
 */
const RHYTHMS: Record<EchoLevel, readonly (readonly (readonly [number, number])[])[]> = {
  easy: [
    [
      [0, 1],
      [1, 1],
      [2, 2],
    ],
    [
      [0, 1],
      [1, 1],
      [2, 1],
    ],
    [
      [0, 2],
      [2, 2],
    ],
    [
      [0, 1],
      [1, 3],
    ],
    [
      [0, 1],
      [2, 2],
    ],
  ],
  medium: [
    [
      [0, 0.5],
      [0.5, 0.5],
      [1, 1],
      [2, 2],
    ],
    [
      [0, 1],
      [1, 0.5],
      [1.5, 0.5],
      [2, 2],
    ],
    [
      [0, 1],
      [1, 1],
      [2, 0.5],
      [2.5, 1.5],
    ],
    [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
    ],
    [
      [0.5, 0.5],
      [1, 1],
      [2, 2],
    ],
  ],
  hard: [
    [
      [0, 0.5],
      [0.5, 1],
      [1.5, 0.5],
      [2, 2],
    ],
    [
      [0, 0.5],
      [0.5, 0.5],
      [1, 0.5],
      [1.5, 0.5],
      [2, 2],
    ],
    [
      [0.5, 1],
      [1.5, 0.5],
      [2, 0.5],
      [2.5, 1.5],
    ],
    [
      [0, 1.5],
      [1.5, 0.5],
      [2, 0.5],
      [2.5, 0.5],
      [3, 1],
    ],
    [
      [0, 0.5],
      [0.5, 0.5],
      [1.5, 0.5],
      [2, 1],
      [3, 1],
    ],
  ],
};

/** Schritte im Tonvorrat von Ton zu Ton (Leicht: nur zum Nachbarn, Schwer: auch Sprünge). */
const STEPS: Record<EchoLevel, { steps: readonly number[]; weights: readonly number[] }> = {
  easy: { steps: [-1, 1], weights: [1, 1] },
  medium: { steps: [-2, -1, 0, 1, 2], weights: [1, 3, 1, 3, 1] },
  hard: { steps: [-3, -2, -1, 0, 1, 2, 3], weights: [1, 2, 3, 1, 3, 2, 1] },
};

/**
 * Lage der Phrasen (MIDI): e¹ bis f², mitten auf der Klaviatur der Seite (c¹ bis c³). Neun weiße
 * Tasten passen am Handy hochkant in eine Reihe (D-157).
 */
export const ECHO_LOW = 64;
export const ECHO_HIGH = 77;
/** Hier beginnt eine Phrase, auf einem Ton des Akkords. */
const START_LOW = 64;
const START_HIGH = 74;

/**
 * Tonvorrat der Phrasen als Tonklassen. Beim Blues ohne die verminderte Quinte, außer bei
 * „Schwer“: Sie klingt nur im Vorbeigehen gut, und nachspielen soll man, was gut klingt.
 */
export function echoTones(plan: JamPlan, level: EchoLevel): number[] {
  const tonic = chromaOf(plan.key.tonic);
  return plan.style === 'blues' && level !== 'hard'
    ? plan.scale.filter((pc) => pc !== chroma(tonic + 6))
    : [...plan.scale];
}

/** Die Töne, aus denen die Phrasen bestehen (MIDI, aufsteigend). */
export function echoPool(plan: JamPlan, level: EchoLevel): number[] {
  const tones = echoTones(plan, level);
  const pool: number[] = [];
  for (let midi = ECHO_LOW; midi <= ECHO_HIGH; midi++) {
    if (tones.includes(chroma(midi))) pool.push(midi);
  }
  return pool;
}

function samePhrase(a: EchoPhrase, b: EchoPhrase): boolean {
  return (
    a.notes.length === b.notes.length &&
    a.notes.every((n, i) => {
      const other = b.notes[i];
      return n.pitch === other?.pitch && n.beat === other.beat;
    })
  );
}

function makePhrase(pool: readonly number[], tones: readonly number[], level: EchoLevel, rng: Rng) {
  const rhythm = rng.pick(RHYTHMS[level]);
  const { steps, weights } = STEPS[level];
  const maxStep = Math.max(...steps);
  const isChordTone = (i: number) => tones.includes(chroma(pool[i] ?? -1));
  const starts = pool
    .map((pitch, i) => ({ pitch, i }))
    .filter(({ pitch, i }) => pitch >= START_LOW && pitch <= START_HIGH && isChordTone(i))
    .map(({ i }) => i);
  const at = [rng.pick(starts.length > 0 ? starts : pool.map((_, i) => i))];
  for (let n = 1; n < rhythm.length; n++) {
    const from = at[n - 1] ?? 0;
    const step = rng.weighted(steps, weights);
    // Am Rand des Tonvorrats kehrt die Phrase um.
    const next = from + step >= 0 && from + step < pool.length ? from + step : from - step;
    at.push(Math.max(0, Math.min(pool.length - 1, next)));
  }
  // Am Ende auf einem Akkordton landen, wenn einer in Reichweite liegt: So klingt die Phrase fertig.
  const last = at.length - 1;
  const before = at[last - 1];
  const end = at[last];
  if (before !== undefined && end !== undefined && !isChordTone(end)) {
    const landing = pool
      .map((_, i) => i)
      .filter(
        (i) =>
          isChordTone(i) && Math.abs(i - before) <= maxStep && (level !== 'easy' || i !== before),
      )
      .sort((a, b) => Math.abs(a - end) - Math.abs(b - end))[0];
    if (landing !== undefined) at[last] = landing;
  }
  return {
    notes: rhythm.map(([beat, beats], n) => ({ beat, beats, pitch: pool[at[n] ?? 0] ?? 60 })),
  };
}

/** So oft wird eine Phrase neu gewürfelt, bis sie auf einem Akkordton endet; danach zählt sie so. */
const LANDING_TRIES = 6;

/**
 * Die Phrasen einer Sitzung, eine nach der anderen. Jede beginnt auf einem Ton des Akkords, über
 * dem sie zuerst erklingt, bewegt sich im Tonvorrat und endet möglichst auf einem Akkordton. Zwei
 * Phrasen hintereinander sind nie gleich, und jede hat mindestens zwei verschiedene Töne. Gleicher
 * Seed, gleiche Folge.
 */
export function echoPhrases(
  plan: JamPlan,
  level: EchoLevel,
  seed: number,
): (index: number) => EchoPhrase {
  const rng = createRng(seed);
  const pool = echoPool(plan, level);
  const made: EchoPhrase[] = [];
  return (index) => {
    while (made.length <= index) {
      const chord = plan.chords[(made.length * ECHO_BARS) % plan.chords.length];
      const tones = chord?.tones ?? plan.scale;
      const previous = made.at(-1);
      const unfit = (p: EchoPhrase) =>
        new Set(p.notes.map((n) => n.pitch)).size < 2 ||
        (previous !== undefined && samePhrase(p, previous));
      // Am Rand des Tonvorrats hat ein Ton nur einen Nachbarn, dann lässt sich der Schluss nicht
      // immer auf einen Akkordton legen: Ein paar neue Würfe finden meist eine Phrase, die landet.
      const lands = (p: EchoPhrase) => tones.includes(chroma(p.notes.at(-1)?.pitch ?? -1));
      let phrase = makePhrase(pool, tones, level, rng);
      for (
        let tries = 0;
        tries < 20 && (unfit(phrase) || (tries < LANDING_TRIES && !lands(phrase)));
        tries++
      ) {
        phrase = makePhrase(pool, tones, level, rng);
      }
      made.push(phrase);
    }
    return made[index] ?? { notes: [] };
  };
}

/** Wo ein gerade notierter Schlag klingt: beim Shuffle die Achtel auf zwei Drittel des Schlags. */
export function echoBeat(plan: JamPlan, beat: number): number {
  const whole = Math.floor(beat);
  return plan.swing && beat - whole === 0.5 ? whole + 2 / 3 : beat;
}

/** Lautstärke der Vorlage: deutlich über der Band. */
const CALL_VEL = 0.72;

/** Die Vorlage als Töne eines Taktes (Schläge ab Taktanfang), in der Klangfarbe der Klaviatur. */
export function echoCallNotes(
  plan: JamPlan,
  phrase: EchoPhrase,
  voice: PitchedVoice,
): MusicalNote[] {
  return phrase.notes.map((n) => {
    const beat = echoBeat(plan, n.beat);
    const end = echoBeat(plan, n.beat + n.beats);
    return {
      beat,
      beats: Math.max(0.2, (end - beat) * 0.9),
      pitch: n.pitch,
      vel: CALL_VEL,
      voice,
      tag: 'call',
    };
  });
}

/**
 * Eine Phrase zum Nachhören nach der Runde: mit dem Takt der Band (ohne Schlagzeug), über dem sie
 * erklungen ist. Schläge ab Taktanfang.
 */
export function echoReplay(
  plan: JamPlan,
  phraseIndex: number,
  phrase: EchoPhrase,
  voice: PitchedVoice,
): Musical {
  const bar = (phraseIndex * ECHO_BARS) % plan.chords.length;
  const band = jamSlice(jamCycle(plan, { drums: false }), bar);
  return { notes: [...band.notes, ...echoCallNotes(plan, phrase, voice)], length: JAM_BEATS };
}

/** Welcher Ton der Vorlage gerade klingt (Schlag im Takt), oder keiner. */
export function echoSounding(plan: JamPlan, phrase: EchoPhrase, beatInBar: number): number | null {
  const note = phrase.notes.find((n) => {
    const from = echoBeat(plan, n.beat);
    const to = echoBeat(plan, n.beat + n.beats);
    return beatInBar >= from && beatInBar < from + Math.max(0.2, (to - from) * 0.9);
  });
  return note?.pitch ?? null;
}

/** Hervorhebung auf der Klaviatur: der Tonvorrat der Phrasen, und was gerade klingt. */
export type EchoMark = 'scale' | 'active';

/**
 * Was die Klaviatur zeigt: Bei „Tasten“ leuchtet der Ton der Vorlage, der gerade klingt, und der
 * Tonvorrat ist getönt; bei „Tonleiter“ nur die Tönung; bei „Ohne“ nichts.
 */
export function echoMarks(
  plan: JamPlan,
  level: EchoLevel,
  help: EchoHelp,
  sounding: number | null,
  low: number,
  high: number,
): Map<number, EchoMark> {
  const marks = new Map<number, EchoMark>();
  if (help === 'none') return marks;
  const tones = echoTones(plan, level);
  for (let midi = low; midi <= high; midi++) {
    if (tones.includes(chroma(midi))) marks.set(midi, 'scale');
  }
  if (help === 'keys' && sounding !== null) marks.set(sounding, 'active');
  return marks;
}

// ── Bewertung ────────────────────────────────────────────────────────────────

/** Genau nachgespielt, fast (ein Ton anders, zu viel oder zu wenig), daneben, oder nichts gespielt. */
export type EchoResult = 'exact' | 'close' | 'miss' | 'silent';

export interface EchoVerdict {
  /** Takt des Nachspielens (über die Runden weiterzählend). */
  bar: number;
  phrase: number;
  attempt: 1 | 2;
  result: EchoResult;
  /** Genau nachgespielt und dazu jeder Ton höchstens {@link ECHO_TIME_TOLERANCE} neben der Vorlage. */
  inTime: boolean;
  /** Der erste eigene Ton war der erste der Vorlage (auch eine Oktave daneben). */
  firstRight: boolean;
  /** Die eigenen Töne in diesem Takt. */
  played: number[];
  /** Wie viele Töne die Vorlage hatte. */
  wanted: number;
}

/** So weit (in Schlägen) darf ein Ton neben dem Rhythmus der Vorlage liegen. */
export const ECHO_TIME_TOLERANCE = 0.3;

/**
 * Wann die eigenen Töne zum Nachspiel-Takt zählen: wie überall schon einen Viertelschlag vor dem
 * Taktstrich, bis einen Viertelschlag vor dem nächsten.
 */
export function echoWindow(bar: number): [from: number, to: number] {
  return [bar * JAM_BEATS - EARLY, (bar + 1) * JAM_BEATS - EARLY];
}

/**
 * Die Nachspiel-Takte ab `from` (selbst einer), deren Fenster bis zum Schlag `beats` ganz vorbei
 * ist: Sie lassen sich jetzt bewerten.
 */
export function echoDue(from: number, beats: number): number[] {
  const due: number[] = [];
  const first = echoRole(from) === 'response' ? from : from + 1;
  for (let bar = first; echoWindow(bar)[1] <= beats; bar += 2) due.push(bar);
  return due;
}

/** Wie viele Töne man ändern, einfügen oder streichen muss, damit aus a b wird. */
export function editDistance(a: readonly number[], b: readonly number[]): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      next.push(Math.min((row[j] ?? 0) + 1, (next[j - 1] ?? 0) + 1, (row[j - 1] ?? 0) + cost));
    }
    row = next;
  }
  return row[b.length] ?? 0;
}

/**
 * Bewertet einen Nachspiel-Takt. Eine ganze Oktave höher oder tiefer zählt wie genau, etwa am
 * MIDI-Keyboard. „Fast“ gibt es erst ab drei Tönen: Bei zweien wäre ein Ton anders schon die Hälfte.
 */
export function echoJudge(
  plan: JamPlan,
  phrase: EchoPhrase,
  bar: number,
  notes: readonly JamNote[],
): EchoVerdict {
  const [from, to] = echoWindow(bar);
  const mine = notes.filter((n) => n.beat >= from && n.beat < to).sort((a, b) => a.beat - b.beat);
  const played = mine.map((n) => n.pitch);
  const target = phrase.notes.map((n) => n.pitch);
  let result: EchoResult = 'silent';
  if (played.length > 0) {
    const best = Math.min(
      ...[-12, 0, 12].map((shift) =>
        editDistance(
          played,
          target.map((p) => p + shift),
        ),
      ),
    );
    result = best === 0 ? 'exact' : best === 1 && target.length >= 3 ? 'close' : 'miss';
  }
  const start = bar * JAM_BEATS;
  const inTime =
    result === 'exact' &&
    mine.every((n, i) => {
      const want = phrase.notes[i];
      return (
        want !== undefined &&
        Math.abs(n.beat - start - echoBeat(plan, want.beat)) <= ECHO_TIME_TOLERANCE
      );
    });
  const first = played[0];
  const wanted = target[0];
  return {
    bar,
    phrase: echoPhraseAt(bar),
    attempt: echoAttempt(bar),
    result,
    inTime,
    // Wie bei der Bewertung zählt auch eine Oktave darüber oder darunter.
    firstRight:
      first !== undefined && wanted !== undefined && [0, 12].includes(Math.abs(first - wanted)),
    played,
    wanted: target.length,
  };
}

/** Was bei „fast“ anders war: ein Ton geändert, einer zu viel oder einer zu wenig. */
export function echoCloseKind(verdict: EchoVerdict): 'changed' | 'extra' | 'missing' {
  if (verdict.played.length > verdict.wanted) return 'extra';
  if (verdict.played.length < verdict.wanted) return 'missing';
  return 'changed';
}

// ── Auswertung ───────────────────────────────────────────────────────────────

export interface EchoSummary {
  /** Nachspiel-Takte, die ganz vorbei sind. */
  responses: number;
  /** davon mit eigenen Tönen */
  played: number;
  exact: number;
  close: number;
  /** genau und im Rhythmus */
  inTime: number;
}

export function echoSummary(verdicts: readonly EchoVerdict[]): EchoSummary {
  const count = (test: (v: EchoVerdict) => boolean) => verdicts.filter(test).length;
  return {
    responses: verdicts.length,
    played: count((v) => v.result !== 'silent'),
    exact: count((v) => v.result === 'exact'),
    close: count((v) => v.result === 'close'),
    inTime: count((v) => v.inTime),
  };
}

/** Der nächste Schritt nach einer Runde Echo. */
export type EchoTip =
  | 'more'
  | 'easier'
  | 'showKeys'
  | 'slower'
  | 'firstNote'
  | 'keep'
  | 'rhythm'
  | 'lessHelp'
  | 'harder'
  | 'improvise';

/** Ab so vielen nachgespielten Takten sagt die Auswertung etwas. */
export const ECHO_MIN_RESPONSES = 4;

/**
 * Genau ein Vorschlag: Bei weniger als 40 % genau wird es leichter (Stufe, dann Tasten zeigen, dann
 * ruhiger; ist alles schon so leicht wie möglich, hilft der Blick auf den ersten Ton), ab 80 %
 * schwerer (erst der Rhythmus, dann weniger Hilfe, dann die nächste Stufe, ganz oben zum
 * Improvisieren). Dazwischen: dabeibleiben.
 */
export function echoTip(
  summary: EchoSummary,
  level: EchoLevel,
  help: EchoHelp,
  tempo: JamTempo,
): EchoTip {
  if (summary.played < ECHO_MIN_RESPONSES) return 'more';
  const rate = summary.exact / summary.played;
  if (rate < 0.4) {
    if (level !== 'easy') return 'easier';
    if (help !== 'keys') return 'showKeys';
    return tempo === 'calm' ? 'firstNote' : 'slower';
  }
  if (rate >= 0.8) {
    if (summary.inTime * 2 < summary.exact) return 'rhythm';
    if (help !== 'none') return 'lessHelp';
    return level === 'hard' ? 'improvise' : 'harder';
  }
  return 'keep';
}
