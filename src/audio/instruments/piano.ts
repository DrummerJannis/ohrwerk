import {
  VoiceBuilder,
  velocityGain,
  type Instrument,
  type NoteRequest,
  type VoiceHandle,
} from './common';

/** Salamander-Auswahl: A0, dann C, Dis, Fis, A je Oktave bis C8 (jede dritte Taste). */
export const PIANO_SAMPLE_NAMES: readonly { name: string; midi: number }[] = (() => {
  const list: { name: string; midi: number }[] = [{ name: 'A0', midi: 21 }];
  const steps: [string, number][] = [
    ['C', 0],
    ['Ds', 3],
    ['Fs', 6],
    ['A', 9],
  ];
  for (let oct = 1; oct <= 7; oct++) {
    for (const [letter, offset] of steps)
      list.push({ name: `${letter}${String(oct)}`, midi: 12 * (oct + 1) + offset });
  }
  list.push({ name: 'C8', midi: 108 });
  return list;
})();

export interface PianoSample {
  midi: number;
  buffer: AudioBuffer;
  /** Sekunden Stille am Dateianfang (MP3-Encoder-Vorlauf), die übersprungen werden. */
  offset: number;
}

/**
 * Gemessene Abweichung der Grundtöne der Samples von der gleichstufigen Stimmung in Cent
 * (Goertzel-Analyse, siehe docs/DECISIONS.md D-025). Der Flügel ist wie üblich gestreckt
 * gestimmt und hat im Mittelbereich kleine Unregelmäßigkeiten.
 */
export const SAMPLE_TUNING_CENTS: Readonly<Record<number, number>> = {
  21: -27.6,
  24: -23.9,
  27: -17.9,
  30: -11.2,
  33: -8.4,
  36: -11.4,
  39: -11.2,
  42: -5.3,
  45: -6.2,
  48: -12.8,
  51: -1.8,
  54: -6.6,
  57: 0.8,
  60: -2.8,
  63: 0.2,
  66: -3.2,
  69: 0.8,
  72: 2.9,
  75: 1.9,
  78: 5.2,
  81: 3.7,
  84: 6.2,
  87: 9.8,
  90: 13.8,
  93: 15.5,
  96: 23.6,
  99: 20.6,
  102: 30.3,
  105: 40.9,
  108: 59.9,
};

/**
 * Ziel-Stimmung des Klaviers: gleichstufig von a bis c² (MIDI 57–72), außerhalb eine sanfte
 * Streckung wie bei einem echten Flügel (höchstens etwa ±15 Cent an den Rändern).
 */
export function pianoStretchCents(midi: number): number {
  if (midi < 57) return -0.012 * (57 - midi) ** 2;
  if (midi > 72) return 0.012 * (midi - 72) ** 2;
  return 0;
}

/**
 * Findet den hörbaren Beginn des Klangs: erste Probe über 2 % der Spitze, mit 2 ms Vorlauf,
 * damit der Hammeranschlag erhalten bleibt. Überspringt die Stille des MP3-Encoders.
 */
export function detectOnset(buffer: AudioBuffer): number {
  const data = buffer.getChannelData(0);
  let max = 0;
  for (let i = 0; i < Math.min(data.length, buffer.sampleRate); i++)
    max = Math.max(max, Math.abs(data[i] ?? 0));
  const threshold = Math.max(0.001, max * 0.02);
  for (let i = 0; i < data.length; i++) {
    if (Math.abs(data[i] ?? 0) > threshold) return Math.max(0, i / buffer.sampleRate - 0.002);
  }
  return 0;
}

/** Nächstliegendes Sample (in Halbtönen) zu einer Ziel-Tonhöhe. */
export function nearestSample(
  samples: readonly PianoSample[],
  midi: number,
): PianoSample | undefined {
  let best: PianoSample | undefined;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const s of samples) {
    const d = Math.abs(s.midi - midi);
    if (d < bestDist) {
      best = s;
      bestDist = d;
    }
  }
  return best;
}

/** Klavier-Sampler: spielt beliebige Frequenzen über die Abspielrate des nächsten Samples. */
export function createSampledPiano(
  ctx: BaseAudioContext,
  samples: readonly PianoSample[],
  trim: number,
): Instrument {
  return {
    play(req: NoteRequest, out: AudioNode): VoiceHandle {
      // Samples sind bei A4 = 440 Hz aufgenommen; die Stimmung steckt bereits in req.freq.
      const midi = 69 + 12 * Math.log2(req.freq / 440);
      const sample = nearestSample(samples, midi);
      if (!sample) throw new Error('Keine Klavier-Samples geladen');
      const v = new VoiceBuilder(ctx, out, req.gain);
      const src = v.bufferSource(ctx.createBufferSource(), sample.offset);
      src.buffer = sample.buffer;
      // Sample-Grundton (gemessen) → Zielton (gleichstufig, außen leicht gestreckt).
      const sampleHz =
        440 * Math.pow(2, (sample.midi - 69 + (SAMPLE_TUNING_CENTS[sample.midi] ?? 0) / 100) / 12);
      const targetHz = req.freq * Math.pow(2, pianoStretchCents(midi) / 1200);
      src.playbackRate.setValueAtTime(targetHz / sampleHz, req.time);

      // Leise Töne klingen dumpfer.
      const tone = v.track(ctx.createBiquadFilter());
      tone.type = 'lowpass';
      tone.Q.value = 0.3;
      tone.frequency.setValueAtTime(
        1400 + Math.pow(Math.min(1, Math.max(0, req.vel)), 2) * 16000,
        req.time,
      );
      src.connect(tone);
      tone.connect(v.env);

      const end = v.envelope(req.time, req.dur, {
        attack: req.attack ?? 0.003,
        peak: velocityGain(req.vel) * trim,
        sustain: 1,
        decay: 1,
        release: 0.45,
      });
      return v.start(req.time, end);
    },
  };
}
