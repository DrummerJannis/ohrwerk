import { create } from 'zustand';
import { AudioEngine, type PianoState } from '@/audio/engine';
import { createUnlockedContext, isWebAudioSupported, primeContext } from '@/audio/unlock';
import { useSettings } from './settings-store';

export type AudioStatus = 'locked' | 'running' | 'interrupted' | 'unsupported' | 'error';

interface AudioState {
  status: AudioStatus;
  piano: { state: PianoState; loaded: number; total: number };
  /** Muss synchron in einem Klick-/Tipp-Handler aufgerufen werden. */
  unlock: () => void;
  /** Nach einer Unterbrechung (Anruf, Hintergrund) im Tipp-Handler fortsetzen. */
  resume: () => void;
}

let engine: AudioEngine | null = null;

/** Die laufende Engine oder null, solange Audio gesperrt ist. */
export function getEngine(): AudioEngine | null {
  return engine;
}

function sampleUrl(name: string): string {
  return `${import.meta.env.BASE_URL}samples/piano/${name}.mp3`;
}

async function fetchSample(name: string): Promise<ArrayBuffer> {
  const res = await fetch(sampleUrl(name));
  if (!res.ok) throw new Error(`${name}: HTTP ${String(res.status)}`);
  return res.arrayBuffer();
}

export const useAudio = create<AudioState>()((set, get) => ({
  status: isWebAudioSupported() ? 'locked' : 'unsupported',
  piano: { state: 'idle', loaded: 0, total: 0 },

  unlock: () => {
    if (engine) {
      get().resume();
      return;
    }
    if (!isWebAudioSupported()) {
      set({ status: 'unsupported' });
      return;
    }
    let ctx: AudioContext;
    try {
      ctx = createUnlockedContext();
    } catch {
      set({ status: 'error' });
      return;
    }
    const settings = useSettings.getState();
    const created = new AudioEngine(ctx, { a4: settings.a4, volumes: settings.volumes });
    engine = created;
    set({ status: 'running' });

    ctx.addEventListener('statechange', () => {
      // „interrupted“ gibt es nur in Safari (Anruf, Siri, andere App).
      const state = ctx.state;
      if (state === 'running') set({ status: 'running' });
      else if (state === 'suspended' || state === 'interrupted') set({ status: 'interrupted' });
    });

    void created
      .loadPiano(fetchSample, (loaded, total) => {
        set({ piano: { state: 'loading', loaded, total } });
      })
      .then((state) => {
        set((s) => ({ piano: { ...s.piano, state } }));
      });
  },

  resume: () => {
    if (!engine) return;
    const ctx = engine.ctx as AudioContext;
    primeContext(ctx);
    if (ctx.state === 'running') set({ status: 'running' });
  },
}));

/** Nur für Tests: Engine zurücksetzen. */
export function resetAudioForTests(): void {
  engine = null;
  useAudio.setState({
    status: isWebAudioSupported() ? 'locked' : 'unsupported',
    piano: { state: 'idle', loaded: 0, total: 0 },
  });
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !engine) return;
    const ctx = engine.ctx as AudioContext;
    if (ctx.state !== 'running') useAudio.setState({ status: 'interrupted' });
  });
}

// Einstellungen live an die Engine weitergeben.
useSettings.subscribe((s, prev) => {
  if (!engine) return;
  if (s.a4 !== prev.a4) engine.setA4(s.a4);
  if (s.volumes !== prev.volumes) {
    for (const bus of ['music', 'metronome', 'feedback'] as const) {
      if (s.volumes[bus] !== prev.volumes[bus]) engine.setVolume(bus, s.volumes[bus]);
    }
  }
});
