import { describe, expect, it } from 'vitest';
import { generateRhythm } from '@/generators/rhythm';
import { createRng } from '@/generators/rng';
import { barFits, meterDef } from '@/theory/rhythm';
import { dictationLevel } from './levels';

describe('Diktat-Stufen der Meisterschaft (D-128)', () => {
  for (const id of ['compound', 'odd', 'master']) {
    it(`${id}: jede Taktart ergibt gültige Takte, auch acht Takte lang`, () => {
      const level = dictationLevel(id);
      expect(level).not.toBeNull();
      if (!level) return;
      const rng = createRng(7);
      for (const meter of level.meters) {
        for (const bars of [1, level.bars, 8]) {
          for (let i = 0; i < 15; i++) {
            const rhythm = generateRhythm(rng, { meter, bars, vocab: level.vocab });
            expect(rhythm.bars).toHaveLength(bars);
            for (const bar of rhythm.bars) expect(barFits(meterDef(meter), bar)).toBe(true);
          }
        }
      }
    });
  }
});
