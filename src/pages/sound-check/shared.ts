import type { AudioEngine, PlaybackHandle } from '@/audio/engine';
import type { PlaybackPlan } from '@/audio/plan';
import type { PitchedVoice } from '@/audio/types';
import type { StringKey } from '@/content/i18n';
import type { Rng } from '@/generators/rng';

export const VOICE_LABEL: Record<PitchedVoice, StringKey> = {
  piano: 'voices.piano',
  sine: 'voices.sine',
  epiano: 'voices.epiano',
  organ: 'voices.organ',
  pad: 'voices.pad',
  bass: 'voices.bass',
};

export interface SectionProps {
  engine: AudioEngine;
  rng: Rng;
  voice: PitchedVoice;
  /** Spielt einen Plan (bricht den vorherigen ab) und merkt ihn für die Hervorhebung vor. */
  play: (plan: PlaybackPlan, voice?: PitchedVoice) => void;
}

export type PlayFn = SectionProps['play'];
export type { PlaybackHandle };
