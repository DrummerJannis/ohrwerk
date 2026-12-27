import { SEP, t } from '@/content/i18n';
import { chordLongName, chordPitchClasses, type NoteNaming } from '@/theory';
import { identifyChord, intervalBetween, type KeyFinding, type KeyMatch } from '@/theory/identify';
import { midiToNote } from '@/theory/pitch';
import { spellMidi } from '@/theory/spelling';
import type { NoteNames } from '@/ui/hooks/useNoteNames';

/**
 * Texte der Heraushör-Hilfen (D-176): passende Tonarten zu den gespielten Tönen und der Akkord
 * aus gesammelten Tönen. Die Logik steht in `@/theory/identify`, hier nur die Worte.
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

export interface ChordReading {
  /** Befund: Akkordsymbol, Intervall oder ein Hinweis. */
  title: string;
  /** Langer Name, dazu „ohne Quinte“ und der Bass; null, wenn kein Akkord erkannt ist. */
  detail: string | null;
  /** Die gesammelten Töne von unten nach oben, im erkannten Akkord richtig geschrieben. */
  notes: string;
  /** Text für die Notizen; leer ohne Töne. */
  memo: string;
}

/** Was ergeben die gesammelten Töne? Akkord ab drei Tonklassen, Intervall bei zwei Tönen. */
export function readChord(
  midis: readonly number[],
  names: Names,
  naming: NoteNaming,
): ChordReading {
  const sorted = [...midis].sort((a, b) => a - b);
  if (sorted.length === 0) {
    return { title: t('transcribe.keys.chordEmpty'), detail: null, notes: '', memo: '' };
  }
  const guess = identifyChord(sorted);
  if (guess === null) {
    const notes = sorted.map((m) => names.note(midiToNote(m))).join(' ');
    const interval = intervalBetween(sorted);
    const classes = new Set(sorted.map((m) => ((m % 12) + 12) % 12)).size;
    const title =
      interval !== null
        ? t('transcribe.keys.chordInterval', { name: names.intervalLong(interval) })
        : classes < 3
          ? t('transcribe.keys.chordTooFew')
          : t('transcribe.keys.chordUnknown');
    return { title, detail: null, notes, memo: notes };
  }
  const pcs = chordPitchClasses(guess.root, guess.type);
  const notes = sorted.map((m) => names.note(spellMidi(m, pcs))).join(' ');
  const symbol = names.chord(guess.root, guess.type, guess.bass);
  const parts = [chordLongName(guess.root, guess.type, naming)];
  if (guess.noFifth) parts.push(t('transcribe.keys.chordNoFifth'));
  if (guess.bass !== guess.root) {
    parts.push(t('transcribe.keys.chordBass', { note: names.pitchClass(guess.bass) }));
  }
  return { title: symbol, detail: parts.join(', '), notes, memo: `${symbol} (${notes})` };
}
