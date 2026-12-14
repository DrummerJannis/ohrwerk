import { AudioWaveform } from 'lucide-react';
import { t } from '@/content/i18n';
import { Button, Card } from '@/ui/components';
import type { PlayFn } from './shared';

export function NoiseCard({ play }: { play: PlayFn }) {
  return (
    <Card title={t('soundCheck.noise.title')} description={t('soundCheck.noise.description')}>
      <div className="flex flex-wrap gap-2">
        {(['noisePink', 'noiseWhite'] as const).map((voice) => (
          <Button
            key={voice}
            icon={<AudioWaveform />}
            onClick={() => {
              play({ duration: 2, events: [{ at: 0, dur: 2, pitch: 60, vel: 0.8, voice }] });
            }}
          >
            {voice === 'noisePink' ? t('soundCheck.noise.pink') : t('soundCheck.noise.white')}
          </Button>
        ))}
      </div>
    </Card>
  );
}
