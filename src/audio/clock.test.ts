import { describe, expect, it } from 'vitest';
import { heardAudioTime } from './clock';

describe('Audio-Uhr', () => {
  it('nutzt den Ausgabe-Zeitstempel, wenn er da ist', () => {
    const ctx = {
      currentTime: 10.2,
      getOutputTimestamp: () => ({ contextTime: 10, performanceTime: 5000 }),
    };
    // 120 ms nach dem Zeitstempel getippt: hörbar war Audio-Zeit 10,12.
    expect(heardAudioTime(ctx, 5120, 5200)).toBeCloseTo(10.12);
  });

  it('sonst: aktuelle Zeit minus Latenz und Wartezeit seit dem Tipp', () => {
    const ctx = { currentTime: 3, outputLatency: 0.04 };
    expect(heardAudioTime(ctx, 900, 1000)).toBeCloseTo(3 - 0.04 - 0.1);
    const unstarted = {
      currentTime: 3,
      baseLatency: 0.01,
      getOutputTimestamp: () => ({ contextTime: 0, performanceTime: 0 }),
    };
    expect(heardAudioTime(unstarted, 1000, 1000)).toBeCloseTo(2.99);
  });
});
