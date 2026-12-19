import { Square } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import type { PlaybackHandle } from '@/audio/engine';
import type { PlaybackPlan } from '@/audio/plan';
import type { PitchedVoice } from '@/audio/types';
import { t } from '@/content/i18n';
import { createRng, randomSeed } from '@/generators/rng';
import { useSettings } from '@/state/settings-store';
import { AudioGate } from '@/ui/audio/AudioGate';
import { useEngine } from '@/ui/audio/use-audio';
import { usePlaybackHighlight } from '@/ui/audio/use-playback-highlight';
import { Button } from '@/ui/components';
import { BackLink } from '@/ui/layout/BackLink';
import { PageHeader } from '@/ui/layout/PageHeader';
import { CadencesCard } from './CadencesCard';
import { ChordsCard } from './ChordsCard';
import { DroneCard } from './DroneCard';
import { IntervalsCard } from './IntervalsCard';
import { KeyboardCard } from './KeyboardCard';
import { MetronomeCard } from './MetronomeCard';
import { NoiseCard } from './NoiseCard';
import { StatusCard } from './StatusCard';
import { VoicesCard } from './VoicesCard';

export function SoundCheckPage() {
  const defaultVoice = useSettings((s) => s.defaultVoice);
  const [voice, setVoice] = useState<PitchedVoice>(defaultVoice);
  const [handle, setHandle] = useState<PlaybackHandle | null>(null);
  const current = useRef<PlaybackHandle | null>(null);
  const engine = useEngine();
  const rng = useMemo(() => createRng(randomSeed()), []);
  const highlight = usePlaybackHighlight(engine, handle);

  const play = useCallback(
    (plan: PlaybackPlan, planVoice: PitchedVoice = voice) => {
      if (!engine) return;
      current.current?.cancel();
      const start = () => {
        const h = engine.play(plan);
        current.current = h;
        setHandle(h);
      };
      // Beim allerersten Klavierton kurz auf die Samples warten.
      if (planVoice === 'piano' && engine.pianoState === 'loading')
        void engine.whenPianoReady().then(start);
      else start();
    },
    [engine, voice],
  );

  return (
    <>
      <BackLink to="/ueben" label={t('practice.title')} />
      <PageHeader
        title={t('soundCheck.title')}
        intro={t('soundCheck.intro')}
        actions={
          <Button
            icon={<Square />}
            disabled={!engine}
            onClick={() => {
              engine?.stopAll();
              current.current = null;
              setHandle(null);
            }}
          >
            {t('soundCheck.stopAll')}
          </Button>
        }
      />
      <AudioGate>
        {engine ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <StatusCard engine={engine} className="lg:col-span-2" />
            <VoicesCard voice={voice} onVoiceChange={setVoice} play={play} />
            <IntervalsCard rng={rng} voice={voice} play={play} />
            <KeyboardCard
              engine={engine}
              voice={voice}
              sounding={highlight.pitches}
              className="lg:col-span-2"
            />
            <ChordsCard rng={rng} voice={voice} play={play} />
            <CadencesCard rng={rng} voice={voice} play={play} activeTags={highlight.tags} />
            <MetronomeCard engine={engine} className="lg:col-span-2" />
            <DroneCard engine={engine} />
            <NoiseCard play={play} />
          </div>
        ) : (
          <SoundCheckPlaceholder />
        )}
      </AudioGate>
    </>
  );
}

/** Platzhalter unter dem Start-Hinweis, damit die Seite nicht leer wirkt. */
function SoundCheckPlaceholder() {
  return (
    <div aria-hidden="true" className="grid gap-4 lg:grid-cols-2">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-56 rounded-card border border-border bg-surface" />
      ))}
    </div>
  );
}
