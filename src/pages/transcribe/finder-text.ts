import { SEP, t } from '@/content/i18n';
import { degreeOfPitch, spellDegree } from '@/exercises/degrees/context';
import { degreeNumber } from '@/exercises/degrees/items';
import {
  chordLongName,
  chordPitchClasses,
  chromaOf,
  romanNumeral,
  type KeyRef,
  type NoteNaming,
  type PitchClass,
} from '@/theory';
import {
  ALL_KEYS,
  identifyChord,
  intervalBetween,
  type ChordGuess,
  type KeyFinding,
  type KeyMatch,
} from '@/theory/identify';
import { accidentalCount, midiToNote, pitchClassOf, type NoteName } from '@/theory/pitch';
import { keySpeller, spellMidi } from '@/theory/spelling';
import type { SelectOption } from '@/ui/components/Select';
import type { NoteNames } from '@/ui/hooks/useNoteNames';

/**
 * Texte der Heraushör-Hilfen (D-176): passende Tonarten zu den gespielten Tönen und der Akkord
 * aus gesammelten Tönen. Die Logik steht in `@/theory/identify`, hier nur die Worte. Mit einer
 * festgelegten Tonart (D-177) heißen Töne und Akkorde so, wie die Tonart sie schreibt, und
 * bekommen ihre Stufe.
 */

type Names = Pick<NoteNames, 'chord' | 'intervalLong' | 'key' | 'note' | 'pitchClass'>;

/** So viele Tonarten stehen da; der Rest als „und 2 weitere“. */
export const KEYS_SHOWN = 3;

export interface KeyLine {
  /** `wait`: noch zu wenige Töne, `none`: keine Tonart passt, `match`: Vorschläge. */
  kind: 'wait' | 'none' | 'match';
  text: string;
}

function matchText(match: KeyMatch, names: Names): string {
  switch (match.kind) {
    case 'diatonic':
      return t('transcribe.keys.keyPair', {
        major: names.key(match.major),
        minor: names.key(match.minor),
      });
    case 'leadingTone':
      return t('transcribe.keys.keyLeading', {
        minor: names.key(match.minor),
        notes: match.raised.map(names.pitchClass).join(t('transcribe.keys.and')),
      });
    case 'near':
      return t('transcribe.keys.keyNear', {
        major: names.key(match.major),
        minor: names.key(match.minor),
        note: names.pitchClass(match.outside),
      });
  }
}

export function keyLine(finding: KeyFinding | null, names: Names): KeyLine {
  if (finding === null) return { kind: 'wait', text: t('transcribe.keys.keyWait') };
  const { matches } = finding;
  if (matches.length === 0) return { kind: 'none', text: t('transcribe.keys.keyNone') };
  const shown = matches.slice(0, KEYS_SHOWN).map((m) => matchText(m, names));
  const rest = matches.length - shown.length;
  if (rest > 0) shown.push(t('transcribe.keys.keyMore', { count: rest }));
  const list = shown.join(SEP);
  const near = matches[0]?.kind === 'near';
  return { kind: 'match', text: near ? `${t('transcribe.keys.keyNearIntro')} ${list}` : list };
}

// --- Festgelegte Tonart (D-177) -------------------------------------------------------------

/** Tonart als Wert der Auswahl, z. B. „C:major“; leer heißt „noch offen“. */
export function keyValue(key: KeyRef | null): string {
  return key ? `${key.tonic}:${key.mode}` : '';
}

/** Gegenstück zu `keyValue`. Unbekannte Werte gelten als „noch offen“. */
export function keyFromValue(value: string): KeyRef | null {
  return ALL_KEYS.find((key) => keyValue(key) === value) ?? null;
}

/** Gespeicherte Tonart prüfen: Es zählt nur eine der 24 Tonarten der Auswahl. */
export function savedKey(value: unknown): KeyRef | null {
  if (typeof value !== 'object' || value === null) return null;
  const { tonic, mode } = value as Partial<Record<keyof KeyRef, unknown>>;
  return ALL_KEYS.find((key) => key.tonic === tonic && key.mode === mode) ?? null;
}

/** Dieselbe Tonart in Ohrwerks Schreibweise (dis-Moll aus den Vorschlägen wird es-Moll). */
function listedKey(key: KeyRef): KeyRef {
  return (
    ALL_KEYS.find((k) => k.mode === key.mode && chromaOf(k.tonic) === chromaOf(key.tonic)) ?? key
  );
}

/**
 * Auswahl der Tonart: „noch offen“, dann die Tonarten, die zu den gespielten Tönen passen (wie
 * in der Zeile darüber), dann alle 24. Eine Tonart darf zweimal vorkommen; gewählt ist dieselbe.
 */
export function keyOptions(finding: KeyFinding | null, names: Names): SelectOption<string>[] {
  const options: SelectOption<string>[] = [{ value: '', label: t('transcribe.keys.songKeyOpen') }];
  const fits = new Set<string>();
  for (const match of finding?.matches.slice(0, KEYS_SHOWN) ?? []) {
    const keys = match.kind === 'leadingTone' ? [match.minor] : [match.major, match.minor];
    for (const key of keys.map(listedKey)) {
      const value = keyValue(key);
      if (fits.has(value)) continue;
      fits.add(value);
      options.push({ value, label: names.key(key), group: t('transcribe.keys.songKeyFits') });
    }
  }
  for (const key of ALL_KEYS) {
    options.push({
      value: keyValue(key),
      label: names.key(key),
      group: t(
        key.mode === 'major' ? 'transcribe.keys.songKeyMajor' : 'transcribe.keys.songKeyMinor',
      ),
    });
  }
  return options;
}

/** Grundton der Tonart als Note (für die Schreibweise der Stufen). */
const tonicNote = (key: KeyRef): NoteName => `${key.tonic}4`;

/** Schreibweise nach der Stufe: chromatische Töne wie ♭2, ♭3, ♯4, ♭6, ♭7 (auch Doppel-B). */
const degreeSpelling = (midi: number, key: KeyRef): NoteName =>
  spellDegree(tonicNote(key), degreeOfPitch(chromaOf(key.tonic), midi), midi);

/**
 * Ton in der Tonart geschrieben, chromatische Töne wie ihre Stufe: ♭2, ♭3, ♯4, ♭6, ♭7. Ergäbe
 * das ein Doppelvorzeichen (♭6 in Des-Dur wäre heses), gilt die einfache Schreibweise der
 * Tonart, so wie man es auch über Noten schreibt.
 */
export function spellInKey(midi: number, key: KeyRef): NoteName {
  const note = degreeSpelling(midi, key);
  return accidentalCount(note) > 1 ? keySpeller(key)(midi) : note;
}

/** Stufen der Töne in der Tonart, Zahlen wie in Dur: „1 2 ♭3 5“. */
export function degreeLine(midis: readonly number[], key: KeyRef): string {
  return midis.map((m) => degreeNumber(degreeOfPitch(chromaOf(key.tonic), m))).join(' ');
}

export interface TrailReading {
  /** Gespielte Töne, mit Tonart in ihrer Schreibweise. */
  notes: string;
  /** Stufen in der Tonart; null ohne Tonart. */
  degrees: string | null;
  /** Text für die Notizen: Töne, mit Tonart die Stufen in Klammern. */
  memo: string;
}

export function readTrail(
  midis: readonly number[],
  names: Names,
  key: KeyRef | null,
): TrailReading {
  const notes = midis.map((m) => names.note(key ? spellInKey(m, key) : midiToNote(m))).join(' ');
  const degrees = key && midis.length > 0 ? degreeLine(midis, key) : null;
  return { notes, degrees, memo: degrees ? `${notes} (${degrees})` : notes };
}

// --- Akkord aus gesammelten Tönen -----------------------------------------------------------

export interface ChordReading {
  /** Befund: Akkordsymbol, Intervall oder ein Hinweis. */
  title: string;
  /** Langer Name, dazu „ohne Quinte“ und der Bass; null, wenn kein Akkord erkannt ist. */
  detail: string | null;
  /** Stufe in der festgelegten Tonart, z. B. „V⁷ in G-Dur“; null ohne Tonart oder Akkord. */
  degree: string | null;
  /** Die gesammelten Töne von unten nach oben, im erkannten Akkord richtig geschrieben. */
  notes: string;
  /** Text für die Notizen; leer ohne Töne. */
  memo: string;
}

/** Grundton und Bass so geschrieben, wie die Tonart sie braucht (cis-Moll: Gis-Dur, nicht As). */
function inKey(guess: ChordGuess, key: KeyRef, spell: typeof spellInKey): ChordGuess {
  const root = pitchClassOf(spell(60 + chromaOf(guess.root), key));
  const pcs = chordPitchClasses(root, guess.type);
  const bass: PitchClass = pcs.find((pc) => chromaOf(pc) === chromaOf(guess.bass)) ?? guess.bass;
  return { ...guess, root, bass };
}

/** Umkehrung für die römische Ziffer: nur Terz, Quinte oder Septime im Bass. */
function inversionOf(guess: ChordGuess): number {
  const index = chordPitchClasses(guess.root, guess.type).findIndex(
    (pc) => chromaOf(pc) === chromaOf(guess.bass),
  );
  return index >= 1 && index <= 3 ? index : 0;
}

/** Was ergeben die gesammelten Töne? Akkord ab drei Tonklassen, Intervall bei zwei Tönen. */
export function readChord(
  midis: readonly number[],
  names: Names,
  naming: NoteNaming,
  key: KeyRef | null = null,
): ChordReading {
  const sorted = [...midis].sort((a, b) => a - b);
  if (sorted.length === 0) {
    return {
      title: t('transcribe.keys.chordEmpty'),
      detail: null,
      degree: null,
      notes: '',
      memo: '',
    };
  }
  const found = identifyChord(sorted);
  if (found === null) {
    const notes = sorted.map((m) => names.note(key ? spellInKey(m, key) : midiToNote(m))).join(' ');
    const interval = intervalBetween(sorted);
    const classes = new Set(sorted.map((m) => ((m % 12) + 12) % 12)).size;
    const title =
      interval !== null
        ? t('transcribe.keys.chordInterval', { name: names.intervalLong(interval) })
        : classes < 3
          ? t('transcribe.keys.chordTooFew')
          : t('transcribe.keys.chordUnknown');
    return { title, detail: null, degree: null, notes, memo: notes };
  }
  const guess = key ? inKey(found, key, spellInKey) : found;
  const pcs = chordPitchClasses(guess.root, guess.type);
  const notes = sorted.map((m) => names.note(spellMidi(m, pcs))).join(' ');
  const symbol = names.chord(guess.root, guess.type, guess.bass);
  const parts = [chordLongName(guess.root, guess.type, naming)];
  if (guess.noFifth) parts.push(t('transcribe.keys.chordNoFifth'));
  if (guess.bass !== guess.root) {
    parts.push(t('transcribe.keys.chordBass', { note: names.pitchClass(guess.bass) }));
  }
  // Die Stufe immer nach der Stufen-Schreibweise: A-Dur in Des-Dur ist ♭VI, auch wenn es „A“ heißt.
  const analysed = key ? inKey(found, key, degreeSpelling) : null;
  const numeral =
    key && analysed
      ? romanNumeral(key, {
          root: analysed.root,
          type: analysed.type,
          inversion: inversionOf(analysed),
        })
      : null;
  return {
    title: symbol,
    detail: parts.join(', '),
    degree:
      key && numeral ? t('transcribe.keys.chordDegree', { numeral, key: names.key(key) }) : null,
    notes,
    memo: numeral ? `${symbol} · ${numeral} (${notes})` : `${symbol} (${notes})`,
  };
}
