import { Play, Square } from 'lucide-react';
import { Fragment, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import type { HeldNote } from '@/audio/engine';
import { velocityGain } from '@/audio/midi/messages';
import { t } from '@/content/i18n';
import {
  jamKeyRef,
  jamMarks,
  jamPlan,
  jamSummary,
  jamTip,
  type JamPlan,
  type JamSummary,
} from '@/exercises/by-ear/jam';
import {
  JAM_HELPS,
  JAM_KEYS,
  JAM_STYLES,
  JAM_TEMPOS,
  type JamHelp,
} from '@/exercises/by-ear/jam-options';
import { JAM_TEMPO_BPM } from '@/exercises/by-ear/jam';
import { tokenLabel } from '@/generators/progression';
import { useActiveTime } from '@/pages/transcribe/use-active-time';
import { useSettings } from '@/state/settings-store';
import { scaleDef } from '@/theory/scales';
import type { TapInput } from '@/theory/timing';
import { AudioGate } from '@/ui/audio/AudioGate';
import { ensureEngine } from '@/ui/audio/use-audio';
import { Button, Figures, SegmentedControl, Select, Switch } from '@/ui/components';
import { PianoKeyboard } from '@/ui/components/PianoKeyboard';
import { useNoteNames, type NoteNames } from '@/ui/hooks/useNoteNames';
import { FocusHeader } from '@/ui/layout/FocusHeader';
import { windowTitle } from '@/ui/layout/window-title';
import { DegreeLabel } from './DegreeLabel';
import { JamChart } from './JamChart';
import { useBand } from './use-band';

/** Klaviatur: zwei Oktaven ab c¹, über den Akkorden der Band. */
const LOW = 60;
const HIGH = 84;

/** Weniger Hilfe als Vorschlag nach einer gelungenen Runde. */
const LESS_HELP: Record<JamHelp, JamHelp> = { chord: 'scale', scale: 'none', none: 'none' };

interface Take {
  summary: JamSummary;
  help: JamHelp;
}

export function ImprovisePage() {
  return (
    <AudioGate>
      <ImproviseScreen />
    </AudioGate>
  );
}

function ImproviseScreen() {
  const navigate = useNavigate();
  const names = useNoteNames();
  const style = useSettings((s) => s.jamStyle);
  const keyChoice = useSettings((s) => s.jamKey);
  const tempo = useSettings((s) => s.jamTempo);
  const help = useSettings((s) => s.jamHelp);
  const drums = useSettings((s) => s.jamDrums);
  const harmony = useSettings((s) => s.harmonyNames);
  const voice = useSettings((s) => s.defaultVoice);
  const midiSound = useSettings((s) => s.midiSound);

  const plan = useMemo(() => jamPlan(style, keyChoice, tempo), [style, keyChoice, tempo]);
  const { clock, start: startBand, stop: stopBand, note } = useBand(drums);
  const playing = clock !== null;
  const [take, setTake] = useState<Take | null>(null);
  const touched = useActiveTime('improvise', playing);
  const held = useRef(new Map<number, HeldNote>());
  const kind = useRef<TapInput>('touch');

  useEffect(() => {
    document.title = windowTitle(t('improvise.title'));
  }, []);

  const start = useCallback(
    (next: JamPlan = plan) => {
      setTake(null);
      startBand(next, useSettings.getState().jamDrums);
    },
    [plan, startBand],
  );

  const stop = useCallback(() => {
    const done = stopBand();
    if (done)
      setTake({
        summary: jamSummary(done.plan, done.notes),
        help: useSettings.getState().jamHelp,
      });
  }, [stopBand]);

  // Andere App oder gesperrtes Handy: Die Band hört auf, die Runde wird ausgewertet.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') stop();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [stop]);

  // Beim Verlassen gehaltene Töne loslassen.
  useEffect(() => {
    const notes = held.current;
    return () => {
      for (const n of notes.values()) n.release();
      notes.clear();
    };
  }, []);

  const release = (midi: number) => {
    held.current.get(midi)?.release();
    held.current.delete(midi);
  };

  // Ohne Band klingt kein Akkord: Dann zeigt die Klaviatur höchstens die Tonleiter.
  const shownHelp: JamHelp = playing || help === 'none' ? help : 'scale';
  const markBar = clock?.markBar ?? 0;
  const marks = useMemo(
    () => jamMarks(plan, markBar, shownHelp, LOW, HIGH),
    [plan, markBar, shownHelp],
  );
  const scaleName = `${scaleDef(plan.scaleId).name} auf ${names.pitchClass(plan.key.tonic)}`;
  const styleName = t(`improvise.styles.${style}`);

  const lessHelp = () => {
    const next = LESS_HELP[take?.help ?? help];
    useSettings.getState().setJamHelp(next);
    start();
  };

  return (
    <div className="flex flex-col gap-6 short:gap-4">
      <FocusHeader
        title={t('improvise.title')}
        subtitle={t('improvise.subtitle', { style: styleName, key: names.key(plan.key) })}
        closeLabel={t('improvise.close')}
        onClose={() => void navigate('/ueben')}
      >
        {clock ? (
          <span className="text-muted" data-jam-round="">
            <Figures>{t('improvise.round', { count: clock.round })}</Figures>
          </span>
        ) : null}
      </FocusHeader>

      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 short:gap-4">
        {!playing && take === null ? (
          <p className="max-w-[60ch] text-pretty">{t('improvise.intro')}</p>
        ) : null}

        <JamChart plan={plan} clock={clock} names={names} harmony={harmony} />

        <div className="flex justify-center">
          <Button
            variant={playing ? 'secondary' : 'primary'}
            size="lg"
            icon={playing ? <Square /> : <Play />}
            onClick={() => {
              if (playing) stop();
              else start();
            }}
            data-jam-start=""
            data-playing={playing ? '' : undefined}
          >
            {playing ? t('improvise.stop') : take ? t('improvise.again') : t('improvise.start')}
          </Button>
        </div>

        {take && !playing ? <TakeSummary take={take} onLessHelp={lessHelp} /> : null}

        <div
          className="flex flex-col gap-3"
          onPointerDownCapture={(event) => {
            kind.current = event.pointerType === 'mouse' ? 'mouse' : 'touch';
          }}
          onKeyDownCapture={() => {
            kind.current = 'keyboard';
          }}
        >
          <PianoKeyboard
            low={LOW}
            high={HIGH}
            label={t('improvise.keyboard')}
            labelFor={names.midi}
            showLabels="c"
            marks={marks}
            centerOn={LOW + 12}
            onNoteOn={(midi, from) => {
              touched();
              release(midi);
              const engine = ensureEngine();
              if (!engine) return;
              if (!from || midiSound) {
                const vel = from ? velocityGain(from.velocity) : undefined;
                held.current.set(midi, engine.noteOn(midi, voice, vel));
              }
              note(midi, from ? from.time : performance.now(), from ? 'midi' : kind.current);
            }}
            onNoteOff={release}
          />
          <Legend help={shownHelp} />
        </div>

        <section className="flex flex-col gap-5 border-t border-border pt-6" data-jam-live="">
          <div className="flex flex-col gap-2">
            <SegmentedControl
              label={t('improvise.help')}
              options={JAM_HELPS.map((value) => ({
                value,
                label: t(`improvise.helps.${value}`),
              }))}
              value={help}
              onChange={(value) => {
                useSettings.getState().setJamHelp(value);
              }}
            />
            <p className="text-sm text-pretty text-muted" data-jam-help-text="">
              {t(`improvise.helpText.${help}`, { scale: scaleName })}
            </p>
          </div>
          <Switch
            label={t('improvise.drums')}
            description={t('improvise.drumsText')}
            checked={drums}
            onChange={(value) => {
              useSettings.getState().setJamDrums(value);
            }}
          />
        </section>

        {playing ? (
          <p className="text-sm text-pretty text-muted">{t('improvise.settingsWhilePlaying')}</p>
        ) : (
          <BandSettings names={names} harmony={harmony} />
        )}
      </div>
    </div>
  );
}

/** Begleitung, Tonart und Tempo: nur bei stiller Band, damit die Runde in sich stimmt. */
function BandSettings({
  names,
  harmony,
}: {
  names: NoteNames;
  harmony: Parameters<typeof tokenLabel>[2];
}) {
  const style = useSettings((s) => s.jamStyle);
  const keyChoice = useSettings((s) => s.jamKey);
  const tempo = useSettings((s) => s.jamTempo);
  const plan = jamPlan(style, keyChoice, tempo);
  const tokens = plan.chords.map((c) => c.token);
  // Der Blues nennt jede Stufe einmal, die kurzen Folgen stehen ganz da.
  const shown = tokens.length > 4 ? [...new Set(tokens)] : tokens;

  return (
    <section className="flex flex-col gap-5 border-t border-border pt-6" data-jam-settings="">
      <div className="flex flex-col gap-2">
        <SegmentedControl
          label={t('improvise.style')}
          options={JAM_STYLES.map((value) => ({ value, label: t(`improvise.styles.${value}`) }))}
          value={style}
          onChange={(value) => {
            useSettings.getState().setJamStyle(value);
          }}
        />
        <p className="text-sm text-pretty text-muted" data-jam-style-text="">
          {t(`improvise.styleText.${style}`)}{' '}
          {/* Der Strich bleibt beim Akkord davor, umbrochen wird erst danach. */}
          {shown.map((token, i) => (
            <Fragment key={`${String(i)}${token}`}>
              {i > 0 ? '\u00a0– ' : null}
              <DegreeLabel label={tokenLabel(plan.key, token, harmony)} />
            </Fragment>
          ))}
          .
        </p>
      </div>
      <Select
        label={t('improvise.key')}
        options={JAM_KEYS.map((value) => ({
          value,
          label: names.key(jamKeyRef(style, value)),
        }))}
        value={keyChoice}
        onChange={(value) => {
          useSettings.getState().setJamKey(value);
        }}
      />
      <div className="flex flex-col gap-2">
        <SegmentedControl
          label={t('improvise.tempo')}
          options={JAM_TEMPOS.map((value) => ({ value, label: t(`improvise.tempos.${value}`) }))}
          value={tempo}
          onChange={(value) => {
            useSettings.getState().setJamTempo(value);
          }}
        />
        <p className="text-sm text-pretty text-muted">
          {t('improvise.tempoText', { bpm: JAM_TEMPO_BPM[tempo] })}
        </p>
      </div>
    </section>
  );
}

/** Was die Farben auf der Klaviatur bedeuten, mit denselben Zeichen wie auf den Tasten. */
function Legend({ help }: { help: JamHelp }) {
  if (help === 'none') return null;
  return (
    <ul
      className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-muted"
      data-jam-legend=""
    >
      <li className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="size-4 rounded-sm border border-[oklch(0.75_0.005_280)] bg-[oklch(0.9_0.05_225)]"
        />
        {t('improvise.legendScale')}
      </li>
      {help === 'chord' ? (
        <li className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="relative size-4 rounded-sm border border-[oklch(0.75_0.005_280)] bg-[oklch(0.9_0.05_225)]"
          >
            <span className="absolute top-1/2 left-1/2 size-1.5 -translate-1/2 rounded-full bg-[oklch(0.38_0.09_228)]" />
          </span>
          {t('improvise.legendChord')}
        </li>
      ) : null}
    </ul>
  );
}

/** Ruhige Auswertung nach dem Anhalten: Zahlen, ein Vorschlag, kein Urteil. */
function TakeSummary({ take, onLessHelp }: { take: Take; onLessHelp: () => void }) {
  const titleId = useId();
  const { summary, help } = take;
  const tip = jamTip(summary, help);
  const text =
    tip === 'stay'
      ? t(help === 'none' ? 'improvise.tips.stayNone' : 'improvise.tips.stay')
      : tip === 'land'
        ? t(help === 'chord' ? 'improvise.tips.landDots' : 'improvise.tips.land')
        : tip === 'lessHelp'
          ? t(help === 'chord' ? 'improvise.tips.lessHelpChord' : 'improvise.tips.lessHelpScale')
          : t(`improvise.tips.${tip}`);
  const percent = summary.notes > 0 ? Math.round((summary.fitting / summary.notes) * 100) : 0;

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-3 border-t border-border pt-5"
      data-jam-summary=""
      data-jam-tip={tip}
    >
      <h2 id={titleId} className="text-lg font-semibold tracking-tight">
        {t('improvise.summary.title')}
      </h2>
      {summary.notes > 0 ? (
        <dl className="flex flex-col divide-y divide-border">
          <SummaryRow label={t('improvise.summary.notes')} value={String(summary.notes)} />
          <SummaryRow
            label={t('improvise.summary.fitting')}
            value={t('improvise.summary.fittingValue', { count: summary.fitting, percent })}
          />
          <SummaryRow
            label={t('improvise.summary.landed')}
            value={
              summary.landings > 0
                ? t('improvise.summary.landedValue', {
                    count: summary.landed,
                    total: summary.landings,
                  })
                : t('improvise.summary.none')
            }
          />
        </dl>
      ) : null}
      <p className="max-w-[60ch] text-pretty" data-jam-tip-text="">
        {text}
      </p>
      {tip === 'lessHelp' ? (
        <div>
          <Button variant="secondary" onClick={onLessHelp} data-jam-less-help="">
            {t('improvise.lessHelp')}
          </Button>
        </div>
      ) : null}
    </section>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="text-muted">{label}</dt>
      {/* Der Wert bricht nie um („4 (44 %)“), umbrechen darf nur die Beschriftung. */}
      <dd className="text-right font-medium whitespace-nowrap">
        <Figures>{value}</Figures>
      </dd>
    </div>
  );
}
