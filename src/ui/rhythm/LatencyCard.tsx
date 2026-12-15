import { Timer, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Musical, MusicalNote } from '@/audio/plan';
import { t } from '@/content/i18n';
import { LATENCY_TEST, measureLatency, type LatencyMeasurement } from '@/exercises/rhythm/tapping';
import type { TapTask } from '@/exercises/types';
import { useSettings } from '@/state/settings-store';
import { TAP_INPUTS } from '@/theory/timing';
import { Button, Card } from '@/ui/components';
import { usePlayer } from '@/ui/session/use-player';
import { TapPad } from './TapPad';
import { useTapRecorder } from './use-tap-recorder';

/** Vier Klicks Einzähler, dann zwölf Klicks zum Mittappen (100 BPM). */
function latencyTask(): TapTask {
  const notes: MusicalNote[] = [];
  const total = LATENCY_TEST.countIn + LATENCY_TEST.clicks;
  for (let beat = 0; beat < total; beat++) {
    const accent = beat % 4 === 0;
    notes.push({
      beat,
      beats: 0.1,
      pitch: 60,
      voice: accent ? 'clickAccent' : 'click',
      bus: 'metronome',
      vel: beat < LATENCY_TEST.countIn ? 0.7 : accent ? 0.95 : 0.8,
    });
  }
  const backing: Musical = { notes, length: total };
  return {
    backing,
    tempo: LATENCY_TEST.tempo,
    from: LATENCY_TEST.countIn - 0.5,
    until: total,
    hands: 1,
    countIn: LATENCY_TEST.countIn,
  };
}

/** Einstellungen → Rhythmus: Tipp-Latenz je Eingabeart messen und verwalten. */
export function LatencyCard() {
  const player = usePlayer();
  const recorder = useTapRecorder(player.play, undefined);
  const saved = useSettings((s) => s.tapLatency);
  const setTapLatency = useSettings((s) => s.setTapLatency);
  const [result, setResult] = useState<LatencyMeasurement | null>(null);
  const running = recorder.state === 'countIn' || recorder.state === 'recording';

  const start = () => {
    setResult(null);
    recorder.reset();
    recorder.start(latencyTask(), (raw) => {
      const measured = measureLatency(raw);
      if (measured.ok) setTapLatency(measured.input, measured.medianMs);
      setResult(measured);
    });
  };

  const entries = TAP_INPUTS.filter((input) => saved[input] !== undefined);

  return (
    <div id="rhythmus">
      <Card title={t('settings.rhythm')} description={t('settings.rhythmIntro')}>
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted">{t('settings.latency.instructions')}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" icon={<Timer />} onClick={start} disabled={running}>
              {t('settings.latency.start')}
            </Button>
            <p className="text-sm font-medium tabular-nums" aria-live="polite">
              {recorder.state === 'countIn'
                ? t('session.tap.countIn', { beat: recorder.countBeat })
                : recorder.state === 'recording'
                  ? `${t('settings.latency.running')} ${t('session.tap.taps', { count: recorder.count })}`
                  : null}
            </p>
          </div>
          <TapPad hands={1} active={running} lastTap={recorder.lastTap} onTap={recorder.tap} />
          {result ? (
            <p role="status" className="text-sm">
              {result.ok
                ? t('settings.latency.result', {
                    value: result.medianMs,
                    input: t(`session.tap.inputs.${result.input}`),
                  })
                : result.reason === 'tooFew'
                  ? t('settings.latency.tooFew', { count: result.hits })
                  : t('settings.latency.unsteady', { sd: Math.round(result.sdMs) })}
            </p>
          ) : null}
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">{t('settings.latency.saved')}</h3>
            {entries.length === 0 ? (
              <p className="text-sm text-muted">{t('settings.latency.none')}</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {entries.map((input) => (
                  <li key={input} className="flex items-center justify-between gap-3 text-sm">
                    <span className="tabular-nums">
                      {t('settings.latency.value', {
                        input: t(`session.tap.inputs.${input}`),
                        value: saved[input] ?? 0,
                      })}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 />}
                      aria-label={t('settings.latency.remove', {
                        input: t(`session.tap.inputs.${input}`),
                      })}
                      onClick={() => setTapLatency(input, null)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
