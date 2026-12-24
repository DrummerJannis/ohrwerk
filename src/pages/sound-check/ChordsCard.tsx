import { Play } from 'lucide-react';
import { useState } from 'react';
import { chordMusical, render } from '@/audio/plan';
import { SEP, t } from '@/content/i18n';
import {
  CHORD_TYPES,
  chordNotes,
  chordSymbol,
  chordType,
  inversionName,
  invert,
  midiOf,
  pitchClassOf,
  type ChordTypeId,
  type NoteName,
} from '@/theory';
import { Button, Card, SegmentedControl, Select } from '@/ui/components';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import type { SectionProps } from './shared';

const ROOTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;
type Style = 'together' | 'arpeggio' | 'strum';

export function ChordsCard({ rng, voice, play }: Omit<SectionProps, 'engine'>) {
  const names = useNoteNames();
  const [type, setType] = useState<ChordTypeId>('dur');
  const [inversion, setInversion] = useState(0);
  const [style, setStyle] = useState<Style>('together');
  const [last, setLast] = useState<string | null>(null);

  const count = chordType(type).intervals.length;
  const effectiveInversion = Math.min(inversion, count - 1);
  const [low, high] = voice === 'bass' ? [28, 62] : [48, 81];

  const playChord = () => {
    const options: { root: string; notes: NoteName[] }[] = [];
    for (const root of ROOTS) {
      for (let oct = 1; oct <= 5; oct++) {
        const notes = invert(chordNotes(`${root}${String(oct)}`, type), effectiveInversion);
        const midis = notes.map(midiOf);
        if (Math.min(...midis) >= low && Math.max(...midis) <= high) options.push({ root, notes });
      }
    }
    if (options.length === 0) return;
    const { root, notes } = rng.pick(options);
    const bass = pitchClassOf(notes[0] ?? 'C4');
    play(
      render(chordMusical(notes.map(midiOf), 2.5), {
        voice,
        tempo: 80,
        arpeggiate: style === 'arpeggio',
        strum: style === 'strum',
      }),
    );
    setLast(
      `${names.chord(root, type, effectiveInversion > 0 ? bass : undefined)}${SEP}${notes.map(names.note).join(' ')}`,
    );
  };

  return (
    <Card title={t('soundCheck.chords.title')} description={t('soundCheck.chords.description')}>
      <div className="flex flex-col gap-4">
        <Select
          label={t('soundCheck.chords.type')}
          options={CHORD_TYPES.map((c) => ({
            value: c.id,
            label: `${chordSymbol('C', c.id, 'intl')} – ${c.name}`,
          }))}
          value={type}
          onChange={setType}
        />
        <Select
          label={t('soundCheck.chords.inversion')}
          options={Array.from({ length: count }, (_, i) => ({
            value: String(i),
            label: inversionName(i, count),
          }))}
          value={String(effectiveInversion)}
          onChange={(v) => {
            setInversion(Number(v));
          }}
        />
        <SegmentedControl
          label={t('soundCheck.chords.style')}
          options={[
            { value: 'together', label: t('soundCheck.chords.together') },
            { value: 'arpeggio', label: t('soundCheck.chords.arpeggio') },
            { value: 'strum', label: t('soundCheck.chords.strum') },
          ]}
          value={style}
          onChange={setStyle}
        />
        <div>
          <Button variant="primary" icon={<Play />} onClick={playChord}>
            {t('soundCheck.chords.play')}
          </Button>
        </div>
      </div>
      <p className="mt-3 min-h-6 text-sm text-muted" aria-live="polite">
        {last ? t('soundCheck.lastPlayed', { value: last }) : null}
      </p>
    </Card>
  );
}
