import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { AudioEngine } from '@/audio/engine';
import { hasAudioSessionApi, isAppleMobile } from '@/audio/unlock';
import { t } from '@/content/i18n';
import { useAudio } from '@/state/audio-store';
import { useSettings } from '@/state/settings-store';
import { Card, Notice, ProgressBar } from '@/ui/components';
import { cx } from '@/ui/cx';

function LevelMeter({ engine }: { engine: AudioEngine }) {
  const [db, setDb] = useState(-Infinity);
  const held = useRef(-Infinity);

  useEffect(() => {
    let frame = 0;
    let last = 0;
    const loop = (now: number) => {
      const level = engine.peakLevel();
      held.current = Math.max(level, held.current - 0.6);
      if (now - last > 66) {
        last = now;
        setDb(held.current);
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [engine]);

  const clamped = Number.isFinite(db) ? Math.max(-60, Math.min(0, db)) : -60;
  const percent = ((clamped + 60) / 60) * 100;
  const text =
    Number.isFinite(db) && db > -60
      ? t('soundCheck.status.levelValue', { value: Math.round(db) })
      : t('soundCheck.status.silence');
  return (
    <div className="flex items-center gap-3">
      <div
        role="meter"
        aria-label={t('soundCheck.status.level')}
        aria-valuemin={-60}
        aria-valuemax={0}
        aria-valuenow={Math.round(clamped)}
        aria-valuetext={text}
        className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-3"
      >
        <div
          className={cx('h-full rounded-full', clamped > -3 ? 'bg-warning' : 'bg-success')}
          style={{ width: `${String(percent)}%` }}
        />
      </div>
      <span className="tabular w-24 text-right text-sm text-muted">{text}</span>
    </div>
  );
}

export function StatusCard({ engine, className }: { engine: AudioEngine; className?: string }) {
  const status = useAudio((s) => s.status);
  const piano = useAudio((s) => s.piano);
  const a4 = useSettings((s) => s.a4);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);

  useEffect(() => {
    const update = () => {
      const l = engine.latency();
      setLatencyMs(Math.round(((l.output || l.base) + l.processing) * 1000));
    };
    const first = setTimeout(update, 0);
    const id = setInterval(update, 2000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [engine]);

  const statusText =
    status === 'running'
      ? t('soundCheck.status.running')
      : status === 'interrupted'
        ? t('soundCheck.status.interrupted')
        : t('soundCheck.status.locked');

  const pianoText =
    piano.state === 'fallback'
      ? t('soundCheck.status.pianoFallback')
      : piano.state === 'ready'
        ? t('soundCheck.status.pianoReady', { total: piano.total })
        : t('soundCheck.status.pianoLoading', { loaded: piano.loaded, total: piano.total });

  return (
    <Card title={t('soundCheck.status.title')} className={className}>
      <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-muted">{t('soundCheck.status.audio')}</dt>
          <dd className="font-medium">{statusText}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">{t('soundCheck.status.tuning')}</dt>
          <dd className="font-medium">
            <Link
              to="/einstellungen"
              className="underline decoration-border underline-offset-4 hover:decoration-accent"
            >
              {t('soundCheck.status.tuningValue', { value: a4 })}
            </Link>
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted">{t('soundCheck.status.piano')}</dt>
          <dd>
            <span className="font-medium">{pianoText}</span>
            {piano.state === 'loading' || piano.state === 'idle' ? (
              <ProgressBar
                className="mt-2"
                label={t('soundCheck.status.piano')}
                value={piano.loaded}
                max={Math.max(1, piano.total)}
                valueText={pianoText}
              />
            ) : null}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted">{t('soundCheck.status.latency')}</dt>
          <dd>
            <span className="tabular font-medium">
              {latencyMs === null ? '–' : t('soundCheck.status.latencyValue', { value: latencyMs })}
            </span>
            <span className="mt-1 block text-sm text-muted">
              {t('soundCheck.status.latencyHint')}
            </span>
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="mb-1 text-sm text-muted">{t('soundCheck.status.level')}</dt>
          <dd>
            <LevelMeter engine={engine} />
          </dd>
        </div>
      </dl>
      {piano.state === 'fallback' ? (
        <Notice tone="warning" className="mt-4">
          {t('soundCheck.status.pianoFallback')}
        </Notice>
      ) : null}
      {isAppleMobile() && !hasAudioSessionApi() ? (
        <Notice tone="info" title={t('audio.muteSwitchTitle')} className="mt-4">
          {t('audio.muteSwitchText')}
        </Notice>
      ) : null}
    </Card>
  );
}
