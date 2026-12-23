import { describe, expect, it } from 'vitest';
import { pickGermanVoice, spokenLabel } from './useGermanVoice';

function voice(name: string, lang: string, localService: boolean, isDefault = false) {
  return { name, lang, localService, default: isDefault, voiceURI: name } as SpeechSynthesisVoice;
}

describe('Sprachausgabe', () => {
  it('nimmt nur lokale deutsche Stimmen', () => {
    const online = voice('Google Deutsch', 'de-DE', false);
    const anna = voice('Anna', 'de-DE', true);
    const english = voice('Samantha', 'en-US', true, true);
    expect(pickGermanVoice([online, english])).toBeNull();
    expect(pickGermanVoice([online, english, anna])).toBe(anna);
    const swiss = voice('Petra', 'de-CH', true);
    expect(pickGermanVoice([swiss, anna])).toBe(anna);
    expect(pickGermanVoice([swiss])).toBe(swiss);
  });

  it('liest Namen ohne Notennamen und Oktavzeichen', () => {
    expect(spokenLabel('reine Quinte aufwärts (a¹ → e²)')).toBe('reine Quinte aufwärts');
    expect(spokenLabel('cis²')).toBe('cis');
    expect(spokenLabel('Dur\u00AD-Akkord')).toBe('Dur-Akkord');
  });
});
