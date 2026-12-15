import { describe, expect, it } from 'vitest';
import { createChordCollector, groupChords, parseMidiMessage, velocityGain } from './messages';

describe('MIDI-Nachrichten', () => {
  it('liest Note-On und Note-Off auf allen Kanälen', () => {
    expect(parseMidiMessage([0x90, 60, 100], 5)).toEqual({
      type: 'on',
      note: 60,
      velocity: 100,
      channel: 1,
      time: 5,
    });
    expect(parseMidiMessage([0x8a, 64, 40], 7)).toEqual({
      type: 'off',
      note: 64,
      velocity: 0,
      channel: 11,
      time: 7,
    });
  });

  it('Note-On mit Stärke 0 ist ein Note-Off', () => {
    expect(parseMidiMessage([0x93, 67, 0], 1)).toMatchObject({ type: 'off', note: 67, channel: 4 });
  });

  it('ignoriert Pedal, Pitch-Bend, Clock und kaputte Nachrichten', () => {
    expect(parseMidiMessage([0xb0, 64, 127], 0)).toBeNull();
    expect(parseMidiMessage([0xe0, 0, 64], 0)).toBeNull();
    expect(parseMidiMessage([0xf8], 0)).toBeNull();
    expect(parseMidiMessage([0x90, 60], 0)).toBeNull();
    expect(parseMidiMessage([0x90, 200, 10], 0)).toBeNull();
  });

  it('macht aus der Anschlagstärke eine Lautstärke', () => {
    expect(velocityGain(127)).toBe(1);
    expect(velocityGain(1)).toBeCloseTo(0.157, 3);
    expect(velocityGain(0)).toBe(velocityGain(1));
    expect(velocityGain(64)).toBeGreaterThan(0.5);
  });
});

describe('Akkorde aus Anschlägen', () => {
  it('fasst Töne innerhalb von 60 ms zusammen', () => {
    expect(
      groupChords([
        { note: 64, time: 1010 },
        { note: 60, time: 1000 },
        { note: 67, time: 1055 },
        { note: 72, time: 1200 },
        { note: 72, time: 1210 },
      ]),
    ).toEqual([[60, 64, 67], [72]]);
  });

  it('das Fenster beginnt beim ersten Ton, nicht beim letzten', () => {
    expect(
      groupChords([
        { note: 60, time: 0 },
        { note: 64, time: 50 },
        { note: 67, time: 100 },
      ]),
    ).toEqual([[60, 64], [67]]);
  });

  it('meldet live gespielte Akkorde nach dem Zeitfenster', () => {
    let pending: (() => void) | null = null;
    const timers = {
      set: (fn: () => void) => {
        pending = fn;
        return 1;
      },
      clear: () => {
        pending = null;
      },
    };
    const chords: number[][] = [];
    const collector = createChordCollector((c) => chords.push(c), 60, timers);
    collector.add(67);
    collector.add(60);
    collector.add(64);
    expect(chords).toEqual([]);
    (pending as (() => void) | null)?.();
    expect(chords).toEqual([[60, 64, 67]]);
    collector.add(62);
    collector.cancel();
    expect(pending).toBeNull();
    collector.add(65);
    (pending as (() => void) | null)?.();
    expect(chords).toEqual([[60, 64, 67], [65]]);
  });
});
