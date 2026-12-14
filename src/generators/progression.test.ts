import { describe, expect, it } from 'vitest';
import {
  chordPitchClasses,
  keysUpTo,
  midiOf,
  pitchClassOf,
  romanNumeral,
  type KeyRef,
  type Mode,
} from '@/theory';
import { chordVoices } from './cadence';
import {
  DIATONIC_TRIADS,
  PROGRESSION_TEMPLATES,
  canFollow,
  chromaticTokenBases,
  generateProgression,
  isChromaticToken,
  isTemplateId,
  parseToken,
  progressionTemplate,
  tokenBases,
  tokenBassSemitones,
  tokenChord,
  tokenFunction,
  tokenLabel,
  voiceTokens,
} from './progression';
import { createRng } from './rng';
import { hasParallels } from './voice-leading';

const KEYS = { major: keysUpTo(6, 'major'), minor: keysUpTo(6, 'minor') };

describe('Akkord-Bausteine', () => {
  it('zerlegt Bausteine mit Umkehrung', () => {
    expect(parseToken('major', 'V7.1')).toMatchObject({ base: 'V7', inversion: 1 });
    expect(parseToken('major', 'I.2')).toMatchObject({ base: 'I', inversion: 2 });
    expect(parseToken('major', 'I.3')).toBeNull();
    expect(parseToken('major', 'V7.3')).toMatchObject({ inversion: 3 });
    expect(parseToken('major', 'I.0')).toBeNull();
    expect(parseToken('major', 'i')).toBeNull();
    expect(parseToken('minor', 'VII')).not.toBeNull();
    expect(parseToken('major', 'V.1.2')).toBeNull();
  });

  it('schreibt die Grundtöne richtig', () => {
    const eb = { tonic: 'Eb', mode: 'major' as const };
    expect(tokenChord(eb, 'V')).toEqual({ root: 'Bb', type: 'dur', inversion: 0 });
    expect(tokenChord(eb, 'vii0')).toMatchObject({ root: 'D', type: 'verm' });
    const c = { tonic: 'C', mode: 'minor' as const };
    expect(tokenChord(c, 'VII').root).toBe('Bb');
    expect(tokenChord(c, 'vii0').root).toBe('B');
    expect(tokenChord(c, 'VI').root).toBe('Ab');
    expect(tokenChord(c, 'III').root).toBe('Eb');
    const gb = { tonic: 'Gb', mode: 'major' as const };
    expect(tokenChord(gb, 'IV').root).toBe('Cb');
  });

  it('passt zu den römischen Ziffern der Theorie', () => {
    const c = { tonic: 'C', mode: 'major' as const };
    const a = { tonic: 'A', mode: 'minor' as const };
    const label = (key: typeof c | typeof a, token: string) =>
      romanNumeral(key, tokenChord(key, token));
    expect(DIATONIC_TRIADS.major.map((t) => label(c, t))).toEqual([
      'I',
      'ii',
      'iii',
      'IV',
      'V',
      'vi',
      'vii°',
    ]);
    expect(DIATONIC_TRIADS.minor.map((t) => label(a, t))).toEqual([
      'i',
      'ii°',
      'III',
      'iv',
      'V',
      'VI',
      'VII',
    ]);
    expect(label(c, 'V7.1')).toBe('V⁶₅');
    expect(label(c, 'I.2')).toBe('I⁶₄');
    expect(label(c, 'viih7')).toBe('viiø⁷');
    expect(label(a, 'vii07')).toBe('vii°⁷');
    expect(label(a, 'iih7')).toBe('iiø⁷');
    for (const mode of ['major', 'minor'] as const)
      for (const base of tokenBases(mode))
        expect(label(mode === 'major' ? c : a, base)).not.toContain('?');
  });

  it('kennt Basston und Funktion', () => {
    expect(tokenBassSemitones('major', 'I')).toBe(0);
    expect(tokenBassSemitones('major', 'I.1')).toBe(4);
    expect(tokenBassSemitones('major', 'V.1')).toBe(11);
    expect(tokenBassSemitones('major', 'ii.1')).toBe(5);
    expect(tokenBassSemitones('major', 'I.2')).toBe(7);
    expect(tokenBassSemitones('minor', 'VII')).toBe(10);
    expect(tokenBassSemitones('minor', 'V7.3')).toBe(5);
    expect(tokenFunction('major', 'I.2')).toBe('D');
    expect(tokenFunction('major', 'ii')).toBe('S');
    expect(tokenFunction('minor', 'VI')).toBe('S');
  });
});

describe('Grammatik', () => {
  it('folgt den Funktionsregeln', () => {
    expect(canFollow('major', 'I', 'IV')).toBe(true);
    expect(canFollow('major', 'IV', 'V')).toBe(true);
    expect(canFollow('major', 'V', 'I')).toBe(true);
    expect(canFollow('major', 'V', 'vi')).toBe(true);
    expect(canFollow('major', 'V', 'IV')).toBe(false);
    expect(canFollow('major', 'V', 'IV', 'pop')).toBe(true);
    expect(canFollow('major', 'IV', 'I')).toBe(true);
    expect(canFollow('major', 'ii', 'vi')).toBe(false);
    expect(canFollow('major', 'I', 'I')).toBe(false);
    expect(canFollow('major', 'V', 'V7')).toBe(true);
    expect(canFollow('major', 'V7', 'V')).toBe(false);
    expect(canFollow('major', 'I.2', 'V')).toBe(true);
    expect(canFollow('major', 'I.2', 'vi')).toBe(false);
    expect(canFollow('major', 'IV', 'IV.2')).toBe(false);
    expect(canFollow('minor', 'V', 'VI')).toBe(true);
  });

  it('erzeugt gültige Folgen aus jedem Vorrat', () => {
    const pools: { mode: Mode; pool: string[]; style: 'classic' | 'pop'; end: boolean }[] = [
      { mode: 'major', pool: ['I', 'IV', 'V'], style: 'pop', end: false },
      { mode: 'major', pool: ['I', 'IV', 'V'], style: 'classic', end: true },
      { mode: 'major', pool: [...DIATONIC_TRIADS.major], style: 'classic', end: true },
      {
        mode: 'major',
        pool: ['I', 'I.1', 'I.2', 'IV', 'ii.1', 'V', 'V.1', 'V7'],
        style: 'classic',
        end: true,
      },
      { mode: 'minor', pool: [...DIATONIC_TRIADS.minor], style: 'classic', end: true },
      { mode: 'minor', pool: ['i', 'iv', 'V', 'VI', 'V7'], style: 'classic', end: true },
    ];
    for (const { mode, pool, style, end } of pools) {
      const seen = new Set<string>();
      for (let seed = 0; seed < 300; seed++) {
        const rng = createRng(seed);
        const length = 3 + (seed % 6);
        const tokens = generateProgression(rng, mode, pool, { length, style, endOnTonic: end });
        expect(tokens).toHaveLength(length);
        const first = tokens[0] ?? '';
        expect(parseToken(mode, first)?.def.interval).toBe('1P');
        if (end) expect(parseToken(mode, tokens.at(-1) ?? '')).toMatchObject({ inversion: 0 });
        if (end) expect(parseToken(mode, tokens.at(-1) ?? '')?.def.interval).toBe('1P');
        for (let i = 1; i < tokens.length; i++)
          expect(canFollow(mode, tokens[i - 1] ?? '', tokens[i] ?? '', style)).toBe(true);
        for (const t of tokens) expect(pool).toContain(t);
        seen.add(tokens.join(' '));
      }
      expect(seen.size).toBeGreaterThan(8);
    }
  });

  it('meldet unmögliche Vorräte', () => {
    expect(() => generateProgression(createRng(1), 'major', ['IV', 'V'], { length: 4 })).toThrow();
    expect(() => generateProgression(createRng(1), 'major', ['I', 'X'], { length: 4 })).toThrow();
    expect(() => generateProgression(createRng(1), 'major', ['I', 'IV'], { length: 1 })).toThrow();
  });
});

describe('Vorlagen und Satz', () => {
  it('Vorlagen sind gültig', () => {
    for (const template of PROGRESSION_TEMPLATES) {
      expect(isTemplateId(template.id)).toBe(true);
      expect(progressionTemplate(template.id)).toBe(template);
      for (const t of template.tokens) expect(parseToken(template.mode, t)).not.toBeNull();
    }
    expect(isTemplateId('nope')).toBe(false);
    expect(() => progressionTemplate('nope' as never)).toThrow();
  });

  it('setzt alle Vorlagen in allen Tonarten sauber', () => {
    for (let seed = 0; seed < 400; seed++) {
      const rng = createRng(seed);
      const template = rng.pick(PROGRESSION_TEMPLATES);
      const key = rng.pick(KEYS[template.mode]);
      const center = 62 + (seed % 9);
      const chords = voiceTokens(rng, key, template.tokens, {
        center,
        style: template.style,
        beats: () => template.beats,
      });
      expect(chords).toHaveLength(template.tokens.length);
      let prev: number[] | null = null;
      chords.forEach((chord, i) => {
        const pcs = chordPitchClasses(chord.root, chord.type);
        const voices = chordVoices(chord);
        for (const v of voices) expect(pcs).toContain(pitchClassOf(v));
        expect(pitchClassOf(chord.bass)).toBe(pcs[chord.inversion]);
        const midis = voices.map(midiOf);
        for (let j = 1; j < midis.length; j++) expect(midis[j]).toBeGreaterThan(midis[j - 1] ?? 0);
        expect((midis.at(-1) ?? 0) - (midis[1] ?? 0)).toBeLessThan(12);
        expect(midis.at(-1)).toBeGreaterThanOrEqual(center - 7);
        expect(midis.at(-1)).toBeLessThanOrEqual(center + 12);
        expect(midis[0]).toBeGreaterThanOrEqual(center - 31);
        expect(midis[0]).toBeLessThanOrEqual(center - 14);
        // Jazz: alle vier Töne, sonst drei Oberstimmen
        expect(chord.upper).toHaveLength(template.style === 'jazz' ? pcs.length : 3);
        expect(chord.beats).toBe(template.beats);
        if (template.style === 'classic' && prev) expect(hasParallels(prev, midis)).toBe(false);
        prev = midis;
        expect(tokenChord(key, template.tokens[i] ?? '').root).toBe(chord.root);
      });
    }
  });

  it('ist reproduzierbar', () => {
    const key = { tonic: 'D', mode: 'major' as const };
    const a = voiceTokens(createRng(5), key, ['I', 'vi', 'ii', 'V7', 'I']);
    const b = voiceTokens(createRng(5), key, ['I', 'vi', 'ii', 'V7', 'I']);
    expect(a).toEqual(b);
  });
});

describe('Chromatische Bausteine', () => {
  const C: KeyRef = { tonic: 'C', mode: 'major' };
  const a: KeyRef = { tonic: 'A', mode: 'minor' };

  it('stehen nicht unter den leitereigenen Bausteinen', () => {
    for (const mode of ['major', 'minor'] as const) {
      for (const token of chromaticTokenBases(mode)) {
        expect(tokenBases(mode)).not.toContain(token);
        expect(isChromaticToken(mode, token)).toBe(true);
      }
    }
    expect(isChromaticToken('minor', 'bII.1')).toBe(true);
    expect(isChromaticToken('major', 'V7')).toBe(false);
  });

  it('buchstabiert Grundtöne richtig', () => {
    const roots = (key: KeyRef, tokens: string[]) =>
      tokens.map((t) => {
        const chord = tokenChord(key, t);
        return `${chord.root}${chord.type}`;
      });
    expect(
      roots(C, ['V7/V', 'V7/ii', 'V7/iii', 'V7/IV', 'V7/vi', 'iv', 'bVI', 'bVII', 'subV7']),
    ).toEqual(['Ddom7', 'Adom7', 'Bdom7', 'Cdom7', 'Edom7', 'Fmoll', 'Abdur', 'Bbdur', 'Dbdom7']);
    expect(roots(C, ['#i07', '#ii07'])).toEqual(['C#dim7', 'D#dim7']);
    expect(roots(a, ['bII', 'It6', 'V7/V'])).toEqual(['Bbdur', 'Fdom7', 'Bdom7']);
    expect(roots({ tonic: 'Eb', mode: 'major' }, ['V7/vi', 'bVI'])).toEqual(['Gdom7', 'Cbdur']);
  });

  it('heißt als Stufe und als Funktion richtig', () => {
    const roman = (key: KeyRef, t: string) => tokenLabel(key, t, 'roman');
    const fn = (key: KeyRef, t: string) => tokenLabel(key, t, 'functions');
    expect(
      ['V/V', 'V7/V', 'V7/ii', 'V7/vi', 'iv', 'bVI', 'bVII', 'subV7'].map((t) => roman(C, t)),
    ).toEqual(['V/V', 'V⁷/V', 'V⁷/ii', 'V⁷/vi', 'iv', '♭VI', '♭VII', '♭II⁷']);
    expect(['#i07', '#ii07'].map((t) => roman(C, t))).toEqual(['♯i°⁷', '♯ii°⁷']);
    expect(['bII.1', 'bII', 'It6', 'ii0.1'].map((t) => roman(a, t))).toEqual([
      'N⁶',
      'N',
      'It⁺⁶',
      'ii°⁶',
    ]);
    expect(['V/V', 'V7/V', 'V7/ii', 'V7/iii', 'V7/IV', 'V7/vi'].map((t) => fn(C, t))).toEqual([
      'DD',
      'DD⁷',
      '(D⁷)[Sp]',
      '(D⁷)[Dp]',
      '(D⁷)[S]',
      '(D⁷)[Tp]',
    ]);
    expect(['iv', 'bVI', 'bVII', '#i07'].map((t) => fn(C, t))).toEqual([
      's',
      'sP',
      'dP',
      '(Đ⁹)[Sp]',
    ]);
    expect(['bII.1', 'It6'].map((t) => fn(a, t))).toEqual(['sN', 'ĐD⁷₅>']);
    // Leitereigene Bausteine wie bisher.
    expect(fn(C, 'V7')).toBe('D⁷');
    expect(roman(C, 'V7.1')).toBe('V⁶₅');
  });

  it('löst sich nur in ihr Ziel auf und folgt nur auf T oder S', () => {
    expect(canFollow('major', 'V7/ii', 'ii')).toBe(true);
    expect(canFollow('major', 'V7/ii', 'V')).toBe(false);
    expect(canFollow('major', 'V7/V', 'I.2')).toBe(true);
    expect(canFollow('major', 'I', 'V7/IV')).toBe(true);
    expect(canFollow('major', 'ii', 'V7/V')).toBe(true);
    expect(canFollow('major', 'V', 'V7/vi')).toBe(false);
    expect(canFollow('major', 'subV7', 'Imaj7')).toBe(true);
    expect(canFollow('major', '#ii07', 'I.1')).toBe(true);
    expect(canFollow('minor', 'VI', 'It6')).toBe(true);
    expect(canFollow('minor', 'bII.1', 'V')).toBe(true);
    expect(canFollow('minor', 'bII.1', 'i')).toBe(false);
    // Moll-Färbung der Subdominante.
    expect(canFollow('major', 'IV', 'iv')).toBe(true);
    expect(canFollow('major', 'iv', 'IV')).toBe(false);
    expect(canFollow('major', 'bVII', 'I')).toBe(true);
    expect(canFollow('major', 'bVI', 'bVII')).toBe(true);
  });

  it('erzeugt Folgen mit der verlangten Zahl chromatischer Akkorde', () => {
    const pool = ['I', 'I.1', 'I.2', 'ii', 'IV', 'iv', 'V7', 'vi', 'V7/V', 'V7/ii', 'V7/IV', 'bVI'];
    const seen = new Set<string>();
    for (let seed = 1; seed <= 300; seed++) {
      const tokens = generateProgression(createRng(seed), 'major', pool, {
        length: 8,
        minChromatic: 2,
      });
      seen.add(tokens.join(' '));
      expect(tokens.filter((t) => isChromaticToken('major', t)).length).toBeGreaterThanOrEqual(2);
      tokens.forEach((t, i) => {
        if (i > 0) expect(canFollow('major', tokens[i - 1] ?? '', t)).toBe(true);
      });
      // Die Folge lässt sich in jeder Tonart setzen.
      expect(voiceTokens(createRng(seed), C, tokens)).toHaveLength(8);
    }
    expect(seen.size).toBeGreaterThan(100);
  });
});
