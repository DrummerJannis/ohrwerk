import { parseChordItem } from '@/exercises/chords/items';
import { parseDegreeItem, type DegreeContext, type DegreeId } from '@/exercises/degrees/items';
import { parseCadenceTypeItem, type CadenceType } from '@/exercises/harmony/items';
import { parseIntervalItem } from '@/exercises/intervals/items';
import { parseScaleItem } from '@/exercises/scales/identify';
import { parseModeItem } from '@/exercises/scales/mode-over-drone';
import type { ItemKey } from '@/exercises/types';
import type { ChordTypeId } from '@/theory/chords';
import { intervalBySemitones, intervalDef, type IntervalId } from '@/theory/intervals';
import type { ScaleId } from '@/theory/scales';
import { extraTrait } from './sound-traits-extra';

/**
 * Hörmerkmale (D-135, D-136): ein Satz, woran man einen Klang erkennt. Sie stehen in der
 * Rückmeldung nach einem Fehler, in der Hörphase, in der Klangbibliothek und beim Nebenbei-Hören. Beschrieben wird der Eindruck
 * und, wo es hilft, der Bau – nie mit Liedbeispielen (die stehen bei den Eselsbrücken).
 */

/** Einfache Intervalle nach Halbtönen (0–12); weite Intervalle erben vom einfachen. */
const INTERVAL_TRAITS: readonly string[] = [
  'Derselbe Ton zweimal: kein Abstand, völlige Ruhe.',
  'Der kleinste Schritt: eng und reibend, zusammen die schärfste Reibung.',
  'Ein ganz normaler Tonleiterschritt; zusammen leicht reibend.',
  'Weich und etwas wehmütig – der Kern von Moll.',
  'Hell, warm und freundlich – der Kern von Dur.',
  'Offen und aufbrechend wie ein Signal; zusammen leer und etwas schwebend.',
  'Unruhig und schwebend, genau in der Mitte der Oktave; will sich auflösen.',
  'Weit, leer und stabil wie ein Hornruf; zusammen hohl und kraftvoll.',
  'Weit und sehnsüchtig, eher dunkel; zieht gern einen Halbton zur Quinte.',
  'Weit, warm und strahlend wie ein fröhlicher Ausruf.',
  'Groß und offen, aber gespannt wie eine Frage – der Klang der Dominante.',
  'Fast eine Oktave, aber scharf reibend; will einen Halbton weiter.',
  'Derselbe Ton in anderer Lage: verschmilzt fast zu einem Klang.',
];

const CHORD_TRAITS: Partial<Record<ChordTypeId, string>> = {
  dur: 'Hell, stabil und fröhlich: große Terz unten, kleine darüber.',
  moll: 'Dunkel, weich und etwas traurig: kleine Terz unten, große darüber.',
  verm: 'Eng, gespannt und unruhig: zwei kleine Terzen übereinander.',
  uebm: 'Schwebend und unwirklich wie im Traum: zwei große Terzen, kein klarer Grundton.',
  sus2: 'Offen und schwebend, weder Dur noch Moll: die Sekunde statt der Terz.',
  sus4: 'Offen gespannt, drängt weiter zur Terz: die Quarte statt der Terz.',
  maj7: 'Weich, verträumt und jazzig: Dur mit großer Septime, die leise reibt.',
  dom7: 'Spannung, die sich auflösen will: Dur mit kleiner Septime, Klang der Dominante und des Blues.',
  m7: 'Weich und entspannt-dunkel: Moll mit kleiner Septime.',
  m7b5: 'Dunkel und angespannt: vermindert mit kleiner Septime.',
  dim7: 'Sehr gespannt und dramatisch: nur kleine Terzen, ganz symmetrisch.',
  mMaj7: 'Geheimnisvoll wie in Krimimusik: Moll mit großer Septime.',
  '7sus4': 'Offen gespannt: Dominante mit Quarte statt Terz.',
  maj7s5: 'Glänzend und schwebend: übermäßig mit großer Septime.',
  '6': 'Fröhlich und rund, etwas nostalgisch: Dur mit großer Sexte.',
  m6: 'Dunkel mit hellem Schimmer: Moll mit großer Sexte.',
  add9: 'Dur mit Glanz: Die None macht den Klang offener und heller.',
  '9': 'Satte, volle Dominante: kleine Septime und None.',
  maj9: 'Sehr weich und schimmernd: großer Septakkord mit None.',
  m9: 'Weich und voll: Mollseptakkord mit None.',
  '11': 'Breit und offen, quartig geschichtet: Dominante mit None und Undezime.',
  m11: 'Weit und modern, quartig: Mollseptakkord mit None und Undezime.',
  '13': 'Voll und funkelnd wie eine Big Band: Dominante mit Tredezime.',
  '7b9': 'Dunkle, scharfe Spannung: Dominante mit kleiner None.',
  '7s9': 'Rau und bluesig, Dur und Moll zugleich: Dominante mit übermäßiger None.',
  '7s11': 'Hell und schwebend: Dominante mit übermäßiger Undezime.',
  '7b13': 'Dunkle Dominante mit sehnsüchtigem Zug: kleine Tredezime.',
  '7alt': 'Größte Spannung, alles drängt zur Auflösung: alterierte Dominante.',
};

const SCALE_TRAITS: Partial<Record<ScaleId, string>> = {
  dur: 'Hell und vertraut: Halbtonschritte zwischen 3–4 und 7–8.',
  ionisch: 'Hell und vertraut – dasselbe wie Dur.',
  moll: 'Dunkel und ernst: kleine Terz, kleine Sexte, kleine Septime.',
  aeolisch: 'Dunkel und ernst – dasselbe wie natürliches Moll.',
  mollHarmonisch:
    'Moll mit großer Septime: Der weite Schritt von der Sexte zur Septime klingt orientalisch.',
  mollMelodisch: 'Unten Moll, oben Dur: kleine Terz, aber große Sexte und Septime.',
  dorisch: 'Moll mit hellem Lichtstrahl: die große Sexte; klingt jazzig oder keltisch.',
  phrygisch: 'Dunkel und spanisch gefärbt: die kleine Sekunde direkt über dem Grundton.',
  lydisch: 'Schwebend und verträumt wie Filmmusik: die übermäßige Quarte.',
  mixolydisch: 'Dur mit Rock- und Bluesfarbe: die kleine Septime.',
  lokrisch: 'Instabil und düster: verminderte Quinte, kein fester Grund.',
  pentaDur: 'Fünf Töne ohne Halbtonschritte: offen und fröhlich, nichts reibt.',
  pentaMoll: 'Fünf Töne in Moll – das Gerüst vieler Rock- und Bluessoli.',
  blues: 'Moll-Pentatonik mit Blue Note: rau und ausdrucksstark.',
  durBlues: 'Dur-Pentatonik mit kleiner Terz als Blue Note: fröhlich-bluesig.',
  ganzton: 'Nur Ganztonschritte: schwebend und ziellos wie ein Traum.',
  htgt: 'Halbton und Ganzton im Wechsel: symmetrisch und voller Spannung.',
  gtht: 'Ganzton und Halbton im Wechsel: symmetrisch, der Klang des verminderten Akkords.',
  alteriert: 'Alle Spannungstöne einer Dominante: maximal gespannt.',
  phrygischDur: 'Phrygisch mit großer Terz: spanisch und orientalisch, sehr feurig.',
  lydischB7: 'Lydisch mit kleiner Septime: hell, schwebend und doch dominantisch.',
  dorischB2: 'Moll mit kleiner Sekunde und großer Sexte: dunkel, oben mit hellem Schimmer.',
  lydischUebm: 'Lydisch mit übermäßiger Quinte: glänzend und schwebend, wie ohne Boden.',
  mixolydischB6: 'Unten Dur, oben Moll: große Terz, aber kleine Sexte und Septime – sehnsüchtig.',
  lokrisch2:
    'Lokrisch mit großer Sekunde: düster, aber weicher – der Klang über halbverminderten Akkorden.',
  bebopDur:
    'Dur mit eingeschobener übermäßiger Quinte: acht Töne, damit Achtelketten auf den Schlag passen.',
  bebopDominant:
    'Mixolydisch mit großer und kleiner Septime: acht Töne, der Jazzklang über Dominanten.',
  chromatisch: 'Alle zwölf Töne in Halbtonschritten: ohne Grundton und Tonart.',
};

type Mode = 'major' | 'minor';

const CADENCE_TRAITS: Record<CadenceType, string | Record<Mode, string>> = {
  authentic: 'Wie ein Punkt am Satzende: Die Dominante löst sich zur Tonika, fertig.',
  half: 'Wie ein Komma oder eine Frage: Es bleibt auf der Dominante stehen, offen.',
  plagal: 'Weich wie ein „Amen“: von der Subdominante zur Tonika.',
  // In Moll führt der Trugschluss zur VI, einem Dur-Akkord (D-175).
  deceptive: {
    major: 'Überraschung: Statt der erwarteten Tonika kommt ein Mollakkord, die vi.',
    minor: 'Überraschung: Statt der erwarteten Tonika kommt ein Durakkord, die VI.',
  },
};

const DEGREE_TRAITS: Record<DegreeId, string | Record<Mode, string>> = {
  '1': 'Grundton: Zuhause, völlige Ruhe.',
  b2: 'Dunkel und sehr gespannt; sinkt einen Halbton zum Grundton.',
  '2': 'Leicht schwebend; will einen Schritt hinunter zum Grundton.',
  b3: {
    major: 'Bluesige Mollfarbe; sinkt gern zum Grundton zurück.',
    minor: 'Mollterz: dunkel, aber ruhig – sie gehört zum Grundakkord.',
  },
  '3': {
    major: 'Durterz: hell und stabil – sie gehört zum Grundakkord.',
    minor: 'Helle Durterz als Überraschung in Moll.',
  },
  '4': 'Gespannt; sinkt gern zur Terz hinunter.',
  '#4': 'Sehr gespannt; drängt einen Halbton hinauf zur Quinte.',
  '5': 'Stabil und offen wie ein zweites Zuhause.',
  b6: 'Dunkel und sehnsüchtig; sinkt einen Halbton zur Quinte.',
  '6': {
    major: 'Warm und leicht schwebend; geht gern zur Quinte hinunter.',
    minor: 'Heller Farbtupfer in Moll; steigt gern weiter nach oben.',
  },
  b7: {
    major: 'Bluesige Farbe; sinkt gern zur Sexte oder Quinte.',
    minor: 'Entspannt und weich; sinkt gern zur Sexte oder steigt zum Grundton.',
  },
  '7': 'Leitton: stark gespannt, zieht einen Halbton hinauf zum Grundton.',
};

const CONTEXT_MODE: Record<DegreeContext, Mode> = {
  major: 'major',
  mixolydian: 'major',
  minor: 'minor',
  dorian: 'minor',
};

/** Hörmerkmal eines Intervalls (weite Intervalle wie das einfache, eine Oktave weiter). */
export function intervalTrait(id: IntervalId): string | null {
  const semitones = intervalDef(id).semitones;
  if (semitones <= 12) return INTERVAL_TRAITS[semitones] ?? null;
  // Doppeloktave: derselbe Ton in anderer Lage wie die Oktave.
  if (semitones % 12 === 0) return INTERVAL_TRAITS[12] ?? null;
  const simple = INTERVAL_TRAITS[semitones % 12];
  if (!simple) return null;
  const base = intervalBySemitones(semitones % 12);
  const article = base.id === 'tt' ? 'der' : 'die';
  return `Wie ${article} ${base.long}, nur eine Oktave weiter: ${lowerFirst(simple)}`;
}

export function chordTrait(type: ChordTypeId): string | null {
  return CHORD_TRAITS[type] ?? null;
}

export function scaleTrait(id: ScaleId): string | null {
  return SCALE_TRAITS[id] ?? null;
}

export function degreeTrait(id: DegreeId, context: DegreeContext = 'major'): string {
  const trait = DEGREE_TRAITS[id];
  return typeof trait === 'string' ? trait : trait[CONTEXT_MODE[context]];
}

export function cadenceTrait(type: CadenceType, mode: Mode = 'major'): string {
  const trait = CADENCE_TRAITS[type];
  return typeof trait === 'string' ? trait : trait[mode];
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** Hörmerkmal einer Karte, wenn es eins gibt (alle hörbaren Bereiche, siehe auch `extraTrait`). */
export function soundTrait(item: ItemKey): string | null {
  const interval = parseIntervalItem(item);
  if (interval) return intervalTrait(interval.interval);
  const chord = parseChordItem(item);
  if (chord) return chordTrait(chord);
  const scale = parseScaleItem(item);
  if (scale) return scaleTrait(scale);
  const degree = parseDegreeItem(item);
  if (degree) return degreeTrait(degree.id, degree.context);
  const cadence = parseCadenceTypeItem(item);
  if (cadence) return cadenceTrait(cadence.type, cadence.mode);
  const mode = parseModeItem(item);
  if (mode) return scaleTrait(mode);
  return extraTrait(item);
}
