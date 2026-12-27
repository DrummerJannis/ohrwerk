export interface NoteRequest {
  /** Startzeit auf der Audio-Uhr. */
  time: number;
  /** Haltedauer in Sekunden (danach Ausklang). */
  dur: number;
  /** Frequenz in Hz (bei Schlagzeug und Rauschen ignoriert). */
  freq: number;
  /** Anschlagstärke 0–1. */
  vel: number;
  /** Optional längerer Einschwingvorgang (z. B. für Drones). */
  attack?: number;
  /** Pegel ohne Einfluss auf die Klangfarbe (z. B. Ausgleich bei Akkorden), Standard 1. */
  gain?: number;
}

export interface VoiceHandle {
  /** Zeitpunkt, zu dem der Ton sicher verklungen ist. */
  readonly end: number;
  /** Blendet ab `at` in `fade` Sekunden aus (ohne Knacksen) und stoppt danach. */
  cancel(at: number, fade?: number): void;
}

export interface Instrument {
  play(req: NoteRequest, out: AudioNode): VoiceHandle;
}

/** Mindestwerte gegen Knackser. */
export const MIN_ATTACK = 0.004;
export const MIN_RELEASE = 0.03;
export const CANCEL_FADE = 0.025;

interface TrackedSource {
  node: AudioScheduledSourceNode;
  begin: (time: number) => void;
}

/**
 * Baut die gemeinsame Ausgangsstufe einer Stimme: Hüllkurve → Abbruch-Gain → Ausgang.
 * Der Abbruch-Gain hat sonst keine Automation, deshalb ist das Ausblenden immer sprungfrei.
 */
export class VoiceBuilder {
  readonly env: GainNode;
  private readonly cancelGain: GainNode;
  private readonly sources: TrackedSource[] = [];
  private readonly nodes: AudioNode[] = [];
  private stopAt = 0;
  private cancelled = false;

  private readonly ctx: BaseAudioContext;
  private readonly level: number;

  /** `level`: fester Pegel der Stimme, unabhängig von Anschlag und Hüllkurve. */
  constructor(ctx: BaseAudioContext, out: AudioNode, level = 1) {
    this.ctx = ctx;
    this.level = level;
    this.env = ctx.createGain();
    this.env.gain.value = 0;
    this.cancelGain = ctx.createGain();
    this.cancelGain.gain.value = level;
    this.env.connect(this.cancelGain);
    this.cancelGain.connect(out);
    this.nodes.push(this.env, this.cancelGain);
  }

  track<T extends AudioNode>(node: T): T {
    this.nodes.push(node);
    return node;
  }

  source<T extends AudioScheduledSourceNode>(node: T): T {
    this.nodes.push(node);
    this.sources.push({ node, begin: (time) => node.start(time) });
    return node;
  }

  /** Puffer-Quelle, die ab `offset` Sekunden im Puffer startet (z. B. um Stille am Dateianfang zu überspringen). */
  bufferSource(node: AudioBufferSourceNode, offset: number): AudioBufferSourceNode {
    this.nodes.push(node);
    this.sources.push({ node, begin: (time) => node.start(time, offset) });
    return node;
  }

  /**
   * Standard-Hüllkurve: linearer Anstieg auf `peak`, exponentieller Abfall auf `sustain · peak`
   * (Zeitkonstante `decay`), Ausklang mit Zeitkonstante release/5.
   * Gibt das Ende zurück (Ausklang vollständig).
   */
  envelope(
    start: number,
    hold: number,
    shape: { attack: number; peak: number; sustain: number; decay: number; release: number },
  ): number {
    const g = this.env.gain;
    const attack = Math.max(MIN_ATTACK, shape.attack);
    const release = Math.max(MIN_RELEASE, shape.release);
    const releaseAt = start + Math.max(hold, attack);
    g.setValueAtTime(0, start);
    g.linearRampToValueAtTime(shape.peak, start + attack);
    if (shape.sustain < 1)
      g.setTargetAtTime(shape.peak * shape.sustain, start + attack, Math.max(0.001, shape.decay));
    g.setTargetAtTime(0, releaseAt, release / 5);
    return releaseAt + release * 1.6;
  }

  /** Startet alle Quellen und plant ihr Ende. */
  start(time: number, end: number): VoiceHandle {
    this.stopAt = end;
    for (const s of this.sources) {
      s.begin(time);
      s.node.stop(end);
    }
    const last = this.sources[this.sources.length - 1];
    if (last) {
      last.node.onended = () => {
        for (const n of this.nodes) n.disconnect();
      };
    }
    return {
      end,
      cancel: (at: number, fade = CANCEL_FADE) => {
        if (this.cancelled || at >= this.stopAt) return;
        this.cancelled = true;
        const g = this.cancelGain.gain;
        g.setValueAtTime(this.level, at);
        g.linearRampToValueAtTime(0, at + fade);
        const stop = at + fade + 0.01;
        for (const s of this.sources) s.node.stop(stop);
        this.stopAt = stop;
      },
    };
  }

  get context(): BaseAudioContext {
    return this.ctx;
  }
}

/** Anschlagstärke → Lautstärke (leicht gekrümmt, damit leise Töne nicht verschwinden). */
export function velocityGain(vel: number): number {
  const v = Math.min(1, Math.max(0, vel));
  return 0.12 + 0.88 * Math.pow(v, 1.6);
}

/** Abklingzeit-Faktor: hohe Töne klingen schneller ab. */
export function pitchDecayFactor(freq: number): number {
  return Math.min(2, Math.max(0.35, Math.pow(261.63 / Math.max(20, freq), 0.45)));
}
