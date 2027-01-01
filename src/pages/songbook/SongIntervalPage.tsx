import { Check, Play, Snail, Square, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { appendMusical, musicalLength, type Musical } from '@/audio/plan';
import { SEP, t } from '@/content/i18n';
import { intervalTrait } from '@/content/sound-traits';
import type { SongProgressRecord } from '@/data/db';
import {
  againTarget,
  answerPitch,
  intervalTally,
  isRightAnswer,
  levelIntervals,
  passageMusical,
  planRound,
  questionMusical,
  sizeDifference,
  snippetSong,
  snippetSteps,
  SONG_INTERVAL_LEVELS,
  SONG_INTERVAL_ROUND,
  stepMusical,
  stepPitches,
  type IntervalSnippet,
  type MelodyStep,
  type SongIntervalLevel,
} from '@/exercises/by-ear/song-interval';
import { againLines, pickAgain } from '@/exercises/by-ear/song-misses';
import { songInKey } from '@/exercises/by-ear/songbook';
import { SONGS } from '@/exercises/by-ear/songs';
import { degreeOfPitch, spellDegree } from '@/exercises/degrees/context';
import { intervalItem } from '@/exercises/intervals/items';
import { createRng, randomSeed } from '@/generators/rng';
import { certaintyOf, type DecisionResult } from '@/learning/certainty';
import { useSettings } from '@/state/settings-store';
import { intervalDef, type IntervalId } from '@/theory/intervals';
import { AudioGate } from '@/ui/audio/AudioGate';
import { playCue } from '@/ui/audio/cues';
import {
  Button,
  buttonClasses,
  IconButton,
  ProgressBar,
  SegmentedControl,
  Switch,
} from '@/ui/components';
import { cx } from '@/ui/cx';
import { haptic } from '@/ui/feedback/haptics';
import { useHotkey } from '@/ui/hooks/useHotkey';
import { useNoteNames, type NoteNames } from '@/ui/hooks/useNoteNames';
import { windowTitle } from '@/ui/layout/window-title';
import { DayMomentGate } from '@/ui/learn/DayMoment';
import { dayMoment, type DayMoment } from '@/ui/learn/record';
import { CheckBar } from '@/ui/session/CheckBar';
import { FeedbackPanel, type SoundTraitLine } from '@/ui/session/FeedbackPanel';
import { isDebug, isShortcutEvent, targetHandlesActivation } from '@/ui/session/keys';
import { usePlayer } from '@/ui/session/use-player';
import { AgainDone, AgainMarker, AgainStart } from './AgainNotes';
import { MelodyLine } from './MelodyLine';
import { SONGBOOK_PATH } from './paths';
import { ReviewSongTitle } from './ReviewSongTitle';
import {
  againReviewText,
  keyQuestion,
  useMelodyFollow,
  useNoteLine,
  useRoundSession,
  type SoundingNote,
} from './song-round';
import { useSongProgress } from './song-refresh';
import { TrainerHeader } from './TrainerHeader';

/** Pause zwischen deinem Intervall und dem richtigen beim Unterschied (Schläge). */
const DIFFERENCE_GAP = 1.5;
/** Nach „Prüfen“ klingen die zwei Töne für sich, nach einer kurzen Pause. */
const STEP_DELAY_MS = 450;
/** Tempo der zwei Töne für sich, wie schnell das Lied auch ist (Schläge je Minute). */
const STEP_TEMPO = 90;

type ListenMode = 'question' | 'yours' | 'difference' | 'step' | 'whole';

interface Round {
  chords: boolean;
  level: SongIntervalLevel;
  snippets: IntervalSnippet[];
  index: number;
  answers: IntervalId[];
  decisions: DecisionResult[];
  checked: boolean;
  done: boolean;
}

/** Was gerade klingt; `offset`: der erste klingende Ton als Ton der Stelle (bei den zwei Tönen). */
interface Listening {
  snippet: number;
  mode: ListenMode;
  offset: number;
}

/** Ein Schritt in Worten: „kleine Terz abwärts“, ein wiederholter Ton „gleicher Ton“. */
function stepWords(names: NoteNames, step: MelodyStep): string {
  if (step.direction === null) return t('songbook.interval.same');
  return `${names.intervalLong(step.interval)} ${t(`songbook.interval.${step.direction}`)}`;
}

/**
 * Intervall im Lied (D-150) als Fokus-Seite: Eine Stelle aus einem Lied des Liederbuchs klingt
 * und bleibt nach einem Schritt der Melodie stehen. Man wählt, welches Intervall dieser letzte
 * Schritt war. Keine Klaviatur nötig, also auch unterwegs mit Kopfhörern.
 */
export function SongIntervalPage() {
  // Jeder Aufruf beginnt frisch (auch aus der Suche, während man schon hier ist).
  const { key: visit } = useLocation();
  return (
    <AudioGate>
      <SongIntervalTrainer key={visit} />
    </AudioGate>
  );
}

function SongIntervalTrainer() {
  const level = useSettings((s) => s.songIntervalLevel);
  const chords = useSettings((s) => s.songIntervalChords);
  const setLevel = useSettings((s) => s.setSongIntervalLevel);
  const setChords = useSettings((s) => s.setSongIntervalChords);
  const voice = useSettings((s) => s.defaultVoice);
  const records = useSongProgress();
  const player = usePlayer();
  const session = useRoundSession();
  // Für Tests (nur im Debug-Modus): `?seed=…` legt die erste Runde fest.
  const [params] = useSearchParams();
  const seedRef = useRef<number | null>(
    isDebug() && Number(params.get('seed')) > 0 ? Number(params.get('seed')) : null,
  );

  const [round, setRound] = useState<Round | null>(null);
  const roundRef = useRef<Round | null>(null);
  /** Neuer Stand der Runde: sofort für Tasten und Klänge, im nächsten Bild für die Anzeige. */
  const commit = useCallback((next: Round) => {
    roundRef.current = next;
    setRound(next);
  }, []);
  const [pick, setPick] = useState<IntervalId | null>(null);
  const pickRef = useRef<IntervalId | null>(null);
  /** Umentscheidungen vor „Prüfen“ (D-137) und die dabei verworfenen Antworten. */
  const changes = useRef(0);
  const abandoned = useRef<IntervalId[]>([]);
  const [moment, setMoment] = useState<DayMoment | null>(null);
  /** Was zuletzt angefangen hat zu klingen (für Knopf-Beschriftungen). */
  const [listening, setListening] = useState<Listening | null>(null);
  const follow = useMelodyFollow();
  const { track, clear: clearFollow } = follow;
  const sounding: SoundingNote | null =
    listening && follow.sounding
      ? { ...follow.sounding, index: follow.sounding.index + listening.offset }
      : null;
  const stepTimer = useRef(0);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const linesRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    document.title = windowTitle(t('songbook.interval.title'));
  }, []);
  useEffect(() => () => window.clearTimeout(stepTimer.current), []);

  const progress = useMemo(
    () => new Map<string, SongProgressRecord>((records ?? []).map((r) => [r.songId, r])),
    [records],
  );
  // Schritte, die beim letzten Mal danebenlagen (D-148), und wie viele davon diesmal kommen.
  const again = useMemo(() => againLines(records ?? [], 'interval'), [records]);
  const comingBack = useMemo(
    () => pickAgain(again, (line) => againTarget(line, level) !== null).length,
    [again, level],
  );
  const noteLine = useNoteLine('interval');

  const listen = useCallback(
    (snippetIndex: number, mode: ListenMode, options: { slower?: boolean; from?: Round } = {}) => {
      window.clearTimeout(stepTimer.current);
      const current = options.from ?? roundRef.current;
      const snippet = current?.snippets[snippetIndex];
      if (!current || !snippet) return;
      const answer = current.answers[snippetIndex];
      const yours = answer === undefined ? undefined : answerPitch(snippet, answer);
      const withChords = current.chords;
      let musical: Musical;
      let perPass = snippet.target + 1;
      let offset = 0;
      switch (mode) {
        case 'question':
          musical = questionMusical(snippet, { chords: withChords });
          break;
        case 'yours':
          musical = questionMusical(snippet, { chords: withChords, pitch: yours });
          break;
        case 'difference': {
          const first = questionMusical(snippet, { chords: withChords, pitch: yours });
          const second = questionMusical(snippet, { chords: withChords });
          musical = appendMusical(
            { ...first, length: musicalLength(first) + DIFFERENCE_GAP },
            second,
          );
          break;
        }
        case 'step':
          musical = stepMusical(snippet);
          perPass = 2;
          offset = snippet.target - 1;
          break;
        case 'whole':
          musical = passageMusical(snippet, { chords: withChords });
          perPass = snippet.range.end - snippet.range.start;
          break;
      }
      const sk = songInKey(snippet.songId, snippet.key);
      const handle = player.play(musical, {
        tempo: mode === 'step' ? STEP_TEMPO : sk.song.def.tempo,
        voice,
        slower: options.slower ?? false,
      });
      if (!handle) return;
      setListening({ snippet: snippetIndex, mode, offset });
      track(handle, perPass, () => setListening(null));
    },
    [player, voice, track],
  );

  const stop = useCallback(() => {
    window.clearTimeout(stepTimer.current);
    player.stop();
    clearFollow();
    setListening(null);
  }, [player, clearFollow]);

  const resetPick = () => {
    pickRef.current = null;
    setPick(null);
    changes.current = 0;
    abandoned.current = [];
  };

  const startRound = () => {
    if (!records) return;
    const snippets = planRound(
      progress,
      level,
      createRng(seedRef.current ?? randomSeed()),
      SONG_INTERVAL_ROUND,
      again,
    );
    seedRef.current = null;
    if (snippets.length === 0) return;
    const fresh: Round = {
      chords,
      level,
      snippets,
      index: 0,
      answers: [],
      decisions: [],
      checked: false,
      done: false,
    };
    session.begin();
    resetPick();
    setMoment(null);
    commit(fresh);
    listen(0, 'question', { from: fresh });
  };

  const choose = useCallback((answer: IntervalId) => {
    const current = roundRef.current;
    if (!current || current.checked) return;
    const before = pickRef.current;
    if (before === answer) return;
    if (before !== null) {
      changes.current += 1;
      abandoned.current.push(before);
    }
    pickRef.current = answer;
    setPick(answer);
  }, []);

  const check = () => {
    const current = roundRef.current;
    const answer = pickRef.current;
    const snippet = current?.snippets[current.index];
    if (!current || !snippet || current.checked || answer === null) return;
    const right = isRightAnswer(snippet, answer);
    const decision: DecisionResult = {
      changes: changes.current,
      certainty: certaintyOf(changes.current, 1),
      wavered: [],
      hadRight: !right && abandoned.current.some((a) => isRightAnswer(snippet, a)),
    };
    stop();
    noteLine(
      {
        songId: snippet.songId,
        section: snippet.section,
        note: snippet.target,
        key: snippet.key.tonic,
      },
      right,
    );
    const next: Round = {
      ...current,
      checked: true,
      answers: [...current.answers, answer],
      decisions: [...current.decisions, decision],
    };
    commit(next);
    playCue(right ? 'cueRight' : 'cueWrong');
    haptic(right ? 'right' : 'wrong');
    // Danach klingen die zwei Töne für sich: So hört man den Schritt ohne das Lied drumherum.
    stepTimer.current = window.setTimeout(() => {
      listen(next.index, 'step', { from: next });
    }, STEP_DELAY_MS);
  };

  const goOn = () => {
    const current = roundRef.current;
    if (!current?.checked) return;
    resetPick();
    if (current.index + 1 >= current.snippets.length) {
      stop();
      const finished: Round = { ...current, done: true };
      commit(finished);
      const correct = finished.answers.filter((a, i) => {
        const s = finished.snippets[i];
        return s !== undefined && isRightAnswer(s, a);
      }).length;
      void session
        .finish(finished.snippets.length, correct)
        .then(async () => {
          setMoment(await dayMoment(useSettings.getState().dailyGoal));
        })
        .catch(() => undefined);
      playCue('cueDone');
      haptic('done');
      return;
    }
    const next: Round = { ...current, index: current.index + 1, checked: false };
    commit(next);
    listen(next.index, 'question', { from: next });
  };

  // Nach „Prüfen“ liegt der Fokus auf „Weiter“, bei einer neuen Stelle auf ihrem Titel. Eine neue
  // Stelle und das Ergebnis beginnen oben.
  const phaseKey = round
    ? `${String(round.index)}|${String(round.checked)}|${String(round.done)}`
    : '';
  useEffect(() => {
    const current = roundRef.current;
    if (!current) return;
    if (current.checked && !current.done) {
      nextRef.current?.focus({ preventScroll: true });
      return;
    }
    window.scrollTo({ top: 0 });
    if (!current.done) titleRef.current?.focus({ preventScroll: true });
  }, [phaseKey]);

  const asking = round !== null && !round.done && !round.checked;
  const answered = round !== null && !round.done && round.checked;

  useHotkey(
    'Enter',
    (event) => {
      if (!isShortcutEvent(event) || targetHandlesActivation(event.target)) return;
      if (answered) {
        event.preventDefault();
        goOn();
      } else if (asking && pickRef.current !== null) {
        event.preventDefault();
        check();
      }
    },
    { enabled: asking || answered },
  );
  useHotkey(
    ' ',
    (event) => {
      if (!isShortcutEvent(event) || targetHandlesActivation(event.target) || !round) return;
      event.preventDefault();
      if (player.playing) stop();
      else listen(round.index, 'question');
    },
    { enabled: asking },
  );
  useHotkey(
    'l',
    (event) => {
      if (!isShortcutEvent(event) || !round) return;
      event.preventDefault();
      listen(round.index, 'question', { slower: true });
    },
    { enabled: asking },
  );
  // Ziffern wählen das Intervall in der Reihenfolge der Knöpfe: 1 bis 9, die 0 für das zehnte.
  const askedSnippet = asking ? (round.snippets[round.index] ?? null) : null;
  const askedLevel = round?.level ?? level;
  useEffect(() => {
    if (!askedSnippet) return;
    const options = levelIntervals(askedLevel);
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isShortcutEvent(event)) return;
      const digit = /^(?:Digit|Numpad)([0-9])$/.exec(event.code);
      if (!digit) return;
      const number = Number(digit[1]);
      const option = options[number === 0 ? 9 : number - 1];
      if (option === undefined) return;
      event.preventDefault();
      choose(option);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [askedSnippet, askedLevel, choose]);

  if (!round) {
    return (
      <StartView
        level={level}
        chords={chords}
        comingBack={comingBack}
        ready={records !== undefined}
        onLevel={setLevel}
        onChords={setChords}
        onStart={startRound}
      />
    );
  }

  const total = round.snippets.length;
  const doneCount = round.answers.length;

  return (
    <div className="flex min-h-[calc(100dvh-2rem)] flex-col gap-6 lg:min-h-[calc(100dvh-4rem)] short:gap-3">
      <TrainerHeader
        title={t('songbook.interval.title')}
        subtitle={
          round.done
            ? t('songbook.title')
            : t('songbook.interval.position', { number: round.index + 1, total })
        }
        back={SONGBOOK_PATH}
      >
        <span className="text-sm text-muted tabular-nums" data-song-interval-count="">
          {doneCount}/{total}
        </span>
      </TrainerHeader>

      <ProgressBar value={doneCount} max={total} label={t('songbook.interval.progress')} />

      {round.done ? (
        <DayMomentGate moment={moment}>
          <DoneView
            round={round}
            listening={listening}
            onListen={(i) => {
              if (listening?.snippet === i && player.playing) stop();
              else listen(i, 'question');
            }}
            onAgain={startRound}
          />
        </DayMomentGate>
      ) : (
        <Question
          key={round.index}
          round={round}
          pick={pick}
          sounding={sounding}
          listening={listening?.snippet === round.index ? listening.mode : null}
          playing={player.playing}
          titleRef={titleRef}
          linesRef={linesRef}
          nextRef={nextRef}
          onChoose={choose}
          onCheck={check}
          onNext={goOn}
          onListen={(mode, slower) => {
            if (player.playing && !slower && listening?.mode === mode) stop();
            else listen(round.index, mode, { slower });
          }}
        />
      )}
    </div>
  );
}

function StartView({
  level,
  chords,
  comingBack,
  ready,
  onLevel,
  onChords,
  onStart,
}: {
  level: SongIntervalLevel;
  chords: boolean;
  comingBack: number;
  ready: boolean;
  onLevel: (level: SongIntervalLevel) => void;
  onChords: (chords: boolean) => void;
  onStart: () => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <TrainerHeader
        title={t('songbook.interval.title')}
        subtitle={t('songbook.title')}
        back={SONGBOOK_PATH}
      />
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p className="text-pretty">{t('songbook.interval.intro')}</p>
          <p className="text-sm text-pretty text-muted" data-song-interval-pool="">
            {t('songbook.interval.round', { count: SONG_INTERVAL_ROUND })}{' '}
            {t('songbook.interval.pool', { count: SONGS.length })}
          </p>
          <AgainStart count={comingBack} unit="spots" />
        </div>
        <div className="flex flex-col gap-2">
          <SegmentedControl
            label={t('songbook.interval.level')}
            options={SONG_INTERVAL_LEVELS.map((value) => ({
              value,
              label: t(`songbook.interval.levels.${value}`),
            }))}
            value={level}
            onChange={onLevel}
          />
          <p className="text-sm text-pretty text-muted" data-song-interval-level-text="">
            {t(`songbook.interval.levelText.${level}`)}
          </p>
        </div>
        <Switch
          label={t('songbook.interval.chords')}
          description={t('songbook.interval.chordsHint')}
          checked={chords}
          onChange={onChords}
        />
        <div className="flex justify-center pt-2">
          <Button
            variant="primary"
            size="lg"
            disabled={!ready}
            onClick={onStart}
            data-song-interval-start=""
          >
            {t('songbook.interval.start')}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Question({
  round,
  pick,
  sounding,
  listening,
  playing,
  titleRef,
  linesRef,
  nextRef,
  onChoose,
  onCheck,
  onNext,
  onListen,
}: {
  round: Round;
  pick: IntervalId | null;
  sounding: SoundingNote | null;
  listening: ListenMode | null;
  playing: boolean;
  titleRef: RefObject<HTMLHeadingElement | null>;
  linesRef: RefObject<HTMLDivElement | null>;
  nextRef: RefObject<HTMLButtonElement | null>;
  onChoose: (answer: IntervalId) => void;
  onCheck: () => void;
  onNext: () => void;
  onListen: (mode: ListenMode, slower: boolean) => void;
}) {
  const names = useNoteNames();
  const questionId = useId();
  const snippet = round.snippets[round.index];
  if (!snippet) return null;
  const def = snippetSong(snippet);
  const answer = round.checked ? (round.answers[round.index] ?? null) : null;
  const right = answer !== null && isRightAnswer(snippet, answer);
  const last = round.index + 1 >= round.snippets.length;
  const part =
    snippet.lines.length > 1
      ? t('songbook.interval.part', { from: snippet.section + 1, to: snippet.section + 2 })
      : t('songbook.interval.partOne', { number: snippet.section + 1 });
  // Richtige Antworten in Folge innerhalb der Runde, einschließlich dieser.
  let streak = 0;
  for (let i = round.answers.length - 1; i >= 0; i--) {
    const s = round.snippets[i];
    const a = round.answers[i];
    if (!s || a === undefined || !isRightAnswer(s, a)) break;
    streak += 1;
  }
  // Die zwei Töne mit Namen in der Tonart der Stelle, mit Oktave: „von g¹ nach e¹“.
  const sk = songInKey(snippet.songId, snippet.key);
  const tonic = keyQuestion(snippet.key).tonic;
  const spell = (pitch: number) =>
    names.note(spellDegree(tonic, degreeOfPitch(sk.tonic, pitch), pitch));
  const [fromPitch, toPitch] = stepPitches(snippet);
  const solution = t('songbook.interval.solution', {
    interval: names.intervalLong(snippet.interval),
    direction: t(`songbook.interval.${snippet.direction}`),
    from: spell(fromPitch),
    to: spell(toPitch),
  });
  // Um einen Halbton daneben: Die Antwort war größer (+1) oder kleiner (−1) als der Schritt.
  const off = answer === null || right ? 0 : sizeDifference(snippet, answer);
  const answerText =
    answer === null
      ? ''
      : [
          t('songbook.interval.answer', { interval: names.intervalLong(answer) }),
          off === 1 ? t('songbook.interval.smaller') : null,
          off === -1 ? t('songbook.interval.bigger') : null,
        ]
          .filter(Boolean)
          .join(' ');
  // Hörmerkmale nach einem Fehler: wie das richtige Intervall klingt und wie das gewählte.
  const traits: SoundTraitLine[] = [];
  if (answer !== null && !right) {
    for (const [id, yours] of [
      [snippet.interval, false],
      [answer, true],
    ] as const) {
      const text = intervalTrait(id);
      if (text) traits.push({ label: intervalDef(id).long, text, yours });
    }
  }
  const nowLabel =
    listening === 'difference' && sounding
      ? sounding.pass === 0
        ? t('songbook.interval.nowYours')
        : t('songbook.interval.nowOriginal')
      : null;
  const toggleLabel = (mode: ListenMode, label: string) =>
    playing && listening === mode ? t('songbook.song.stop') : label;
  return (
    <div className="flex flex-1 flex-col gap-6 short:gap-3">
      <div className="flex flex-col items-center gap-1 text-center">
        <h2
          ref={titleRef}
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight text-balance outline-none short:text-xl"
          data-song-interval-song={snippet.songId}
          data-song-key={snippet.key.tonic}
        >
          {def.title}
        </h2>
        <p className="text-sm text-muted">{[part, names.key(snippet.key)].join(SEP)}</p>
        {snippet.again ? <AgainMarker /> : null}
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {round.checked ? (
          <>
            <Button
              icon={playing && listening === 'step' ? <Square /> : <Play />}
              onClick={() => onListen('step', false)}
              data-song-interval-step=""
            >
              {toggleLabel('step', t('songbook.interval.step'))}
            </Button>
            <Button
              variant="ghost"
              icon={playing && listening === 'whole' ? <Square /> : <Play />}
              onClick={() => onListen('whole', false)}
              data-song-interval-whole=""
            >
              {toggleLabel('whole', t('songbook.interval.whole'))}
            </Button>
          </>
        ) : (
          <>
            <Button
              icon={playing && listening === 'question' ? <Square /> : <Play />}
              onClick={() => onListen('question', false)}
              aria-keyshortcuts="Space"
              data-song-interval-listen=""
            >
              {toggleLabel('question', t('songbook.interval.listenAgain'))}
            </Button>
            <Button
              variant="ghost"
              icon={<Snail />}
              onClick={() => onListen('question', true)}
              aria-keyshortcuts="L"
            >
              {t('songbook.trainer.slower')}
            </Button>
          </>
        )}
      </div>

      <div ref={linesRef} className="mx-auto flex w-full max-w-2xl flex-col gap-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-medium" id={questionId}>
            {t('songbook.interval.question')}
          </p>
          {nowLabel ? (
            <p
              aria-hidden="true"
              className="text-sm font-medium text-muted"
              data-song-interval-now=""
            >
              {nowLabel}
            </p>
          ) : null}
        </div>
        <p className="-mt-3 text-sm text-pretty text-muted short:hidden">
          {t('songbook.interval.questionHint')}
        </p>
        <IntervalLine snippet={snippet} checked={round.checked} right={right} sounding={sounding} />
        <IntervalChoices
          snippet={snippet}
          level={round.level}
          pick={round.checked ? answer : pick}
          checked={round.checked}
          labelledBy={questionId}
          onChoose={onChoose}
          onCheck={onCheck}
        />
      </div>

      <div className="mt-auto">
        {round.checked && answer !== null ? (
          <FeedbackPanel
            correct={right}
            partly={null}
            plain
            item={intervalItem(snippet.interval, snippet.direction)}
            solution={solution}
            answer={answerText}
            streak={right ? streak : 0}
            position={round.index}
            willRetry={false}
            tempo={null}
            decision={round.decisions[round.index] ?? null}
            hearLabels={{
              yours: t('songbook.interval.yours'),
              correct: t('songbook.interval.original'),
            }}
            onHearYours={right ? null : () => onListen('yours', false)}
            onHearCorrect={() => onListen('question', false)}
            onHearDifference={right ? null : () => onListen('difference', false)}
            traits={traits}
            onNext={onNext}
            nextRef={nextRef}
            nextLabel={last ? t('songbook.interval.last') : undefined}
            revealRef={linesRef}
          />
        ) : (
          <CheckBar disabled={pick === null} onCheck={onCheck} />
        )}
      </div>
    </div>
  );
}

/**
 * Die Stelle als Punkte, Zeile für Zeile wie im Lied. Vor dem Prüfen auf einer Linie (sonst
 * verriete die Höhe den Sprung) und nur bis zum zweiten Ton des Schritts, der liegen bleibt; der
 * Ton davor ist betont. Danach entfaltet sich die ganze Stelle zur Melodie, unter jedem Ton der
 * Schritt in ihn hinein.
 */
function IntervalLine({
  snippet,
  checked,
  right,
  sounding,
}: {
  snippet: IntervalSnippet;
  checked: boolean;
  right: boolean;
  sounding: SoundingNote | null;
}) {
  const names = useNoteNames();
  const pitches = useMemo(
    () =>
      songInKey(snippet.songId, snippet.key).notes.slice(snippet.range.start, snippet.range.end),
    [snippet],
  );
  const steps = useMemo(() => snippetSteps(snippet), [snippet]);
  const mark = right ? 'right' : 'wrong';
  return (
    <MelodyLine
      pitches={pitches}
      lines={snippet.lines}
      contour={checked}
      shown={(note) => checked || note <= snippet.target}
      dot={(note) =>
        note === snippet.target
          ? checked
            ? mark
            : 'ask'
          : note === snippet.target - 1
            ? 'strong'
            : 'plain'
      }
      label={(note) => {
        const target = note === snippet.target;
        if (!checked) return target ? { text: '?', tone: 'strong', mark: 'target' } : null;
        const step = steps[note];
        if (!step) return null;
        return {
          text: step.direction === null ? '=' : intervalDef(step.interval).short,
          tone: target ? mark : 'muted',
          mark: target ? 'target' : undefined,
        };
      }}
      sounding={sounding?.index ?? null}
      testId="song-interval"
      srText={
        checked
          ? t('songbook.interval.melodySteps', {
              steps: steps.flatMap((step) => (step ? [stepWords(names, step)] : [])).join(', '),
            })
          : null
      }
    />
  );
}

/**
 * Spalten der Auswahl je Anzahl der Intervalle, nach dem Platz in rem (große Schrift zählt also
 * mit). Ein Knopf braucht fürs Kürzel 2,5 rem, mit Zeichen daneben und Namen darunter 3,875 rem.
 * Zehn Knöpfe stehen zu fünft in zwei Reihen; reicht das nicht (kleines Handy, große Schrift),
 * zu viert, die letzten zwei in der Mitte.
 */
const CHOICE_GRID: Record<number, string> = {
  4: 'max-w-md grid-cols-4',
  6: 'max-w-xl grid-cols-3 @min-[26rem]:grid-cols-6',
  10: 'max-w-2xl grid-cols-4 @min-[14.75rem]:grid-cols-5 @max-[14.75rem]:[&>:nth-child(9)]:col-start-2',
};

/**
 * Die Intervalle zum Antworten als Auswahl: Tippen wählt, Pfeiltasten wandern, Enter auf dem
 * gewählten prüft. Groß steht das Kürzel („k3“), darunter der Name, wenn lange Namen eingestellt
 * sind. Ist ein Knopf dafür zu schmal, steht nur das Kürzel darin, und Haken oder Kreuz rücken
 * nach dem Prüfen darunter.
 */
function IntervalChoices({
  snippet,
  level,
  pick,
  checked,
  labelledBy,
  onChoose,
  onCheck,
}: {
  snippet: IntervalSnippet;
  level: SongIntervalLevel;
  pick: IntervalId | null;
  checked: boolean;
  labelledBy: string;
  onChoose: (answer: IntervalId) => void;
  onCheck: () => void;
}) {
  const style = useSettings((s) => s.intervalNames);
  const options = levelIntervals(level);
  const groupRef = useRef<HTMLDivElement>(null);
  const [focusKey, setFocusKey] = useState<IntervalId | null>(null);
  const tabStop = pick ?? focusKey ?? options[0];

  const move = (from: IntervalId, by: number | 'first' | 'last') => {
    const at = options.indexOf(from);
    const index =
      by === 'first'
        ? 0
        : by === 'last'
          ? options.length - 1
          : (at + by + options.length) % options.length;
    const next = options[index];
    if (next === undefined) return;
    setFocusKey(next);
    groupRef.current
      ?.querySelector<HTMLButtonElement>(`[data-song-interval-option="${next}"]`)
      ?.focus();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, option: IntervalId) => {
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        move(option, 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        move(option, -1);
        break;
      case 'Home':
        move(option, 'first');
        break;
      case 'End':
        move(option, 'last');
        break;
      case 'Enter':
        if (checked) return;
        if (pick === option) onCheck();
        else onChoose(option);
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  const state = (option: IntervalId): 'target' | 'wrong' | 'picked' | null => {
    if (checked) {
      if (option === snippet.interval) return 'target';
      if (option === pick) return 'wrong';
      return null;
    }
    return option === pick ? 'picked' : null;
  };

  return (
    <div className="@container pt-1">
      <div
        ref={groupRef}
        role="radiogroup"
        aria-labelledby={labelledBy}
        className={cx('mx-auto grid w-full gap-2', CHOICE_GRID[options.length])}
        data-song-interval-answer={isDebug() ? snippet.interval : undefined}
      >
        {options.map((option) => {
          const mark = state(option);
          const def = intervalDef(option);
          const Icon = mark === 'target' ? Check : mark === 'wrong' ? X : null;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={pick === option}
              aria-label={
                mark === 'target'
                  ? `${def.long}, ${t('songbook.interval.rightMark')}`
                  : mark === 'wrong'
                    ? `${def.long}, ${t('songbook.interval.yourMark')}`
                    : def.long
              }
              tabIndex={tabStop === option ? 0 : -1}
              disabled={checked}
              onClick={() => onChoose(option)}
              onKeyDown={(e) => onKeyDown(e, option)}
              onFocus={() => setFocusKey(option)}
              className={cx(
                // Jeder Knopf misst seinen Platz selbst (Container): Ab 3,375 rem stehen Zeichen und
                // Name mit darin, sonst nur das Kürzel und das Zeichen darunter.
                '@container relative flex min-h-14 flex-col items-center justify-center rounded-control px-1 py-1.5 transition-[scale,background-color,color] duration-150 active:scale-[0.97] disabled:cursor-default disabled:active:scale-100',
                mark === 'picked' && 'bg-accent text-accent-fg',
                mark === 'target' && 'bg-success-soft text-success',
                mark === 'wrong' && 'bg-danger-soft text-danger',
                mark === null &&
                  cx(
                    'bg-[var(--fill)]',
                    checked ? 'text-muted' : '[@media(hover:hover)]:hover:bg-[var(--fill-hover)]',
                  ),
              )}
              data-song-interval-option={option}
              data-state={mark ?? undefined}
            >
              <span className="flex items-center gap-1 text-xl leading-tight font-semibold">
                {Icon ? (
                  <Icon
                    aria-hidden="true"
                    className="hidden size-4 shrink-0 @min-[3.375rem]:block"
                    strokeWidth={3}
                  />
                ) : null}
                {def.short}
              </span>
              {Icon ? (
                <Icon
                  aria-hidden="true"
                  className="size-4 shrink-0 @min-[3.375rem]:hidden"
                  strokeWidth={3}
                />
              ) : null}
              {style === 'long' ? (
                <span
                  aria-hidden="true"
                  className={cx(
                    'hidden text-[0.6875rem] leading-tight text-balance @min-[3.375rem]:block',
                    mark === 'picked' ? 'text-accent-fg/80' : 'text-muted',
                  )}
                >
                  {def.long}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DoneView({
  round,
  listening,
  onListen,
  onAgain,
}: {
  round: Round;
  listening: Listening | null;
  onListen: (snippet: number) => void;
  onAgain: () => void;
}) {
  const names = useNoteNames();
  const reviewId = useId();
  const tallyId = useId();
  const total = round.snippets.length;
  const results = round.snippets.map((s, i) => {
    const answer = round.answers[i];
    return answer !== undefined && isRightAnswer(s, answer);
  });
  const correct = results.filter(Boolean).length;
  const settled = round.snippets.filter((s, i) => s.again && results[i]).length;
  const verdict = correct === total ? 'great' : correct * 2 >= total ? 'good' : 'keepGoing';
  const tally = intervalTally(round.snippets, round.answers);
  const next = round.level === 'octave' ? null : round.level;
  // Der nächste Schritt bekommt den Fokus.
  const focusPrimary = useCallback((el: HTMLElement | null) => {
    el?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="flex flex-col gap-10">
      <div
        className="flex flex-col items-center gap-4 text-center"
        role="status"
        data-song-interval-done=""
      >
        <p
          className="text-2xl font-semibold tracking-tight text-balance"
          data-song-interval-score=""
        >
          {correct === total
            ? t('songbook.interval.doneAll', { total })
            : t('songbook.interval.done', { correct, total })}
        </p>
        <p className="max-w-[48ch] text-pretty text-muted">
          {t(`songbook.interval.doneText.${verdict}`)}
        </p>
        {next && correct >= total - 1 ? (
          <p className="max-w-[48ch] text-pretty" data-song-interval-try-next="">
            {t(`songbook.interval.tryNext.${next}`)}
          </p>
        ) : null}
        <AgainDone settled={settled} missed={total - correct} unit="spots" />
        <div className="flex flex-wrap justify-center gap-3">
          <Button
            ref={focusPrimary}
            variant="primary"
            size="lg"
            onClick={onAgain}
            data-summary-actions=""
          >
            {t('songbook.interval.again')}
          </Button>
          <Link
            to={SONGBOOK_PATH}
            className={buttonClasses('secondary', 'lg')}
            data-summary-actions=""
          >
            {t('songbook.interval.toSongbook')}
          </Link>
        </div>
      </div>

      <section aria-labelledby={tallyId} className="flex flex-col gap-3">
        <h2 id={tallyId} className="text-lg font-semibold">
          {t('songbook.interval.tally')}
        </h2>
        <ul className="flex flex-wrap gap-x-8 gap-y-4 border-y-[0.5px] border-[var(--separator)] py-4">
          {tally.map((row) => (
            <li
              key={row.interval}
              className="flex min-w-12 flex-col items-center gap-0.5"
              data-song-interval-tally={row.interval}
            >
              <span className="text-xl font-semibold tabular-nums">
                <span aria-hidden="true">{intervalDef(row.interval).short}</span>
                <span className="sr-only">{intervalDef(row.interval).long}</span>
              </span>
              <span className="flex items-center gap-1 text-sm text-muted tabular-nums">
                {row.right === row.total ? (
                  <Check aria-hidden="true" className="size-3.5 text-success" strokeWidth={3} />
                ) : null}
                {t('songbook.interval.tallyItem', { right: row.right, total: row.total })}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby={reviewId} className="flex flex-col gap-3">
        <h2 id={reviewId} className="text-lg font-semibold">
          {t('songbook.interval.review')}
        </h2>
        <ol className="flex flex-col divide-y-[0.5px] divide-[var(--separator)] border-y-[0.5px] border-[var(--separator)]">
          {round.snippets.map((snippet, i) => {
            const right = results[i] ?? false;
            const answer = round.answers[i];
            const step = {
              interval: names.intervalLong(snippet.interval),
              direction: t(`songbook.interval.${snippet.direction}`),
            };
            const status =
              right || answer === undefined
                ? t('songbook.interval.reviewRight', step)
                : t('songbook.interval.reviewWrong', {
                    ...step,
                    answer: names.intervalLong(answer),
                  });
            const playingThis = listening?.snippet === i;
            return (
              <li
                key={`${snippet.songId}-${String(i)}`}
                className="flex items-center gap-3 py-3"
                data-song-interval-review={right ? 'right' : 'wrong'}
              >
                <span
                  aria-hidden="true"
                  className={cx(
                    'flex size-7 shrink-0 items-center justify-center rounded-full text-canvas',
                    right ? 'bg-success' : 'bg-danger',
                  )}
                >
                  {right ? (
                    <Check className="size-4" strokeWidth={3} />
                  ) : (
                    <X className="size-4" strokeWidth={3} />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-pretty break-words hyphens-auto">
                    <ReviewSongTitle songId={snippet.songId} title={snippetSong(snippet).title} />
                  </p>
                  <p className="text-sm text-muted">
                    <span className="sr-only">
                      {right ? t('session.correct') : t('session.wrong')}
                      {SEP}
                    </span>
                    {[names.key(snippet.key), status, againReviewText(snippet.again, right)]
                      .filter(Boolean)
                      .join(SEP)}
                  </p>
                </div>
                <IconButton
                  label={playingThis ? t('songbook.song.stop') : t('songbook.interval.listen')}
                  icon={playingThis ? <Square /> : <Play />}
                  onClick={() => onListen(i)}
                />
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
