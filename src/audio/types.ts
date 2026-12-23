/** Klangfarben mit Tonhöhe. */
export type PitchedVoice = 'piano' | 'sine' | 'epiano' | 'organ' | 'pad' | 'bass';
/** Schlagzeug- und Metronomklänge (ohne Tonhöhe). */
export type DrumVoice =
  'kick' | 'snare' | 'hihat' | 'click' | 'clickAccent' | 'clickSub' | 'woodblock' | CueVoice;
/**
 * Rückmelde-Klänge ohne Tonhöhe (gefiltertes Rauschen). Absichtlich nicht tonal: Ein fester Ton
 * nach jeder Antwort würde als Bezugston wirken und das Tonhöhengedächtnis stören.
 */
export type CueVoice = 'cueRight' | 'cueWrong' | 'cueStreak' | 'cueDone';
/** Rauschen (z. B. zum „Löschen“ des Tonhöhengedächtnisses zwischen Fragen). */
export type NoiseVoice = 'noisePink' | 'noiseWhite';
export type VoiceId = PitchedVoice | DrumVoice | NoiseVoice;

export type BusId = 'music' | 'metronome' | 'feedback';

export const PITCHED_VOICES: readonly PitchedVoice[] = [
  'piano',
  'sine',
  'epiano',
  'organ',
  'pad',
  'bass',
];
export const DRUM_VOICES: readonly DrumVoice[] = [
  'kick',
  'snare',
  'hihat',
  'click',
  'clickAccent',
  'clickSub',
  'woodblock',
  'cueRight',
  'cueWrong',
  'cueStreak',
  'cueDone',
];
export const NOISE_VOICES: readonly NoiseVoice[] = ['noisePink', 'noiseWhite'];

export function isPitchedVoice(v: VoiceId): v is PitchedVoice {
  return (PITCHED_VOICES as readonly string[]).includes(v);
}

/** Sinnvolle Tonumfänge je Klangfarbe (MIDI, inklusive). */
export const VOICE_RANGES: Record<PitchedVoice, { low: number; high: number }> = {
  piano: { low: 21, high: 108 },
  sine: { low: 36, high: 96 },
  epiano: { low: 28, high: 96 },
  organ: { low: 36, high: 96 },
  pad: { low: 36, high: 84 },
  bass: { low: 28, high: 55 },
};
