import { describe, expect, it } from 'vitest';
import { createRng } from '@/generators/rng';
import { keyRotation } from './song-snippet';
import { songbookKeys } from './songbook';

describe('Tonarten reihum (D-144, D-148)', () => {
  it('zieht erst alle Tonarten, dann von vorn', () => {
    const count = songbookKeys('major').length;
    const draw = keyRotation(createRng(3));
    const first = Array.from({ length: count }, () => draw('major').tonic);
    expect(new Set(first).size).toBe(count);
    const second = Array.from({ length: count }, () => draw('major').tonic);
    expect(new Set(second).size).toBe(count);
  });

  it('lässt die Tonart einer wiederkehrenden Stelle aus, ohne dass sie im Beutel fehlt', () => {
    const count = songbookKeys('major').length;
    for (let seed = 1; seed <= 40; seed++) {
      // Ohne Tonart zum Auslassen genau dieselbe Folge wie vorher.
      const plain = keyRotation(createRng(seed));
      const same = keyRotation(createRng(seed));
      for (let i = 0; i < count + 2; i++) {
        expect(same('major', undefined)).toEqual(plain('major'));
      }
      const draw = keyRotation(createRng(seed));
      const tonics: string[] = [];
      for (let i = 0; i < count; i++) {
        const key = draw('major', i === 0 ? 'G' : undefined);
        if (i === 0) expect(key.tonic).not.toBe('G');
        tonics.push(key.tonic);
      }
      // Die ausgelassene kommt später im selben Durchgang dran.
      expect(new Set(tonics).size).toBe(count);
    }
  });

  it('weicht auch aus, wenn im Beutel nur noch die vermiedene Tonart liegt', () => {
    const count = songbookKeys('minor').length;
    for (let seed = 1; seed <= 40; seed++) {
      const probe = keyRotation(createRng(seed));
      const order = Array.from({ length: count }, () => probe('minor').tonic);
      const last = order[count - 1] ?? '';
      const draw = keyRotation(createRng(seed));
      for (let i = 0; i < count - 1; i++) draw('minor');
      const key = draw('minor', last);
      expect(key.tonic).not.toBe(last);
      expect(key.mode).toBe('minor');
      // Die vermiedene liegt danach noch im Beutel.
      expect(draw('minor').tonic).toBe(last);
    }
  });
});
