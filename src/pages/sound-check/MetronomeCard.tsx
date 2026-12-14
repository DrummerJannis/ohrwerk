import { Play, Square } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { AudioEngine, MetronomeHandle } from '@/audio/engine';
import {
  METERS,
  TEMPO_LIMITS,
  type MeterId,
  type MetronomeConfig,
  type MetronomeSound,
} from '@/audio/metronome-pattern';
import { t } from '@/content/i18n';
import { Button, Card, SegmentedControl, Select, Slider, Switch } from '@/ui/components';
import { cx } from '@/ui/cx';

type Subdivision = MetronomeConfig['subdivision'];

export function MetronomeCard({ engine, className }: { engine: AudioEngine; className?: string }) {
  const [tempo, setTempo] = useState(90);
  const [meterId, setMeterId] = useState<MeterId>('4/4');
  const [subdivision, setSubdivision] = useState<Subdivision>(1);
  const [accent, setAccent] = useState(true);
  const [swing, setSwing] = useState(0);
  const [sound, setSound] = useState<MetronomeSound>('click');
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState<number | null>(null);
  const handle = useRef<MetronomeHandle | null>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const meter = METERS.find((m) => m.id === meterId) ?? METERS[2];
  const config = useMemo<MetronomeConfig>(() => {
    const base: MetronomeConfig = {
      tempo,
      beatsPerBar: meter.beatsPerBar,
      subdivision,
      accent,
      swing,
      sound,
    };
    return 'grouping' in meter ? { ...base, grouping: meter.grouping } : base;
  }, [tempo, meter, subdivision, accent, swing, sound]);

  const stop = () => {
    handle.current?.stop();
    handle.current = null;
    for (const id of timers.current) clearTimeout(id);
    timers.current.clear();
    setRunning(false);
    setBeat(null);
  };

  const start = () => {
    const latency = engine.latency();
    const delay = (latency.output || latency.base) + latency.processing;
    handle.current = engine.startMetronome(config, (tick, time) => {
      if (tick.sub !== 0) return;
      const id = setTimeout(
        () => {
          timers.current.delete(id);
          setBeat(tick.beat);
        },
        Math.max(0, (time - engine.now() + delay) * 1000),
      );
      timers.current.add(id);
    });
    setRunning(true);
  };

  // Änderungen sofort an das laufende Metronom geben.
  useEffect(() => {
    handle.current?.update(config);
  }, [config]);

  // „Alles stoppen“ und Verlassen der Seite.
  const stopRef = useRef(stop);
  useEffect(() => {
    stopRef.current = stop;
  });
  useEffect(() => {
    const unsubscribe = engine.onStopAll(() => {
      stopRef.current();
    });
    return () => {
      unsubscribe();
      stopRef.current();
    };
  }, [engine]);

  const swingAvailable = subdivision === 2 || subdivision === 4;

  return (
    <Card title={t('soundCheck.metronome.title')} className={className}>
      <div className="flex flex-col gap-5">
        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
          <div className="flex flex-col gap-4">
            <Slider
              label={t('soundCheck.metronome.tempo')}
              value={tempo}
              min={TEMPO_LIMITS.min}
              max={TEMPO_LIMITS.max}
              step={1}
              onChange={setTempo}
              formatValue={(v) => t('soundCheck.metronome.tempoValue', { value: v })}
            />
            <div className="grid grid-cols-2 gap-4">
              <Select
                label={t('soundCheck.metronome.meter')}
                options={METERS.map((m) => ({ value: m.id, label: m.id }))}
                value={meterId}
                onChange={setMeterId}
              />
              <Select
                label={t('soundCheck.metronome.sound')}
                options={[
                  { value: 'click', label: t('soundCheck.metronome.soundClick') },
                  { value: 'woodblock', label: t('soundCheck.metronome.soundWoodblock') },
                  { value: 'hihat', label: t('soundCheck.metronome.soundHihat') },
                ]}
                value={sound}
                onChange={setSound}
              />
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <SegmentedControl
              label={t('soundCheck.metronome.subdivision')}
              options={[
                { value: '1', label: t('soundCheck.metronome.sub1') },
                { value: '2', label: t('soundCheck.metronome.sub2') },
                { value: '3', label: t('soundCheck.metronome.sub3') },
                { value: '4', label: t('soundCheck.metronome.sub4') },
              ]}
              value={String(subdivision) as '1' | '2' | '3' | '4'}
              onChange={(v) => {
                setSubdivision(Number(v) as Subdivision);
              }}
            />
            <Switch
              label={t('soundCheck.metronome.accent')}
              checked={accent}
              onChange={setAccent}
            />
            <Slider
              label={t('soundCheck.metronome.swing')}
              value={swing}
              min={0}
              max={1}
              step={0.05}
              onChange={setSwing}
              disabled={!swingAvailable}
              formatValue={(v) => t('common.percent', { value: Math.round(v * 100) })}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {running ? (
            <Button variant="primary" icon={<Square />} onClick={stop}>
              {t('soundCheck.metronome.stop')}
            </Button>
          ) : (
            <Button variant="primary" icon={<Play />} onClick={start}>
              {t('soundCheck.metronome.start')}
            </Button>
          )}
          <div aria-hidden="true" className="flex flex-wrap gap-1.5">
            {Array.from({ length: config.beatsPerBar }, (_, i) => (
              <span
                key={i}
                className={cx(
                  'size-3.5 rounded-full border',
                  beat === i ? 'border-accent bg-accent' : 'border-border-strong bg-surface-3',
                  i === 0 && accent && 'ring-2 ring-accent/30',
                )}
              />
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
