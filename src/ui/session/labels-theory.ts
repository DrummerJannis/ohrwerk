import { t } from '@/content/i18n';
import { parseTheoryChordItem, type TheoryChordQuestion } from '@/exercises/theory/chord';
import {
  degreeChord,
  degreeLabel,
  parseTheoryFunctionItem,
  type CadenceType,
  type ExtCode,
  type FunctionChord,
  type TheoryFunctionQuestion,
} from '@/exercises/theory/function';
import {
  intervalNumber,
  parseTheoryIntervalItem,
  type TheoryIntervalQuestion,
} from '@/exercises/theory/interval';
import { parseTheoryKeyItem, type TheoryKeyQuestion } from '@/exercises/theory/key';
import { parseTheoryScaleItem, type TheoryScaleQuestion } from '@/exercises/theory/scale';
import type { BaseQuestion, ExerciseId, ItemKey } from '@/exercises/types';
import { chordType, isChordTypeId, type ChordTypeId } from '@/theory/chords';
import { describeInterval } from '@/theory/intervals';
import { relativeKey, signatureLabel, type KeyRef, type Mode } from '@/theory/keys';
import { midiOf, pitchClassOf, type NoteName } from '@/theory/pitch';
import { isScaleId, scaleDef, type ScaleId } from '@/theory/scales';
import { FLAT_ORDER, SHARP_ORDER } from '@/theory/spelling';
import type { NoteNames } from '@/ui/hooks/useNoteNames';

/** Beschriftungen der Musiklehre-Übungen mit Notenbild (Phase 8). `null` = nicht zuständig. */
export function createTheoryLabels(names: NoteNames) {
  const sizeName = (n: number) => t(`theoryQ.sizes.n${String(n)}` as 'theoryQ.sizes.n2');
  const modeName = (mode: Mode) => t(`theoryQ.modes.${mode}`);
  const intervalName = (code: string) => describeInterval(code).long;
  const qualityName = (type: ChordTypeId) => {
    const name = chordType(type).name;
    return name.charAt(0).toUpperCase() + name.slice(1);
  };
  const noteList = (notes: readonly NoteName[]) => notes.map((n) => names.note(n)).join(' – ');
  const pcList = (value: string) =>
    value
      .split('-')
      .map((pc) => names.pitchClass(pc))
      .join('\u00a0–\u00a0');
  const inversionName = (value: string) => {
    const [family, inversion] = value.split(':');
    return t(
      `theoryQ.inversions.${family ?? 'triad'}${inversion ?? '0'}` as 'theoryQ.inversions.triad0',
    );
  };
  const cadenceName = (code: string) => t(`theoryQ.cadences.${code as CadenceType}`);
  const extName = (code: string) => t(`theoryQ.ext.${code as ExtCode}`);

  /** Vorzeichen einer Tonart mit Namen, z. B. „Fis, Cis, Gis“. */
  const accidentalsOf = (signature: number) => {
    const order = signature >= 0 ? SHARP_ORDER : FLAT_ORDER;
    const suffix = signature >= 0 ? '#' : 'b';
    return order
      .slice(0, Math.abs(signature))
      .map((letter) => names.pitchClass(`${letter}${suffix}`))
      .join(', ');
  };
  const keyWithSignature = (key: KeyRef, signature: number) =>
    signature === 0
      ? t('theoryQ.solutions.key', { key: names.key(key), signature: signatureLabel(0) })
      : t('theoryQ.solutions.keyWith', {
          key: names.key(key),
          signature: signatureLabel(signature),
          accidentals: accidentalsOf(signature),
        });
  const chordName = (c: FunctionChord) => names.chord(c.ref.root, c.ref.type);
  const semitoneCount = (count: number) =>
    count === 1 ? t('theoryQ.semitonesOne') : t('theoryQ.semitones', { count });

  /** Ganz- und Halbtonschritte einer Leiter, z. B. „G–G–H–G–G–G–H“. */
  const stepPattern = (notes: readonly NoteName[]) => {
    const steps: string[] = [];
    for (let i = 1; i < notes.length; i++) {
      const d = midiOf(notes[i] ?? 'C4') - midiOf(notes[i - 1] ?? 'C4');
      steps.push(
        d === 1
          ? t('theoryQ.steps.half')
          : d === 2
            ? t('theoryQ.steps.whole')
            : d === 3
              ? t('theoryQ.steps.augmented')
              : String(d),
      );
    }
    return steps.join('–');
  };

  const item = (key: ItemKey): string | null => {
    const iv = parseTheoryIntervalItem(key);
    if (iv) {
      if (iv.kind === 'size')
        return t('theoryQ.items.intervalSize', { size: sizeName(Number(iv.code)) });
      return t(iv.kind === 'name' ? 'theoryQ.items.intervalName' : 'theoryQ.items.intervalBuild', {
        name: intervalName(iv.code),
      });
    }
    const k = parseTheoryKeyItem(key);
    if (k) {
      switch (k.kind) {
        case 'read':
          return t('theoryQ.items.keyRead', { key: names.key(k.key) });
        case 'minor':
          return t('theoryQ.items.keyMinor', { key: names.key(k.key) });
        case 'count':
          return t('theoryQ.items.keyCount', { key: names.key(k.key) });
        default:
          return t('theoryQ.items.keyRelative', { key: names.key(k.key) });
      }
    }
    const c = parseTheoryChordItem(key);
    if (c) {
      if (c.kind === 'inv') return inversionName(`${c.family}:${String(c.inversion)}`);
      if (c.kind === 'symbol')
        return t('theoryQ.items.chordSymbol', { symbol: names.chord('C', c.type) });
      return t(c.kind === 'build' ? 'theoryQ.items.chordBuild' : 'theoryQ.items.chordQuality', {
        name: qualityName(c.type),
      });
    }
    const f = parseTheoryFunctionItem(key);
    if (f) {
      if (f.kind === 'cadence') return cadenceName(f.code);
      if (f.kind === 'ext') return extName(f.code);
      if (f.kind === 'form') return t('theoryQ.items.form', { form: t(`theoryQ.forms.${f.code}`) });
      const ref: KeyRef = { tonic: f.mode === 'major' ? 'C' : 'A', mode: f.mode };
      return t(f.kind === 'degree' ? 'theoryQ.items.degree' : 'theoryQ.items.function', {
        label: degreeLabel(ref, f.degree, f.kind),
        mode: modeName(f.mode),
      });
    }
    const s = parseTheoryScaleItem(key);
    if (s) return t('theoryQ.items.scale', { name: scaleDef(s).name });
    return null;
  };

  const choice = (exercise: ExerciseId, value: string, q?: BaseQuestion): string | null => {
    switch (exercise) {
      case 'theory.interval': {
        const iq = q as TheoryIntervalQuestion | undefined;
        if (iq?.kind === 'build') return names.pitchClass(value);
        if (/^\d$/.test(value)) return sizeName(Number(value));
        return intervalName(value);
      }
      case 'theory.key': {
        const kq = q as TheoryKeyQuestion | undefined;
        if (!kq) return value;
        if (kq.kind === 'count') return signatureLabel(Number(value));
        const mode: Mode = kq.kind === 'read' || kq.kind === 'relativeMajor' ? 'major' : 'minor';
        return names.key({ tonic: value, mode });
      }
      case 'theory.chord': {
        const cq = q as TheoryChordQuestion | undefined;
        if (value.includes(':')) return inversionName(value);
        if (cq?.kind === 'build') return pcList(value);
        if (!isChordTypeId(value)) return value;
        if (cq?.kind === 'symbol') return names.chord(pitchClassOf(cq.root), value);
        return qualityName(value);
      }
      case 'theory.function': {
        const fq = q as TheoryFunctionQuestion | undefined;
        if (!fq) return value;
        if (fq.kind === 'cadence') return cadenceName(value);
        if (fq.kind === 'ext') return extName(value);
        if (fq.kind === 'form')
          return value === 'period' || value === 'sentence' ? t(`theoryQ.forms.${value}`) : value;
        return degreeLabel(fq.key, Number(value), fq.kind);
      }
      case 'theory.scale':
        return isScaleId(value) ? scaleDef(value).name : value;
      default:
        return null;
    }
  };

  const solution = (exercise: ExerciseId, q: BaseQuestion): string | null => {
    switch (exercise) {
      case 'theory.interval': {
        const iq = q as TheoryIntervalQuestion;
        const low = names.note(iq.low);
        const high = names.note(iq.high);
        if (iq.kind === 'size')
          return t('theoryQ.solutions.intervalSize', {
            size: sizeName(Number(iq.code)),
            low,
            high,
            count: intervalNumber(iq),
          });
        if (iq.kind === 'build')
          return t('theoryQ.solutions.intervalBuild', {
            note: names.pitchClass(pitchClassOf(iq.high)),
            interval: intervalName(iq.code),
            low,
          });
        return t('theoryQ.solutions.intervalName', {
          name: intervalName(iq.code),
          low,
          high,
          semitones: semitoneCount(describeInterval(iq.code).semitones),
        });
      }
      case 'theory.key': {
        const kq = q as TheoryKeyQuestion;
        if (kq.kind === 'relative' || kq.kind === 'relativeMajor') {
          const target = relativeKey(kq.key);
          return t('theoryQ.solutions.relative', {
            answer: names.key(target),
            key: names.key(kq.key),
            direction: t(kq.kind === 'relative' ? 'theoryQ.below' : 'theoryQ.above'),
          });
        }
        return keyWithSignature(kq.key, kq.signature);
      }
      case 'theory.chord': {
        const cq = q as TheoryChordQuestion;
        const root = pitchClassOf(cq.root);
        if (cq.kind === 'inv')
          return t('theoryQ.solutions.inversion', {
            inversion: inversionName(`${cq.family ?? 'triad'}:${String(cq.inversion)}`),
            bass: names.pitchClass(pitchClassOf(cq.notes[0] ?? cq.root)),
            symbol: names.chord(root, cq.type),
            notes: noteList(cq.notes),
          });
        return t('theoryQ.solutions.chord', {
          symbol: names.chord(root, cq.type),
          notes: noteList(cq.notes),
          name: qualityName(cq.type),
        });
      }
      case 'theory.function': {
        const fq = q as TheoryFunctionQuestion;
        if (fq.kind === 'degree' || fq.kind === 'function') {
          const chord = degreeChord(fq.key, fq.degree);
          return t('theoryQ.solutions.degree', {
            label: degreeLabel(fq.key, fq.degree, fq.kind),
            chord: names.chord(chord.root, chord.type),
            degree: fq.degree,
            key: names.key(fq.key),
          });
        }
        if (fq.kind === 'cadence')
          return t('theoryQ.solutions.cadence', {
            type: cadenceName(fq.code),
            chords: fq.chords.map(chordName).join(' – '),
          });
        if (fq.kind === 'form')
          return t(
            fq.code === 'period' ? 'theoryQ.solutions.period' : 'theoryQ.solutions.sentence',
          );
        const middle = fq.chords[1];
        return t('theoryQ.solutions.ext', {
          type: extName(fq.code),
          chord: middle ? chordName(middle) : '',
          key: names.key(fq.key),
        });
      }
      case 'theory.scale': {
        const sq = q as TheoryScaleQuestion;
        return t('theoryQ.solutions.scale', {
          name: scaleDef(sq.scale).name,
          tonic: names.pitchClass(pitchClassOf(sq.notes[0] ?? 'C4')),
          pattern: stepPattern(sq.notes),
        });
      }
      default:
        return null;
    }
  };

  const prompt = (exercise: ExerciseId, q: BaseQuestion): string | null => {
    switch (exercise) {
      case 'theory.interval': {
        const iq = q as TheoryIntervalQuestion;
        if (iq.kind === 'size') return t('theoryQ.prompts.intervalSize');
        if (iq.kind === 'name') return t('theoryQ.prompts.intervalName');
        return t('theoryQ.prompts.intervalBuild', {
          interval: intervalName(iq.code),
          note: names.note(iq.low),
        });
      }
      case 'theory.key': {
        const kq = q as TheoryKeyQuestion;
        switch (kq.kind) {
          case 'read':
            return t('theoryQ.prompts.keyRead');
          case 'minor':
            return t('theoryQ.prompts.keyMinor');
          case 'count':
            return t('theoryQ.prompts.keyCount', { key: names.key(kq.key) });
          case 'relative':
            return t('theoryQ.prompts.keyRelative', { key: names.key(kq.key) });
          case 'relativeMajor':
            return t('theoryQ.prompts.keyRelativeMajor', { key: names.key(kq.key) });
        }
        return null;
      }
      case 'theory.chord': {
        const cq = q as TheoryChordQuestion;
        switch (cq.kind) {
          case 'quality':
            return t('theoryQ.prompts.chordQuality');
          case 'symbol':
            return t('theoryQ.prompts.chordSymbol');
          case 'inv':
            return t('theoryQ.prompts.chordInversion');
          case 'build':
            return t('theoryQ.prompts.chordBuild', {
              chord: names.chord(pitchClassOf(cq.root), cq.type),
            });
        }
        return null;
      }
      case 'theory.function': {
        const fq = q as TheoryFunctionQuestion;
        const key = names.key(fq.key);
        if (fq.kind === 'degree') return t('theoryQ.prompts.degree', { key });
        if (fq.kind === 'function') return t('theoryQ.prompts.function', { key });
        if (fq.kind === 'cadence') return t('theoryQ.prompts.cadence', { key });
        if (fq.kind === 'form') return t('theoryQ.prompts.form', { key });
        return t('theoryQ.prompts.ext', { key });
      }
      case 'theory.scale':
        return t('theoryQ.prompts.scale');
      default:
        return null;
    }
  };

  return { item, choice, solution, prompt };
}

export type { ScaleId };
