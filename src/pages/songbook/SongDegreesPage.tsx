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
import { degreeTrait } from '@/content/sound-traits';
import { SEP, t } from '@/content/i18n';
import type { SongProgressRecord } from '@/data/db';
import {
  answerPitch,
  contextOf,
  degreeOfStep,
  degreeTally,
  isRightAnswer,
  levelDegrees,
  passageMusical,
  planRound,
  questionMusical,
  resolutionOf,
  snippetDegrees,
  snippetSong,
  SONG_DEGREES_LEVELS,
  SONG_DEGREES_ROUND,
  stepDistance,
  targetPitch,
  type DegreeSnippet,
  type SongDegreesLevel,
} from '@/exercises/by-ear/song-degrees';
import { songInKey } from '@/exercises/by-ear/songbook';
import { SONGS } from '@/exercises/by-ear/songs';
import { spellDegree } from '@/exercises/degrees/context';
import { degreeNumber, type DegreeId } from '@/exercises/degrees/items';
import { createRng, randomSeed } from '@/generators/rng';
import { certaintyOf, type DecisionResult } from '@/learning/certainty';
import { useSettings } from '@/state/settings-store';
import { pitchClassOf } from '@/theory/pitch';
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
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { windowTitle } from '@/ui/layout/window-title';
import { DayMomentGate } from '@/ui/learn/DayMoment';
import { dayMoment, type DayMoment } from '@/ui/learn/record';
import { CheckBar } from '@/ui/session/CheckBar';
import { FeedbackPanel, type SoundTraitLine } from '@/ui/session/FeedbackPanel';
import { isDebug, isShortcutEvent, targetHandlesActivation } from '@/ui/session/keys';
import { useLabeler } from '@/ui/session/labels';
import { usePlayer } from '@/ui/session/use-player';
import { SONGBOOK_PATH } from './paths';
import { lineRows, useMelodyFollow, useRoundSession, type SoundingNote } from './song-round';
import { useSongProgress } from './song-refresh';
import { TrainerHeader } from './TrainerHeader';

/** Pause zwischen deiner Stufe und der richtigen beim Unterschied (Schläge). */
const DIFFERENCE_GAP = 1.5;
/** Nach „Prüfen“ klingt die Auflösung nach einer kurzen Pause, wie im Kurs „Tonstufen“. */
const RESOLVE_DELAY_MS = 450;
/** Abstand der Punkte zum oberen und unteren Rand einer Melodiezeile (Prozent ihrer Höhe). */
const LINE_PAD = 14;

type ListenMode = 'question' | 'yours' | 'difference' | 'resolve' | 'whole';

interface Round {
  chords: boolean;
  level: SongDegreesLevel;
  snippets: DegreeSnippet[];
  index: number;
  answers: DegreeId[];
  decisions: DecisionResult[];
  checked: boolean;
  done: boolean;
}

/** Tonart einer Stelle für die Namen der Stufen (Silben in Moll, Tonnamen in der Tonart). */
function keyQuestion(snippet: DegreeSnippet) {
  return { context: contextOf(snippet.key.mode), tonic: `${snippet.key.tonic}4` };
}

/** Stufe als Satzteil: immer die Zahl, mit Silben die Silbe dazu („5 (sol)“). */
function useDegreeWords() {
  const labeler = useLabeler();
  const naming = useSettings((s) => s.degreeNames);
  return useCallback(
    (id: DegreeId, snippet: DegreeSnippet) =>
      naming === 'solfege'
        ? `${degreeNumber(id)} (${labeler.degree(id, keyQuestion(snippet))})`
        : degreeNumber(id),
    [labeler, naming],
  );
}

/**
 * Stufen im Lied (D-145) als Fokus-Seite: Nach einer Kadenz klingt eine Stelle aus einem Lied
 * des Liederbuchs und bleibt auf einem Ton stehen. Man wählt dessen Stufe in der Tonart. Keine
 * Klaviatur nötig, also auch unterwegs mit Kopfhörern.
 */
export function SongDegreesPage() {
  // Jeder Aufruf beginnt frisch (auch aus der Suche, während man schon hier ist).
  const { key: visit } = useLocation();
  return (
    <AudioGate>
      <SongDegreesTrainer key={visit} />
    </AudioGate>
  );
}

function SongDegreesTrainer() {
  const level = useSettings((s) => s.songDegreesLevel);
  const chords = useSettings((s) => s.songDegreesChords);
  const setLevel = useSettings((s) => s.setSongDegreesLevel);
  const setChords = useSettings((s) => s.setSongDegreesChords);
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
  const [pick, setPick] = useState<DegreeId | null>(null);
  const pickRef = useRef<DegreeId | null>(null);
  /** Umentscheidungen vor „Prüfen“ (D-137) und die dabei verworfenen Antworten. */
  const changes = useRef(0);
  const abandoned = useRef<DegreeId[]>([]);
  const [moment, setMoment] = useState<DayMoment | null>(null);
  /** Was zuletzt angefangen hat zu klingen (für Knopf-Beschriftungen). */
  const [listening, setListening] = useState<{ snippet: number; mode: ListenMode } | null>(null);
  const follow = useMelodyFollow();
  const { track, clear: clearFollow } = follow;
  const sounding = listening ? follow.sounding : null;
  const resolveTimer = useRef(0);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const linesRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    document.title = windowTitle(t('songbook.degrees.title'));
  }, []);
  useEffect(() => () => window.clearTimeout(resolveTimer.current), []);

  const progress = useMemo(
    () => new Map<string, SongProgressRecord>((records ?? []).map((r) => [r.songId, r])),
    [records],
  );

  const listen = useCallback(
    (snippetIndex: number, mode: ListenMode, options: { slower?: boolean; from?: Round } = {}) => {
      window.clearTimeout(resolveTimer.current);
      const current = options.from ?? roundRef.current;
      const snippet = current?.snippets[snippetIndex];
      if (!current || !snippet) return;
      const answer = current.answers[snippetIndex];
      const yours = answer === undefined ? undefined : answerPitch(snippet, answer);
      const withChords = current.chords;
      let musical: Musical;
      let perPass = snippet.target + 1;
      switch (mode) {
        case 'question':
          musical = questionMusical(snippet, { chords: withChords });
          break;
        case 'yours':
          musical = questionMusical(snippet, { chords: withChords, pitch: yours });
          break;
        case 'difference': {
          const first = questionMusical(snippet, { chords: withChords, pitch: yours });
          const second = questionMusical(snippet, { chords: withChords, cadence: false });
          musical = appendMusical(
            { ...first, length: musicalLength(first) + DIFFERENCE_GAP },
            second,
          );
          break;
        }
        case 'resolve':
          musical = resolutionOf(snippet);
          perPass = 0;
          break;
        case 'whole':
          musical = passageMusical(snippet, { chords: withChords });
          perPass = snippet.range.end - snippet.range.start;
          break;
      }
      const sk = songInKey(snippet.songId, snippet.key);
      const handle = player.play(musical, {
        tempo: sk.song.def.tempo,
        voice,
        slower: options.slower ?? false,
      });
      if (!handle) return;
      setListening({ snippet: snippetIndex, mode });
      track(handle, perPass, () => setListening(null));
    },
    [player, voice, track],
  );

  const stop = useCallback(() => {
    window.clearTimeout(resolveTimer.current);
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
    const snippets = planRound(progress, level, createRng(seedRef.current ?? randomSeed()));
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

  const choose = useCallback((answer: DegreeId) => {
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
    const next: Round = {
      ...current,
      checked: true,
      answers: [...current.answers, answer],
      decisions: [...current.decisions, decision],
    };
    commit(next);
    playCue(right ? 'cueRight' : 'cueWrong');
    haptic(right ? 'right' : 'wrong');
    // Danach führt die Auflösung vom Ton zum Grundton: So hört man, wohin die Stufe will.
    resolveTimer.current = window.setTimeout(() => {
      listen(next.index, 'resolve', { from: next });
    }, RESOLVE_DELAY_MS);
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
  // Ziffern wählen die Stufe: 1 bis 7 (in Moll ist die 3 die ♭3).
  const askedSnippet = asking ? (round.snippets[round.index] ?? null) : null;
  const askedLevel = round?.level ?? level;
  useEffect(() => {
    if (!askedSnippet) return;
    const mode = askedSnippet.key.mode;
    const options = levelDegrees(askedLevel, mode);
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isShortcutEvent(event)) return;
      const digit = /^(?:Digit|Numpad)([1-7])$/.exec(event.code);
      if (!digit) return;
      const degree = degreeOfStep(Number(digit[1]) - 1, mode);
      if (!degree || !options.includes(degree)) return;
      event.preventDefault();
      choose(degree);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [askedSnippet, askedLevel, choose]);

  if (!round) {
    return (
      <StartView
        level={level}
        chords={chords}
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
        title={t('songbook.degrees.title')}
        subtitle={
          round.done
            ? t('songbook.title')
            : t('songbook.degrees.position', { number: round.index + 1, total })
        }
        back={SONGBOOK_PATH}
      >
        <span className="text-sm text-muted tabular-nums" data-song-degrees-count="">
          {doneCount}/{total}
        </span>
      </TrainerHeader>

      <ProgressBar value={doneCount} max={total} label={t('songbook.degrees.progress')} />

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
  ready,
  onLevel,
  onChords,
  onStart,
}: {
  level: SongDegreesLevel;
  chords: boolean;
  ready: boolean;
  onLevel: (level: SongDegreesLevel) => void;
  onChords: (chords: boolean) => void;
  onStart: () => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <TrainerHeader
        title={t('songbook.degrees.title')}
        subtitle={t('songbook.title')}
        back={SONGBOOK_PATH}
      />
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p className="text-pretty">{t('songbook.degrees.intro')}</p>
          <p className="text-sm text-pretty text-muted" data-song-degrees-pool="">
            {t('songbook.degrees.round', { count: SONG_DEGREES_ROUND })}{' '}
            {t('songbook.degrees.pool', { count: SONGS.length })}
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <SegmentedControl
            label={t('songbook.degrees.level')}
            options={SONG_DEGREES_LEVELS.map((value) => ({
              value,
              label: t(`songbook.degrees.levels.${value}`),
            }))}
            value={level}
            onChange={onLevel}
          />
          <p className="text-sm text-pretty text-muted" data-song-degrees-level-text="">
            {t(`songbook.degrees.levelText.${level}`)}
          </p>
        </div>
        <Switch
          label={t('songbook.degrees.chords')}
          description={t('songbook.degrees.chordsHint')}
          checked={chords}
          onChange={onChords}
        />
        <div className="flex justify-center pt-2">
          <Button
            variant="primary"
            size="lg"
            disabled={!ready}
            onClick={onStart}
            data-song-degrees-start=""
          >
            {t('songbook.degrees.start')}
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
  pick: DegreeId | null;
  sounding: SoundingNote | null;
  listening: ListenMode | null;
  playing: boolean;
  titleRef: RefObject<HTMLHeadingElement | null>;
  linesRef: RefObject<HTMLDivElement | null>;
  nextRef: RefObject<HTMLButtonElement | null>;
  onChoose: (answer: DegreeId) => void;
  onCheck: () => void;
  onNext: () => void;
  onListen: (mode: ListenMode, slower: boolean) => void;
}) {
  const names = useNoteNames();
  const words = useDegreeWords();
  const questionId = useId();
  const snippet = round.snippets[round.index];
  if (!snippet) return null;
  const def = snippetSong(snippet);
  const answer = round.checked ? (round.answers[round.index] ?? null) : null;
  const right = answer !== null && isRightAnswer(snippet, answer);
  const last = round.index + 1 >= round.snippets.length;
  const context = contextOf(snippet.key.mode);
  const part =
    snippet.lines.length > 1
      ? t('songbook.degrees.part', { from: snippet.section + 1, to: snippet.section + 2 })
      : t('songbook.degrees.partOne', { number: snippet.section + 1 });
  // Richtige Antworten in Folge innerhalb der Runde, einschließlich dieser.
  let streak = 0;
  for (let i = round.answers.length - 1; i >= 0; i--) {
    const s = round.snippets[i];
    const a = round.answers[i];
    if (!s || a === undefined || !isRightAnswer(s, a)) break;
    streak += 1;
  }
  const note = names.pitchClass(
    pitchClassOf(spellDegree(keyQuestion(snippet).tonic, snippet.degree, targetPitch(snippet))),
  );
  const solution = t('songbook.degrees.solution', {
    degree: words(snippet.degree, snippet),
    note,
    key: names.key(snippet.key),
  });
  const answerText =
    answer === null
      ? ''
      : [
          t('songbook.degrees.answer', { degree: words(answer, snippet) }),
          !right && stepDistance(snippet, answer) === 1 ? t('songbook.degrees.near') : null,
        ]
          .filter(Boolean)
          .join(' ');
  // Hörmerkmale nach einem Fehler: wie die richtige Stufe klingt und wie die gewählte.
  const traits: SoundTraitLine[] = [];
  if (answer !== null && !right) {
    for (const [id, yours] of [
      [snippet.degree, false],
      [answer, true],
    ] as const) {
      traits.push({
        label: t('songbook.degrees.degree', { degree: words(id, snippet) }),
        text: degreeTrait(id, context),
        yours,
      });
    }
  }
  const nowLabel =
    listening === 'difference' && sounding
      ? sounding.pass === 0
        ? t('songbook.degrees.nowYours')
        : t('songbook.degrees.nowOriginal')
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
          data-song-degrees-song={snippet.songId}
        >
          {def.title}
        </h2>
        <p className="text-sm text-muted">{[part, names.key(snippet.key)].join(SEP)}</p>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {round.checked ? (
          <>
            <Button
              icon={playing && listening === 'resolve' ? <Square /> : <Play />}
              onClick={() => onListen('resolve', false)}
              data-song-degrees-resolve=""
            >
              {toggleLabel('resolve', t('songbook.degrees.resolve'))}
            </Button>
            <Button
              variant="ghost"
              icon={playing && listening === 'whole' ? <Square /> : <Play />}
              onClick={() => onListen('whole', false)}
              data-song-degrees-whole=""
            >
              {toggleLabel('whole', t('songbook.degrees.whole'))}
            </Button>
          </>
        ) : (
          <>
            <Button
              icon={playing && listening === 'question' ? <Square /> : <Play />}
              onClick={() => onListen('question', false)}
              aria-keyshortcuts="Space"
              data-song-degrees-listen=""
            >
              {toggleLabel('question', t('songbook.degrees.listenAgain'))}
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
            {t('songbook.degrees.question')}
          </p>
          {nowLabel ? (
            <p
              aria-hidden="true"
              className="text-sm font-medium text-muted"
              data-song-degrees-now=""
            >
              {nowLabel}
            </p>
          ) : null}
        </div>
        <p className="-mt-3 text-sm text-pretty text-muted short:hidden">
          {t('songbook.degrees.questionHint')}
        </p>
        <DegreeLine snippet={snippet} checked={round.checked} right={right} sounding={sounding} />
        <DegreeChoices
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
            solution={solution}
            answer={answerText}
            streak={right ? streak : 0}
            position={round.index}
            willRetry={false}
            tempo={null}
            decision={round.decisions[round.index] ?? null}
            hearLabels={{
              yours: t('songbook.degrees.yours'),
              correct: t('songbook.degrees.original'),
            }}
            onHearYours={right ? null : () => onListen('yours', false)}
            onHearCorrect={() => onListen('question', false)}
            onHearDifference={right ? null : () => onListen('difference', false)}
            traits={traits}
            onNext={onNext}
            nextRef={nextRef}
            nextLabel={last ? t('songbook.degrees.last') : undefined}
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
 * verriete die Höhe die Stufe) und nur bis zum gefragten Ton, der liegen bleibt. Danach entfaltet
 * sich die ganze Stelle zur Melodie, mit der Stufe unter jedem Ton.
 */
function DegreeLine({
  snippet,
  checked,
  right,
  sounding,
}: {
  snippet: DegreeSnippet;
  checked: boolean;
  right: boolean;
  sounding: SoundingNote | null;
}) {
  const labeler = useLabeler();
  const pitches = useMemo(
    () =>
      songInKey(snippet.songId, snippet.key).notes.slice(snippet.range.start, snippet.range.end),
    [snippet],
  );
  const degrees = useMemo(() => snippetDegrees(snippet), [snippet]);
  const q = keyQuestion(snippet);
  const low = Math.min(...pitches);
  const high = Math.max(...pitches);
  const columns = Math.max(...snippet.lines);
  const level = (pitch: number) => (high === low ? 0.5 : (pitch - low) / (high - low));
  const y = (note: number) =>
    checked ? LINE_PAD + (1 - level(pitches[note] ?? low)) * (100 - 2 * LINE_PAD) : 50;
  const shown = (note: number) => checked || note <= snippet.target;
  const rows = lineRows(snippet.lines).filter((row) => row.some(shown));
  return (
    <div className="flex flex-col gap-1" data-song-degrees-line={checked ? 'melody' : 'flat'}>
      {checked ? (
        <p className="sr-only">
          {t('songbook.degrees.melodyDegrees', {
            degrees: degrees.map((d) => labeler.degree(d, q)).join(', '),
          })}
        </p>
      ) : null}
      {rows.map((row, r) => {
        const visible = row.filter(shown);
        return (
          <div key={r} aria-hidden="true">
            <div className="relative h-14 short:h-10 [@media(min-height:800px)]:h-16">
              <svg
                className={cx(
                  'pointer-events-none absolute inset-0 size-full',
                  checked ? 'text-border-strong' : 'text-border',
                )}
                viewBox={`0 0 ${String(columns)} 100`}
                preserveAspectRatio="none"
              >
                <polyline
                  key={checked ? 'melody' : 'flat'}
                  className={checked ? 'ohrwerk-enter' : undefined}
                  points={visible
                    .map((note, i) => `${String(i + 0.5)},${String(y(note))}`)
                    .join(' ')}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <div
                className="relative grid h-full"
                style={{ gridTemplateColumns: `repeat(${String(columns)}, minmax(0, 1fr))` }}
              >
                {row.map((note) => {
                  if (!shown(note)) return <span key={note} />;
                  const target = note === snippet.target;
                  const now = sounding?.index === note;
                  return (
                    <span key={note} className="relative" data-song-degrees-note={String(note)}>
                      <span
                        className={cx(
                          // Die Höhe entfaltet sich langsam, der klingende Ton folgt sofort.
                          'absolute left-1/2 -translate-1/2 rounded-full [transition:top_500ms_ease-out,scale_150ms,background-color_150ms]',
                          target
                            ? cx(
                                'size-4',
                                checked
                                  ? right
                                    ? 'bg-success'
                                    : 'bg-danger'
                                  : 'bg-fg shadow-[0_0_0_3px_var(--color-canvas),0_0_0_5px_var(--color-fg)]',
                              )
                            : 'size-3 bg-muted',
                          now && 'scale-150',
                          now && !target && 'bg-fg',
                        )}
                        style={{ top: `${String(y(note))}%` }}
                      />
                    </span>
                  );
                })}
              </div>
            </div>
            <div
              className="grid h-5 text-center text-xs leading-5 tabular-nums short:h-4 short:leading-4"
              style={{ gridTemplateColumns: `repeat(${String(columns)}, minmax(0, 1fr))` }}
            >
              {row.map((note) => {
                const target = note === snippet.target;
                if (!checked) {
                  return (
                    <span key={note} className="font-semibold">
                      {target ? '?' : ''}
                    </span>
                  );
                }
                const degree = degrees[note];
                return (
                  <span
                    key={note}
                    className={cx(
                      'overflow-visible whitespace-nowrap',
                      target
                        ? cx('font-semibold', right ? 'text-success' : 'text-danger')
                        : 'text-muted',
                    )}
                    data-song-degrees-label={target ? 'target' : undefined}
                  >
                    {degree ? labeler.degree(degree, q) : ''}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Die Stufen zum Antworten als Auswahl: Tippen wählt, Pfeiltasten wandern, Enter auf der gewählten
 * Stufe prüft. Mit Silben oder Tonnamen steht die Zahl klein darunter.
 */
function DegreeChoices({
  snippet,
  level,
  pick,
  checked,
  labelledBy,
  onChoose,
  onCheck,
}: {
  snippet: DegreeSnippet;
  level: SongDegreesLevel;
  pick: DegreeId | null;
  checked: boolean;
  labelledBy: string;
  onChoose: (answer: DegreeId) => void;
  onCheck: () => void;
}) {
  const labeler = useLabeler();
  const naming = useSettings((s) => s.degreeNames);
  const options = levelDegrees(level, snippet.key.mode);
  const q = keyQuestion(snippet);
  const groupRef = useRef<HTMLDivElement>(null);
  const [focusKey, setFocusKey] = useState<DegreeId | null>(null);
  const tabStop = pick ?? focusKey ?? options[0];

  const move = (from: DegreeId, by: number | 'first' | 'last') => {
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
      ?.querySelector<HTMLButtonElement>(`[data-song-degrees-option="${next}"]`)
      ?.focus();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, option: DegreeId) => {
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

  const state = (option: DegreeId): 'target' | 'wrong' | 'picked' | null => {
    if (checked) {
      if (option === snippet.degree) return 'target';
      if (option === pick) return 'wrong';
      return null;
    }
    return option === pick ? 'picked' : null;
  };

  return (
    <div
      ref={groupRef}
      role="radiogroup"
      aria-labelledby={labelledBy}
      className={cx(
        'mx-auto grid w-full gap-2 pt-1',
        options.length === 7
          ? 'max-w-2xl grid-cols-4 min-[26rem]:grid-cols-7'
          : options.length === 5
            ? 'max-w-md grid-cols-5'
            : 'max-w-xs grid-cols-3',
      )}
      data-song-degrees-answer={isDebug() ? snippet.degree : undefined}
    >
      {options.map((option) => {
        const mark = state(option);
        const name = labeler.degree(option, q);
        const number = degreeNumber(option);
        const label =
          naming === 'numbers'
            ? t('songbook.degrees.degree', { degree: number })
            : t('songbook.degrees.degreeNamed', { degree: number, name });
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={pick === option}
            aria-label={
              mark === 'target'
                ? `${label}, ${t('songbook.degrees.rightMark')}`
                : mark === 'wrong'
                  ? `${label}, ${t('songbook.degrees.yourMark')}`
                  : label
            }
            tabIndex={tabStop === option ? 0 : -1}
            disabled={checked}
            onClick={() => onChoose(option)}
            onKeyDown={(e) => onKeyDown(e, option)}
            onFocus={() => setFocusKey(option)}
            className={cx(
              'relative flex min-h-14 flex-col items-center justify-center rounded-control px-1 py-1.5 transition-[scale,background-color,color] duration-150 active:scale-[0.97] disabled:cursor-default disabled:active:scale-100',
              mark === 'picked' && 'bg-accent text-accent-fg',
              mark === 'target' && 'bg-success-soft text-success',
              mark === 'wrong' && 'bg-danger-soft text-danger',
              mark === null &&
                cx(
                  'bg-surface shadow-[inset_0_0_0_1px_var(--border)]',
                  checked ? 'text-muted' : '[@media(hover:hover)]:hover:bg-surface-2',
                ),
            )}
            data-song-degrees-option={option}
            data-state={mark ?? undefined}
          >
            <span className="flex items-center gap-1 text-xl leading-tight font-semibold">
              {mark === 'target' ? (
                <Check aria-hidden="true" className="size-4 shrink-0" strokeWidth={3} />
              ) : mark === 'wrong' ? (
                <X aria-hidden="true" className="size-4 shrink-0" strokeWidth={3} />
              ) : null}
              {name}
            </span>
            {naming === 'numbers' ? null : (
              <span
                aria-hidden="true"
                className={cx(
                  'text-xs tabular-nums',
                  mark === 'picked' ? 'text-accent-fg/80' : 'text-muted',
                )}
              >
                {number}
              </span>
            )}
          </button>
        );
      })}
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
  listening: { snippet: number; mode: ListenMode } | null;
  onListen: (snippet: number) => void;
  onAgain: () => void;
}) {
  const names = useNoteNames();
  const words = useDegreeWords();
  const reviewId = useId();
  const tallyId = useId();
  const total = round.snippets.length;
  const results = round.snippets.map((s, i) => {
    const answer = round.answers[i];
    return answer !== undefined && isRightAnswer(s, answer);
  });
  const correct = results.filter(Boolean).length;
  const verdict = correct === total ? 'great' : correct * 2 >= total ? 'good' : 'keepGoing';
  const tally = degreeTally(round.snippets, round.answers);
  const next = round.level === 'all' ? null : round.level;
  // Der nächste Schritt bekommt den Fokus.
  const focusPrimary = useCallback((el: HTMLElement | null) => {
    el?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="flex flex-col gap-10">
      <div
        className="flex flex-col items-center gap-4 text-center"
        role="status"
        data-song-degrees-done=""
      >
        <p
          className="text-2xl font-semibold tracking-tight text-balance"
          data-song-degrees-score=""
        >
          {correct === total
            ? t('songbook.degrees.doneAll', { total })
            : t('songbook.degrees.done', { correct, total })}
        </p>
        <p className="max-w-[48ch] text-pretty text-muted">
          {t(`songbook.degrees.doneText.${verdict}`)}
        </p>
        {next && correct >= total - 1 ? (
          <p className="max-w-[48ch] text-pretty" data-song-degrees-try-next="">
            {t(`songbook.degrees.tryNext.${next}`)}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-center gap-3">
          <Button
            ref={focusPrimary}
            variant="primary"
            size="lg"
            onClick={onAgain}
            data-summary-actions=""
          >
            {t('songbook.degrees.again')}
          </Button>
          <Link
            to={SONGBOOK_PATH}
            className={buttonClasses('secondary', 'lg')}
            data-summary-actions=""
          >
            {t('songbook.degrees.toSongbook')}
          </Link>
        </div>
      </div>

      <section aria-labelledby={tallyId} className="flex flex-col gap-3">
        <h2 id={tallyId} className="text-lg font-semibold">
          {t('songbook.degrees.tally')}
        </h2>
        <ul className="flex flex-wrap gap-x-8 gap-y-4 border-y border-border py-4">
          {tally.map((row) => (
            <li
              key={`${row.mode}-${row.degree}`}
              className="flex min-w-12 flex-col items-center gap-0.5"
              data-song-degrees-tally={`${row.mode}:${row.degree}`}
            >
              <span className="flex items-baseline gap-1">
                <span className="text-xl font-semibold tabular-nums">
                  {degreeNumber(row.degree)}
                </span>
                {row.mode === 'minor' ? (
                  <span className="text-xs text-muted">{t('songbook.degrees.tallyMinor')}</span>
                ) : null}
              </span>
              <span className="flex items-center gap-1 text-sm text-muted tabular-nums">
                {row.right === row.total ? (
                  <Check aria-hidden="true" className="size-3.5 text-success" strokeWidth={3} />
                ) : null}
                {t('songbook.degrees.tallyItem', { right: row.right, total: row.total })}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby={reviewId} className="flex flex-col gap-3">
        <h2 id={reviewId} className="text-lg font-semibold">
          {t('songbook.degrees.review')}
        </h2>
        <ol className="flex flex-col divide-y divide-border border-y border-border">
          {round.snippets.map((snippet, i) => {
            const right = results[i] ?? false;
            const answer = round.answers[i];
            const status =
              right || answer === undefined
                ? t('songbook.degrees.reviewRight', { degree: words(snippet.degree, snippet) })
                : t('songbook.degrees.reviewWrong', {
                    degree: words(snippet.degree, snippet),
                    answer: words(answer, snippet),
                  });
            const playingThis = listening?.snippet === i;
            return (
              <li
                key={`${snippet.songId}-${String(i)}`}
                className="flex items-center gap-3 py-3"
                data-song-degrees-review={right ? 'right' : 'wrong'}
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
                    {snippetSong(snippet).title}
                  </p>
                  <p className="text-sm text-muted">
                    <span className="sr-only">
                      {right ? t('session.correct') : t('session.wrong')}
                      {SEP}
                    </span>
                    {[names.key(snippet.key), status].join(SEP)}
                  </p>
                </div>
                <IconButton
                  label={playingThis ? t('songbook.song.stop') : t('songbook.degrees.listen')}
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
