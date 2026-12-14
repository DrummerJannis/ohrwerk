import { Play, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AudioEngine, DroneHandle } from '@/audio/engine';
import { t } from '@/content/i18n';
import { midiOf } from '@/theory';
import { Button, Card, SegmentedControl, Select, Switch } from '@/ui/components';
import { useNoteNames } from '@/ui/hooks/useNoteNames';

const ROOTS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;
type DroneVoice = 'organ' | 'sine' | 'pad';

export function DroneCard({ engine }: { engine: AudioEngine }) {
  const names = useNoteNames();
  const [root, setRoot] = useState<string>('C');
  const [voice, setVoice] = useState<DroneVoice>('organ');
  const [fifth, setFifth] = useState(false);
  const [running, setRunning] = useState(false);
  const handle = useRef<DroneHandle | null>(null);

  // Läuft die Drone, folgt sie Änderungen sofort (kurzes Überblenden).
  useEffect(() => {
    if (!running) return;
    const base = midiOf(`${root}3`);
    const drone = engine.startDrone(fifth ? [base, base + 7] : [base], voice);
    handle.current = drone;
    return () => {
      drone.stop(0.15);
      if (handle.current === drone) handle.current = null;
    };
  }, [engine, running, root, voice, fifth]);

  useEffect(
    () =>
      engine.onStopAll(() => {
        setRunning(false);
      }),
    [engine],
  );

  return (
    <Card title={t('soundCheck.drone.title')} description={t('soundCheck.drone.description')}>
      <div className="flex flex-col gap-4">
        <Select
          label={t('soundCheck.drone.root')}
          options={ROOTS.map((pc) => ({ value: pc, label: names.pitchClass(pc) }))}
          value={root}
          onChange={setRoot}
        />
        <SegmentedControl
          label={t('soundCheck.drone.voice')}
          options={[
            { value: 'organ', label: t('voices.organ') },
            { value: 'sine', label: t('voices.sine') },
            { value: 'pad', label: t('voices.pad') },
          ]}
          value={voice}
          onChange={setVoice}
        />
        <Switch label={t('soundCheck.drone.fifth')} checked={fifth} onChange={setFifth} />
        <div>
          <Button
            variant="primary"
            icon={running ? <Square /> : <Play />}
            onClick={() => {
              setRunning((r) => !r);
            }}
          >
            {running ? t('soundCheck.drone.stop') : t('soundCheck.drone.start')}
          </Button>
        </div>
      </div>
    </Card>
  );
}
