import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { AudioEngine, HeldNote } from '@/audio/engine';
import { velocityGain } from '@/audio/midi/messages';
import type { PitchedVoice } from '@/audio/types';
import { t } from '@/content/i18n';
import { Card, IconButton, Switch } from '@/ui/components';
import { PianoKeyboard, type KeyMark } from '@/ui/components/PianoKeyboard';
import { useSettings } from '@/state/settings-store';
import { useNoteNames } from '@/ui/hooks/useNoteNames';

const SPAN = 36;
const LOWEST = 21;
const HIGHEST = 108;

export function KeyboardCard({
  engine,
  voice,
  sounding,
  className,
}: {
  engine: AudioEngine;
  voice: PitchedVoice;
  sounding: ReadonlySet<number>;
  className?: string;
}) {
  const names = useNoteNames();
  const [low, setLow] = useState(48);
  const [allLabels, setAllLabels] = useState(false);
  const held = useRef(new Map<number, HeldNote>());
  const midiSound = useSettings((s) => s.midiSound);
  const high = Math.min(HIGHEST, low + SPAN);

  useEffect(() => {
    const notes = held.current;
    return () => {
      for (const note of notes.values()) note.release();
      notes.clear();
    };
  }, []);

  const marks = useMemo(() => {
    const map = new Map<number, KeyMark>();
    for (const p of sounding) map.set(p, 'active');
    return map;
  }, [sounding]);

  return (
    <Card
      title={t('soundCheck.keyboard.title')}
      description={t('keyboard.hint')}
      className={className}
      actions={
        <div className="flex gap-1">
          <IconButton
            label={t('keyboard.octaveDown')}
            icon={<ChevronLeft />}
            disabled={low - 12 < LOWEST - 3}
            onClick={() => {
              setLow((l) => Math.max(LOWEST, l - 12));
            }}
          />
          <IconButton
            label={t('keyboard.octaveUp')}
            icon={<ChevronRight />}
            disabled={low + 12 + SPAN > HIGHEST}
            onClick={() => {
              setLow((l) => Math.min(HIGHEST - SPAN, l + 12));
            }}
          />
        </div>
      }
    >
      <PianoKeyboard
        low={low}
        high={high}
        label={t('keyboard.label')}
        labelFor={names.midi}
        showLabels={allLabels ? 'all' : 'c'}
        marks={marks}
        centerOn={low + 12}
        onNoteOn={(midi, from) => {
          held.current.get(midi)?.release();
          held.current.delete(midi);
          if (from && !midiSound) return;
          const vel = from ? velocityGain(from.velocity) : undefined;
          held.current.set(midi, engine.noteOn(midi, voice, vel));
        }}
        onNoteOff={(midi) => {
          held.current.get(midi)?.release();
          held.current.delete(midi);
        }}
      />
      <Switch
        className="mt-4"
        label={t('keyboard.labels')}
        checked={allLabels}
        onChange={setAllLabels}
      />
    </Card>
  );
}
