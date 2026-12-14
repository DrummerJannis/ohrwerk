/**
 * Entsperren der Audio-Wiedergabe. iOS verlangt, dass der AudioContext innerhalb einer
 * Nutzergeste erzeugt und gestartet wird – deshalb läuft hier alles synchron.
 */

type AudioSessionType =
  'auto' | 'playback' | 'transient' | 'transient-solo' | 'ambient' | 'play-and-record';

interface AudioSessionLike {
  type: AudioSessionType;
}

function audioSession(): AudioSessionLike | undefined {
  return (navigator as Navigator & { audioSession?: AudioSessionLike }).audioSession;
}

/** Safari 17+: „playback“ sorgt dafür, dass der Stummschalter den Ton nicht abschaltet. */
export function setAudioSessionType(type: AudioSessionType): boolean {
  const session = audioSession();
  if (!session) return false;
  try {
    session.type = type;
    return true;
  } catch {
    return false;
  }
}

export function hasAudioSessionApi(): boolean {
  return audioSession() !== undefined;
}

export function isAppleMobile(): boolean {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
}

export function isWebAudioSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.AudioContext === 'function';
}

/** Spielt einen stillen Puffer – weckt die Audio-Ausgabe auf iOS zuverlässig. */
export function primeContext(ctx: AudioContext): void {
  void ctx.resume().catch(() => undefined);
  const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(ctx.destination);
  src.start(0);
}

/** Erzeugt einen entsperrten AudioContext. Muss synchron in einem Klick-/Tipp-Handler laufen. */
export function createUnlockedContext(): AudioContext {
  setAudioSessionType('playback');
  const ctx = new AudioContext({ latencyHint: 'interactive' });
  primeContext(ctx);
  return ctx;
}
