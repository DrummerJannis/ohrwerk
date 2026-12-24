import { Music, Music2, Piano } from 'lucide-react';
import { useState } from 'react';
import { chordMusical, render, sequenceMusical, toneMusical } from '@/audio/plan';
import { PITCHED_VOICES, type PitchedVoice } from '@/audio/types';
import { SEP, t } from '@/content/i18n';
import { Button, Card, Select } from '@/ui/components';
import { VOICE_LABEL, type PlayFn } from './shared';

const SCALE = [0, 2, 4, 5, 7, 9, 11, 12, 11, 9, 7, 5, 4, 2, 0];

export function VoicesCard({
  voice,
  onVoiceChange,
  play,
}: {
  voice: PitchedVoice;
  onVoiceChange: (voice: PitchedVoice) => void;
  play: PlayFn;
}) {
  const [last, setLast] = useState<string | null>(null);
  const base = voice === 'bass' ? 36 : 60;
  const voiceName = t(VOICE_LABEL[voice]);

  return (
    <Card title={t('soundCheck.voices.title')} description={t('soundCheck.voices.description')}>
      <Select
        label={t('soundCheck.voices.label')}
        options={PITCHED_VOICES.map((v) => ({ value: v, label: t(VOICE_LABEL[v]) }))}
        value={voice}
        onChange={onVoiceChange}
      />
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          icon={<Music />}
          onClick={() => {
            play(render(toneMusical(base, 2), { voice, tempo: 90 }));
            setLast(`${voiceName}${SEP}${t('soundCheck.voices.tone')}`);
          }}
        >
          {t('soundCheck.voices.tone')}
        </Button>
        <Button
          icon={<Music2 />}
          onClick={() => {
            play(
              render(
                sequenceMusical(
                  SCALE.map((x) => base + x),
                  0.5,
                ),
                { voice, tempo: 100 },
              ),
            );
            setLast(`${voiceName}${SEP}${t('soundCheck.voices.scale')}`);
          }}
        >
          {t('soundCheck.voices.scale')}
        </Button>
        <Button
          icon={<Piano />}
          onClick={() => {
            const chord = voice === 'bass' ? [0, 7, 12] : [0, 4, 7, 12];
            play(
              render(
                chordMusical(
                  chord.map((x) => base + x),
                  3,
                ),
                { voice, tempo: 90 },
              ),
            );
            setLast(`${voiceName}${SEP}${t('soundCheck.voices.chord')}`);
          }}
        >
          {t('soundCheck.voices.chord')}
        </Button>
      </div>
      <p className="mt-3 min-h-6 text-sm text-muted" aria-live="polite">
        {last ? t('soundCheck.lastPlayed', { value: last }) : null}
      </p>
    </Card>
  );
}
