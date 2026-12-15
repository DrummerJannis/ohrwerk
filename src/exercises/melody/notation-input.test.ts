import { describe, expect, it } from 'vitest';
import type { MelodyEvent } from '@/theory/melody';
import { midiOf } from '@/theory/pitch';
import { TPQ } from '@/theory/rhythm';
import {
  appendEvent,
  enharmonics,
  extendLast,
  fillRhythm,
  letterForCode,
  letterPitch,
  pitchSlots,
  positionAt,
  replaceLastPitch,
  respell,
  spellInKey,
  stepPitch,
  usedTicks,
  valueFits,
} from './notation-input';

const q = (pitch: string | null, tie = false): MelodyEvent => ({ pitch, value: 4, dots: 0, tie });

describe('Noteneingabe', () => {
  it('Tasten werden wie in der Tonart geschrieben', () => {
    // C-Dur: Stammtöne, fremde Töne erhöht.
    expect(spellInKey(60, 0)).toBe('C4');
    expect(spellInKey(66, 0)).toBe('F#4');
    expect(spellInKey(70, 0)).toBe('A#4');
    // a-Moll (Vorzeichnung 0): Leitton Gis.
    expect(spellInKey(68, 0)).toBe('G#4');
    // F-Dur: B leitereigen, H als Auflösung (Ausweichung nach C).
    expect(spellInKey(70, -1)).toBe('Bb4');
    expect(spellInKey(71, -1)).toBe('B4');
    // Es-Dur: As, Es, B; E als erhöhtes Es.
    expect(spellInKey(68, -3)).toBe('Ab4');
    expect(spellInKey(64, -3)).toBe('E4');
    // A-Dur: F ist nicht Eis, sondern erniedrigtes Fis.
    expect(spellInKey(65, 3)).toBe('F4');
    // Grenzfälle der Oktave: Ces und His behalten die klingende Höhe.
    expect(midiOf(spellInKey(59, -7))).toBe(59);
    expect(midiOf(spellInKey(72, 7))).toBe(72);
    for (let signature = -7; signature <= 7; signature++) {
      for (let midi = 36; midi <= 84; midi++)
        expect(midiOf(spellInKey(midi, signature))).toBe(midi);
    }
  });

  it('umdeuten: alle Schreibweisen derselben Taste, einfache zuerst', () => {
    expect(enharmonics('G#4')).toEqual(['G#4', 'Ab4']);
    expect(respell('G#4')).toBe('Ab4');
    expect(respell('Ab4')).toBe('G#4');
    expect(enharmonics('C4')[0]).toBe('C4');
    expect(enharmonics('C4')).toContain('B#3');
    for (const name of enharmonics('E4')) expect(midiOf(name)).toBe(64);
  });

  it('Stufen verschieben mit den Vorzeichen der Tonart, Oktaven behalten das Vorzeichen', () => {
    expect(stepPitch('E4', 1, -1)).toBe('F4');
    expect(stepPitch('A4', 1, -1)).toBe('Bb4');
    expect(stepPitch('C4', -1, 2)).toBe('B3');
    expect(stepPitch('C4', -2, 2)).toBe('A3');
    expect(stepPitch('E4', 3, 2)).toBe('A4');
    expect(stepPitch('G#4', 7, 0)).toBe('G#5');
    expect(stepPitch('F#4', -7, 1)).toBe('F#3');
  });

  it('Buchstaben: nächstgelegene Oktave, deutsches H', () => {
    expect(letterPitch('D', 60, 0)).toBe('D4');
    expect(letterPitch('B', 60, 0)).toBe('B3');
    expect(letterPitch('B', 60, -1)).toBe('Bb3');
    expect(letterPitch('F', 70, 2)).toBe('F#4');
    expect(letterPitch('G', 76, 0)).toBe('G5');
    expect(letterForCode('KeyH')).toBe('B');
    expect(letterForCode('KeyB')).toBe('B');
    expect(letterForCode('KeyE')).toBe('E');
    expect(letterForCode('KeyX')).toBeNull();
    expect(letterForCode('Digit1')).toBeNull();
  });

  it('anhängen nur, solange es in die Takte passt; Haltebogen verlängert den letzten Ton', () => {
    const bar = 4 * TPQ;
    let events: MelodyEvent[] = [];
    events = appendEvent(events, bar, 'C4', 2, 1) ?? [];
    expect(usedTicks(events)).toBe(3 * TPQ);
    expect(valueFits(events, bar, 4, 0)).toBe(true);
    expect(valueFits(events, bar, 4, 1)).toBe(false);
    expect(appendEvent(events, bar, 'D4', 2, 0)).toBeNull();
    const tied = extendLast(events, bar, 8, 0) ?? [];
    expect(tied).toHaveLength(2);
    expect(tied[0]?.tie).toBe(true);
    expect(tied[1]?.pitch).toBe('C4');
    expect(extendLast([q(null)], bar, 4, 0)).toBeNull();
    // Gebundener Ton wird als Ganzes geändert.
    const changed = replaceLastPitch(tied, (p) => stepPitch(p, 1, 0));
    expect(changed.map((e) => e.pitch)).toEqual(['D4', 'D4']);
    expect(replaceLastPitch([q('C4'), q(null)], () => 'D4').map((e) => e.pitch)).toEqual([
      'C4',
      null,
    ]);
  });

  it('nur Tonhöhe: Rhythmus der Vorlage, Bögen übernehmen den Ton', () => {
    const target = [q('E4'), q('G4', true), q('G4'), q(null), q('C4')];
    expect(pitchSlots(target)).toBe(3);
    expect(fillRhythm(target, [])).toEqual([]);
    const one = fillRhythm(target, ['F4']);
    expect(one.map((e) => e.pitch)).toEqual(['F4']);
    const two = fillRhythm(target, ['F4', 'A4']);
    expect(two.map((e) => e.pitch)).toEqual(['F4', 'A4', 'A4']);
    expect(two[1]?.tie).toBe(true);
    const all = fillRhythm(target, ['F4', 'A4', 'D4']);
    expect(all.map((e) => e.pitch)).toEqual(['F4', 'A4', 'A4', null, 'D4']);
    // Pausen am Schluss erst, wenn alle Töne gewählt sind.
    const trailing = [q('C4'), q(null)];
    expect(fillRhythm(trailing, ['D4']).map((e) => e.pitch)).toEqual(['D4', null]);
  });

  it('Position: Takt und Zählzeit, Auftakt als Takt 0', () => {
    expect(positionAt('4/4', 0, 0)).toEqual({ bar: 1, beat: 1 });
    expect(positionAt('4/4', 0, 5 * TPQ)).toEqual({ bar: 2, beat: 2 });
    expect(positionAt('4/4', 0, TPQ / 2)).toEqual({ bar: 1, beat: 1.5 });
    expect(positionAt('3/4', TPQ, 0)).toEqual({ bar: 0, beat: 3 });
    expect(positionAt('3/4', TPQ, TPQ)).toEqual({ bar: 1, beat: 1 });
    expect(positionAt('6/8', 0, (TPQ * 3) / 2)).toEqual({ bar: 1, beat: 4 });
  });
});
