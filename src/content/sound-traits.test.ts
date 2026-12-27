import { describe, expect, it } from 'vitest';
import { chordItem } from '@/exercises/chords/items';
import { DEGREE_CONTEXTS, DEGREE_IDS, degreeItem } from '@/exercises/degrees/items';
import { CADENCE_TYPES, cadenceTypeItem } from '@/exercises/harmony/items';
import { intervalItem } from '@/exercises/intervals/items';
import { scaleItem } from '@/exercises/scales/identify';
import { CHORD_TYPES } from '@/theory/chords';
import { INTERVALS } from '@/theory/intervals';
import { SCALES } from '@/theory/scales';
import { soundTrait } from './sound-traits';

describe('soundTrait', () => {
  it('beschreibt jedes Intervall in jeder Richtung', () => {
    for (const interval of INTERVALS) {
      for (const direction of ['up', 'down', 'harmonic'] as const) {
        const trait = soundTrait(intervalItem(interval.id, direction));
        expect(trait, `${interval.id} ${direction}`).toMatch(/\S.{10,}/);
      }
    }
  });

  it('erklärt weite Intervalle über das einfache Intervall', () => {
    expect(soundTrait(intervalItem('g10', 'up'))).toContain('große Terz');
    expect(soundTrait(intervalItem('tt11', 'up'))).toContain('der Tritonus');
    expect(soundTrait(intervalItem('r15', 'up'))).toBe(soundTrait(intervalItem('r8', 'up')));
  });

  it('beschreibt jeden Akkordtyp und jede Tonleiter', () => {
    for (const chord of CHORD_TYPES) {
      expect(soundTrait(chordItem(chord.id)), chord.id).toMatch(/\S.{10,}/);
    }
    for (const scale of SCALES) {
      expect(soundTrait(scaleItem(scale.id)), scale.id).toMatch(/\S.{10,}/);
    }
  });

  it('beschreibt jede Tonstufe in jedem Kontext', () => {
    for (const context of DEGREE_CONTEXTS) {
      for (const id of DEGREE_IDS) {
        expect(soundTrait(degreeItem(context, id)), `${context} ${id}`).toMatch(/\S.{10,}/);
      }
    }
    // Die Terz klingt in Dur stabil, in Moll als Überraschung.
    expect(soundTrait(degreeItem('major', '3'))).not.toBe(soundTrait(degreeItem('minor', '3')));
  });

  it('beschreibt jede Schlussart in Dur und Moll', () => {
    for (const mode of ['major', 'minor'] as const) {
      for (const type of CADENCE_TYPES) {
        expect(soundTrait(cadenceTypeItem(mode, type)), `${mode} ${type}`).toMatch(/\S.{10,}/);
      }
    }
    // Der Trugschluss landet in Dur auf einem Moll-, in Moll auf einem Durakkord.
    expect(soundTrait(cadenceTypeItem('major', 'deceptive'))).toContain('Mollakkord');
    expect(soundTrait(cadenceTypeItem('minor', 'deceptive'))).toContain('Durakkord');
  });

  it('hat nichts zu anderen Karten', () => {
    expect(soundTrait('rhythm:quarter')).toBeNull();
    expect(soundTrait('kaputt')).toBeNull();
  });
});
