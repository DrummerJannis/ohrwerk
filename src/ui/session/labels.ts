import { useMemo } from 'react';
import { SEP, t } from '@/content/i18n';
import { parseChordItem } from '@/exercises/chords/items';
import { parseInversionItem, type InversionQuestion } from '@/exercises/chords/inversion';
import {
  parseOuterItem,
  type ChordDegree,
  type OuterVoiceQuestion,
} from '@/exercises/chords/outer-voice';
import { parseChordPlayItem, type ChordPlayQuestion } from '@/exercises/chords/play';
import type { ChordQuestion } from '@/exercises/chords/quality';
import { parseChainItem, type ChainQuestion } from '@/exercises/intervals/chain';
import { parseCompareItem, type CompareQuestion } from '@/exercises/intervals/compare';
import { firstPitch, type IntervalQuestion } from '@/exercises/intervals/identify';
import { parseIntervalItem } from '@/exercises/intervals/items';
import { parsePlayItem, type PlayQuestion } from '@/exercises/intervals/play';
import { absoluteKey, parseAbsolute, type AbsoluteQuestion } from '@/exercises/pitch/absolute';
import { parsePitchCompareItem, type PitchCompareQuestion } from '@/exercises/pitch/compare';
import { parseContourItem, type ContourQuestion } from '@/exercises/pitch/contour';
import { cOfOctave, parseFindItem, type FindNoteQuestion } from '@/exercises/pitch/find-note';
import { parseIntonationItem, type IntonationQuestion } from '@/exercises/pitch/intonation';
import { parseScaleItem, type ScaleQuestion } from '@/exercises/scales/identify';
import { parseModeItem, type ModeQuestion } from '@/exercises/scales/mode-over-drone';
import {
  parseScaleFixItem,
  type ScaleFixDegree,
  type ScaleFixQuestion,
} from '@/exercises/scales/wrong-note';
import { keyOf, spellDegree, type KeyContext } from '@/exercises/degrees/context';
import {
  degreeNumber,
  degreeSyllable,
  isDegreeId,
  parseDegreeItem,
  type DegreeContext,
  type DegreeId,
} from '@/exercises/degrees/items';
import { parseDegreeSequenceItem, type DegreeSequenceQuestion } from '@/exercises/degrees/sequence';
import type { DegreeQuestion } from '@/exercises/degrees/single';
import type { CadenceTypeQuestion } from '@/exercises/harmony/cadence-type';
import type { ChordDegreeQuestion } from '@/exercises/harmony/chord-degree';
import {
  isCadenceType,
  parseCadenceTypeItem,
  parseChordDegreeItem,
  parseLineItem,
  parseProgressionItem,
  type ChordSetId,
  type LineKind,
} from '@/exercises/harmony/items';
import { parseChromaticItem, type ChromaticQuestion } from '@/exercises/harmony/chromatic';
import type { LineQuestion } from '@/exercises/harmony/lines';
import {
  MODULATION_TARGETS,
  modulationDef,
  parseModulationItem,
  type ModulationQuestion,
  type ModulationTarget,
} from '@/exercises/harmony/modulation';
import type { ProgressionQuestion } from '@/exercises/harmony/progression';
import { parseKeysItem, type KeysQuestion } from '@/exercises/theory/keys';
import {
  isTemplateId,
  parseToken,
  progressionTemplate,
  tokenChord,
  tokenLabel,
  type ProgressionTemplateId,
} from '@/generators/progression';
import type { HarmonySystem } from '@/theory/harmony';
import type { KeyRef, Mode } from '@/theory/keys';
import type { BaseQuestion, ExerciseId, ItemKey } from '@/exercises/types';
import { chordType, inversionName, isChordTypeId, type ChordTypeId } from '@/theory/chords';
import { isIntervalId, type IntervalId } from '@/theory/intervals';
import { pitchClassOf } from '@/theory/pitch';
import { chordSpelling } from '@/theory/spelling';
import { isScaleId, scaleDef, type ScaleId } from '@/theory/scales';
import { useSettings, type DegreeNaming } from '@/state/settings-store';
import type { MinorSolfege } from '@/theory/solfege';
import { useNoteNames, type NoteNames } from '@/ui/hooks/useNoteNames';
import { createByEarLabels } from './labels-by-ear';
import { createMelodyLabels } from './labels-melody';
import { createEngLabels } from './labels-eng';
import { createPolyLabels } from './labels-poly';
import { createSingLabels } from './labels-sing';
import { createRhythmLabels } from './labels-rhythm';
import { createTheoryLabels } from './labels-theory';
import { PITCH_CLASS_NAMES, questionSpeller } from './spelling';

/** Benennt Karten, Antworten und Lösungen für die Anzeige (nach den Einstellungen). */
export interface Labeler {
  item(item: ItemKey): string;
  /** Beschriftung einer Antwortmöglichkeit; mit Frage, wenn sie von der Tonart abhängt. */
  choice(exercise: ExerciseId, value: string, q?: BaseQuestion): string;
  /** „Richtig war …“ */
  solution(exercise: ExerciseId, q: BaseQuestion): string;
  /** „Deine Antwort: …“ */
  answer(exercise: ExerciseId, q: BaseQuestion, answer: unknown): string;
  /** Die Frage als Satz über den Antworten. */
  prompt(exercise: ExerciseId, q: BaseQuestion): string;
  /** Eine Stufe nach Einstellung: Zahl, Silbe oder Tonname in der Tonart (Stufen im Lied, D-145). */
  degree(id: DegreeId, key?: Pick<KeyContext, 'context' | 'tonic'>): string;
}

/** Richtungspfeil; er hängt mit geschütztem Leerzeichen am Intervall („große Terz ↑“, D-138). */
const ARROW = { up: '↑', down: '↓', harmonic: '‖' } as const;

/** Eine feste Schreibweise je Tonklasse (wie im Kurs „Absolutes Gehör“: Cis, Es, Fis, Gis, B). */
const CANONICAL = PITCH_CLASS_NAMES;
const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const SHAPES = ['up', 'down', 'arch', 'valley', 'wave'] as const;

function directionLabel(direction: 'up' | 'down' | 'harmonic'): string {
  return t(`directions.${direction}`);
}

function stepLabel(step: string): string {
  return step === 'half' || step === 'whole' ? t(`session.steps.${step}`) : step;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function isShape(value: string): value is (typeof SHAPES)[number] {
  return (SHAPES as readonly string[]).includes(value);
}

/** Wie Tonstufen angezeigt werden (Einstellungen). */
export interface DegreeDisplay {
  degrees: DegreeNaming;
  minorSolfege: MinorSolfege;
  /** Akkorde: Stufen (römische Ziffern) oder Funktionstheorie. */
  harmony: HarmonySystem;
}

export const DEFAULT_DEGREE_DISPLAY: DegreeDisplay = {
  degrees: 'numbers',
  minorSolfege: 'do',
  harmony: 'roman',
};

/** Bezugstonart für Akkordnamen: Stufen und Funktionen hängen nur vom Tongeschlecht ab. */
const REFERENCE_KEY: Record<Mode, KeyRef> = {
  major: { tonic: 'C', mode: 'major' },
  minor: { tonic: 'A', mode: 'minor' },
};

const LINE_KINDS: readonly { kind: LineKind; key: 'bassline' | 'topline' | 'dictation' }[] = [
  { kind: 'hbass', key: 'bassline' },
  { kind: 'htop', key: 'topline' },
  { kind: 'hdict', key: 'dictation' },
];

function modeOf(q: BaseQuestion | undefined): Mode {
  const mode = (q as { mode?: unknown } | undefined)?.mode;
  return mode === 'minor' ? 'minor' : 'major';
}

export function createLabeler(
  names: NoteNames,
  display: DegreeDisplay = DEFAULT_DEGREE_DISPLAY,
): Labeler {
  const intervalName = (id: string) => (isIntervalId(id) ? names.interval(id) : id);
  const pcName = (pc: number) => names.pitchClass(CANONICAL[((pc % 12) + 12) % 12] ?? 'C');
  /** Taste mit beiden Namen, z. B. „Cis/Des“. */
  const keyLabel = (pc: number) => {
    const sharp = names.pitchClass(SHARP[pc] ?? 'C');
    const flat = names.pitchClass(FLAT[pc] ?? 'C');
    return sharp === flat ? sharp : `${sharp}/${flat}`;
  };
  /** Kurzname einer Akkordart: Dreiklänge mit Namen, sonst das Symbol (maj7, m7♭5 …). */
  const chordTypeLabel = (type: ChordTypeId) => {
    const def = chordType(type);
    return def.family === 'triad' ? capitalize(def.name) : def.suffix;
  };
  /** Name einer Tonleiter als Beschriftung, z. B. „Harmonisches Moll“, „Dorisch“. */
  const scaleLabel = (id: ScaleId) => capitalize(scaleDef(id).name);
  /** Ausführlicher Name einer Akkordart, z. B. „maj7 (großer Septakkord)“. */
  const chordTypeLong = (type: ChordTypeId) => {
    const def = chordType(type);
    return def.family === 'triad' ? capitalize(def.name) : `${def.suffix} (${def.name})`;
  };
  const chordDegree = (degree: ChordDegree) =>
    t(`session.chordDegrees.${String(degree) as `${ChordDegree}`}`);
  const scaleDegree = (degree: ScaleFixDegree) =>
    t(`session.scaleDegrees.${String(degree) as `${ScaleFixDegree}`}`);
  /** Töne in der Schreibweise der Frage (Tonart, Akkord, Tonleiter; D-173). */
  const spelledMidi = (exercise: ExerciseId, q: BaseQuestion) => {
    const spell = questionSpeller(exercise, q);
    return (midi: number) => names.note(spell(midi));
  };
  const contextName = (context: DegreeContext) => t(`session.degreeContexts.${context}`);
  /** Tonart einer Stufenfrage, z. B. „G-Dur“ oder „D dorisch“. */
  const keyContextLabel = (q: KeyContext) =>
    q.context === 'major' || q.context === 'minor'
      ? names.key(keyOf(q))
      : `${names.pitchClass(pitchClassOf(q.tonic))} ${contextName(q.context).toLowerCase()}`;
  /** Stufe nach Einstellung: Zahl, Silbe oder Tonname in der Tonart der Frage. */
  const degreeName = (id: DegreeId, q?: Pick<KeyContext, 'context' | 'tonic'>) => {
    if (display.degrees === 'solfege')
      return degreeSyllable(id, q?.context ?? 'major', display.minorSolfege);
    if (display.degrees === 'notes' && q)
      return names.pitchClass(pitchClassOf(spellDegree(q.tonic, id, 60)));
    return degreeNumber(id);
  };
  /** Stufe mit Zahl in Klammern, wenn sonst Silben oder Tonnamen gezeigt werden. */
  const degreeFull = (id: DegreeId, q: KeyContext) =>
    display.degrees === 'numbers' ? degreeNumber(id) : `${degreeName(id, q)} (${degreeNumber(id)})`;
  const spelledList = (notes: readonly string[]) => notes.map((n) => names.note(n)).join(' ');
  /** Akkord als Stufe oder Funktion, z. B. „vi“ / „Tp“, „V⁶₅“ / „D⁶₅“. */
  const chordName = (mode: Mode, token: string) => {
    if (!parseToken(mode, token)) return token;
    return tokenLabel(REFERENCE_KEY[mode], token, display.harmony);
  };
  /** Mit Stufe in Klammern, wenn Funktionen gezeigt werden. */
  const chordFull = (mode: Mode, token: string) => {
    const name = chordName(mode, token);
    if (display.harmony === 'roman' || !parseToken(mode, token)) return name;
    const roman = tokenLabel(REFERENCE_KEY[mode], token, 'roman');
    return roman === name ? name : `${name} (${roman})`;
  };
  const isModulationTarget = (value: string): value is ModulationTarget =>
    (MODULATION_TARGETS as readonly string[]).includes(value);
  /** Zieltonart einer Modulation, z. B. „Dominante (V)“ oder „Paralleltonart (Tp)“. */
  const modulationName = (mode: Mode, target: ModulationTarget) => {
    const def = modulationDef(mode, target);
    const symbol = display.harmony === 'functions' ? def.functions : def.roman;
    return `${t(`session.modulationTargets.${target}`)} (${symbol})`;
  };
  const chordList = (mode: Mode, tokens: readonly string[]) =>
    tokens.map((tk) => chordName(mode, tk)).join(' – ');
  const templateName = (id: ProgressionTemplateId) => t(`session.templates.${id}`);
  /** Kurze Folgen als Stufen, lange (Kanon, Blues) mit Namen. */
  const templateLabel = (id: ProgressionTemplateId) => {
    const template = progressionTemplate(id);
    return template.tokens.length <= 4
      ? chordList(template.mode, template.tokens)
      : templateName(id);
  };
  const setName = (set: ChordSetId) => t(`session.chordSets.${set}`);

  const rhythm = createRhythmLabels(names);
  const theory = createTheoryLabels(names);
  const melodyLabels = createMelodyLabels(names);
  const singLabels = createSingLabels(names, (id, tonic, mode) =>
    degreeName(id, { context: mode, tonic }),
  );
  const byEar = createByEarLabels(names, { chordList, templateLabel });
  const poly = createPolyLabels(names);
  const eng = createEngLabels();

  const item = (key: ItemKey): string => {
    const rhythmItem =
      rhythm.item(key) ??
      theory.item(key) ??
      melodyLabels.item(key) ??
      singLabels.item(key) ??
      byEar.item(key) ??
      poly.item(key) ??
      eng.item(key);
    if (rhythmItem !== null) return rhythmItem;
    const hdeg = parseChordDegreeItem(key);
    if (hdeg)
      return t('session.items.chordDegree', {
        chord: chordFull(hdeg.mode, hdeg.token),
        mode: contextName(hdeg.mode),
      });
    const cad = parseCadenceTypeItem(key);
    if (cad)
      return t('session.items.cadenceType', {
        type: t(`session.cadenceTypes.${cad.type}`),
        mode: contextName(cad.mode),
      });
    const chrom = parseChromaticItem(key);
    if (chrom)
      return t('session.items.chromatic', {
        chord: chordFull(chrom.mode, chrom.token),
        mode: contextName(chrom.mode),
      });
    const mod = parseModulationItem(key);
    if (mod)
      return t('session.items.modulation', {
        target: modulationName(mod.mode, mod.target),
        mode: contextName(mod.mode),
      });
    const prog = parseProgressionItem(key);
    if (prog) {
      const label = templateLabel(prog);
      const name = templateName(prog);
      return label === name ? name : `${name}: ${label}`;
    }
    for (const line of LINE_KINDS) {
      const parsed = parseLineItem(key, line.kind);
      if (parsed)
        return t(`session.items.${line.key}`, { count: parsed.length, set: setName(parsed.set) });
    }
    const interval = parseIntervalItem(key);
    if (interval)
      return `${names.intervalLong(interval.interval)} ${directionLabel(interval.direction)}`;
    const play = parsePlayItem(key);
    if (play) return `${names.intervalLong(play.interval)} ${directionLabel(play.direction)}`;
    const level = parseCompareItem(key);
    if (level) return `${t('practice.levels')}: ${t(`practice.levelNames.${level}`)}`;
    const chain = parseChainItem(key);
    if (chain !== null) return t('practice.chainValue', { value: chain });
    const pitch = parsePitchCompareItem(key);
    if (pitch) {
      if (pitch.family === 'same') return t('session.items.same', { cents: pitch.cents });
      return t(
        pitch.level === 'wide'
          ? 'session.items.hlWide'
          : pitch.level === 'third'
            ? 'session.items.hlThird'
            : 'session.items.hlStep',
      );
    }
    const contour = parseContourItem(key);
    if (contour) {
      const shape = t(`session.shapes.${contour.shape}`);
      return t(
        contour.length === 'short' ? 'session.items.contourShort' : 'session.items.contourLong',
        { shape },
      );
    }
    const find = parseFindItem(key);
    if (find) {
      return find.kind === 'note'
        ? names.midi(find.midi)
        : find.kind === 'free'
          ? t('session.items.findFree')
          : t('session.items.findOctave', { note: names.midi(cOfOctave(find.octave)) });
    }
    const inton = parseIntonationItem(key);
    if (inton) {
      return t(
        inton.mode === 'ref' ? 'session.items.intonationRef' : 'session.items.intonationDrone',
        { cents: inton.cents },
      );
    }
    const abs = parseAbsolute(key);
    if (abs !== null) {
      return abs.mode === 'tone'
        ? pcName(abs.pc)
        : t(`session.items.absoluteModes.${abs.mode}`, { note: pcName(abs.pc) });
    }
    const keys = parseKeysItem(key);
    if (keys) {
      switch (keys.kind) {
        case 'find':
          return t('session.items.keysFind', { note: keyLabel(keys.value as number) });
        case 'name':
          return t('session.items.keysName', { note: keyLabel(keys.value as number) });
        case 'step':
          return t('session.items.keysStep', { step: stepLabel(String(keys.value)) });
        case 'above':
          return t('session.items.keysAbove', { step: stepLabel(String(keys.value)) });
        case 'degree':
          return t('session.items.keysDegree', { degree: keys.value });
        case 'plan':
          return t('session.items.keysPlan', {
            from: keys.value,
            to: (keys.value as number) + 1,
          });
      }
    }
    const chord = parseChordItem(key);
    if (chord !== null) return chordTypeLong(chord);
    const chordPlay = parseChordPlayItem(key);
    if (chordPlay !== null) {
      return t('session.items.chordPlay', { chord: chordTypeLabel(chordPlay) });
    }
    const inversion = parseInversionItem(key);
    if (inversion) {
      const name = inversionName(inversion.inversion, inversion.size);
      return inversion.size === 4 && inversion.inversion === 0
        ? t('session.items.inversionSeventh', { name })
        : name;
    }
    const outer = parseOuterItem(key);
    if (outer) {
      return t(outer.position === 'bass' ? 'session.items.outerBass' : 'session.items.outerTop', {
        degree: chordDegree(outer.degree),
      });
    }
    const scale = parseScaleItem(key) ?? parseModeItem(key);
    if (scale !== null) return scaleLabel(scale);
    const fix = parseScaleFixItem(key);
    if (fix) {
      return t(fix.kind === 'wrong' ? 'session.items.scaleWrong' : 'session.items.scaleMissing', {
        degree: scaleDegree(fix.degree),
      });
    }
    const degree = parseDegreeItem(key);
    if (degree) {
      const syllable = degreeSyllable(degree.id, degree.context, display.minorSolfege);
      return t('session.items.degree', {
        degree: `${degreeNumber(degree.id)}${SEP}${syllable}`,
        context: contextName(degree.context),
      });
    }
    const degreeSeq = parseDegreeSequenceItem(key);
    if (degreeSeq) {
      return t('session.items.degreeSequence', {
        count: degreeSeq.length,
        context: contextName(degreeSeq.context),
      });
    }
    return key;
  };

  const choice = (exercise: ExerciseId, value: string, q?: BaseQuestion): string => {
    const rhythmChoice =
      rhythm.choice(exercise, value, q) ??
      theory.choice(exercise, value, q) ??
      poly.choice(exercise, value) ??
      eng.choice(exercise, value);
    if (rhythmChoice !== null) return rhythmChoice;
    switch (exercise) {
      case 'harmony.chordDegree':
      case 'harmony.dictation':
      case 'harmony.chromatic':
        return chordName(modeOf(q), value);
      case 'harmony.modulation':
        return isModulationTarget(value) ? modulationName(modeOf(q), value) : value;
      case 'harmony.cadenceType':
        return isCadenceType(value) ? t(`session.cadenceTypes.${value}`) : value;
      case 'harmony.progression':
        return isTemplateId(value) ? templateLabel(value) : value;
      case 'harmony.bassline':
      case 'harmony.topline':
        return isDegreeId(value) ? degreeName(value, q as KeyContext | undefined) : value;
      case 'degree.single':
      case 'degree.sequence':
        return isDegreeId(value) ? degreeName(value, q as KeyContext | undefined) : value;
      case 'interval.compare':
        return value === 'first' ? t('session.compare.first') : t('session.compare.second');
      case 'pitch.compare':
        return value === 'lower' || value === 'same' || value === 'higher'
          ? t(`session.relations.${value}`)
          : value;
      case 'pitch.contour':
        return isShape(value) ? t(`session.shapes.${value}`) : value;
      case 'pitch.intonation':
        return value === 'flat' || value === 'in' || value === 'sharp'
          ? t(`session.tunings.${value}`)
          : value;
      case 'pitch.absolute':
        return pcName(Number(value));
      case 'theory.keys':
        return value === 'half' || value === 'whole' ? stepLabel(value) : keyLabel(Number(value));
      case 'chord.quality':
        return isChordTypeId(value) ? chordTypeLabel(value) : value;
      case 'chord.inversion': {
        const inv = parseInversionItem(value);
        return inv ? inversionName(inv.inversion, inv.size) : value;
      }
      case 'chord.outerVoice': {
        const outer = parseOuterItem(value);
        return outer ? chordDegree(outer.degree) : value;
      }
      case 'scale.identify':
      case 'scale.modeOverDrone':
        return isScaleId(value) ? scaleLabel(value) : value;
      case 'scale.wrongNote': {
        const fix = parseScaleFixItem(value);
        return fix ? scaleDegree(fix.degree) : value;
      }
      default:
        return intervalName(value);
    }
  };

  const solution = (exercise: ExerciseId, q: BaseQuestion): string => {
    const rhythmSolution =
      rhythm.solution(exercise, q) ??
      theory.solution(exercise, q) ??
      melodyLabels.solution(exercise, q) ??
      singLabels.solution(exercise, q) ??
      byEar.solution(exercise, q) ??
      poly.solution(exercise, q) ??
      eng.solution(exercise, q);
    if (rhythmSolution !== null) return rhythmSolution;
    switch (exercise) {
      case 'interval.identify': {
        const iq = q as IntervalQuestion;
        const first = firstPitch(iq) === iq.low ? iq.lowName : iq.highName;
        const second = first === iq.lowName ? iq.highName : iq.lowName;
        const notes =
          iq.direction === 'harmonic'
            ? `${names.note(iq.lowName)} + ${names.note(iq.highName)}`
            : `${names.note(first)} → ${names.note(second)}`;
        return `${names.intervalLong(iq.interval)} ${directionLabel(iq.direction)} (${notes})`;
      }
      case 'interval.compare': {
        const cq = q as CompareQuestion;
        const bigger =
          cq.first.high - cq.first.low > cq.second.high - cq.second.low ? 'first' : 'second';
        return t('session.compareSolution', {
          bigger: choice(exercise, bigger),
          first: names.intervalLong(cq.first.interval),
          second: names.intervalLong(cq.second.interval),
        });
      }
      case 'interval.play': {
        const pq = q as PlayQuestion;
        return t('session.playSolution', {
          note: names.note(pq.targetName),
          interval: names.intervalLong(pq.interval),
          direction: directionLabel(pq.direction),
          start: names.note(pq.startName),
        });
      }
      case 'interval.chain': {
        const ch = q as ChainQuestion;
        return ch.steps
          .map((s) => `${intervalName(s.interval)}\u00a0${ARROW[s.direction]}`)
          .join(SEP);
      }
      case 'pitch.compare': {
        const pq = q as PitchCompareQuestion;
        const relation = choice(exercise, pq.relation);
        if (pq.relation === 'same')
          return t('session.sameSolution', { note: names.midi(pq.first) });
        if (Number.isInteger(pq.second)) {
          return t('session.pitchSolution', {
            relation,
            first: names.midi(pq.first),
            second: names.midi(pq.second),
          });
        }
        return t('session.centsSolution', {
          relation,
          cents: Math.round(Math.abs(pq.second - pq.first) * 100),
        });
      }
      case 'pitch.contour': {
        const cq = q as ContourQuestion;
        return t('session.contourSolution', {
          shape: choice(exercise, cq.shape),
          notes: cq.pitches.map((p) => names.midi(p)).join(' – '),
        });
      }
      case 'pitch.findNote':
        return names.midi((q as FindNoteQuestion).target);
      case 'pitch.intonation': {
        const iq = q as IntonationQuestion;
        return iq.tuning === 'in'
          ? t('session.tunings.in')
          : t('session.intonationSolution', {
              tuning: choice(exercise, iq.tuning),
              cents: Math.abs(iq.deviation),
            });
      }
      case 'pitch.absolute': {
        const aq = q as AbsoluteQuestion;
        if ((aq.mode === 'chord' || aq.mode === 'key') && aq.quality) {
          // Die Tonart so, wie sie erklingt und man sie schreibt: As-Dur statt Gis-Dur (D-173).
          const key = names.key(absoluteKey(aq.pc, aq.quality));
          return aq.mode === 'chord'
            ? `${pcName(aq.pc)} (${key}-Akkord)`
            : `${pcName(aq.pc)} (${key})`;
        }
        if (aq.mode === 'detuned' && aq.cents !== undefined) {
          return t('session.items.absoluteDetuned', {
            note: pcName(aq.pc),
            cents: Math.abs(aq.cents),
            dir: t(aq.cents > 0 ? 'session.items.absoluteSharp' : 'session.items.absoluteFlat'),
          });
        }
        return `${pcName(aq.pc)} (${spelledMidi(exercise, q)(aq.pitch)})`;
      }
      case 'theory.keys': {
        const kq = q as KeysQuestion;
        if (kq.target !== null) {
          return kq.kind === 'find' && kq.spelling
            ? names.pitchClass(kq.spelling)
            : spelledMidi(exercise, q)(kq.target);
        }
        return choice(exercise, kq.answer ?? '');
      }
      case 'chord.quality': {
        const cq = q as ChordQuestion;
        const chord = names.chord(pitchClassOf(cq.root), cq.type);
        const notes = spelledList(cq.notes);
        return cq.kind === 'close'
          ? t('session.chordSolution', { chord, name: chordType(cq.type).name, notes })
          : t('session.chordVoicing', {
              chord,
              name: chordType(cq.type).name,
              voicing: t(`session.voicings.${cq.kind}`),
              notes,
            });
      }
      case 'chord.inversion': {
        const iq = q as InversionQuestion;
        return t('session.inversionSolution', {
          inversion: inversionName(iq.inversion, iq.size),
          chord: names.chord(pitchClassOf(iq.root), iq.type),
          notes: spelledList(iq.notes),
        });
      }
      case 'chord.outerVoice': {
        const oq = q as OuterVoiceQuestion;
        return t('session.outerSolution', {
          bass: chordDegree(oq.bass),
          top: chordDegree(oq.top),
          notes: spelledList(oq.notes),
        });
      }
      case 'chord.play': {
        const pq = q as ChordPlayQuestion;
        // Grundton so geschrieben, dass der Akkord mit wenigen Vorzeichen auskommt (D-173).
        const root = chordSpelling(pq.root, pq.type)[0] ?? pitchClassOf(pq.rootName);
        return t('session.chordPlaySolution', {
          chord: names.chord(root, pq.type),
          notes: pq.pitches.map(spelledMidi(exercise, q)).join(' '),
        });
      }
      case 'scale.identify': {
        const sq = q as ScaleQuestion;
        return t('session.scaleSolution', {
          scale: scaleLabel(sq.scale),
          tonic: names.note(sq.tonic),
          direction: t(`session.directionsScale.${sq.direction}`),
        });
      }
      case 'scale.modeOverDrone': {
        const mq = q as ModeQuestion;
        return t('session.modeSolution', {
          scale: scaleLabel(mq.mode),
          tonic: names.pitchClass(pitchClassOf(mq.tonic)),
        });
      }
      case 'scale.wrongNote': {
        const fq = q as ScaleFixQuestion;
        const index = fq.degree - 1;
        const name = spelledMidi(exercise, q);
        const params = {
          degree: scaleDegree(fq.degree),
          correct: name(fq.correct[index] ?? 60),
          played: name(fq.pitches[index] ?? 60),
          scale: scaleLabel(fq.scale),
          tonic: names.pitchClass(pitchClassOf(fq.tonic)),
        };
        return fq.kind === 'wrong'
          ? t('session.scaleWrongSolution', params)
          : t('session.scaleMissingSolution', params);
      }
      case 'degree.single': {
        const dq = q as DegreeQuestion;
        return t('session.degreeSolution', {
          degree: degreeFull(dq.degree, dq),
          key: keyContextLabel(dq),
          note: names.note(dq.note),
        });
      }
      case 'degree.sequence': {
        const sq = q as DegreeSequenceQuestion;
        return t('session.degreeSequenceSolution', {
          degrees: sq.degrees.map((d) => degreeName(d, sq)).join(' – '),
          key: keyContextLabel(sq),
          notes: spelledList(sq.notes),
        });
      }
      case 'harmony.chordDegree': {
        const hq = q as ChordDegreeQuestion;
        const chord = tokenChord(keyOf(hq), hq.token);
        return t('session.chordDegreeSolution', {
          chord: chordFull(hq.mode, hq.token),
          key: keyContextLabel(hq),
          name: names.chord(chord.root, chord.type),
        });
      }
      case 'harmony.cadenceType': {
        const cq = q as CadenceTypeQuestion;
        return t('session.cadenceTypeSolution', {
          type: t(`session.cadenceTypes.${cq.type}`),
          chords: chordList(cq.mode, cq.tokens),
          key: keyContextLabel(cq),
        });
      }
      case 'harmony.progression': {
        const pq = q as ProgressionQuestion;
        return t('session.progressionSolution', {
          name: templateName(pq.template),
          chords: chordList(pq.mode, progressionTemplate(pq.template).tokens),
          key: keyContextLabel(pq),
        });
      }
      case 'harmony.bassline':
      case 'harmony.topline': {
        const lq = q as LineQuestion;
        return t('session.lineSolution', {
          degrees: lq.degrees.map((d) => degreeName(d, lq)).join(' – '),
          notes: spelledList(lq.notes),
          chords: chordList(lq.mode, lq.tokens),
          key: keyContextLabel(lq),
        });
      }
      case 'harmony.dictation': {
        const dq = q as LineQuestion;
        return t('session.dictationSolution', {
          chords: chordList(dq.mode, dq.tokens),
          key: keyContextLabel(dq),
        });
      }
      case 'harmony.chromatic': {
        const cq = q as ChromaticQuestion;
        return t('session.chromaticSolution', {
          chord: chordFull(cq.mode, cq.token),
          position: cq.target + 1,
          chords: chordList(cq.mode, cq.tokens),
          key: keyContextLabel(cq),
        });
      }
      case 'harmony.modulation': {
        const mq = q as ModulationQuestion;
        const before = mq.tokens.slice(0, mq.pivot);
        const after = mq.tokens.slice(mq.pivot);
        return t('session.modulationSolution', {
          target: modulationName(mq.mode, mq.target),
          from: keyContextLabel(mq),
          to: names.key(mq.to),
          before: chordList(mq.mode, before),
          after: chordList(mq.to.mode, after),
        });
      }
      default:
        return q.item;
    }
  };

  const answer = (exercise: ExerciseId, q: BaseQuestion, a: unknown): string => {
    const rhythmAnswer =
      rhythm.answer(exercise, q, a) ??
      melodyLabels.answer(exercise, q, a) ??
      singLabels.answer(exercise, q, a) ??
      byEar.answer(exercise, q, a);
    if (rhythmAnswer !== null) return rhythmAnswer;
    if (typeof a === 'number') return spelledMidi(exercise, q)(a);
    if (exercise === 'chord.play' && Array.isArray(a)) {
      const root = (q as ChordPlayQuestion).root;
      const keys = [...new Set([root, ...(a as number[])])].sort((x, y) => x - y);
      return keys.map(spelledMidi(exercise, q)).join(' ');
    }
    if (exercise === 'interval.chain') {
      const ch = q as ChainQuestion;
      return Array.isArray(a)
        ? (a as string[])
            .map((id, i) => `${intervalName(id)}\u00a0${ARROW[ch.steps[i]?.direction ?? 'up']}`)
            .join(SEP)
        : '';
    }
    if (Array.isArray(a)) return (a as string[]).map((id) => choice(exercise, id, q)).join(' – ');
    return typeof a === 'string' ? choice(exercise, a, q) : '';
  };

  const prompt = (exercise: ExerciseId, q: BaseQuestion): string => {
    const rhythmPrompt =
      rhythm.prompt(exercise, q) ??
      theory.prompt(exercise, q) ??
      melodyLabels.prompt(exercise, q) ??
      singLabels.prompt(exercise, q) ??
      byEar.prompt(exercise, q) ??
      poly.prompt(exercise, q) ??
      eng.prompt(exercise, q);
    if (rhythmPrompt !== null) return rhythmPrompt;
    switch (exercise) {
      case 'interval.identify':
        return t('session.prompts.identify');
      case 'interval.compare':
        return t('session.prompts.compare');
      case 'interval.play':
        return t('session.prompts.play');
      case 'interval.chain':
        return t('session.prompts.chain');
      case 'pitch.compare':
        return parsePitchCompareItem(q.item)?.family === 'same'
          ? t('session.prompts.pitchSame')
          : t('session.prompts.pitchHl');
      case 'pitch.contour':
        return t('session.prompts.contour');
      case 'pitch.findNote':
        return parseFindItem(q.item)?.kind === 'free'
          ? t('session.prompts.findFree')
          : t('session.prompts.findNote');
      case 'pitch.intonation':
        return (q as IntonationQuestion).mode === 'drone'
          ? t('session.prompts.intonationDrone')
          : t('session.prompts.intonationRef');
      case 'pitch.absolute': {
        // Ältere gespeicherte Fragen kennen noch keine Art.
        const mode = (q as Partial<AbsoluteQuestion>).mode ?? 'tone';
        return mode === 'tone'
          ? t('session.prompts.absolute')
          : t(`session.prompts.absoluteModes.${mode}`);
      }
      case 'theory.keys': {
        const kq = q as KeysQuestion;
        const key = kq.tonic ? names.key({ tonic: kq.tonic, mode: 'major' }) : '';
        switch (kq.kind) {
          case 'find':
            return t('session.prompts.keysFind', { note: names.pitchClass(kq.spelling ?? 'C') });
          case 'name':
            return t('session.prompts.keysName');
          case 'step':
            return t('session.prompts.keysStep');
          case 'above':
            return t('session.prompts.keysAbove', {
              step: stepLabel(kq.step ?? 'half'),
              note: names.midi(kq.root ?? 60),
            });
          case 'degree':
            return t('session.prompts.keysDegree', { degree: kq.degree ?? 1, key });
          case 'plan':
            return t('session.prompts.keysPlan', {
              key,
              from: kq.degree ?? 1,
              to: (kq.degree ?? 1) + 1,
            });
        }
        return '';
      }
      case 'chord.quality':
        return t('session.prompts.chordQuality');
      case 'chord.inversion':
        return t('session.prompts.chordInversion');
      case 'chord.outerVoice':
        return (q as OuterVoiceQuestion).position === 'bass'
          ? t('session.prompts.outerBass')
          : t('session.prompts.outerTop');
      case 'chord.play':
        return t('session.prompts.chordPlay');
      case 'scale.identify':
        return t('session.prompts.scaleIdentify');
      case 'scale.modeOverDrone':
        return t('session.prompts.scaleMode');
      case 'scale.wrongNote': {
        // Ohne Namen wäre die Frage mehrdeutig: Moll mit großer Sexte ist auch Dorisch.
        const fq = q as ScaleFixQuestion;
        const scale = scaleDef(fq.scale).name;
        return fq.kind === 'wrong'
          ? t('session.prompts.scaleWrong', { scale })
          : t('session.prompts.scaleMissing', { scale });
      }
      case 'degree.single':
        return (q as DegreeQuestion).frame === 'drone'
          ? t('session.prompts.degreeDrone')
          : t('session.prompts.degreeCadence');
      case 'degree.sequence':
        return t('session.prompts.degreeSequence');
      case 'harmony.chordDegree':
        return t('session.prompts.chordDegree');
      case 'harmony.cadenceType':
        return t('session.prompts.cadenceType');
      case 'harmony.progression':
        return t('session.prompts.progression');
      case 'harmony.bassline':
        return t('session.prompts.bassline');
      case 'harmony.topline':
        return t('session.prompts.topline');
      case 'harmony.dictation':
        return t('session.prompts.dictation');
      case 'harmony.chromatic': {
        const cq = q as ChromaticQuestion;
        return t('session.prompts.chromatic', {
          position: cq.target + 1,
          count: cq.tokens.length,
        });
      }
      case 'harmony.modulation':
        return t('session.prompts.modulation');
      default:
        return '';
    }
  };

  return { item, choice, solution, answer, prompt, degree: degreeName };
}

export function useLabeler(): Labeler {
  const names = useNoteNames();
  const degrees = useSettings((s) => s.degreeNames);
  const minorSolfege = useSettings((s) => s.minorSolfege);
  const harmony = useSettings((s) => s.harmonyNames);
  return useMemo(
    () => createLabeler(names, { degrees, minorSolfege, harmony }),
    [names, degrees, minorSolfege, harmony],
  );
}

/** Intervall und Richtung einer Karte (für Eselsbrücken), sonst null. */
export function intervalOfItem(
  key: ItemKey,
): { interval: IntervalId; direction: 'up' | 'down' } | null {
  const interval = parseIntervalItem(key) ?? parsePlayItem(key);
  if (!interval || interval.direction === 'harmonic') return null;
  return { interval: interval.interval, direction: interval.direction };
}
