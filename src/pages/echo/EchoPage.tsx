import {
  Check,
  CircleDashed,
  Ear,
  EqualApproximately,
  Hand,
  Play,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import type { HeldNote } from '@/audio/engine';
import { velocityGain } from '@/audio/midi/messages';
import { t } from '@/content/i18n';
import {
  ECHO_HIGH,
  ECHO_LOW,
  echoAttempt,
  echoCallNotes,
  echoCloseKind,
  echoDue,
  echoJudge,
  echoMarks,
  echoPhraseAt,
  echoPhrases,
  echoReplay,
  echoRole,
  echoSounding,
  echoSummary,
  echoTip,
  type EchoPhrase,
  type EchoResult,
  type EchoTip,
  type EchoVerdict,
} from '@/exercises/by-ear/echo';
import {
  ECHO_HELPS,
  ECHO_LEVELS,
  type EchoHelp,
  type EchoLevel,
} from '@/exercises/by-ear/echo-options';
import { JAM_BEATS, jamPlan, type JamPlan } from '@/exercises/by-ear/jam';
import type { JamTempo } from '@/exercises/by-ear/jam-options';
import { randomSeed } from '@/generators/rng';
import { BandSettings } from '@/pages/improvise/BandSettings';
import { JamChart, type BarCaption } from '@/pages/improvise/JamChart';
import { IMPROVISE_PATH } from '@/pages/improvise/paths';
import { useBand } from '@/pages/improvise/use-band';
import { useActiveTime } from '@/pages/transcribe/use-active-time';
import { useSettings } from '@/state/settings-store';
import { scalePitchClasses } from '@/theory/scales';
import { keySpeller } from '@/theory/spelling';
import type { TapInput } from '@/theory/timing';
import { AudioGate } from '@/ui/audio/AudioGate';
import { ensureEngine } from '@/ui/audio/use-audio';
import { Button, Figures, SegmentedControl, Switch } from '@/ui/components';
import { PianoKeyboard } from '@/ui/components/PianoKeyboard';
import { cx } from '@/ui/cx';
import { useNoteNames, type NoteNames } from '@/ui/hooks/useNoteNames';
import { FocusHeader } from '@/ui/layout/FocusHeader';
import { windowTitle } from '@/ui/layout/window-title';
import { isDebug } from '@/ui/session/keys';
import { usePlayer } from '@/ui/session/use-player';
import { useLeaveFocus } from '@/ui/motion/use-navigation';

/** Klaviatur: zwei Oktaven ab c¹, wie beim Improvisieren; die Melodien liegen in der Mitte. */
const LOW = 60;
const HIGH = 84;
/**
 * Bräuchten die zwei Oktaven Reihen (Handy hochkant), zeigt die Klaviatur nur die Lage der
 * Melodien, in einer Reihe: So liegt jeder höhere Ton rechts vom tieferen (D-157).
 */
const CORE = [ECHO_LOW, ECHO_HIGH] as const;

/** So viele nicht getroffene Melodien stehen nach der Runde zum Nachhören da (die letzten). */
const MISSED_SHOWN = 3;

/** Schritte für die Vorschläge nach der Runde. */
const EASIER: Record<EchoLevel, EchoLevel> = { easy: 'easy', medium: 'easy', hard: 'medium' };
const HARDER: Record<EchoLevel, EchoLevel> = { easy: 'medium', medium: 'hard', hard: 'hard' };
const LESS_HELP: Record<EchoHelp, EchoHelp> = { keys: 'scale', scale: 'none', none: 'none' };
const SLOWER: Record<JamTempo, JamTempo> = { calm: 'calm', medium: 'calm', lively: 'medium' };

/** Zeichen und Farbe je Ergebnis: nie nur Farbe, immer mit Zeichen und Wort. */
const RESULT_LOOK: Record<EchoResult, { icon: ReactNode; className: string }> = {
  exact: { icon: <Check />, className: 'text-success' },
  close: { icon: <EqualApproximately />, className: 'text-warning' },
  miss: { icon: <X />, className: 'text-danger' },
  silent: { icon: <CircleDashed />, className: 'text-muted' },
};

/** Eine laufende Sitzung: alles, was beim Start feststeht, und die Bewertungen bisher. */
interface Session {
  plan: JamPlan;
  level: EchoLevel;
  tempo: JamTempo;
  phrase: (index: number) => EchoPhrase;
  verdicts: EchoVerdict[];
  /** Nächster Nachspiel-Takt, der noch nicht bewertet ist. */
  next: number;
}

/** Was nach dem Anhalten bleibt. */
interface Take {
  plan: JamPlan;
  level: EchoLevel;
  help: EchoHelp;
  tempo: JamTempo;
  verdicts: EchoVerdict[];
  phrase: (index: number) => EchoPhrase;
}

declare global {
  interface Window {
    /** Testmodus: die Töne einer Melodie der laufenden Sitzung (ab 0). */
    __ohrwerkEchoPhrase?: (index: number) => EchoPhrase['notes'];
  }
}

export function EchoPage() {
  return (
    <AudioGate>
      <EchoScreen />
    </AudioGate>
  );
}

function EchoScreen() {
  const navigate = useNavigate();
  const leave = useLeaveFocus('/ueben');
  const names = useNoteNames();
  const style = useSettings((s) => s.jamStyle);
  const keyChoice = useSettings((s) => s.jamKey);
  const tempo = useSettings((s) => s.jamTempo);
  const drums = useSettings((s) => s.jamDrums);
  const level = useSettings((s) => s.echoLevel);
  const help = useSettings((s) => s.echoHelp);
  const harmony = useSettings((s) => s.harmonyNames);
  const voice = useSettings((s) => s.defaultVoice);
  const midiSound = useSettings((s) => s.midiSound);

  const plan = useMemo(() => jamPlan(style, keyChoice, tempo), [style, keyChoice, tempo]);
  const band = useBand(drums);
  const { clock, start: startBand, stop: stopBand, note, peek, beatNow } = band;
  const playing = clock !== null;
  const session = useRef<Session | null>(null);
  const [verdicts, setVerdicts] = useState<EchoVerdict[]>([]);
  const [sounding, setSounding] = useState<number | null>(null);
  const [take, setTake] = useState<Take | null>(null);
  const player = usePlayer();
  const [replaying, setReplaying] = useState<number | null>(null);
  const touched = useActiveTime('echo', playing);
  const held = useRef(new Map<number, HeldNote>());
  const kind = useRef<TapInput>('touch');
  // Für Tests (nur im Debug-Modus): `?seed=…` legt die Melodien fest.
  const [params] = useSearchParams();
  const fixedSeed = isDebug() && Number(params.get('seed')) > 0 ? Number(params.get('seed')) : 0;

  useEffect(() => {
    document.title = windowTitle(t('echo.title'));
  }, []);

  /** Bewertet alle Nachspiel-Takte, die bis zum Schlag `beats` vorbei sind. */
  const judgeUpTo = useCallback(
    (beats: number) => {
      const current = session.current;
      if (!current) return;
      const due = echoDue(current.next, beats);
      if (due.length === 0) return;
      const notes = peek();
      for (const bar of due) {
        current.verdicts.push(
          echoJudge(current.plan, current.phrase(echoPhraseAt(bar)), bar, notes),
        );
        current.next = bar + 2;
      }
      setVerdicts([...current.verdicts]);
    },
    [peek],
  );

  // Während die Band spielt: welcher Ton der Vorlage klingt (für die Tasten) und welche
  // Nachspiel-Takte vorbei sind. Nur bei Änderungen wird neu gezeichnet.
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let shown: number | null = null;
    const loop = () => {
      const beats = beatNow();
      const current = session.current;
      if (beats !== null && current) {
        const bar = Math.floor(Math.max(0, beats) / JAM_BEATS);
        const next =
          echoRole(bar) === 'call'
            ? echoSounding(current.plan, current.phrase(echoPhraseAt(bar)), beats - bar * JAM_BEATS)
            : null;
        if (next !== shown) {
          shown = next;
          setSounding(next);
        }
        judgeUpTo(beats);
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      setSounding(null);
    };
  }, [playing, beatNow, judgeUpTo]);

  const start = useCallback(() => {
    player.stop();
    setReplaying(null);
    // Frisch aus den Einstellungen: Ein Vorschlag nach der Runde hat sie eben erst geändert.
    const settings = useSettings.getState();
    const next = jamPlan(settings.jamStyle, settings.jamKey, settings.jamTempo);
    const phrase = echoPhrases(next, settings.echoLevel, fixedSeed || randomSeed());
    const lead = settings.defaultVoice;
    const started = startBand(next, settings.jamDrums, {
      extra: (bar) =>
        echoRole(bar) === 'call' ? echoCallNotes(next, phrase(echoPhraseAt(bar)), lead) : [],
    });
    if (!started) return;
    session.current = {
      plan: next,
      level: settings.echoLevel,
      tempo: settings.jamTempo,
      phrase,
      verdicts: [],
      next: 1,
    };
    setVerdicts([]);
    setTake(null);
    if (isDebug())
      window.__ohrwerkEchoPhrase = (index) => phrase(index).notes.map((n) => ({ ...n }));
  }, [fixedSeed, player, startBand]);

  const stop = useCallback(() => {
    const beats = beatNow();
    if (beats !== null) judgeUpTo(beats);
    const current = session.current;
    stopBand();
    session.current = null;
    if (isDebug()) delete window.__ohrwerkEchoPhrase;
    if (!current) return;
    setTake({
      plan: current.plan,
      level: current.level,
      help: useSettings.getState().echoHelp,
      tempo: current.tempo,
      verdicts: current.verdicts,
      phrase: current.phrase,
    });
  }, [beatNow, judgeUpTo, stopBand]);

  // Andere App oder gesperrtes Handy: Die Band hört auf, die Runde wird ausgewertet.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        if (session.current) stop();
        player.stop();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [player, stop]);

  // Beim Verlassen gehaltene Töne loslassen.
  useEffect(() => {
    const notes = held.current;
    return () => {
      for (const n of notes.values()) n.release();
      notes.clear();
      delete window.__ohrwerkEchoPhrase;
    };
  }, []);

  const release = (midi: number) => {
    held.current.get(midi)?.release();
    held.current.delete(midi);
  };

  // Was gerade dran ist, schon einen Viertelschlag vor dem Taktstrich (wie bei der Bewertung).
  const lead = clock ? (clock.markBar === clock.bar ? clock.absolute : clock.absolute + 1) : 0;
  const role = echoRole(lead);
  const attempt = echoAttempt(lead);
  const last = verdicts.at(-1);
  // Das Ergebnis steht da, solange die Vorlage danach klingt; beim Nachspielen ist der Platz frei.
  const feedback = playing && role === 'call' && last?.bar === lead - 1 ? last : null;

  // Welche Melodie gerade zum Nachhören klingt: nur, solange der Spieler noch spielt.
  const nowReplaying = player.playing ? replaying : null;

  const marks = useMemo(
    () => echoMarks(plan, level, help, playing ? sounding : null, LOW, HIGH),
    [plan, level, help, playing, sounding],
  );
  const styleName = t(`improvise.styles.${style}`);

  const caption = useCallback(
    (bar: number): BarCaption =>
      echoRole(bar) === 'call'
        ? { icon: <Ear />, text: t('echo.roles.call'), label: t('echo.roleNames.call') }
        : { icon: <Hand />, text: t('echo.roles.response'), label: t('echo.roleNames.response') },
    [],
  );

  const act = (tip: EchoTip, done: Take) => {
    const settings = useSettings.getState();
    if (tip === 'improvise') {
      void navigate(IMPROVISE_PATH);
      return;
    }
    if (tip === 'easier') settings.setEchoLevel(EASIER[done.level]);
    if (tip === 'harder') settings.setEchoLevel(HARDER[done.level]);
    if (tip === 'showKeys') settings.setEchoHelp('keys');
    if (tip === 'lessHelp') settings.setEchoHelp(LESS_HELP[done.help]);
    if (tip === 'slower') settings.setJamTempo(SLOWER[done.tempo]);
    start();
  };

  const replay = (done: Take, index: number) => {
    if (nowReplaying === index) {
      player.stop();
      return;
    }
    const handle = player.play(
      echoReplay(done.plan, index, done.phrase(index), useSettings.getState().defaultVoice),
      { tempo: done.plan.tempo },
    );
    if (handle) setReplaying(index);
  };

  return (
    <div className="flex flex-col gap-6 short:gap-4">
      <FocusHeader
        title={t('echo.title')}
        subtitle={t('echo.subtitle', { style: styleName, key: names.key(plan.key) })}
        closeLabel={t('echo.close')}
        onClose={leave}
      >
        {clock ? (
          <span className="text-muted" data-echo-phrase="">
            <Figures>{t('echo.phrase', { count: echoPhraseAt(lead) + 1 })}</Figures>
          </span>
        ) : null}
      </FocusHeader>

      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 short:gap-4">
        {!playing && take === null ? (
          <p className="max-w-[60ch] text-pretty">{t('echo.intro')}</p>
        ) : null}

        <JamChart
          plan={plan}
          clock={clock}
          names={names}
          harmony={harmony}
          label={t('echo.chart')}
          caption={caption}
        />

        <div className="flex justify-center">
          <Button
            variant={playing ? 'secondary' : 'primary'}
            size="lg"
            icon={playing ? <Square /> : <Play />}
            onClick={() => {
              if (playing) stop();
              else start();
            }}
            data-echo-start=""
            data-playing={playing ? '' : undefined}
          >
            {playing ? t('echo.stop') : take ? t('echo.again') : t('echo.start')}
          </Button>
        </div>

        {playing ? <Stage role={role} attempt={attempt} feedback={feedback} /> : null}

        {take && !playing ? (
          <TakeSummary
            take={take}
            names={names}
            replaying={nowReplaying}
            onAct={(tip) => {
              act(tip, take);
            }}
            onReplay={(index) => {
              replay(take, index);
            }}
          />
        ) : null}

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
            core={CORE}
            label={t('echo.keyboard')}
            labelFor={names.midi}
            showLabels="c"
            marks={marks}
            markLabels={{ scale: t('echo.legendScale'), active: t('echo.legendActive') }}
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
          <Legend help={help} />
        </div>

        <section
          className="flex flex-col gap-5 border-t-[0.5px] border-[var(--separator)] pt-6"
          data-echo-live=""
        >
          <div className="flex flex-col gap-2">
            <SegmentedControl
              label={t('echo.help')}
              options={ECHO_HELPS.map((value) => ({ value, label: t(`echo.helps.${value}`) }))}
              value={help}
              onChange={(value) => {
                useSettings.getState().setEchoHelp(value);
              }}
            />
            <p className="text-sm text-pretty text-muted" data-echo-help-text="">
              {t(`echo.helpText.${help}`)}
            </p>
          </div>
          <Switch
            label={t('echo.drums')}
            description={t('echo.drumsText')}
            checked={drums}
            onChange={(value) => {
              useSettings.getState().setJamDrums(value);
            }}
          />
        </section>

        {playing ? (
          <p className="text-sm text-pretty text-muted">{t('echo.settingsWhilePlaying')}</p>
        ) : (
          <>
            <section
              className="flex flex-col gap-2 border-t-[0.5px] border-[var(--separator)] pt-6"
              data-echo-level=""
            >
              <SegmentedControl
                label={t('echo.level')}
                options={ECHO_LEVELS.map((value) => ({
                  value,
                  label: t(`echo.levels.${value}`),
                }))}
                value={level}
                onChange={(value) => {
                  useSettings.getState().setEchoLevel(value);
                }}
              />
              <p className="text-sm text-pretty text-muted" data-echo-level-text="">
                {t(`echo.levelText.${level}`)}
              </p>
            </section>
            <BandSettings names={names} harmony={harmony} />
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Wer gerade dran ist, groß und ohne Kasten, darunter das Ergebnis des letzten Nachspielens. Das
 * Ergebnis ist eine höfliche Live-Region: Screenreader sagen es an, ohne die Vorlage zu
 * unterbrechen.
 */
function Stage({
  role,
  attempt,
  feedback,
}: {
  role: 'call' | 'response';
  attempt: 1 | 2;
  feedback: EchoVerdict | null;
}) {
  const status =
    role === 'call'
      ? t(attempt === 1 ? 'echo.status.call' : 'echo.status.callAgain')
      : t(attempt === 1 ? 'echo.status.response' : 'echo.status.responseAgain');
  return (
    <div className="flex flex-col items-center gap-1 text-center" data-echo-stage="">
      <p
        className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-balance [&_svg]:size-6 [&_svg]:shrink-0"
        data-echo-status=""
        data-role={role}
        data-attempt={attempt}
      >
        {role === 'call' ? (
          <Ear aria-hidden="true" className="text-muted" />
        ) : (
          <Hand aria-hidden="true" className="text-accent" />
        )}
        {status}
      </p>
      <p
        role="status"
        className="flex min-h-7 items-center justify-center gap-2 text-pretty [&_svg]:size-5 [&_svg]:shrink-0"
        data-echo-result={feedback?.result}
        data-in-time={feedback?.inTime ? '' : undefined}
      >
        {feedback ? <FeedbackLine verdict={feedback} /> : null}
      </p>
    </div>
  );
}

function FeedbackLine({ verdict }: { verdict: EchoVerdict }) {
  const look = RESULT_LOOK[verdict.result];
  const detail =
    verdict.result === 'exact'
      ? t(verdict.inTime ? 'echo.details.inTime' : 'echo.details.offTime')
      : verdict.result === 'close'
        ? t(`echo.details.${echoCloseKind(verdict)}`)
        : verdict.result === 'miss'
          ? t(verdict.firstRight ? 'echo.details.firstRight' : 'echo.details.firstWrong')
          : t('echo.details.silent');
  return (
    <>
      <span aria-hidden="true" className={look.className}>
        {look.icon}
      </span>
      <span>
        <span className={cx('font-semibold', look.className)}>
          {t(`echo.results.${verdict.result}`)}
        </span>{' '}
        <span className="text-muted">{detail}</span>
      </span>
    </>
  );
}

/** Was die Farben auf der Klaviatur bedeuten, mit denselben Zeichen wie auf den Tasten. */
function Legend({ help }: { help: EchoHelp }) {
  if (help === 'none') return null;
  return (
    <ul
      className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-muted"
      data-echo-legend=""
    >
      <li className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="size-4 rounded-sm border border-[oklch(0.75_0.005_280)] bg-[oklch(0.9_0.05_225)]"
        />
        {t('echo.legendScale')}
      </li>
      {help === 'keys' ? (
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="size-4 rounded-sm bg-accent" />
          {t('echo.legendActive')}
        </li>
      ) : null}
    </ul>
  );
}

/** Ruhige Auswertung nach dem Anhalten: Zahlen, ein Vorschlag, die verpassten Melodien. */
function TakeSummary({
  take,
  names,
  replaying,
  onAct,
  onReplay,
}: {
  take: Take;
  names: NoteNames;
  replaying: number | null;
  onAct: (tip: EchoTip) => void;
  onReplay: (index: number) => void;
}) {
  const titleId = useId();
  const summary = echoSummary(take.verdicts);
  const tip = echoTip(summary, take.level, take.help, take.tempo);
  const text =
    tip === 'easier'
      ? t('echo.tips.easier', { level: t(`echo.levels.${EASIER[take.level]}`) })
      : tip === 'harder'
        ? t('echo.tips.harder', { level: t(`echo.levels.${HARDER[take.level]}`) })
        : tip === 'lessHelp'
          ? t(take.help === 'keys' ? 'echo.tips.lessHelpKeys' : 'echo.tips.lessHelpScale')
          : t(`echo.tips.${tip}`);
  const action =
    tip === 'easier' ||
    tip === 'harder' ||
    tip === 'showKeys' ||
    tip === 'lessHelp' ||
    tip === 'slower' ||
    tip === 'improvise'
      ? tip
      : null;
  const percent = summary.played > 0 ? Math.round((summary.exact / summary.played) * 100) : 0;

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-3 border-t-[0.5px] border-[var(--separator)] pt-5"
      data-echo-summary=""
      data-echo-tip={tip}
    >
      <h2 id={titleId} className="text-lg font-semibold tracking-tight">
        {t('echo.summary.title')}
      </h2>
      {summary.responses > 0 ? (
        <dl className="flex flex-col divide-y-[0.5px] divide-[var(--separator)]">
          <SummaryRow
            label={t('echo.summary.played')}
            value={t('echo.summary.playedValue', {
              count: summary.played,
              total: summary.responses,
            })}
          />
          <SummaryRow
            label={t('echo.summary.exact')}
            value={t('echo.summary.exactValue', { count: summary.exact, percent })}
          />
          <SummaryRow label={t('echo.summary.close')} value={String(summary.close)} />
          <SummaryRow label={t('echo.summary.inTime')} value={String(summary.inTime)} />
        </dl>
      ) : null}
      <p className="max-w-[60ch] text-pretty" data-echo-tip-text="">
        {text}
      </p>
      {action ? (
        <div>
          <Button
            variant="secondary"
            onClick={() => {
              onAct(action);
            }}
            data-echo-action={action}
          >
            {t(`echo.actions.${action}`)}
          </Button>
        </div>
      ) : null}
      <MissedPhrases take={take} names={names} replaying={replaying} onReplay={onReplay} />
    </section>
  );
}

/** Melodien, die in keinem Versuch genau saßen, mit ihren Tönen und zum Anhören. */
function MissedPhrases({
  take,
  names,
  replaying,
  onReplay,
}: {
  take: Take;
  names: NoteNames;
  replaying: number | null;
  onReplay: (index: number) => void;
}) {
  const titleId = useId();
  // Töne in der Tonart der Begleitung, Blue Notes wie im Tonvorrat (D-173).
  const { key, scaleId } = take.plan;
  const spell = useMemo(
    () => keySpeller(key, scalePitchClasses(key.tonic, scaleId)),
    [key, scaleId],
  );
  const byPhrase = new Map<number, EchoVerdict[]>();
  for (const verdict of take.verdicts) {
    byPhrase.set(verdict.phrase, [...(byPhrase.get(verdict.phrase) ?? []), verdict]);
  }
  const missed = [...byPhrase.entries()]
    .filter(([, tries]) => tries.every((v) => v.result !== 'exact'))
    .slice(-MISSED_SHOWN);
  if (missed.length === 0) return null;

  return (
    <section aria-labelledby={titleId} className="mt-3 flex flex-col gap-2" data-echo-missed="">
      <h3 id={titleId} className="font-semibold tracking-tight">
        {t('echo.missed.title')}
      </h3>
      <p className="max-w-[60ch] text-sm text-pretty text-muted">{t('echo.missed.text')}</p>
      <ul className="flex flex-col divide-y-[0.5px] divide-[var(--separator)]">
        {missed.map(([index, tries]) => {
          const notes = take.phrase(index).notes;
          const active = replaying === index;
          return (
            <li
              key={index}
              // Bei großer Schrift auf schmalem Handy rutscht der Knopf unter die Melodie, statt
              // „Melodie“ zu zerteilen.
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3"
              data-echo-missed-phrase={index}
            >
              <div className="flex min-w-0 flex-1 basis-40 flex-col gap-1">
                <p className="font-medium">
                  <Figures>{t('echo.missed.phrase', { count: index + 1 })}</Figures>
                </p>
                <p className="text-sm text-muted" data-echo-missed-notes="">
                  {notes.map((n) => names.note(spell(n.pitch))).join('\u00a0– ')}
                </p>
                <ul className="flex items-center gap-2 [&_svg]:size-4">
                  {tries.map((v) => (
                    <li key={v.bar} className={cx('flex', RESULT_LOOK[v.result].className)}>
                      <span
                        role="img"
                        aria-label={t('echo.attempt', {
                          attempt: v.attempt,
                          result: t(`echo.resultWords.${v.result}`),
                        })}
                      >
                        {RESULT_LOOK[v.result].icon}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={active ? <Square /> : <Volume2 />}
                aria-label={t('echo.missed.listenLabel', { count: index + 1 })}
                aria-pressed={active}
                onClick={() => {
                  onReplay(index);
                }}
                data-echo-listen={index}
              >
                {t('echo.missed.listen')}
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="text-muted">{label}</dt>
      {/* Der Wert bricht nie um („6 (75 %)“), umbrechen darf nur die Beschriftung. */}
      <dd className="text-right font-medium whitespace-nowrap">
        <Figures>{value}</Figures>
      </dd>
    </div>
  );
}
