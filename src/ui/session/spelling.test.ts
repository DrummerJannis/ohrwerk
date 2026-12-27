import { describe, expect, it } from 'vitest';
import { byEarBass } from '@/exercises/by-ear/bass';
import { byEarChords } from '@/exercises/by-ear/chords';
import { songSheet, songSpeller } from '@/exercises/by-ear/song-sheet';
import { songInKey } from '@/exercises/by-ear/songbook';
import { SONGS } from '@/exercises/by-ear/songs';
import { chordPlay, chordPlayItem } from '@/exercises/chords/play';
import { intervalPlay, playItems } from '@/exercises/intervals/play';
import { absoluteItem, pitchAbsolute } from '@/exercises/pitch/absolute';
import { scaleFixItems, scaleWrongNote } from '@/exercises/scales/wrong-note';
import { chordSingTones, chordToneItem } from '@/exercises/sing/chord-tones';
import { intervalSing, singIntervalItem } from '@/exercises/sing/interval';
import { keysItem, theoryKeys } from '@/exercises/theory/keys';
import type { ExerciseConfig } from '@/exercises/types';
import { tokenChord } from '@/generators/progression';
import { createRng } from '@/generators/rng';
import {
  alterPitchClass,
  chordPitchClasses,
  chordSymbol,
  intervalLabel,
  keyName,
  midiOf,
  midiToNote,
  noteLabel,
  parseNote,
  pitchClassLabel,
  pitchClassOf,
  scalePitchClasses,
} from '@/theory';
import type { NoteNames } from '@/ui/hooks/useNoteNames';
import { createLabeler } from './labels';
import { keyboardViewOf } from './keyboard-view';
import { questionSpeller } from './spelling';

const opts = { naming: 'de' as const, octaves: 'helmholtz' as const };
const names: NoteNames = {
  note: (note) => noteLabel(note, opts),
  midi: (midi) => noteLabel(midiToNote(midi), opts),
  pitchClass: (pc) => pitchClassLabel(pc, 'de'),
  interval: (id) => intervalLabel(id, 'long'),
  intervalLong: (id) => intervalLabel(id, 'long'),
  chord: (root, type, bass) => chordSymbol(root, type, 'de', bass === undefined ? {} : { bass }),
  key: (key) => keyName(key, 'de'),
};
const labels = createLabeler(names);

const config = (items: string[], params: ExerciseConfig['params'] = {}): ExerciseConfig => ({
  items,
  voices: ['piano'],
  register: 'normal',
  params,
});

/** Wörter eines Texts ohne Oktavstriche: „E-Dur: e¹ gis¹ h¹“ → [E-Dur, e, gis, h]. */
const words = (text: string) =>
  text
    .split(/[ –().:,|]+/)
    .map((w) => w.replace(/[¹²³⁴⁵]/g, ''))
    .filter(Boolean);

describe('Schreibweise je Frage (D-173)', () => {
  it('Akkord nachspielen: e – gis – h in E-Dur, Des-Dur statt Cis-Dur, cis-Moll', () => {
    const cases = [
      { type: 'dur', chroma: 4, chord: 'E', has: ['e', 'gis', 'h'], not: 'as', stray: [11, 'D#'] },
      {
        type: 'dur',
        chroma: 1,
        chord: 'Des',
        has: ['des', 'f', 'as'],
        not: 'cis',
        stray: [5, 'Gb'],
      },
      {
        type: 'moll',
        chroma: 1,
        chord: 'Cism',
        has: ['cis', 'e', 'gis'],
        not: 'as',
        stray: [9, 'A#'],
      },
      {
        type: 'dur',
        chroma: 11,
        chord: 'H',
        has: ['h', 'dis', 'fis'],
        not: 'es',
        stray: [9, 'G#'],
      },
    ] as const;
    for (const c of cases) {
      let found = false;
      for (let seed = 1; seed <= 600 && !found; seed++) {
        const q = chordPlay.generate(config([chordPlayItem(c.type)]), createRng(seed));
        if (q.root % 12 !== c.chroma) continue;
        found = true;
        const text = labels.solution('chord.play', q);
        expect(words(text), text).toEqual(expect.arrayContaining([c.chord, ...c.has]));
        expect(words(text), text).not.toContain(c.not);
        // Die richtige Antwort liest sich genauso, und der Hinweis nennt den Grundton so.
        const answer = labels.answer('chord.play', q, chordPlay.solution(q));
        expect(words(answer)).toEqual(c.has);
        const hint = keyboardViewOf('chord.play', q, names)?.hint ?? '';
        expect(words(hint)).toContain(c.has[0]);
        // Ein fremder Ton heißt in der Richtung des Akkords: dis neben E, ges neben Des.
        const stray = questionSpeller('chord.play', q)(q.root + c.stray[0]);
        expect(pitchClassOf(stray), c.chord).toBe(c.stray[1]);
      }
      expect(found, c.chord).toBe(true);
    }
  });

  it('Falscher Ton in der Tonleiter: derselbe Buchstabe, erhöht oder erniedrigt', () => {
    const items = scaleFixItems('wrong');
    let altered = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const q = scaleWrongNote.generate(config(items), createRng(seed));
      const spell = questionSpeller('scale.wrongNote', q);
      const index = q.degree - 1;
      const scale = scalePitchClasses(pitchClassOf(q.tonic), q.scale);
      const correct = q.correct[index] ?? 0;
      const played = q.pitches[index] ?? 0;
      expect(pitchClassOf(spell(correct))).toBe(scale[index]);
      expect(midiOf(spell(played))).toBe(played);
      if (played === correct) continue;
      const want = alterPitchClass(scale[index] ?? 'C', played > correct ? 1 : -1);
      expect(pitchClassOf(spell(played)), `${q.tonic} ${q.scale} ${String(q.degree)}`).toBe(want);
      if (parseNote(spell(played)).letter === parseNote(spell(correct)).letter) altered++;
    }
    // Fast immer bleibt der Buchstabe (dis statt d); nur bei e/f und h/c nicht.
    expect(altered).toBeGreaterThan(300);
  });

  it('Absolutes Gehör: gis heißt auch mit Oktave gis, die Tonart wie üblich (As-Dur)', () => {
    let tone = false;
    for (let seed = 1; seed <= 50 && !tone; seed++) {
      const q = pitchAbsolute.generate(config([absoluteItem(8)]), createRng(seed));
      if (q.mode !== 'tone') continue;
      tone = true;
      expect(labels.solution('pitch.absolute', q)).toMatch(/^Gis \(gis/);
    }
    expect(tone).toBe(true);
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const q = pitchAbsolute.generate(config([absoluteItem(8, 'chord')]), createRng(seed));
      seen.add(labels.solution('pitch.absolute', q));
    }
    expect([...seen]).toEqual(
      expect.arrayContaining(['Gis (As-Dur-Akkord)', 'Gis (gis-Moll-Akkord)']),
    );
    expect([...seen].some((s) => s.includes('Gis-Dur'))).toBe(false);
  });

  it('Klaviatur: die siebte Stufe von A-Dur ist gis', () => {
    let found = false;
    for (let seed = 1; seed <= 600 && !found; seed++) {
      const q = theoryKeys.generate(config([keysItem('degree', 7)]), createRng(seed));
      if (q.tonic !== 'A' || q.target === null) continue;
      found = true;
      expect(words(labels.solution('theory.keys', q))).toEqual(['gis']);
      expect(words(labels.answer('theory.keys', q, q.target))).toEqual(['gis']);
    }
    expect(found).toBe(true);
  });

  it('Singen: Terz in H-Dur ist dis, Intervalle wie geschrieben', () => {
    let found = false;
    for (let seed = 1; seed <= 600 && !found; seed++) {
      const q = chordSingTones.generate(config([chordToneItem('dur', 'third')]), createRng(seed));
      if ((q.pitches[0] ?? 0) % 12 !== 11) continue;
      found = true;
      expect(words(labels.solution('chord.singTones', q))).toEqual(['dis']);
    }
    expect(found).toBe(true);
    // Eine große Terz liegt immer zwei Buchstaben höher: über h ist es dis, nicht es.
    for (let seed = 1; seed <= 300; seed++) {
      const q = intervalSing.generate(
        config([singIntervalItem('target', 'g3', 'up')]),
        createRng(seed),
      );
      const spell = questionSpeller('interval.sing', q);
      const start = parseNote(spell(q.start));
      const target = parseNote(spell(q.target));
      expect(target.midi - start.midi).toBe(4);
      // Eine Terz: zwei Buchstaben weiter.
      const steps =
        target.oct * 7 +
        'CDEFGAB'.indexOf(target.letter) -
        (start.oct * 7 + 'CDEFGAB'.indexOf(start.letter));
      expect(steps, `${start.name} ${target.name}`).toBe(2);
    }
  });

  it('Intervall nachspielen: Startton im Hinweis, Ziel wie in der Lösung', () => {
    const items = playItems(['g3', 'k6', 'tt'], 'up');
    for (let seed = 1; seed <= 200; seed++) {
      const q = intervalPlay.generate(config(items), createRng(seed));
      const hint = keyboardViewOf('interval.play', q, names)?.hint ?? '';
      expect(hint).toContain(names.note(q.startName));
      expect(labels.answer('interval.play', q, q.target)).toBe(names.note(q.targetName));
    }
  });

  it('Akkorde nach Gehör: jeder Ton heißt wie im Akkord seiner Stufe', () => {
    const items = byEarChords.allItems();
    for (let seed = 1; seed <= 300; seed++) {
      const q = byEarChords.generate(
        config([items[seed % items.length] ?? ''], { keys: 4 }),
        createRng(seed),
      );
      const spell = questionSpeller('byEar.chords', q);
      const solution = byEarChords.solution(q);
      for (const [i, chord] of solution.entries()) {
        const token = q.tokens[i] ?? 'I';
        const { root, type } = tokenChord(q.key, token);
        const pcs = chordPitchClasses(root, type);
        for (const midi of chord) {
          expect(pcs, `${q.key.tonic} ${q.key.mode} ${token}`).toContain(pitchClassOf(spell(midi)));
        }
      }
    }
  });

  it('Basslinie: Grundtöne heißen wie die Akkorde', () => {
    const items = byEarBass.allItems();
    for (let seed = 1; seed <= 200; seed++) {
      const q = byEarBass.generate(
        config([items[seed % items.length] ?? ''], { keys: 6 }),
        createRng(seed),
      );
      const spell = questionSpeller('byEar.bass', q);
      for (const [i, midi] of q.bass.entries()) {
        const chord = tokenChord(q.key, q.tokens[i] ?? 'I');
        expect(pitchClassOf(spell(midi))).toBe(chord.root);
      }
    }
  });

  it('Liederbuch: Meldungen heißen wie das Notenbild, in jeder Tonart', () => {
    for (const song of SONGS) {
      for (const tonic of ['C', 'E', 'Ab', 'F#']) {
        const sk = songInKey(song.id, { tonic, mode: song.mode });
        const spell = songSpeller(sk);
        for (const event of songSheet(sk).melody.events) {
          if (event.pitch === null) continue;
          expect(spell(midiOf(event.pitch)), `${song.id} in ${tonic}`).toBe(event.pitch);
        }
      }
    }
  });
});
