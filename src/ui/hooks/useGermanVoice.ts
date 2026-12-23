import { useEffect, useState } from 'react';

/**
 * Sprachausgabe fürs Nebenbei-Hören (D-135). Nur Stimmen, die auf dem Gerät laufen: Online-Stimmen
 * würden den Text an fremde Server schicken – das passt nicht zu Ohrwerk (kein Tracking).
 */
export function pickGermanVoice(
  voices: readonly SpeechSynthesisVoice[],
): SpeechSynthesisVoice | null {
  const german = voices.filter((v) => v.localService && v.lang.toLowerCase().startsWith('de'));
  return (
    german.find((v) => v.default) ??
    german.find((v) => v.lang.toLowerCase().replace('_', '-') === 'de-de') ??
    german[0] ??
    null
  );
}

function synth(): SpeechSynthesis | null {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
    ? window.speechSynthesis
    : null;
}

/** Lokale deutsche Stimme oder null (dann gibt es keine Ansage). */
export function useGermanVoice(): SpeechSynthesisVoice | null {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(() => {
    const s = synth();
    return s ? pickGermanVoice(s.getVoices()) : null;
  });
  useEffect(() => {
    const s = synth();
    if (!s) return;
    const update = () => setVoice(pickGermanVoice(s.getVoices()));
    update();
    s.addEventListener('voiceschanged', update);
    return () => s.removeEventListener('voiceschanged', update);
  }, []);
  return voice;
}

/**
 * iOS spricht nur, wenn die erste Ansage aus einem Antippen kommt: Darum beim Start einmal
 * lautlos „sprechen“.
 */
export function unlockSpeech(): void {
  const s = synth();
  if (!s) return;
  try {
    const silent = new SpeechSynthesisUtterance(' ');
    silent.volume = 0;
    s.speak(silent);
  } catch {
    // Ohne Sprachausgabe geht es auch.
  }
}

/** Spricht `text` und meldet sich nach dem Ende, spätestens nach `maxMs` (manche Browser schweigen). */
export function speak(text: string, voice: SpeechSynthesisVoice, maxMs = 4000): Promise<void> {
  const s = synth();
  if (!s || text.trim() === '') return Promise.resolve();
  return new Promise((resolve) => {
    let timer = 0;
    const done = () => {
      window.clearTimeout(timer);
      resolve();
    };
    timer = window.setTimeout(done, maxMs);
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = 0.95;
      utterance.onend = done;
      utterance.onerror = done;
      s.speak(utterance);
    } catch {
      done();
    }
  });
}

export function cancelSpeech(): void {
  synth()?.cancel();
}

/** Text zum Vorlesen: ohne Klammern (Notennamen), Oktavzeichen und Pfeile. */
export function spokenLabel(text: string): string {
  return text
    .replace(/\u00AD/g, '')
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰₀₁₂₃₄₅₆₇₈₉]/g, '')
    .replace(/→/g, ' nach ')
    .replace(/\s+/g, ' ')
    .trim();
}
