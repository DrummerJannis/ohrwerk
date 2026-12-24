import { Play } from 'lucide-react';
import { useState } from 'react';
import { intervalMusical, render } from '@/audio/plan';
import { VOICE_RANGES } from '@/audio/types';
import { SEP, t } from '@/content/i18n';
import { intersectRanges, pickStart } from '@/generators/register';
import {
  INTERVALS,
  describeInterval,
  intervalDef,
  midiOf,
  spellInterval,
  type IntervalDirection,
  type IntervalId,
} from '@/theory';
import { Button, Card, SegmentedControl, Select } from '@/ui/components';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import type { SectionProps } from './shared';

export function IntervalsCard({ rng, voice, play }: Omit<SectionProps, 'engine'>) {
  const names = useNoteNames();
  const [id, setId] = useState<IntervalId>('k3');
  const [direction, setDirection] = useState<IntervalDirection>('up');
  const [last, setLast] = useState<string | null>(null);

  const playInterval = () => {
    const def = intervalDef(id);
    const range = intersectRanges(
      VOICE_RANGES[voice],
      voice === 'bass' ? { low: 28, high: 55 } : { low: 48, high: 81 },
    );
    if (!range) return;
    const extent = direction === 'down' ? { below: def.semitones } : { above: def.semitones };
    const start = pickStart(rng, range, extent);
    if (!start) return;
    const spelling = rng.pick([def.spelling, ...def.altSpellings]);
    const spelled = spellInterval(start, id, direction, spelling);
    play(
      render(intervalMusical(midiOf(spelled.low), midiOf(spelled.high), direction), {
        voice,
        tempo: 80,
      }),
    );
    const arrow = direction === 'harmonic' ? ' + ' : ' → ';
    setLast(
      `${names.note(spelled.first)}${arrow}${names.note(spelled.second)}${SEP}${describeInterval(spelling).long}`,
    );
  };

  return (
    <Card
      title={t('soundCheck.intervals.title')}
      description={t('soundCheck.intervals.description')}
    >
      <div className="flex flex-col gap-4">
        <Select
          label={t('soundCheck.intervals.interval')}
          options={INTERVALS.map((iv) => ({ value: iv.id, label: `${iv.long} (${iv.short})` }))}
          value={id}
          onChange={setId}
        />
        <SegmentedControl
          label={t('soundCheck.intervals.direction')}
          options={[
            { value: 'up', label: t('soundCheck.intervals.up') },
            { value: 'down', label: t('soundCheck.intervals.down') },
            { value: 'harmonic', label: t('soundCheck.intervals.harmonic') },
          ]}
          value={direction}
          onChange={setDirection}
        />
        <div>
          <Button variant="primary" icon={<Play />} onClick={playInterval}>
            {t('soundCheck.intervals.play')}
          </Button>
        </div>
      </div>
      <p className="mt-3 min-h-6 text-sm text-muted" aria-live="polite">
        {last ? t('soundCheck.lastPlayed', { value: last }) : null}
      </p>
    </Card>
  );
}
