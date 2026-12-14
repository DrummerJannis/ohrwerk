import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import type { ExerciseConfig } from '../types';
import { scaleSimilarity } from './items';
import { parseScaleItem, scaleIdentify, scaleItem, scaleItems, scaleRun } from './identify';
import {
  droneMusical,
  modeItem,
  modeItems,
  parseModeItem,
  scaleModeOverDrone,
} from './mode-over-drone';
import {
  alterDegree,
  parseScaleFixItem,
  scaleFixItem,
  scaleFixItems,
  scaleWrongNote,
} from './wrong-note';

const C_MAJOR = [60, 62, 64, 65, 67, 69, 71, 72];

function config(items: string[], params: ExerciseConfig['params'] = {}): ExerciseConfig {
  return { items, voices: ['piano'], register: 'normal', params };
}

describe('Tonleiter-Karten', () => {
  it('lesen und schreiben', () => {
    expect(parseScaleItem(scaleItem('blues'))).toBe('blues');
    expect(parseScaleItem('scale:quatsch')).toBeNull();
    expect(parseModeItem(modeItem('dorisch'))).toBe('dorisch');
    expect(parseModeItem('mode:blues')).toBeNull();
    expect(parseScaleFixItem(scaleFixItem('missing', 6))).toEqual({ kind: 'missing', degree: 6 });
    expect(parseScaleFixItem('scalefix:wrong:1')).toBeNull();
  });

  it('Ähnlichkeit nach gemeinsamen Tönen', () => {
    expect(scaleSimilarity('ionisch', 'mixolydisch')).toBeCloseTo(0.75);
    expect(scaleSimilarity('dur', 'ionisch')).toBe(1);
  });
});

describe('scale.identify', () => {
  it('spielt auf, ab und hin und zurück', () => {
    expect(scaleRun('C4', 'dur', 'up')).toEqual(C_MAJOR);
    expect(scaleRun('C4', 'dur', 'down')).toEqual([...C_MAJOR].reverse());
    const both = scaleRun('C4', 'dur', 'both');
    expect(both).toHaveLength(15);
    expect(both.slice(7)).toEqual([...C_MAJOR].reverse());
  });

  it('melodisches Moll: aufwärts melodisch, abwärts natürlich, nie nur abwärts', () => {
    const run = scaleRun('A3', 'mollMelodisch', 'down');
    expect(run.slice(0, 8)).toEqual([57, 59, 60, 62, 64, 66, 68, 69]);
    expect(run.slice(8)).toEqual([67, 65, 64, 62, 60, 59, 57]);
  });

  it('Richtung zufällig: beides kommt vor', () => {
    const rng = createRng(2);
    const c = config(scaleItems(['dur', 'moll']), { direction: 'random' });
    const seen = new Set<string>();
    for (let i = 0; i < 30; i++) seen.add(scaleIdentify.generate(c, rng).direction);
    expect([...seen].sort()).toEqual(['down', 'up']);
  });

  it('Antworten in fester Reihenfolge, „Deine Antwort“ auf demselben Grundton', () => {
    const c = config(scaleItems(['blues', 'dur', 'mollHarmonisch']));
    const q = scaleIdentify.generate(c, createRng(4), { target: 'scale:dur' });
    expect(scaleIdentify.choices(c, q)).toEqual(['dur', 'mollHarmonisch', 'blues']);
    const yours = scaleIdentify.answerPlayback(q, 'mollHarmonisch');
    expect(yours?.notes[0]?.pitch).toBe(q.pitches[0]);
  });
});

describe('scale.modeOverDrone', () => {
  it('Drone eine Oktave unter dem Grundton, Tonleiter danach', () => {
    const music = droneMusical(62, [62, 64]);
    const drone = music.notes.filter((n) => n.tag === 'drone');
    expect(drone.map((n) => n.pitch)).toEqual([50, 57]);
    expect(drone.every((n) => n.voice === 'pad' && n.beats === music.length)).toBe(true);
    expect(music.notes.find((n) => n.tag === 'n0')?.beat).toBe(2);
  });

  it('nur die sieben Kirchentonarten, in fester Reihenfolge', () => {
    const c = config(modeItems(['lokrisch', 'ionisch', 'dorisch']));
    const q = scaleModeOverDrone.generate(c, createRng(1));
    expect(scaleModeOverDrone.choices(c, q)).toEqual(['ionisch', 'dorisch', 'lokrisch']);
    expect(scaleModeOverDrone.allItems()).toHaveLength(7);
  });
});

describe('scale.wrongNote', () => {
  it('verschiebt nur zu einem leiterfremden Ton', () => {
    expect(alterDegree(C_MAJOR, 'dur', 3, null)[2]).toBe(63);
    expect(alterDegree(C_MAJOR, 'dur', 7, null)[6]).toBe(70);
    const rng = createRng(9);
    for (let i = 0; i < 30; i++) {
      expect([61, 63]).toContain(alterDegree(C_MAJOR, 'dur', 2, rng)[1]);
    }
  });

  it('falscher Ton: acht Töne, genau einer anders; fehlender Ton: sieben Töne', () => {
    const rng = createRng(6);
    const c = config([...scaleFixItems('wrong'), ...scaleFixItems('missing')], {
      scales: ['dur', 'moll'],
    });
    for (let i = 0; i < 60; i++) {
      const q = scaleWrongNote.generate(c, rng);
      if (q.kind === 'wrong') {
        expect(q.pitches).toHaveLength(8);
        const diff = q.pitches.map((p, idx) => (p === q.correct[idx] ? -1 : idx));
        expect(diff.filter((d) => d >= 0)).toEqual([q.degree - 1]);
      } else {
        expect(q.pitches).toHaveLength(7);
        expect(q.pitches).not.toContain(q.correct[q.degree - 1]);
      }
      expect(scaleWrongNote.choices(c, q)).toEqual(scaleFixItems(q.kind));
    }
  });
});

describe('scale.wrongNote: richtige Antwort', () => {
  it('„Richtige Antwort“ spielt die korrekte Tonleiter, nicht die Frage', () => {
    const q = scaleWrongNote.example(scaleFixItem('wrong', 3));
    const playback = scaleWrongNote.playback(q);
    expect(playback.main.notes.map((n) => n.pitch)).toContain(63);
    expect(playback.solution?.notes.map((n) => n.pitch)).toEqual(C_MAJOR);
  });
});
