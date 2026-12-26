import { describe, expect, it } from 'vitest';
import { songbookKeys, songInKey } from '@/exercises/by-ear/songbook';
import { SONGS } from '@/exercises/by-ear/songs';
import { isBlackKey } from '@/theory/pitch';
import { CORE_KEY_WIDTH, keyboardRows } from '@/ui/components/keyboard-rows';
import { songKeyboard } from './song-keyboard';

/** Innenbreite der Klaviatur im Liedtrainer, gemessen bei 430 px Bildschirmbreite. */
const IPHONE_INNER = 380;

/** Jedes Lied in jeder Tonart des Liederbuchs. */
const ALL = SONGS.flatMap((def) =>
  songbookKeys(def.mode).map((key) => ({
    def,
    sk: songInKey(def.id, key),
    label: `${def.id} in ${key.tonic}`,
  })),
);

describe('Klaviatur im Liedtrainer (D-159)', () => {
  it('Kernbereich: alle Töne und die Oktave über dem Grundton, ohne Luft, an weißen Tasten', () => {
    for (const { sk, label } of ALL) {
      const { low, high, core } = songKeyboard(sk);
      expect(core[0], label).toBeGreaterThanOrEqual(low);
      expect(core[1], label).toBeLessThanOrEqual(high);
      expect(isBlackKey(core[0]), label).toBe(false);
      expect(isBlackKey(core[1]), label).toBe(false);
      for (const note of [...sk.notes, sk.tonic]) {
        expect(note, label).toBeGreaterThanOrEqual(core[0]);
        expect(note, label).toBeLessThanOrEqual(core[1]);
      }
      // Die Oktave über dem Grundton, soweit die Klaviatur reicht: Bei Liedern, die tief unter
      // den Grundton gehen (Bruder Jakob), endet sie schon davor.
      expect(core[1], label).toBeGreaterThanOrEqual(Math.min(high, sk.tonic + 12));
      // Ohne Luft: höchstens die Rundung auf die nächste weiße Taste.
      expect(Math.min(...sk.notes, sk.tonic) - core[0], label).toBeLessThanOrEqual(1);
      expect(core[1] - Math.max(...sk.notes, sk.tonic + 12), label).toBeLessThanOrEqual(1);
    }
  });

  it('am iPhone: die leichten und mittleren Lieder in einer Reihe, die schweren in höchstens zwei', () => {
    for (const { def, sk, label } of ALL) {
      const { core } = songKeyboard(sk);
      const rows = keyboardRows(core[0], core[1], IPHONE_INNER, CORE_KEY_WIDTH);
      expect(rows.length, label).toBeLessThanOrEqual(def.level === 3 ? 2 : 1);
    }
  });
});
