import { eventTicks, melodySound, type MelodyEvent } from '@/theory/melody';
import { LETTERS, midiOf, parseNote, type Letter, type NoteName } from '@/theory/pitch';
import { barTicks, meterDef, TPQ, type NoteValue } from '@/theory/rhythm';
import { signatureAlterations } from '@/theory/spelling';

/**
 * Noteneingabe beim Melodiediktat als reine Daten: Ereignisse anhängen, solange sie in die
 * Takte passen, Töne wie in der Tonart schreiben, den letzten Ton verschieben oder umdeuten.
 */

/** Notenwerte der Eingabe, groß nach klein. */
export const INPUT_VALUES: readonly NoteValue[] = [1, 2, 4, 8, 16];

/** Ton, auf dem bei „nur Rhythmus“ alle Noten stehen. */
export const RHYTHM_PITCH: NoteName = 'B4';

const LETTER_PC: Record<Letter, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACCIDENTAL: Record<number, string> = { [-2]: 'bb', [-1]: 'b', 0: '', 1: '#', 2: '##' };

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

/** Name aus Stammton und Vorzeichen mit der Oktave, die genau `midi` ergibt. */
function named(letter: Letter, alt: number, midi: number): NoteName {
  const oct = Math.floor((midi - LETTER_PC[letter] - alt) / 12) - 1;
  return `${letter}${ACCIDENTAL[alt] ?? ''}${String(oct)}`;
}

/**
 * Schreibweise einer Taste in der Tonart: leitereigene Töne wie die Vorzeichnung, fremde Töne
 * erhöht (wie Leitton, Wechselnote, Ausweichung zur Dominante). Nur wenn das Eis, His oder ein
 * Doppelkreuz ergäbe, erniedrigt.
 */
export function spellInKey(midi: number, signature: number): NoteName {
  const key = signatureAlterations(signature);
  const pc = mod(midi, 12);
  const match = (shift: number, ok: (letter: Letter, alt: number) => boolean) =>
    LETTERS.find((letter) => {
      const alt = key[letter] + shift;
      return mod(LETTER_PC[letter] + alt, 12) === pc && ok(letter, alt);
    });
  const diatonic = match(0, () => true);
  if (diatonic) return named(diatonic, key[diatonic], midi);
  const raised = match(1, (l, alt) => alt <= 1 && !(alt === 1 && (l === 'E' || l === 'B')));
  if (raised) return named(raised, key[raised] + 1, midi);
  const lowered = match(-1, (l, alt) => alt >= -1 && !(alt === -1 && (l === 'F' || l === 'C')));
  if (lowered) return named(lowered, key[lowered] - 1, midi);
  const natural = LETTERS.find((l) => LETTER_PC[l] === pc);
  if (natural) return named(natural, 0, midi);
  return named(LETTERS.find((l) => LETTER_PC[l] === pc - 1) ?? 'C', 1, midi);
}

/** Alle sinnvollen Schreibweisen derselben Taste (höchstens Doppelkreuz/-b), einfachste zuerst. */
export function enharmonics(name: NoteName): NoteName[] {
  const midi = midiOf(name);
  const pc = mod(midi, 12);
  const result: { name: NoteName; alt: number }[] = [];
  for (const letter of LETTERS) {
    for (const alt of [0, 1, -1, 2, -2]) {
      if (mod(LETTER_PC[letter] + alt, 12) === pc)
        result.push({ name: named(letter, alt, midi), alt });
    }
  }
  return result.sort((a, b) => Math.abs(a.alt) - Math.abs(b.alt)).map((r) => r.name);
}

/** Nächste Schreibweise derselben Taste (zum Umdeuten, z. B. Gis ↔ As). */
export function respell(name: NoteName): NoteName {
  const options = enharmonics(name);
  const index = options.indexOf(name);
  return options[(index + 1) % options.length] ?? name;
}

/**
 * Stammton um `steps` Stufen verschieben (z. B. Pfeiltasten), Vorzeichen wie in der Tonart.
 * 7 Stufen = eine Oktave (dann bleibt das Vorzeichen erhalten).
 */
export function stepPitch(name: NoteName, steps: number, signature: number): NoteName {
  const note = parseNote(name);
  const index = note.oct * 7 + LETTERS.indexOf(note.letter) + steps;
  const letter = LETTERS[mod(index, 7)] ?? 'C';
  const oct = Math.floor(index / 7);
  const alt = steps % 7 === 0 ? note.alt : signatureAlterations(signature)[letter];
  return `${letter}${ACCIDENTAL[alt] ?? ''}${String(oct)}`;
}

/** Ton zu einem Stammton-Buchstaben, so nah wie möglich am vorigen Ton (Vorzeichen der Tonart). */
export function letterPitch(letter: Letter, near: number, signature: number): NoteName {
  const alt = signatureAlterations(signature)[letter];
  const base = LETTER_PC[letter] + alt;
  const oct = Math.round((near - base) / 12);
  return named(letter, alt, base + oct * 12);
}

/** Buchstabe einer Taste (deutsch: H = B, B = Bb wird wie B behandelt). */
export function letterForCode(code: string): Letter | null {
  const match = /^Key([A-H])$/.exec(code);
  if (!match) return null;
  const char = match[1];
  if (char === 'H') return 'B';
  return LETTERS.includes(char as Letter) ? (char as Letter) : null;
}

export function usedTicks(events: readonly MelodyEvent[]): number {
  return events.reduce((sum, e) => sum + eventTicks(e), 0);
}

/** Passt ein Notenwert noch in die Stimme? */
export function valueFits(
  events: readonly MelodyEvent[],
  total: number,
  value: NoteValue,
  dots: 0 | 1,
): boolean {
  return usedTicks(events) + eventTicks({ value, dots }) <= total;
}

/** Hängt eine Note oder Pause an; `null`, wenn sie nicht mehr passt. */
export function appendEvent(
  events: readonly MelodyEvent[],
  total: number,
  pitch: NoteName | null,
  value: NoteValue,
  dots: 0 | 1,
): MelodyEvent[] | null {
  if (!valueFits(events, total, value, dots)) return null;
  return [...events, { pitch, value, dots, tie: false }];
}

/** Letzter Ton (keine Pause) mit Index, falls vorhanden. */
export function lastPitched(
  events: readonly MelodyEvent[],
): { index: number; pitch: NoteName } | null {
  for (let i = events.length - 1; i >= 0; i--) {
    const pitch = events[i]?.pitch;
    if (pitch != null) return { index: i, pitch };
  }
  return null;
}

/** Haltebogen: den letzten Ton um einen Notenwert verlängern. */
export function extendLast(
  events: readonly MelodyEvent[],
  total: number,
  value: NoteValue,
  dots: 0 | 1,
): MelodyEvent[] | null {
  const last = events.at(-1);
  if (last?.pitch == null) return null;
  const next = appendEvent(events, total, last.pitch, value, dots);
  if (!next) return null;
  return next.map((e, i) => (i === events.length - 1 ? { ...e, tie: true } : e));
}

/**
 * Den Ton des letzten Ereignisses ersetzen (samt der Noten, die per Haltebogen dazugehören,
 * damit ein gebundener Ton ein Ton bleibt).
 */
export function replaceLastPitch(
  events: readonly MelodyEvent[],
  change: (pitch: NoteName) => NoteName,
): MelodyEvent[] {
  const last = events.at(-1);
  if (!last?.pitch) return [...events];
  const pitch = change(last.pitch);
  let start = events.length - 1;
  while (start > 0 && events[start - 1]?.tie && events[start - 1]?.pitch === last.pitch) start -= 1;
  return events.map((e, i) => (i >= start ? { ...e, pitch } : e));
}

/** Klingende Töne der Vorlage (bei „nur Tonhöhe“ ist der Rhythmus vorgegeben). */
export function pitchSlots(target: readonly MelodyEvent[]): number {
  return melodySound({ events: [...target] }).filter((n) => n.midi !== null).length;
}

/**
 * „Nur Tonhöhe“: der Rhythmus der Vorlage mit den bisher gewählten Tönen. Gebundene Noten
 * übernehmen den Ton ihres Anfangs; es endet nach dem letzten gewählten Ton (sind alle Töne
 * gewählt, mit den Pausen am Schluss).
 */
export function fillRhythm(
  target: readonly MelodyEvent[],
  pitches: readonly NoteName[],
): MelodyEvent[] {
  const result: MelodyEvent[] = [];
  const pending: MelodyEvent[] = [];
  let k = 0;
  /** Ton der vorigen Note, falls sie per Haltebogen weiterklingt (Vorlage → gewählt). */
  const state: { tied: { pitch: NoteName; filled: NoteName } | null } = { tied: null };
  for (const event of target) {
    if (event.pitch === null) {
      pending.push({ ...event });
      state.tied = null;
      continue;
    }
    let pitch: NoteName;
    if (state.tied?.pitch === event.pitch) pitch = state.tied.filled;
    else {
      const chosen = pitches[k];
      if (chosen === undefined) return result;
      pitch = chosen;
      k += 1;
    }
    result.push(...pending, { ...event, pitch });
    pending.length = 0;
    state.tied = event.tie ? { pitch: event.pitch, filled: pitch } : null;
  }
  if (k >= pitches.length) result.push(...pending);
  return result;
}

/** Position nach `ticks` als Takt (0 = Auftakt) und Zählzeit (1-basiert, auch 2,5). */
export function positionAt(
  meter: string,
  pickup: number,
  ticks: number,
): { bar: number; beat: number } {
  const def = meterDef(meter);
  const bar = barTicks(def);
  const unit = (TPQ * 4) / def.den;
  const offset = pickup > 0 ? bar - pickup : 0;
  const at = ticks + offset;
  const index = Math.floor(at / bar) + (pickup > 0 ? 0 : 1);
  return { bar: index, beat: Math.round(((at % bar) / unit) * 100) / 100 + 1 };
}
