import { AudioLines, ArrowDown, ArrowUp, Play, RotateCcw, X } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useRef, useState } from 'react';
import { t } from '@/content/i18n';
import { db } from '@/data/db';
import { addMeasurement } from '@/data/repos';
import { twoTones } from '@/exercises/pitch/shared';
import { createRng, type Rng } from '@/generators/rng';
import { newSeed } from '@/learning/courses/session-spec';
import {
  createStaircase,
  staircaseProgress,
  staircaseThreshold,
  stepStaircase,
  STAIRCASE_MAX_REVERSALS,
  type StaircaseState,
} from '@/learning/staircase';
import { AudioGate } from '@/ui/audio/AudioGate';
import { useEngine } from '@/ui/audio/use-audio';
import { Button, Card, Kbd, Notice, ProgressBar } from '@/ui/components';
import { cx } from '@/ui/cx';
import { BackLink } from '@/ui/layout/BackLink';
import { PageHeader } from '@/ui/layout/PageHeader';
import { isDebug, isShortcutEvent, targetHandlesActivation } from '@/ui/session/keys';
import { usePlayer } from '@/ui/session/use-player';

type Answer = 'lower' | 'higher';

interface Trial {
  base: number;
  up: boolean;
}

/** Tiefster und höchster Grundton der Messung (MIDI). */
const BASE_LOW = 57;
const BASE_HIGH = 69;
const TIMING = {
  normal: { feedbackMs: 600, startDelayMs: 400, tempo: 90 },
  // Nur mit Debug-Schalter (Browser-Tests): gleiche Abläufe, kürzere Pausen und Töne.
  fast: { feedbackMs: 80, startDelayMs: 50, tempo: 480 },
} as const;

function newTrial(rng: Rng): Trial {
  return { base: rng.int(BASE_LOW, BASE_HIGH), up: rng.chance(0.5) };
}

function levelOf(cents: number): 'fine' | 'good' | 'average' | 'coarse' {
  if (cents < 10) return 'fine';
  if (cents < 25) return 'good';
  if (cents < 60) return 'average';
  return 'coarse';
}

function History() {
  const rows = useLiveQuery(
    () => db.measurements.where('kind').equals('pitchThreshold').reverse().sortBy('at'),
    [],
  );
  return (
    <Card title={t('threshold.history')}>
      {rows && rows.length > 0 ? (
        <ul className="flex flex-col gap-1 text-sm tabular-nums">
          {rows.slice(0, 10).map((row) => (
            <li key={row.id}>
              {t('threshold.historyItem', {
                date: new Date(row.at).toLocaleDateString('de-DE'),
                cents: Math.round(row.value),
              })}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">{t('threshold.historyEmpty')}</p>
      )}
    </Card>
  );
}

function Measurement({
  onDone,
  onQuit,
}: {
  onDone: (state: StaircaseState) => void;
  onQuit: () => void;
}) {
  const player = usePlayer();
  // Erst abspielen, wenn Ton entsperrt ist: Ein Abspielen ohne Tipp würde den Ton
  // außerhalb einer Geste starten (auf dem iPhone dann stumm) und die Sperre überspringen.
  const engine = useEngine();
  const [rng] = useState(() => createRng(newSeed(Math.random)));
  const [state, setState] = useState(createStaircase);
  const [trial, setTrial] = useState(() => newTrial(rng));
  const [ready, setReady] = useState(false);
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const [debug] = useState(isDebug);
  const timing = debug ? TIMING.fast : TIMING.normal;
  const timer = useRef<number | null>(null);

  const play = useCallback(() => {
    const second = trial.base + ((trial.up ? 1 : -1) * state.cents) / 100;
    const handle = player.play(twoTones(trial.base, second), {
      voice: 'sine',
      tempo: timing.tempo,
    });
    if (!handle) {
      setReady(true);
      return;
    }
    void handle.finished.then(() => setReady(true));
  }, [player, trial, state.cents, timing.tempo]);

  const hasEngine = engine !== null;
  useEffect(() => {
    if (!hasEngine) return;
    const id = window.setTimeout(play, timing.startDelayMs);
    return () => window.clearTimeout(id);
    // Nur bei einem neuen Durchgang (oder sobald Ton da ist) automatisch abspielen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trial, hasEngine]);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const answer = useCallback(
    (value: Answer) => {
      if (!ready || feedback !== null) return;
      const correct = (value === 'higher') === trial.up;
      player.stop();
      setFeedback(correct);
      timer.current = window.setTimeout(() => {
        const next = stepStaircase(state, correct);
        setFeedback(null);
        setReady(false);
        if (next.done) {
          onDone(next);
          return;
        }
        setState(next);
        setTrial(newTrial(rng));
      }, timing.feedbackMs);
    },
    [ready, feedback, trial.up, player, state, onDone, rng, timing.feedbackMs],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isShortcutEvent(event)) return;
      if (event.code === 'Space') {
        if (targetHandlesActivation(event.target)) return;
        event.preventDefault();
        play();
      } else if (event.code === 'Digit1' || event.code === 'ArrowDown') {
        event.preventDefault();
        answer('lower');
      } else if (event.code === 'Digit2' || event.code === 'ArrowUp') {
        event.preventDefault();
        answer('higher');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [answer, play]);

  const options: { value: Answer; label: string; icon: typeof ArrowDown; key: string }[] = [
    { value: 'lower', label: t('threshold.lower'), icon: ArrowDown, key: '1' },
    { value: 'higher', label: t('threshold.higher'), icon: ArrowUp, key: '2' },
  ];

  return (
    <div className="flex flex-col gap-6" data-cents={debug ? state.cents : undefined}>
      <div>
        <p className="mb-2 text-sm text-muted tabular-nums">
          {t('threshold.progress', {
            trial: state.trials.length + 1,
            reversals: state.reversals.length,
            max: STAIRCASE_MAX_REVERSALS,
          })}
        </p>
        <ProgressBar
          value={Math.round(staircaseProgress(state) * 100)}
          label={t('threshold.progressLabel')}
        />
      </div>
      <div className="flex flex-col items-center gap-4 text-center">
        <p className="text-lg font-medium">{t('threshold.prompt')}</p>
        <button
          type="button"
          onClick={play}
          aria-keyshortcuts="Space"
          aria-label={t('session.replay')}
          className="flex size-20 items-center justify-center rounded-full bg-accent text-accent-fg transition-colors duration-150 hover:bg-accent-hover"
        >
          {player.playing ? (
            <AudioLines aria-hidden="true" className="size-9" />
          ) : (
            <Play aria-hidden="true" className="ml-1 size-9" />
          )}
        </button>
        <p className="min-h-6 text-sm font-medium" aria-live="polite">
          {feedback === null ? null : feedback ? (
            <span className="text-success">{t('threshold.correct')}</span>
          ) : (
            <span className="text-danger">{t('threshold.wrong')}</span>
          )}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {options.map(({ value, label, icon: Icon, key }) => (
          <button
            key={value}
            type="button"
            disabled={!ready || feedback !== null}
            onClick={() => answer(value)}
            aria-keyshortcuts={key}
            data-correct={debug ? String((value === 'higher') === trial.up) : undefined}
            className={cx(
              'flex min-h-16 items-center justify-center gap-2 rounded-control border-2 border-border bg-surface-2 px-4 text-lg font-medium',
              'hover:bg-surface-3 disabled:opacity-50',
            )}
          >
            <Icon aria-hidden="true" className="size-5" />
            {label}
            <span aria-hidden="true" className="hidden [@media(pointer:fine)]:inline">
              <Kbd>{key}</Kbd>
            </span>
          </button>
        ))}
      </div>
      <div className="flex justify-center">
        <Button variant="ghost" icon={<X />} onClick={onQuit}>
          {t('threshold.quit')}
        </Button>
      </div>
    </div>
  );
}

/** Tonhöhen-Unterscheidungsschwelle per adaptiver Treppe (2-down-1-up). */
export function ThresholdPage() {
  const [phase, setPhase] = useState<'intro' | 'run' | 'result'>('intro');
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<number | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  const finish = useCallback((state: StaircaseState) => {
    const cents = staircaseThreshold(state);
    setResult(cents);
    setPhase('result');
    if (cents === null) return;
    void addMeasurement('pitchThreshold', cents, {
      trials: state.trials.length,
      reversals: state.reversals,
    }).catch(() => setSaveFailed(true));
  }, []);

  return (
    <>
      <BackLink to="/ueben" label={t('practice.title')} />
      <PageHeader title={t('threshold.title')} intro={t('threshold.intro')} />
      {phase === 'run' ? (
        <AudioGate>
          <Measurement key={run} onDone={finish} onQuit={() => setPhase('intro')} />
        </AudioGate>
      ) : (
        <div className="flex flex-col gap-5">
          {phase === 'result' && result !== null ? (
            <section
              aria-labelledby="threshold-result"
              className="rounded-card border border-accent/40 bg-surface p-6"
            >
              <h2 id="threshold-result" className="text-sm font-medium text-accent">
                {t('threshold.resultTitle')}
              </h2>
              <p className="mt-1 text-3xl font-semibold tabular-nums" data-testid="threshold-value">
                {t('threshold.result', { cents: Math.round(result) })}
              </p>
              <p className="mt-2">{t(`threshold.levels.${levelOf(result)}`)}</p>
              <p className="mt-2 text-sm text-muted">{t('threshold.resultHint')}</p>
              {saveFailed ? (
                <Notice tone="danger" className="mt-4">
                  {t('threshold.saveError')}
                </Notice>
              ) : null}
            </section>
          ) : (
            <Notice tone="info">{t('threshold.tips')}</Notice>
          )}
          <div>
            <Button
              variant="primary"
              size="lg"
              icon={phase === 'result' ? <RotateCcw /> : <Play />}
              onClick={() => {
                setSaveFailed(false);
                setRun((r) => r + 1);
                setPhase('run');
              }}
            >
              {phase === 'result' ? t('threshold.again') : t('threshold.start')}
            </Button>
          </div>
          <History />
        </div>
      )}
    </>
  );
}
