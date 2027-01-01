import { Check, Lightbulb, Play, RotateCcw, Snail, Square, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { SEP, t } from '@/content/i18n';
import type { SongProgressRecord } from '@/data/db';
import { recordSongSing } from '@/data/repos';
import {
  betterSingKey,
  lineDecided,
  lineMusical,
  linePrompt,
  lineTally,
  lineTargets,
  lineTask,
  nextSingLine,
  revealSingLine,
  singDone,
  singLayout,
  singLine,
  singProgress,
  singResult,
  startSongSing,
  type SongSingMode,
  type SongSingState,
} from '@/exercises/by-ear/song-sing';
import {
  keyFromSlug,
  keySlug,
  songInKey,
  songSections,
  type SongSection,
} from '@/exercises/by-ear/songbook';
import { SONGS, type SongDef } from '@/exercises/by-ear/songs';
import { DEFAULT_VOICE_SPAN, evaluateSing, perfectAnswer } from '@/exercises/sing/shared';
import type { SingAnswer as SingAnswerData } from '@/exercises/types';
import { useSettings } from '@/state/settings-store';
import type { KeyRef } from '@/theory/keys';
import { AudioGate } from '@/ui/audio/AudioGate';
import { playCue } from '@/ui/audio/cues';
import { useEngine } from '@/ui/audio/use-audio';
import { Button, buttonClasses, IconButton, ProgressBar } from '@/ui/components';
import { cx } from '@/ui/cx';
import { haptic } from '@/ui/feedback/haptics';
import { useHotkey } from '@/ui/hooks/useHotkey';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { DayMomentGate } from '@/ui/learn/DayMoment';
import { dayMoment, type DayMoment } from '@/ui/learn/record';
import { windowTitle } from '@/ui/layout/window-title';
import { FeedbackPanel } from '@/ui/session/FeedbackPanel';
import { isDebug, isShortcutEvent, targetHandlesActivation } from '@/ui/session/keys';
import { usePlayer } from '@/ui/session/use-player';
import { holdMic, useMicStore } from '@/ui/sing/mic-store';
import { SingAnswer, type SingPhase } from '@/ui/sing/SingAnswer';
import {
  SONGBOOK_PATH,
  singModeFromSlug,
  singPath,
  songBackPath,
  songPath,
  trainerPath,
} from './paths';
import { TrainerHeader } from './TrainerHeader';
import { useSongSession } from './use-song-session';

/** Wie in den Lektionen: Die Vorgabe klingt kurz nach dem Erscheinen von selbst. */
const AUTOPLAY_DELAY_MS = 350;

/** Seite für den Stimmumfang (dort misst man ihn, die Lage passt sich danach an). */
const VOICE_RANGE_PATH = '/ueben/stimmumfang';

interface Attempt {
  answer: SingAnswerData;
  correct: boolean;
  /** Beim ersten Versuch dieser Zeile (nicht vorgespielt, nicht wiederholt). */
  first: boolean;
  /** Zeilen in Folge auf Anhieb, diese eingeschlossen (für das Lob). */
  streak: number;
}

/**
 * Singen im Lied (D-152) als Fokus-Seite: ein Lied aus dem Liederbuch Zeile für Zeile singen,
 * bevor man es am Klavier sucht. Nachsingen spielt jede Zeile vor, aus dem Kopf nur ihren ersten
 * Ton. Ohrwerk hört über das Mikrofon zu und zeigt Ton für Ton, was saß.
 */
export function SongSingPage() {
  const { id, mode: modeSlug } = useParams();
  const [params] = useSearchParams();
  // Jeder Aufruf ist ein neuer Durchgang, auch „Noch einmal“ zur selben Adresse.
  const { key: visit } = useLocation();
  const def = SONGS.find((s) => s.id === id);
  const mode = singModeFromSlug(modeSlug);
  if (!def) return <Navigate to={SONGBOOK_PATH} replace />;
  if (!mode) return <Navigate to={songPath(def.id)} replace />;
  const tonality = keyFromSlug(params.get('tonart'), def.mode);
  return (
    <AudioGate>
      <SongSinger
        key={`${def.id}|${mode}|${keySlug(tonality)}|${visit}`}
        def={def}
        mode={mode}
        tonality={tonality}
      />
    </AudioGate>
  );
}

function SongSinger({
  def,
  mode,
  tonality,
}: {
  def: SongDef;
  mode: SongSingMode;
  tonality: KeyRef;
}) {
  const names = useNoteNames();
  const voice = useSettings((s) => s.defaultVoice);
  const measured = useSettings((s) => s.voiceRange);
  const engine = useEngine();
  const micReady = useMicStore((s) => s.session !== null);
  const player = usePlayer();
  const { play: playMusic, stop } = player;
  const sk = useMemo(() => songInKey(def.id, tonality), [def.id, tonality]);
  const lines = useMemo(() => songSections(def), [def]);
  // Eine Lage fürs ganze Lied, für diesen Durchgang fest.
  const [span] = useState(() => measured ?? DEFAULT_VOICE_SPAN);
  const layout = useMemo(() => singLayout(sk, span), [sk, span]);
  const better = useMemo(() => betterSingKey(def, tonality, span), [def, tonality, span]);
  const back = songBackPath(def, tonality);
  const sessionDone = useSongSession();
  const debug = isDebug();

  const [state, setState] = useState<SongSingState>(() => startSongSing(lines.length, mode));
  const stateRef = useRef(state);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const attemptRef = useRef<Attempt | null>(null);
  /** Jeder Versuch beginnt mit einer frischen Aufnahme. */
  const [take, setTake] = useState(0);
  /** Die Vorgabe dieses Versuchs klang schon (oder es wird schon gesungen). */
  const [prompted, setPrompted] = useState(false);
  const [phase, setPhase] = useState<SingPhase>('idle');
  const [record, setRecord] = useState<SongProgressRecord | null>(null);
  /** Lerntag-Moment (D-134): Ein ganzes Lied zählt wie eine Lektion. */
  const [moment, setMoment] = useState<DayMoment | null>(null);
  /** Der Grundakkord klingt einmal, vor der ersten Vorgabe. */
  const keyHeard = useRef(false);
  /** Welche Zeile im Ergebnis gerade klingt (nur ihr Knopf zeigt Anhalten). */
  const [heard, setHeard] = useState<number | null>(null);
  const streakRef = useRef(0);
  const nextRef = useRef<HTMLButtonElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLParagraphElement>(null);

  const done = singDone(state);
  const line: SongSection | undefined = lines[Math.min(state.line, lines.length - 1)];
  const targets = useMemo(() => (line ? lineTargets(sk, layout, line) : []), [sk, layout, line]);
  const task = useMemo(() => lineTask(targets), [targets]);
  const recording = phase !== 'idle';
  // Aus dem Kopf: Ist der erste Versuch entschieden, darf die ganze Zeile klingen.
  const fullLine = mode === 'echo' || lineDecided(state);

  const commit = useCallback((next: SongSingState) => {
    stateRef.current = next;
    setState(next);
  }, []);
  const showAttempt = useCallback((next: Attempt | null) => {
    attemptRef.current = next;
    setAttempt(next);
  }, []);

  useEffect(() => {
    document.title = windowTitle(`${def.title}${SEP}${t(`songbook.sing.${mode}`)}`);
  }, [def.title, mode]);

  // Das Mikrofon bleibt für den ganzen Durchgang offen, auch während der Auswertung: So muss es
  // nicht vor jeder Zeile neu eingeschaltet werden.
  useEffect(() => (done ? undefined : holdMic()), [done]);

  const playLine = useCallback(
    (index: number, slower = false) => {
      const target = lines[index];
      if (!target) return;
      setPrompted(true);
      playMusic(lineMusical(sk, layout, target), { tempo: def.tempo, voice, slower });
    },
    [lines, playMusic, sk, layout, def.tempo, voice],
  );

  /** Vorgabe der aktuellen Zeile; vor der allerersten klingt der Grundakkord. */
  const playPrompt = useCallback(() => {
    if (!line) return;
    const withKey = !keyHeard.current;
    keyHeard.current = true;
    setPrompted(true);
    playMusic(linePrompt(sk, layout, line, mode, withKey), { tempo: def.tempo, voice });
  }, [line, playMusic, sk, layout, mode, def.tempo, voice]);

  // Neue Zeile oder neuer Versuch: Die Vorgabe spielt von selbst, sobald Ton und Mikrofon
  // bereit sind. Ohne Mikrofon wartet die Seite, damit die Zeile nicht ungehört verklingt.
  useEffect(() => {
    if (!engine || !micReady || prompted || attempt || done) return;
    const timer = window.setTimeout(playPrompt, AUTOPLAY_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [engine, micReady, prompted, attempt, done, playPrompt]);

  /** Anhören-Knopf: hält an, was läuft, sonst die Vorgabe bzw. die ganze Zeile. */
  const listen = useCallback(
    (slower = false) => {
      if (player.playing && !slower) {
        stop();
        return;
      }
      if (slower || (fullLine && keyHeard.current)) playLine(stateRef.current.line, slower);
      else playPrompt();
    },
    [player.playing, stop, fullLine, playLine, playPrompt],
  );

  /** Aus dem Kopf: Die Zeile vor dem ersten Versuch vorspielen (zählt nicht als auf Anhieb). */
  const reveal = () => {
    keyHeard.current = true;
    commit(revealSingLine(stateRef.current));
    playLine(stateRef.current.line);
  };

  const finish = useCallback(
    (final: SongSingState) => {
      const { missed } = singResult(final);
      void recordSongSing({ songId: def.id, mode, missed })
        .then(async (saved) => {
          setRecord(saved);
          setMoment(await dayMoment(useSettings.getState().dailyGoal));
        })
        .catch(() => undefined);
      sessionDone();
      playCue('cueDone');
      haptic('done');
    },
    [def.id, mode, sessionDone],
  );

  const submit = useCallback(
    (answer: SingAnswerData) => {
      const current = stateRef.current;
      if (singDone(current) || attemptRef.current) return;
      const correct = evaluateSing(task, answer).correct;
      const first = current.first[current.line] === null;
      // Die Serie zählt Zeilen auf Anhieb: Ein Fehler oder eine vorgespielte Zeile beendet sie.
      if (current.tries === 0) streakRef.current = first && correct ? streakRef.current + 1 : 0;
      commit(singLine(current, correct));
      showAttempt({ answer, correct, first, streak: correct && first ? streakRef.current : 0 });
      playCue(correct ? 'cueRight' : 'cueWrong');
      haptic(correct ? 'right' : 'wrong');
    },
    [task, commit, showAttempt],
  );

  const retry = useCallback(() => {
    stop();
    showAttempt(null);
    setTake((n) => n + 1);
    setPrompted(false);
  }, [stop, showAttempt]);

  const goOn = useCallback(() => {
    const next = nextSingLine(stateRef.current);
    if (next === stateRef.current) return;
    stop();
    commit(next);
    showAttempt(null);
    setTake((n) => n + 1);
    setPrompted(false);
    if (singDone(next)) finish(next);
  }, [stop, commit, showAttempt, finish]);

  // Nach dem Singen: Fokus auf den nächsten Schritt (nach einem Treffer Weiter, sonst Nochmal).
  // Nach Weiter oder Nochmal geht er zur Zeile; Bildschirmleser lesen dann „Zeile 2 von 5“.
  useEffect(() => {
    if (attempt) (attempt.correct ? nextRef : retryRef).current?.focus({ preventScroll: true });
    else if (take > 0) lineRef.current?.focus({ preventScroll: true });
  }, [attempt, take]);

  useHotkey(
    'Enter',
    (event) => {
      if (!isShortcutEvent(event) || targetHandlesActivation(event.target)) return;
      const current = attemptRef.current;
      if (!current) return;
      event.preventDefault();
      if (current.correct) goOn();
      else retry();
    },
    { enabled: attempt !== null },
  );
  // Leertaste: anhören bzw. anhalten, wie in den Lektionen; nie während der Aufnahme.
  useHotkey(
    ' ',
    (event) => {
      if (!isShortcutEvent(event) || targetHandlesActivation(event.target)) return;
      event.preventDefault();
      if (attemptRef.current) {
        if (player.playing) stop();
        else playLine(stateRef.current.line);
      } else listen();
    },
    { enabled: !done && !recording },
  );

  const progress = singProgress(state);
  const last = state.line >= lines.length - 1;
  const tally = attempt ? lineTally(task, attempt.answer) : null;
  const revealed = mode === 'memory' && state.tries === 0 && lineDecided(state);
  const hintKey = better !== null && state.line === 0 && !lineDecided(state) && !attempt;

  return (
    <div
      className="flex flex-col gap-5 short:gap-3"
      data-song-sing={mode}
      data-solution={debug && !done ? JSON.stringify(perfectAnswer(task)) : undefined}
    >
      <TrainerHeader
        title={t(`songbook.sing.${mode}`)}
        subtitle={`${def.title}${SEP}${names.key(tonality)}`}
        back={back}
      >
        <span className="text-sm text-muted tabular-nums" data-sing-count="">
          {progress.done}/{progress.total}
        </span>
      </TrainerHeader>

      <ProgressBar value={progress.done} max={progress.total} label={t('songbook.sing.progress')} />

      {done ? (
        <DayMomentGate moment={moment}>
          <DoneView
            def={def}
            mode={mode}
            tonality={tonality}
            state={state}
            lines={lines}
            record={record}
            playingLine={player.playing ? heard : null}
            onListen={(index) => {
              if (player.playing && heard === index) {
                stop();
                return;
              }
              setHeard(index);
              playLine(index);
            }}
            back={back}
          />
        </DayMomentGate>
      ) : (
        <>
          <div className="flex flex-col items-center gap-3 text-center">
            <p
              ref={lineRef}
              tabIndex={-1}
              className="text-sm font-medium text-muted outline-none"
              data-sing-line={state.line}
            >
              {t('songbook.sing.line', { number: state.line + 1, total: lines.length })}
            </p>
            {attempt ? null : (
              <>
                <div className="flex max-w-[52ch] flex-col gap-1" aria-live="polite">
                  <p className="text-pretty" data-sing-message={revealed ? 'revealed' : 'start'}>
                    {revealed
                      ? t('songbook.sing.revealed')
                      : mode === 'echo'
                        ? t('songbook.sing.startEcho')
                        : t('songbook.sing.startMemory')}
                  </p>
                  {state.line === 0 && state.tries === 0 && !revealed ? (
                    <p className="text-sm text-pretty text-muted">{t('songbook.sing.startKey')}</p>
                  ) : null}
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    icon={player.playing ? <Square /> : <Play />}
                    onClick={() => listen()}
                    disabled={recording}
                    aria-keyshortcuts="Space"
                    data-sing-listen=""
                  >
                    {player.playing
                      ? t('songbook.song.stop')
                      : fullLine
                        ? t('songbook.sing.listenLine')
                        : t('songbook.sing.listenStart')}
                  </Button>
                  {fullLine ? (
                    <Button
                      variant="ghost"
                      icon={<Snail />}
                      onClick={() => listen(true)}
                      disabled={recording}
                    >
                      {t('songbook.sing.slower')}
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      icon={<Lightbulb />}
                      onClick={reveal}
                      disabled={recording}
                      data-sing-reveal=""
                    >
                      {t('songbook.sing.reveal')}
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>

          {hintKey ? (
            <KeyHint def={def} mode={mode} better={better} measured={measured !== null} />
          ) : null}

          <div ref={answerRef} className="mx-auto w-full max-w-2xl">
            <SingAnswer
              key={`${state.line}|${take}`}
              task={task}
              voice={voice}
              play={playMusic}
              stopPlayback={stop}
              answered={attempt !== null}
              given={attempt?.answer ?? null}
              onSubmit={submit}
              onStart={() => setPrompted(true)}
              onPhase={setPhase}
              debugSolution={debug ? perfectAnswer(task) : null}
            />
          </div>

          {attempt && tally ? (
            <div className="mt-auto">
              <FeedbackPanel
                correct={attempt.correct}
                partly={null}
                plain
                solution={
                  attempt.correct
                    ? t(attempt.first ? 'songbook.sing.rightFirst' : 'songbook.sing.rightAgain', {
                        number: state.line + 1,
                      })
                    : attempt.answer.notes.length === 0
                      ? t('songbook.sing.nothing')
                      : t('songbook.sing.wrong')
                }
                answer=""
                wrongHeadline={
                  attempt.answer.notes.length === 0
                    ? t('songbook.sing.nothingTitle')
                    : t('songbook.sing.tally', { right: tally.right, total: tally.total })
                }
                streak={attempt.streak}
                position={state.line}
                willRetry={false}
                tempo={null}
                hearAlways
                hearLabels={{ correct: t('songbook.sing.hear') }}
                onHearYours={null}
                onHearCorrect={() => playLine(stateRef.current.line)}
                onNext={goOn}
                nextRef={nextRef}
                nextLabel={last ? t('songbook.sing.last') : undefined}
                retry={{ label: t('songbook.sing.again'), onClick: retry, first: !attempt.correct }}
                retryRef={retryRef}
                revealRef={answerRef}
              />
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

/** Passt das Lied in dieser Tonart nicht zur Stimme: leiser Vorschlag einer besseren. */
function KeyHint({
  def,
  mode,
  better,
  measured,
}: {
  def: SongDef;
  mode: SongSingMode;
  better: KeyRef;
  measured: boolean;
}) {
  const names = useNoteNames();
  const key = names.key(better);
  const link =
    'inline-flex min-h-11 items-center font-medium text-accent underline-offset-4 hover:underline';
  return (
    <div
      className="flex flex-col items-center gap-1 text-center text-sm text-pretty text-muted"
      data-sing-key-hint=""
    >
      <p className="max-w-[52ch]">
        {measured
          ? t('songbook.sing.keyHint', { key })
          : t('songbook.sing.keyHintDefault', { key })}
      </p>
      <div className="flex flex-wrap justify-center gap-x-5">
        <Link to={singPath(def.id, mode, better)} replace className={link}>
          {t('songbook.sing.keyAction', { key })}
        </Link>
        {measured ? null : (
          <Link to={VOICE_RANGE_PATH} className={link}>
            {t('songbook.sing.measure')}
          </Link>
        )}
      </div>
    </div>
  );
}

type LineStatus = 'first' | 'later' | 'shown' | 'missed';

function lineStatus(state: SongSingState, index: number): LineStatus {
  if (state.first[index] === true) return 'first';
  if (!state.hit[index]) return 'missed';
  return state.shown[index] ? 'shown' : 'later';
}

const STATUS_ICON = { first: Check, later: RotateCcw, shown: Lightbulb, missed: X } as const;
const STATUS_TONE = {
  first: 'text-success',
  later: 'text-muted',
  shown: 'text-muted',
  missed: 'text-danger',
} as const;
const STATUS_TEXT = {
  first: 'songbook.sing.lineFirst',
  later: 'songbook.sing.lineLater',
  shown: 'songbook.sing.lineShown',
  missed: 'songbook.sing.lineMissed',
} as const;

function DoneView({
  def,
  mode,
  tonality,
  state,
  lines,
  record,
  playingLine,
  onListen,
  back,
}: {
  def: SongDef;
  mode: SongSingMode;
  tonality: KeyRef;
  state: SongSingState;
  lines: readonly SongSection[];
  record: SongProgressRecord | null;
  playingLine: number | null;
  onListen: (index: number) => void;
  back: string;
}) {
  const navigate = useNavigate();
  // Der nächste Schritt bekommt den Fokus, auch wenn er nach dem Speichern wechselt.
  const focusPrimary = useCallback((el: HTMLElement | null) => {
    el?.focus({ preventScroll: true });
  }, []);
  const { lines: total, firstTry, missed } = singResult(state);
  const verdict =
    missed === 0 ? mode : firstTry * 3 >= total * 2 ? ('good' as const) : ('keepGoing' as const);
  const slug = keySlug(tonality);
  const resume = record?.resume ?? null;
  // Nach dem Nachsingen aus dem Kopf; danach ans Klavier: heraushören oder, wenn das Lied schon
  // gefunden ist, am Stück spielen.
  const nextStep =
    mode === 'echo'
      ? { to: singPath(def.id, 'memory', tonality), label: t('songbook.sing.toMemory') }
      : record?.foundAt != null
        ? { to: trainerPath(def.id, 'play', tonality), label: t('songbook.sing.toPlay') }
        : {
            to:
              resume?.key === slug
                ? trainerPath(def.id, 'find', tonality, resume.section)
                : trainerPath(def.id, 'find', tonality),
            label: t('songbook.sing.toFind'),
          };
  // Wackelt noch viel, ist eine weitere Runde der bessere Schritt.
  const againFirst = verdict === 'keepGoing';
  const again = () => void navigate(singPath(def.id, mode, tonality), { replace: true });

  return (
    <div className="flex flex-col items-center gap-5 text-center" role="status" data-sing-done="">
      <div className="flex flex-col items-center gap-2">
        <p className="text-2xl font-semibold tracking-tight text-balance">
          {mode === 'echo'
            ? t('songbook.sing.doneEcho', { title: def.title })
            : t('songbook.sing.doneMemory', { title: def.title })}
        </p>
        <p className="font-medium" data-sing-result={firstTry}>
          {missed === 0
            ? t('songbook.sing.doneAll', { total })
            : firstTry === 0
              ? t('songbook.sing.doneNone', { total })
              : t('songbook.sing.done', { count: firstTry, total })}
        </p>
        <p className="max-w-[48ch] text-pretty text-muted">
          {t(`songbook.sing.doneText.${verdict}`)}
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {againFirst ? (
          <Button
            ref={focusPrimary}
            variant="primary"
            size="lg"
            icon={<RotateCcw />}
            onClick={again}
            data-summary-actions=""
          >
            {t('songbook.trainer.again')}
          </Button>
        ) : (
          <Link
            ref={focusPrimary}
            to={nextStep.to}
            className={buttonClasses('primary', 'lg')}
            data-summary-actions=""
            data-sing-next=""
          >
            {nextStep.label}
          </Link>
        )}
        {againFirst ? (
          <Link
            to={nextStep.to}
            className={buttonClasses('secondary', 'lg')}
            data-summary-actions=""
            data-sing-next=""
          >
            {nextStep.label}
          </Link>
        ) : (
          <Button size="lg" icon={<RotateCcw />} onClick={again} data-summary-actions="">
            {t('songbook.trainer.again')}
          </Button>
        )}
      </div>
      <LineList state={state} lines={lines} playingLine={playingLine} onListen={onListen} />
      <Link
        to={back}
        className="inline-flex min-h-11 items-center font-medium text-accent underline-offset-4 hover:underline"
        data-summary-actions=""
      >
        {t('songbook.trainer.backToSong')}
      </Link>
    </div>
  );
}

/** Die Zeilen des Durchgangs: auf Anhieb, beim Wiederholen, nach dem Vorspielen oder noch nicht. */
function LineList({
  state,
  lines,
  playingLine,
  onListen,
}: {
  state: SongSingState;
  lines: readonly SongSection[];
  playingLine: number | null;
  onListen: (index: number) => void;
}) {
  return (
    <section className="flex w-full max-w-md flex-col gap-2 text-left" data-sing-lines="">
      <h2 className="text-center text-sm font-medium text-muted">{t('songbook.sing.lines')}</h2>
      <ol className="divide-y-[0.5px] divide-[var(--separator)] border-y-[0.5px] border-[var(--separator)]">
        {lines.map((_, i) => {
          const status = lineStatus(state, i);
          const Icon = STATUS_ICON[status];
          const playing = playingLine === i;
          return (
            <li
              key={i}
              className="flex min-h-12 items-center gap-3 py-1"
              data-sing-line-result={status}
            >
              <Icon
                aria-hidden="true"
                className={cx('size-4 shrink-0', STATUS_TONE[status])}
                strokeWidth={2.5}
              />
              <span className="min-w-0 flex-1">
                <span className="font-medium">
                  {t('songbook.sing.lineName', { number: i + 1 })}
                </span>
                <span className="text-muted">
                  {SEP}
                  {t(STATUS_TEXT[status])}
                </span>
              </span>
              <IconButton
                label={
                  playing
                    ? t('songbook.song.stop')
                    : t('songbook.sing.listenNumber', { number: i + 1 })
                }
                icon={playing ? <Square /> : <Play />}
                onClick={() => onListen(i)}
              />
            </li>
          );
        })}
      </ol>
    </section>
  );
}
