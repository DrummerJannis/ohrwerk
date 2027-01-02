import { midiToFrequency } from '@/theory/pitch';
import { markSound } from './activity';
import { eventTimeFor, heardAudioTime } from './clock';
import {
  AB_CROSSFADE,
  AB_MAX_SECONDS,
  abSideAt,
  abTimeline,
  dbToGain,
  loopable,
  meanSquareDb,
  type AbSide,
  type AbStep,
  type AbTask,
  type EffectSpec,
} from './effects';
import { connectEffects, kWeighting } from './effects-graph';
import {
  CANCEL_FADE,
  type Instrument,
  type NoteRequest,
  type VoiceHandle,
} from './instruments/common';
import { createDrum } from './instruments/drums';
import { createNoise, noiseData } from './instruments/noise';
import {
  PIANO_SAMPLE_NAMES,
  createSampledPiano,
  detectOnset,
  type PianoSample,
} from './instruments/piano';
import {
  createBass,
  createEPiano,
  createOrgan,
  createPad,
  createSine,
  createSynthPiano,
} from './instruments/synths';
import { metronomeBar, type MetronomeConfig, type Tick } from './metronome-pattern';
import { render, type Musical, type PlaybackPlan } from './plan';
import { Ticker } from './ticker';
import { VOICE_TRIMS } from './trims';
import type { BusId, PitchedVoice, VoiceId } from './types';

export interface Volumes {
  music: number;
  metronome: number;
  feedback: number;
}

export interface EngineOptions {
  a4?: number;
  volumes?: Partial<Volumes>;
}

export interface PlaybackHandle {
  /** Audio-Zeit des ersten Tons. */
  readonly startTime: number;
  /** Audio-Zeit des musikalischen Endes (ohne Ausklang). */
  readonly endTime: number;
  /** Erfüllt sich am musikalischen Ende oder beim Abbrechen. */
  readonly finished: Promise<'ended' | 'cancelled'>;
  /** Geplante Töne in Audio-Zeit (für Hervorhebungen in der Oberfläche). */
  readonly notes: readonly { time: number; dur: number; pitch: number; tag?: string }[];
  readonly markers: readonly { time: number; id: string }[];
  cancel(): void;
}

export interface MetronomeHandle {
  update(config: MetronomeConfig): void;
  stop(): void;
  readonly config: MetronomeConfig;
}

export interface HeldNote {
  /** Loslassen mit dem natürlichen Ausklang der Klangfarbe. */
  release(): void;
}

/** Ausklang beim Loslassen einer gehaltenen Taste, je Klangfarbe. */
export const RELEASE_FADE: Record<PitchedVoice, number> = {
  piano: 0.3,
  sine: 0.08,
  epiano: 0.25,
  organ: 0.05,
  pad: 0.5,
  bass: 0.08,
};

export interface DroneHandle {
  stop(fade?: number): void;
}

/** Vorbereiteter A/B-Vergleich: Quelle als Schleife und Lautheitsausgleich je Seite. */
export interface PreparedAB {
  buffer: AudioBuffer;
  /** Linearer Ausgleich je Seite (1 = unverändert). */
  trims: Record<AbSide, number>;
}

export interface AbHandle {
  readonly startTime: number;
  /** Audio-Zeit des Endes; verschiebt sich, wenn `setSide` ins freie Hören wechselt. */
  readonly endTime: number;
  readonly finished: Promise<'ended' | 'cancelled'>;
  /** Geplante Umschaltungen (Audio-Zeit), bei freiem Hören nur der Start. */
  readonly switches: readonly { time: number; side: AbSide }[];
  /** Welche Seite gerade klingt. */
  side(): AbSide;
  /**
   * Sofort umschalten (überblendet). Beendet einen geplanten Ablauf: Danach läuft der Vergleich
   * frei weiter, höchstens `AB_MAX_SECONDS` ab jetzt. `false`, wenn der Vergleich schon (fast)
   * vorbei ist: Dann einen neuen starten.
   */
  setSide(side: AbSide): boolean;
  cancel(): void;
}

/** Spitzenpegel der Vergleichsquellen (−12 dBFS): Platz für EQ-Anhebungen und +6 dB. */
export const AB_SOURCE_PEAK = 0.25;

export type PianoState = 'idle' | 'loading' | 'ready' | 'fallback';

/** Vorlauf beim Planen, damit der erste Ton nicht abgeschnitten wird. */
export const SCHEDULE_LEAD = 0.06;
/** Lookahead des Metronom-Schedulers. */
export const LOOKAHEAD = 0.12;
/** Verarbeitungsverzögerung des Limiters (DynamicsCompressorNode, fester Vorlauf in Chrome und Safari). */
export const LIMITER_DELAY = 0.006;
/** Pegelobergrenze am Ausgang: −1 dBFS. */
export const CEILING = Math.pow(10, -1 / 20);

/** Lautstärkeregler 0–1 → Verstärkung (36 dB Regelbereich, 0 = stumm). */
export function volumeToGain(volume: number): number {
  const v = Math.min(1, Math.max(0, volume));
  if (v === 0) return 0;
  return Math.pow(10, ((v - 1) * 36) / 20);
}

/** Kennlinie des Sicherheits-Begrenzers: linear bis 0,7, darüber weich bis knapp unter −1 dBFS. */
export function clipperCurve(size = 4096): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(new ArrayBuffer(size * 4));
  const knee = 0.7;
  const room = CEILING * 0.999 - knee;
  for (let i = 0; i < size; i++) {
    const x = (i / (size - 1)) * 2 - 1;
    const a = Math.abs(x);
    const y = a <= knee ? a : knee + room * Math.tanh((a - knee) / room);
    curve[i] = Math.sign(x) * y;
  }
  return curve;
}

interface ActivePlayback {
  voices: VoiceHandle[];
  resolve: (value: 'ended' | 'cancelled') => void;
  timer: ReturnType<typeof setTimeout> | undefined;
  done: boolean;
}

/**
 * Audio-Engine auf Basis der Web Audio API.
 * Funktioniert mit AudioContext (Wiedergabe) und OfflineAudioContext (Tests, Messungen).
 */
export class AudioEngine {
  readonly ctx: BaseAudioContext;
  readonly analyser: AnalyserNode;
  private readonly master: GainNode;
  private readonly buses: Record<BusId, GainNode>;
  private readonly instruments = new Map<VoiceId, Instrument>();
  private readonly active = new Set<ActivePlayback>();
  private readonly drones = new Set<DroneHandle>();
  private readonly held = new Set<VoiceHandle>();
  private readonly metronomes = new Set<MetronomeHandle>();
  private readonly comparisons = new Set<AbHandle>();
  private noiseLoopBuffer: AudioBuffer | null = null;
  private readonly stopListeners = new Set<() => void>();
  private pianoSamples: PianoSample[] = [];
  private pianoLoad: Promise<PianoState> | null = null;
  private a4: number;
  pianoState: PianoState = 'idle';

  constructor(ctx: BaseAudioContext, options: EngineOptions = {}) {
    this.ctx = ctx;
    this.a4 = clampA4(options.a4 ?? 440);

    const music = ctx.createGain();
    const metronome = ctx.createGain();
    const feedback = ctx.createGain();
    this.buses = { music, metronome, feedback };
    const volumes: Volumes = { music: 0.85, metronome: 0.75, feedback: 0.6, ...options.volumes };
    for (const bus of ['music', 'metronome', 'feedback'] as const)
      this.buses[bus].gain.value = volumeToGain(volumes[bus]);

    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    for (const bus of Object.values(this.buses)) bus.connect(this.master);

    // Limiter. Bewusst nur ein Kompressor: jeder bringt in Chrome und Safari 6 ms Verzögerung.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -4;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.08;

    // Sicherheits-Begrenzer: garantiert ≤ −1 dBFS, auch bei Transienten, die der Limiter durchlässt.
    const clipper = ctx.createWaveShaper();
    clipper.curve = clipperCurve();
    clipper.oversample = 'none';

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;

    this.master.connect(limiter);
    limiter.connect(clipper);
    clipper.connect(this.analyser);
    this.analyser.connect(ctx.destination);
  }

  /** Aktuelle Audio-Zeit. */
  now(): number {
    return this.ctx.currentTime;
  }

  /**
   * Geplante Audio-Zeit dessen, was beim Ereignis zu hören war (für Tipps).
   * `eventMs` = `event.timeStamp`. Ausgabelatenz und Limiter-Verzögerung sind abgezogen:
   * Ein Tipp genau auf einen Ton, der für Zeit T geplant war, ergibt T.
   */
  heardTime(eventMs: number): number {
    if (!isRealtime(this.ctx)) return this.ctx.currentTime;
    return heardAudioTime(this.ctx, eventMs, performance.now()) - LIMITER_DELAY;
  }

  /** Umkehrung von `heardTime`: wann ein Tipp kommen muss, um bei `audioTime` zu liegen (Tests). */
  eventMsFor(audioTime: number): number {
    if (!isRealtime(this.ctx)) return performance.now();
    return eventTimeFor(this.ctx, audioTime + LIMITER_DELAY, performance.now());
  }

  get tuning(): number {
    return this.a4;
  }

  setA4(hz: number): void {
    this.a4 = clampA4(hz);
  }

  setVolume(bus: BusId, volume: number): void {
    const param = this.buses[bus].gain;
    const t = this.ctx.currentTime;
    param.cancelScheduledValues(t);
    param.setValueAtTime(param.value, t);
    param.setTargetAtTime(volumeToGain(volume), t, 0.03);
  }

  frequency(pitch: number): number {
    return midiToFrequency(pitch, this.a4);
  }

  private instrument(voice: VoiceId): Instrument {
    const cached = this.instruments.get(voice);
    if (cached) return cached;
    const trim = VOICE_TRIMS[voice];
    let inst: Instrument;
    switch (voice) {
      case 'piano':
        inst =
          this.pianoSamples.length > 0
            ? createSampledPiano(this.ctx, this.pianoSamples, trim)
            : createSynthPiano(this.ctx, trim);
        // Synth-Rückfall nicht dauerhaft cachen, solange die Samples noch laden.
        if (this.pianoSamples.length === 0) return inst;
        break;
      case 'sine':
        inst = createSine(this.ctx, trim);
        break;
      case 'epiano':
        inst = createEPiano(this.ctx, trim);
        break;
      case 'organ':
        inst = createOrgan(this.ctx, trim);
        break;
      case 'pad':
        inst = createPad(this.ctx, trim);
        break;
      case 'bass':
        inst = createBass(this.ctx, trim);
        break;
      case 'noisePink':
        inst = createNoise(this.ctx, 'pink', trim);
        break;
      case 'noiseWhite':
        inst = createNoise(this.ctx, 'white', trim);
        break;
      default:
        inst = createDrum(this.ctx, voice, trim);
    }
    this.instruments.set(voice, inst);
    return inst;
  }

  /** Spielt einen Abspielplan. `at` = Audio-Startzeit (Standard: jetzt + Vorlauf). */
  play(plan: PlaybackPlan, options: { at?: number } = {}): PlaybackHandle {
    const startTime = options.at ?? this.ctx.currentTime + SCHEDULE_LEAD;
    const voices: VoiceHandle[] = [];
    const notes: { time: number; dur: number; pitch: number; tag?: string }[] = [];

    for (const event of plan.events) {
      const time = startTime + event.at;
      const bus = this.buses[event.bus ?? defaultBus(event.voice)];
      const req: NoteRequest = {
        time,
        dur: event.dur,
        freq: this.frequency(event.pitch),
        vel: event.vel,
      };
      if (event.gain !== undefined) req.gain = event.gain;
      voices.push(this.instrument(event.voice).play(req, bus));
      const note: { time: number; dur: number; pitch: number; tag?: string } = {
        time,
        dur: event.dur,
        pitch: event.pitch,
      };
      if (event.tag !== undefined) note.tag = event.tag;
      notes.push(note);
    }

    const endTime = startTime + plan.duration;
    let resolve: (value: 'ended' | 'cancelled') => void = () => undefined;
    const finished = new Promise<'ended' | 'cancelled'>((r) => {
      resolve = r;
    });
    const entry: ActivePlayback = { voices, resolve, timer: undefined, done: false };
    this.active.add(entry);
    this.sounded();

    const finish = (reason: 'ended' | 'cancelled') => {
      if (entry.done) return;
      entry.done = true;
      if (entry.timer !== undefined) clearTimeout(entry.timer);
      this.active.delete(entry);
      entry.resolve(reason);
    };
    if (isRealtime(this.ctx)) {
      entry.timer = setTimeout(
        () => {
          finish('ended');
        },
        Math.max(0, (endTime - this.ctx.currentTime) * 1000),
      );
    }

    return {
      startTime,
      endTime,
      finished,
      notes,
      markers: (plan.markers ?? []).map((m) => ({ time: startTime + m.at, id: m.id })),
      cancel: () => {
        const now = this.ctx.currentTime;
        for (const v of voices) v.cancel(now);
        finish('cancelled');
      },
    };
  }

  // ── A/B-Vergleich (Tontechnik) ─────────────────────────────────────────────

  /** Rosa Rauschen als nahtlose Schleife (4 s), pro Engine einmal erzeugt. */
  private noiseLoop(): AudioBuffer {
    if (this.noiseLoopBuffer) return this.noiseLoopBuffer;
    const sr = this.ctx.sampleRate;
    const fade = Math.round(0.5 * sr);
    const data = loopable(noiseData('pink', Math.round(4 * sr) + fade, 11), fade);
    const buffer = this.ctx.createBuffer(1, data.length, sr);
    // Die Überblendung kann über 1 hinausgehen: neu auf die Zielspitze normieren.
    let max = 0;
    for (const v of data) max = Math.max(max, Math.abs(v));
    const scale = max > 0 ? AB_SOURCE_PEAK / max : 1;
    for (let i = 0; i < data.length; i++) data[i] = (data[i] ?? 0) * scale;
    buffer.copyToChannel(data, 0);
    this.noiseLoopBuffer = buffer;
    return buffer;
  }

  /**
   * Rendert einen Loop offline (zweimal hintereinander) und nimmt den zweiten Durchgang:
   * Er enthält das Ausklingen des ersten, so schließt die Schleife nahtlos.
   */
  async renderLoop(music: Musical, tempo: number): Promise<AudioBuffer> {
    const plan = render(music, { tempo });
    const sr = this.ctx.sampleRate;
    const length = Math.round(plan.duration * sr);
    const offline = new OfflineAudioContext(2, length * 2, sr);
    const engine = new AudioEngine(offline, {
      a4: this.a4,
      volumes: { music: 1, metronome: 1, feedback: 1 },
    });
    engine.play(plan, { at: 0 });
    engine.play(plan, { at: length / sr });
    const rendered = await offline.startRendering();
    const out = this.ctx.createBuffer(2, length, sr);
    let peak = 0;
    const channels = [0, 1].map((ch) => rendered.getChannelData(ch).slice(length, length * 2));
    for (const data of channels) for (const v of data) peak = Math.max(peak, Math.abs(v));
    const scale = peak > 0 ? AB_SOURCE_PEAK / peak : 1;
    channels.forEach((data, ch) => {
      for (let i = 0; i < data.length; i++) data[i] = (data[i] ?? 0) * scale;
      out.copyToChannel(data, ch);
    });
    return out;
  }

  /** Lautheit (K-bewertet, ohne Gating) einer Bearbeitung der Quelle in dB. */
  private async loudness(buffer: AudioBuffer, specs: readonly EffectSpec[]): Promise<number> {
    const offline = new OfflineAudioContext(2, buffer.length, buffer.sampleRate);
    const source = offline.createBufferSource();
    source.buffer = buffer;
    const { output } = connectEffects(offline, specs, source);
    kWeighting(offline, output).connect(offline.destination);
    source.start(0);
    const rendered = await offline.startRendering();
    // Die ersten 0,3 s auslassen: Kompressor und Hall schwingen sich ein.
    const skip = Math.min(rendered.length - 1, Math.round(0.3 * rendered.sampleRate));
    return meanSquareDb([0, 1].map((ch) => rendered.getChannelData(ch).subarray(skip)));
  }

  /** Bereitet einen Vergleich vor: Quelle erzeugen, bei Bedarf B an die Lautheit von A angleichen. */
  async prepareAB(task: AbTask): Promise<PreparedAB> {
    const buffer =
      task.source.kind === 'noise'
        ? this.noiseLoop()
        : await this.renderLoop(task.source.music, task.source.tempo);
    if (!task.matchLoudness) return { buffer, trims: { a: 1, b: 1 } };
    const [a, b] = await Promise.all([
      this.loudness(buffer, task.a),
      this.loudness(buffer, task.b),
    ]);
    return { buffer, trims: { a: 1, b: dbToGain(a - b) } };
  }

  /**
   * Spielt einen Vergleich: dieselbe Quelle läuft durch beide Bearbeitungen, umgeschaltet wird
   * mit kurzer Überblendung. Mit `steps` als fester Ablauf (A, B, A, B), sonst frei ab `side`.
   */
  playAB(
    prepared: PreparedAB,
    task: AbTask,
    options: { steps?: readonly AbStep[]; side?: AbSide; seconds?: number; at?: number } = {},
  ): AbHandle {
    const ctx = this.ctx;
    const start = options.at ?? ctx.currentTime + SCHEDULE_LEAD;
    const timeline = options.steps
      ? abTimeline(options.steps, start)
      : {
          switches: [{ time: start, side: options.side ?? 'a' }],
          end: start + Math.min(options.seconds ?? AB_MAX_SECONDS, AB_MAX_SECONDS),
        };
    const { switches } = timeline;
    let end = timeline.end;

    const source = ctx.createBufferSource();
    source.buffer = prepared.buffer;
    source.loop = true;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, start);
    out.gain.linearRampToValueAtTime(1, start + 0.02);
    out.gain.setValueAtTime(1, Math.max(start + 0.02, end - 0.04));
    out.gain.linearRampToValueAtTime(0, end);
    out.connect(this.buses.music);

    const nodes: AudioNode[] = [source, out];
    const gains = {} as Record<AbSide, GainNode>;
    const firstSide = switches[0]?.side ?? 'a';
    for (const side of ['a', 'b'] as const) {
      const chain = connectEffects(ctx, task[side], source);
      const trim = ctx.createGain();
      trim.gain.value = prepared.trims[side];
      const gate = ctx.createGain();
      gate.gain.setValueAtTime(side === firstSide ? 1 : 0, start);
      chain.output.connect(trim);
      trim.connect(gate);
      gate.connect(out);
      nodes.push(...chain.nodes, trim, gate);
      gains[side] = gate;
    }
    let current = firstSide;
    for (const s of switches.slice(1)) {
      if (s.side === current) continue;
      for (const side of ['a', 'b'] as const) {
        const param = gains[side].gain;
        param.setValueAtTime(side === current ? 1 : 0, s.time);
        param.linearRampToValueAtTime(side === s.side ? 1 : 0, s.time + AB_CROSSFADE);
      }
      current = s.side;
    }
    source.start(start);
    source.stop(end + 0.05);

    let manual: AbSide | null = null;
    let done = false;
    let resolve: (value: 'ended' | 'cancelled') => void = () => undefined;
    const finished = new Promise<'ended' | 'cancelled'>((r) => {
      resolve = r;
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const armTimer = () => {
      if (!isRealtime(ctx)) return;
      if (timer !== undefined) clearTimeout(timer);
      timer = setTimeout(
        () => {
          finish('ended');
        },
        Math.max(0, (end - ctx.currentTime) * 1000),
      );
    };
    const finish = (reason: 'ended' | 'cancelled') => {
      if (done) return;
      done = true;
      if (timer !== undefined) clearTimeout(timer);
      this.comparisons.delete(handle);
      resolve(reason);
      // Knoten erst nach dem Ausblenden trennen.
      const disconnect = () => {
        for (const node of nodes) node.disconnect();
      };
      if (isRealtime(ctx)) setTimeout(disconnect, 200);
    };

    const handle: AbHandle = {
      startTime: start,
      get endTime() {
        return end;
      },
      finished,
      switches,
      side: () => manual ?? abSideAt(switches, ctx.currentTime),
      setSide: (side) => {
        if (done || ctx.currentTime >= end - 0.06) return false;
        const now = Math.max(ctx.currentTime, start);
        for (const s of ['a', 'b'] as const) {
          const param = gains[s].gain;
          param.cancelScheduledValues(now);
          param.setValueAtTime(param.value, now);
          param.linearRampToValueAtTime(s === side ? 1 : 0, now + AB_CROSSFADE);
        }
        manual = side;
        // Freies Hören: Ende neu planen (eine Ausblendung, die schon läuft, wird zurückgenommen).
        end = now + AB_MAX_SECONDS;
        out.gain.cancelScheduledValues(now);
        out.gain.setValueAtTime(out.gain.value, now);
        out.gain.linearRampToValueAtTime(1, now + AB_CROSSFADE);
        out.gain.setValueAtTime(1, end - 0.04);
        out.gain.linearRampToValueAtTime(0, end);
        source.stop(end + 0.05);
        armTimer();
        return true;
      },
      cancel: () => {
        if (done) return;
        const now = ctx.currentTime;
        out.gain.cancelScheduledValues(now);
        out.gain.setValueAtTime(out.gain.value, now);
        out.gain.linearRampToValueAtTime(0, now + CANCEL_FADE);
        try {
          source.stop(now + CANCEL_FADE + 0.01);
        } catch {
          // Schon gestoppt.
        }
        finish('cancelled');
      },
    };
    this.comparisons.add(handle);
    this.sounded();
    armTimer();
    return handle;
  }

  /** Ton, der so lange klingt, bis `release()` gerufen wird (Klaviatur, MIDI). */
  noteOn(pitch: number, voice: PitchedVoice, vel = 0.8): HeldNote {
    const t = this.ctx.currentTime + 0.005;
    // Gehaltene Töne klingen bis zum Loslassen; zehn Minuten sind nur die Sicherheitsgrenze.
    const handle = this.instrument(voice).play(
      { time: t, dur: 600, freq: this.frequency(pitch), vel },
      this.buses.music,
    );
    this.held.add(handle);
    this.sounded();
    return {
      release: () => {
        if (!this.held.delete(handle)) return;
        handle.cancel(Math.max(this.ctx.currentTime, t + 0.01), RELEASE_FADE[voice]);
      },
    };
  }

  /**
   * Klingt gerade etwas, das von selbst weiterläuft (Abspielplan, Drone, Metronom, Vergleich)?
   * Gehaltene Tasten zählen nicht: Sie kommen mit einer Berührung (D-184).
   */
  isSounding(): boolean {
    return (
      this.active.size > 0 ||
      this.drones.size > 0 ||
      this.metronomes.size > 0 ||
      this.comparisons.size > 0
    );
  }

  /** Meldet einen Klangbeginn, damit der Bildschirm an bleibt (D-184); beim Rendern nicht. */
  private sounded(): void {
    if (isRealtime(this.ctx)) markSound();
  }

  /** Bricht alles ab, was gerade klingt (Pläne, gehaltene Töne, Drones, Metronome). */
  stopAll(): void {
    const now = this.ctx.currentTime;
    for (const entry of [...this.active]) {
      for (const v of entry.voices) v.cancel(now, CANCEL_FADE);
      entry.done = true;
      if (entry.timer !== undefined) clearTimeout(entry.timer);
      entry.resolve('cancelled');
    }
    this.active.clear();
    for (const handle of this.held) handle.cancel(now, CANCEL_FADE);
    this.held.clear();
    for (const drone of [...this.drones]) drone.stop();
    for (const metronome of [...this.metronomes]) metronome.stop();
    for (const comparison of [...this.comparisons]) comparison.cancel();
    for (const listener of [...this.stopListeners]) listener();
  }

  /** Benachrichtigt, wenn `stopAll()` gerufen wurde (z. B. damit die Oberfläche Schalter zurücksetzt). */
  onStopAll(listener: () => void): () => void {
    this.stopListeners.add(listener);
    return () => {
      this.stopListeners.delete(listener);
    };
  }

  /** Liegender Ton oder Klang, bis `stop()` gerufen wird. */
  startDrone(
    pitches: readonly number[],
    voice: Extract<PitchedVoice, 'sine' | 'organ' | 'pad'> = 'organ',
    vel = 0.5,
  ): DroneHandle {
    const t = this.ctx.currentTime + SCHEDULE_LEAD;
    const scale = pitches.length > 1 ? 1 / Math.sqrt(pitches.length) : 1;
    const inst = this.instrument(voice);
    const voices = pitches.map((pitch) =>
      inst.play(
        { time: t, dur: 3600, freq: this.frequency(pitch), vel, attack: 0.25, gain: scale },
        this.buses.music,
      ),
    );
    let stopped = false;
    const handle: DroneHandle = {
      stop: (fade = 0.3) => {
        if (stopped) return;
        stopped = true;
        const now = this.ctx.currentTime;
        for (const v of voices) v.cancel(now, fade);
        this.drones.delete(handle);
      },
    };
    this.drones.add(handle);
    this.sounded();
    return handle;
  }

  /** Metronom mit Lookahead-Scheduler. Änderungen wirken ab der nächsten Zählzeit. */
  startMetronome(
    initial: MetronomeConfig,
    onTick?: (tick: Tick, time: number) => void,
  ): MetronomeHandle {
    let config = initial;
    let bar = metronomeBar(config);
    let beatIndex = 0;
    let nextBeatTime = this.ctx.currentTime + SCHEDULE_LEAD;
    const scheduled: VoiceHandle[] = [];

    const schedule = () => {
      const horizon = this.ctx.currentTime + LOOKAHEAD;
      while (nextBeatTime < horizon) {
        const beatStart = bar.ticks.find((t) => t.beat === beatIndex && t.sub === 0)?.offset ?? 0;
        for (const tick of bar.ticks) {
          if (tick.beat !== beatIndex) continue;
          const time = nextBeatTime + (tick.offset - beatStart);
          scheduled.push(
            this.instrument(tick.voice).play(
              { time, dur: 0.02, freq: 1000, vel: tick.vel },
              this.buses.metronome,
            ),
          );
          onTick?.(tick, time);
        }
        nextBeatTime += bar.duration / config.beatsPerBar;
        beatIndex = (beatIndex + 1) % config.beatsPerBar;
      }
      // Bereits verklungene Stimmen vergessen.
      const now = this.ctx.currentTime;
      while (scheduled.length > 0 && (scheduled[0]?.end ?? 0) < now) scheduled.shift();
    };

    const ticker = new Ticker(schedule);
    const handle: MetronomeHandle = {
      get config() {
        return config;
      },
      update: (next) => {
        config = next;
        bar = metronomeBar(config);
        beatIndex = beatIndex % config.beatsPerBar;
      },
      stop: () => {
        ticker.stop();
        const now = this.ctx.currentTime;
        for (const v of scheduled) v.cancel(now);
        scheduled.length = 0;
        this.metronomes.delete(handle);
      },
    };
    this.metronomes.add(handle);
    this.sounded();
    ticker.start();
    return handle;
  }

  /**
   * Lädt die Klavier-Samples (einmalig). `fetchSample` liefert die Bytes einer Datei.
   * Fehlen einzelne Samples, springen Nachbarn ein; fehlen alle, bleibt das Synth-Klavier aktiv.
   */
  loadPiano(
    fetchSample: (name: string) => Promise<ArrayBuffer>,
    onProgress?: (loaded: number, total: number) => void,
  ): Promise<PianoState> {
    if (this.pianoLoad) return this.pianoLoad;
    this.pianoState = 'loading';
    const total = PIANO_SAMPLE_NAMES.length;
    let loaded = 0;
    onProgress?.(0, total);

    const loadOne = async ({
      name,
      midi,
    }: {
      name: string;
      midi: number;
    }): Promise<PianoSample | null> => {
      try {
        const bytes = await fetchSample(name);
        const buffer = await this.ctx.decodeAudioData(bytes);
        return { midi, buffer, offset: detectOnset(buffer) };
      } catch {
        return null;
      } finally {
        loaded += 1;
        onProgress?.(loaded, total);
      }
    };

    this.pianoLoad = (async () => {
      const results: (PianoSample | null)[] = [];
      const queue = [...PIANO_SAMPLE_NAMES];
      const workers = Array.from({ length: 4 }, async () => {
        for (let item = queue.shift(); item; item = queue.shift())
          results.push(await loadOne(item));
      });
      await Promise.all(workers);
      this.pianoSamples = results
        .filter((r): r is PianoSample => r !== null)
        .sort((a, b) => a.midi - b.midi);
      this.instruments.delete('piano');
      this.pianoState = this.pianoSamples.length > 0 ? 'ready' : 'fallback';
      return this.pianoState;
    })();
    return this.pianoLoad;
  }

  /** Wartet (höchstens `timeoutMs`) auf die Klavier-Samples, damit der erste Ton schon echt klingt. */
  whenPianoReady(timeoutMs = 3000): Promise<PianoState> {
    if (!this.pianoLoad || this.pianoState !== 'loading') return Promise.resolve(this.pianoState);
    return Promise.race([
      this.pianoLoad,
      new Promise<PianoState>((resolve) => {
        setTimeout(() => {
          resolve(this.pianoState);
        }, timeoutMs);
      }),
    ]);
  }

  /** Anzahl geladener Klavier-Samples. */
  get pianoSampleCount(): number {
    return this.pianoSamples.length;
  }

  /** Spitzenpegel des Ausgangs in dBFS (für die Pegelanzeige). */
  peakLevel(): number {
    const data = new Float32Array(this.analyser.fftSize);
    this.analyser.getFloatTimeDomainData(data);
    let peak = 0;
    for (const x of data) peak = Math.max(peak, Math.abs(x));
    return peak > 0 ? 20 * Math.log10(peak) : -Infinity;
  }

  /** Ausgabelatenz in Sekunden (soweit der Browser sie meldet). */
  latency(): { base: number; output: number; processing: number } {
    if (!isRealtime(this.ctx)) return { base: 0, output: 0, processing: LIMITER_DELAY };
    return {
      base: this.ctx.baseLatency,
      output: this.ctx.outputLatency || 0,
      processing: LIMITER_DELAY,
    };
  }
}

export function clampA4(hz: number): number {
  if (!Number.isFinite(hz)) return 440;
  return Math.min(466, Math.max(415, hz));
}

function defaultBus(voice: VoiceId): BusId {
  if (voice === 'cueRight' || voice === 'cueWrong' || voice === 'cueStreak' || voice === 'cueDone')
    return 'feedback';
  return voice === 'click' || voice === 'clickAccent' || voice === 'clickSub'
    ? 'metronome'
    : 'music';
}

function isRealtime(ctx: BaseAudioContext): ctx is AudioContext {
  return typeof AudioContext !== 'undefined' && ctx instanceof AudioContext;
}
