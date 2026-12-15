import { describe, expect, it } from 'vitest';
import { signedMs } from './format';

describe('signedMs', () => {
  it('rundet und setzt ein echtes Vorzeichen', () => {
    expect(signedMs(12.4)).toBe('+12');
    expect(signedMs(-14.6)).toBe('\u221215');
    expect(signedMs(0.3)).toBe('0');
    expect(signedMs(-0.4)).toBe('0');
  });
});
