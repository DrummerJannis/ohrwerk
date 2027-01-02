/**
 * Mikrofon: Zugriff ohne Filter (Echo-, Rausch- und Pegelautomatik aus, sonst verbiegen sie die
 * Tonhöhe), Analyser ohne Verbindung zum Ausgang (keine Rückkopplung), Tonhöhe ca. 60-mal pro
 * Sekunde und eine Aufnahme zum Anhören, die nur in der Sitzung lebt.
 */

import { markVoice } from '../activity';
import { setAudioSessionType } from '../unlock';
import { hzToMidi, type PitchFrame } from './analysis';
import { createDetector, FRAME_SIZE, type DetectorOptions } from './detector';

export type MicError = 'unsupported' | 'denied' | 'notFound' | 'failed';

export class MicAccessError extends Error {
  readonly kind: MicError;
  constructor(kind: MicError) {
    super(`Mikrofon: ${kind}`);
    this.name = 'MicAccessError';
    this.kind = kind;
  }
}

export function isMicSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  // Ohne sicheren Kontext (https) fehlt `mediaDevices` ganz.
  const devices = (navigator as { mediaDevices?: MediaDevices }).mediaDevices;
  return typeof devices?.getUserMedia === 'function';
}

export interface MicSession {
  readonly ctx: AudioContext;
  readonly stream: MediaStream;
  readonly analyser: AnalyserNode;
  /**
   * Geschätzte Verzögerung (Sekunden) vom gehörten Klang bis zum gemessenen Gesang: Ausgabe-
   * und Eingabelatenz plus halbes Messfenster. Wird bei Aufgaben mit Metronom abgezogen.
   */
  readonly delay: number;
  close(): void;
}

function errorKind(error: unknown): MicError {
  const name = error instanceof DOMException || error instanceof Error ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'notFound';
  return 'failed';
}

/**
 * Öffnet das Mikrofon am Kontext der Audio-Engine. Auf dem iPhone wechselt die Audio-Session
 * dafür auf „play-and-record“ und beim Schließen zurück auf „playback“.
 */
export async function openMic(ctx: AudioContext): Promise<MicSession> {
  if (!isMicSupported()) throw new MicAccessError('unsupported');
  setAudioSessionType('play-and-record');
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch (error) {
    setAudioSessionType('playback');
    throw new MicAccessError(errorKind(error));
  }
  if (ctx.state !== 'running') await ctx.resume().catch(() => undefined);
  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = FRAME_SIZE;
  analyser.smoothingTimeConstant = 0;
  source.connect(analyser);
  const track = stream.getAudioTracks()[0];
  // `latency` kennt Chrome, steht aber (noch) nicht in den DOM-Typen.
  const settings: (MediaTrackSettings & { latency?: number }) | undefined = track?.getSettings();
  const inputLatency = typeof settings?.latency === 'number' ? settings.latency : 0;
  const outputLatency = (ctx.outputLatency || 0) + (ctx.baseLatency || 0);
  let open = true;
  return {
    ctx,
    stream,
    analyser,
    delay: inputLatency + outputLatency + FRAME_SIZE / 2 / ctx.sampleRate,
    close() {
      if (!open) return;
      open = false;
      source.disconnect();
      analyser.disconnect();
      for (const t of stream.getTracks()) t.stop();
      setAudioSessionType('playback');
    },
  };
}

export interface LiveFrame extends PitchFrame {
  /** Pegel (RMS 0–1) für die Pegelanzeige. */
  level: number;
}

/**
 * Misst laufend die Tonhöhe (je Bildschirmbild, ca. 60/s). Zeiten in Sekunden auf der
 * Audio-Uhr des Kontexts. Gibt eine Funktion zum Beenden zurück.
 */
export function trackMic(
  session: MicSession,
  onFrame: (frame: LiveFrame) => void,
  options: DetectorOptions & { a4?: number } = {},
): () => void {
  const detector = createDetector(FRAME_SIZE, options);
  const buffer = new Float32Array(FRAME_SIZE);
  let frame = 0;
  let last = -1;
  const tick = () => {
    frame = requestAnimationFrame(tick);
    const now = session.ctx.currentTime;
    if (now === last) return;
    last = now;
    session.analyser.getFloatTimeDomainData(buffer);
    const found = detector.detect(buffer, session.ctx.sampleRate);
    // Wer singt, berührt den Bildschirm nicht: Ein gehörter Ton hält ihn an (D-184).
    if (found) markVoice();
    onFrame({
      t: now,
      midi: found ? hzToMidi(found.hz, options.a4) : null,
      level: detector.level(buffer),
    });
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

export interface Take {
  stop(): Promise<string | null>;
}

/** Nimmt den Gesang auf (zum Anhören); liefert eine Blob-URL oder null ohne MediaRecorder. */
export function recordTake(session: MicSession): Take {
  if (typeof MediaRecorder === 'undefined') return { stop: () => Promise.resolve(null) };
  const chunks: Blob[] = [];
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(session.stream);
  } catch {
    return { stop: () => Promise.resolve(null) };
  }
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };
  recorder.start();
  return {
    stop: () =>
      new Promise((resolve) => {
        if (recorder.state === 'inactive') {
          resolve(null);
          return;
        }
        recorder.onstop = () => {
          resolve(
            chunks.length > 0
              ? URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }))
              : null,
          );
        };
        recorder.stop();
      }),
  };
}
