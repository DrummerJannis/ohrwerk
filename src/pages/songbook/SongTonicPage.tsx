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
import type { SongProgressRecord } from '@/data/db';
import {
  confirmMusical,
  isRightAnswer,
  passageMusical,
  planRound,
  questionMusical,
  snippetDegrees,
  snippetSong,
  SONG_TONIC_LEVELS,
  SONG_TONIC_ROUND,
  tonicLineFits,
  tonicTally,
  tryMusical,
  tryStart,
  type SongTonicLevel,
  type TonicScore,
  type TonicSnippet,
} from '@/exercises/by-ear/song-tonic';
import { againLines, pickAgain } from '@/exercises/by-ear/song-misses';
import { songInKey } from '@/exercises/by-ear/songbook';
import { SONGS } from '@/exercises/by-ear/songs';
import { spellDegree } from '@/exercises/degrees/context';
import { degreeNumber, type DegreeId } from '@/exercises/degrees/items';
import { createRng, randomSeed } from '@/generators/rng';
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
import { FeedbackPanel } from '@/ui/session/FeedbackPanel';
import { isDebug, isShortcutEvent, targetHandlesActivation } from '@/ui/session/keys';
import { useLabeler } from '@/ui/session/labels';
import { usePlayer } from '@/ui/session/use-player';
import { AgainDone, AgainMarker, AgainStart } from './AgainNotes';
import { MelodyLine } from './MelodyLine';
import { SONGBOOK_PATH } from './paths';
import { ReviewSongTitle } from './ReviewSongTitle';
import {
  againReviewText,
  keyQuestion,
  useDegreeWords,
  useMelodyFollow,
  useNoteLine,
  useRoundSession,
  type SoundingNote,
} from './song-round';
import { useSongProgress } from './song-refresh';
import { TrainerHeader } from './TrainerHeader';

/** Pause zwischen deinem Ton und dem Grundton beim Unterschied (Schläge). */
const DIFFERENCE_GAP = 1.5;
/** Nach „Prüfen“ bestätigt die Kadenz die Tonart nach einer kurzen Pause. */
const CONFIRM_DELAY_MS = 450;
/** Abstand der Punkte in den Tönen zur Wahl zum oberen und unteren Rand (Prozent). */
const OPTION_PAD = 18;
/** Stufen, die man statt des Grundtons wählen kann, mit einem Satz, warum sie täuschen. */
const TRAPS = ['3', '4', '5', '6', 'b3', 'b7'] as const;
type Trap = (typeof TRAPS)[number];

function isTrap(id: DegreeId): id is Trap {
  return (TRAPS as readonly string[]).includes(id);
}

/**
 * Was klingt: die Stelle, ein Ton zur Wahl als Schluss (vor dem Prüfen), danach dein Ton, der
 * Grundton, beide nacheinander, die Kadenz mit dem Grundton oder die ganze Stelle.
 */
type ListenMode = 'question' | 'try' | 'yours' | 'correct' | 'difference' | 'confirm' | 'whole';

/** Beim Ausprobieren klingt nur das Ende der Stelle: Ab dort zählt der Mitlauf. */
function playsTail(mode: ListenMode): boolean {
  return mode === 'try' || mode === 'yours' || mode === 'correct' || mode === 'difference';
}

interface Round {
  chords: boolean;
  level: SongTonicLevel;
  snippets: TonicSnippet[];
  index: number;
  /** Gewählter Ton (Platz in `options`) je beantworteter Stelle. */
  answers: number[];
  checked: boolean;
  done: boolean;
}

/** Name eines Tons zur Wahl in der Tonart der Stelle (G, Fis, Es …). */
function useOptionNote() {
  const names = useNoteNames();
  return useCallback(
    (snippet: TonicSnippet, choice: number) => {
      const degree = snippet.degrees[choice];
      const pitch = snippet.options[choice];
      if (degree === undefined || pitch === undefined) return '';
      return names.pitchClass(
        pitchClassOf(spellDegree(keyQuestion(snippet.key).tonic, degree, pitch)),
      );
    },
    [names],
  );
}

/**
 * Grundton im Lied (D-146) als Fokus-Seite: Eine Stelle aus einem Lied klingt ohne Kadenz. Man
 * probiert die Töne zur Wahl als Schluss aus und wählt den, der nach Ankommen klingt. Keine
 * Klaviatur nötig, also auch unterwegs mit Kopfhörern.
 */
export function SongTonicPage() {
  // Jeder Aufruf beginnt frisch (auch aus der Suche, während man schon hier ist).
  const { key: visit } = useLocation();
  return (
    <AudioGate>
      <SongTonicTrainer key={visit} />
    </AudioGate>
  );
}

function SongTonicTrainer() {
  const level = useSettings((s) => s.songTonicLevel);
  const chords = useSettings((s) => s.songTonicChords);
  const setLevel = useSettings((s) => s.setSongTonicLevel);
  const setChords = useSettings((s) => s.setSongTonicChords);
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
  const [pick, setPick] = useState<number | null>(null);
  const pickRef = useRef<number | null>(null);
  const [moment, setMoment] = useState<DayMoment | null>(null);
  /** Was zuletzt angefangen hat zu klingen (für Knopf-Beschriftungen und den Mitlauf). */
  const [listening, setListening] = useState<{ snippet: number; mode: ListenMode } | null>(null);
  const follow = useMelodyFollow();
  const { track, clear: clearFollow } = follow;
  const sounding = listening ? follow.sounding : null;
  const confirmTimer = useRef(0);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const linesRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    document.title = windowTitle(t('songbook.tonic.title'));
  }, []);
  useEffect(() => () => window.clearTimeout(confirmTimer.current), []);

  const progress = useMemo(
    () => new Map<string, SongProgressRecord>((records ?? []).map((r) => [r.songId, r])),
    [records],
  );
  // Stellen, die beim letzten Mal danebenlagen (D-148), und wie viele davon diesmal kommen.
  const again = useMemo(() => againLines(records ?? [], 'tonic'), [records]);
  const comingBack = useMemo(() => pickAgain(again, tonicLineFits).length, [again]);
  const noteLine = useNoteLine('tonic');

  const listen = useCallback(
    (
      snippetIndex: number,
      mode: ListenMode,
      options: { slower?: boolean; from?: Round; choice?: number } = {},
    ) => {
      window.clearTimeout(confirmTimer.current);
      const current = options.from ?? roundRef.current;
      const snippet = current?.snippets[snippetIndex];
      if (!current || !snippet) return;
      const answer = current.answers[snippetIndex];
      const withChords = { chords: current.chords };
      const count = snippet.range.end - snippet.range.start;
      let musical: Musical;
      let perPass = count - tryStart(snippet);
      switch (mode) {
        case 'question':
          musical = questionMusical(snippet, withChords);
          perPass = count;
          break;
        case 'try':
          musical = tryMusical(snippet, options.choice ?? 0, withChords);
          break;
        case 'yours':
          if (answer === undefined) return;
          musical = tryMusical(snippet, answer, withChords);
          break;
        case 'correct':
          musical = tryMusical(snippet, snippet.answer, withChords);
          break;
        case 'difference': {
          if (answer === undefined) return;
          const first = tryMusical(snippet, answer, withChords);
          musical = appendMusical(
            { ...first, length: musicalLength(first) + DIFFERENCE_GAP },
            tryMusical(snippet, snippet.answer, withChords),
          );
          break;
        }
        case 'confirm':
          musical = confirmMusical(snippet);
          perPass = 0;
          break;
        case 'whole':
          musical = passageMusical(snippet, withChords);
          perPass = count;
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
    window.clearTimeout(confirmTimer.current);
    player.stop();
    clearFollow();
    setListening(null);
  }, [player, clearFollow]);

  const resetPick = () => {
    pickRef.current = null;
    setPick(null);
  };

  const startRound = () => {
    if (!records) return;
    const snippets = planRound(
      progress,
      level,
      createRng(seedRef.current ?? randomSeed()),
      SONG_TONIC_ROUND,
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
      checked: false,
      done: false,
    };
    session.begin();
    resetPick();
    setMoment(null);
    commit(fresh);
    listen(0, 'question', { from: fresh });
  };

  // Wählen heißt hier auch ausprobieren: Der Ton klingt als Schluss der Stelle. Darum zählen
  // Umentscheidungen (D-137) nicht als Unsicherheit, man soll ja mehrere Töne anhören.
  const choose = useCallback(
    (choice: number) => {
      const current = roundRef.current;
      if (!current || current.checked) return;
      pickRef.current = choice;
      setPick(choice);
      listen(current.index, 'try', { choice });
    },
    [listen],
  );

  const check = () => {
    const current = roundRef.current;
    const answer = pickRef.current;
    const snippet = current?.snippets[current.index];
    if (!current || !snippet || current.checked || answer === null) return;
    const right = isRightAnswer(snippet, answer);
    stop();
    noteLine({ songId: snippet.songId, section: snippet.section, key: snippet.key.tonic }, right);
    const next: Round = { ...current, checked: true, answers: [...current.answers, answer] };
    commit(next);
    playCue(right ? 'cueRight' : 'cueWrong');
    haptic(right ? 'right' : 'wrong');
    // Danach stellt eine Kadenz die Tonart fest, ihr Grundton bleibt liegen.
    confirmTimer.current = window.setTimeout(() => {
      listen(next.index, 'confirm', { from: next });
    }, CONFIRM_DELAY_MS);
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
  // Ziffern wählen einen Ton zur Wahl, von tief nach hoch, und spielen ihn als Schluss.
  const askedSnippet = asking ? (round.snippets[round.index] ?? null) : null;
  useEffect(() => {
    if (!askedSnippet) return;
    const count = askedSnippet.options.length;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isShortcutEvent(event)) return;
      const digit = /^(?:Digit|Numpad)([1-9])$/.exec(event.code);
      if (!digit) return;
      const choice = Number(digit[1]) - 1;
      if (choice >= count) return;
      event.preventDefault();
      choose(choice);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [askedSnippet, choose]);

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
        title={t('songbook.tonic.title')}
        subtitle={
          round.done
            ? t('songbook.title')
            : t('songbook.tonic.position', { number: round.index + 1, total })
        }
        back={SONGBOOK_PATH}
      >
        <span className="text-sm text-muted tabular-nums" data-song-tonic-count="">
          {doneCount}/{total}
        </span>
      </TrainerHeader>

      <ProgressBar value={doneCount} max={total} label={t('songbook.tonic.progress')} />

      {round.done ? (
        <DayMomentGate moment={moment}>
          <DoneView
            round={round}
            listening={listening}
            onListen={(i) => {
              if (listening?.snippet === i && player.playing) stop();
              else listen(i, 'whole');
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
  level: SongTonicLevel;
  chords: boolean;
  comingBack: number;
  ready: boolean;
  onLevel: (level: SongTonicLevel) => void;
  onChords: (chords: boolean) => void;
  onStart: () => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <TrainerHeader
        title={t('songbook.tonic.title')}
        subtitle={t('songbook.title')}
        back={SONGBOOK_PATH}
      />
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p className="text-pretty">{t('songbook.tonic.intro')}</p>
          <p className="text-sm text-pretty text-muted" data-song-tonic-pool="">
            {t('songbook.tonic.round', { count: SONG_TONIC_ROUND })}{' '}
            {t('songbook.tonic.pool', { count: SONGS.length })}
          </p>
          <AgainStart count={comingBack} unit="spots" />
        </div>
        <div className="flex flex-col gap-2">
          <SegmentedControl
            label={t('songbook.tonic.level')}
            options={SONG_TONIC_LEVELS.map((value) => ({
              value,
              label: t(`songbook.tonic.levels.${value}`),
            }))}
            value={level}
            onChange={onLevel}
          />
          <p className="text-sm text-pretty text-muted" data-song-tonic-level-text="">
            {t(`songbook.tonic.levelText.${level}`)}
          </p>
        </div>
        <Switch
          label={t('songbook.tonic.chords')}
          description={t('songbook.tonic.chordsHint')}
          checked={chords}
          onChange={onChords}
        />
        <div className="flex justify-center pt-2">
          <Button
            variant="primary"
            size="lg"
            disabled={!ready}
            onClick={onStart}
            data-song-tonic-start=""
          >
            {t('songbook.tonic.start')}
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
  pick: number | null;
  sounding: SoundingNote | null;
  listening: ListenMode | null;
  playing: boolean;
  titleRef: RefObject<HTMLHeadingElement | null>;
  linesRef: RefObject<HTMLDivElement | null>;
  nextRef: RefObject<HTMLButtonElement | null>;
  onChoose: (choice: number) => void;
  onCheck: () => void;
  onNext: () => void;
  onListen: (mode: ListenMode, slower: boolean) => void;
}) {
  const names = useNoteNames();
  const words = useDegreeWords();
  const noteOf = useOptionNote();
  const questionId = useId();
  const snippet = round.snippets[round.index];
  if (!snippet) return null;
  const def = snippetSong(snippet);
  const answer = round.checked ? (round.answers[round.index] ?? null) : null;
  const right = answer !== null && isRightAnswer(snippet, answer);
  const last = round.index + 1 >= round.snippets.length;
  const part =
    snippet.lines.length > 1
      ? t('songbook.tonic.part', { from: snippet.section + 1, to: snippet.section + 2 })
      : t('songbook.tonic.partOne', { number: snippet.section + 1 });
  // Richtige Antworten in Folge innerhalb der Runde, einschließlich dieser.
  let streak = 0;
  for (let i = round.answers.length - 1; i >= 0; i--) {
    const s = round.snippets[i];
    const a = round.answers[i];
    if (!s || a === undefined || !isRightAnswer(s, a)) break;
    streak += 1;
  }
  const ending = snippetDegrees(snippet).at(-1) ?? '1';
  const solution = [
    t('songbook.tonic.solution', {
      note: noteOf(snippet, snippet.answer),
      key: names.key(snippet.key),
    }),
    snippet.endsOnTonic
      ? t('songbook.tonic.endsHome')
      : t('songbook.tonic.endsAway', { degree: words(ending, snippet.key) }),
  ].join(' ');
  const yours = answer === null ? undefined : snippet.degrees[answer];
  const answerText =
    answer === null || yours === undefined
      ? ''
      : [
          t('songbook.tonic.answer', {
            number: answer + 1,
            degree: words(yours, snippet.key),
            note: noteOf(snippet, answer),
          }),
          isTrap(yours) ? t(`songbook.tonic.traps.${yours}`) : null,
        ]
          .filter(Boolean)
          .join(' ');
  // Mitlauf: Beim Ausprobieren klingt nur das Ende der Stelle.
  const offset = listening && playsTail(listening) ? tryStart(snippet) : 0;
  const nowLabel =
    listening === 'difference' && sounding
      ? sounding.pass === 0
        ? t('songbook.tonic.nowYours')
        : t('songbook.tonic.nowRight')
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
          data-song-tonic-song={snippet.songId}
          data-song-key={snippet.key.tonic}
        >
          {def.title}
        </h2>
        {/* Die Tonart erst nach dem Prüfen: Ihr Name verriete den Grundton. */}
        <p className="text-sm text-muted" data-song-tonic-part="">
          {round.checked ? [part, names.key(snippet.key)].join(SEP) : part}
        </p>
        {snippet.again ? <AgainMarker /> : null}
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {round.checked ? (
          <>
            <Button
              icon={playing && listening === 'confirm' ? <Square /> : <Play />}
              onClick={() => onListen('confirm', false)}
              data-song-tonic-confirm=""
            >
              {toggleLabel('confirm', t('songbook.tonic.confirm'))}
            </Button>
            <Button
              variant="ghost"
              icon={playing && listening === 'whole' ? <Square /> : <Play />}
              onClick={() => onListen('whole', false)}
              data-song-tonic-whole=""
            >
              {toggleLabel('whole', t('songbook.tonic.whole'))}
            </Button>
          </>
        ) : (
          <>
            <Button
              icon={playing && listening === 'question' ? <Square /> : <Play />}
              onClick={() => onListen('question', false)}
              aria-keyshortcuts="Space"
              data-song-tonic-listen=""
            >
              {toggleLabel('question', t('songbook.tonic.listenAgain'))}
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
            {t('songbook.tonic.question')}
          </p>
          {nowLabel ? (
            <p aria-hidden="true" className="text-sm font-medium text-muted" data-song-tonic-now="">
              {nowLabel}
            </p>
          ) : null}
        </div>
        <p className="-mt-3 text-sm text-pretty text-muted short:hidden">
          {round.checked ? t('songbook.tonic.checkedHint') : t('songbook.tonic.questionHint')}
        </p>
        <TonicLine
          snippet={snippet}
          checked={round.checked}
          sounding={sounding ? sounding.index + offset : null}
        />
        <TonicChoices
          snippet={snippet}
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
            hearLabels={{
              yours: t('songbook.tonic.yours'),
              correct: t('songbook.tonic.original'),
            }}
            onHearYours={right ? null : () => onListen('yours', false)}
            onHearCorrect={() => onListen('correct', false)}
            onHearDifference={right ? null : () => onListen('difference', false)}
            onNext={onNext}
            nextRef={nextRef}
            nextLabel={last ? t('songbook.tonic.last') : undefined}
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
 * Die Stelle als Punkte. Vor dem Prüfen auf einer Linie (zum Mitlesen beim Hören), danach als
 * Melodie mit der Stufe unter jedem Ton; die Grundtöne sind hervorgehoben.
 */
function TonicLine({
  snippet,
  checked,
  sounding,
}: {
  snippet: TonicSnippet;
  checked: boolean;
  sounding: number | null;
}) {
  const labeler = useLabeler();
  const pitches = useMemo(
    () =>
      songInKey(snippet.songId, snippet.key).notes.slice(snippet.range.start, snippet.range.end),
    [snippet],
  );
  const degrees = useMemo(() => snippetDegrees(snippet), [snippet]);
  const q = keyQuestion(snippet.key);
  return (
    <MelodyLine
      pitches={pitches}
      lines={snippet.lines}
      contour={checked}
      dot={(note) => (checked && degrees[note] === '1' ? 'strong' : 'plain')}
      label={(note) => {
        const degree = degrees[note];
        if (!checked || !degree) return null;
        const home = degree === '1';
        return {
          text: labeler.degree(degree, q),
          tone: home ? 'strong' : 'muted',
          mark: home ? 'tonic' : undefined,
        };
      }}
      sounding={sounding}
      testId="song-tonic"
      srText={
        checked
          ? t('songbook.tonic.melodyDegrees', {
              degrees: degrees.map((d) => labeler.degree(d, q)).join(', '),
            })
          : null
      }
    />
  );
}

/**
 * Die Töne zur Wahl, von tief nach hoch, jeder mit einem Punkt in seiner Höhe. Tippen wählt den
 * Ton und spielt ihn als Schluss der Stelle; Pfeiltasten wandern, Enter auf dem gewählten Ton
 * prüft. Nach dem Prüfen steht unter jedem Ton seine Stufe und sein Name.
 */
function TonicChoices({
  snippet,
  pick,
  checked,
  labelledBy,
  onChoose,
  onCheck,
}: {
  snippet: TonicSnippet;
  pick: number | null;
  checked: boolean;
  labelledBy: string;
  onChoose: (choice: number) => void;
  onCheck: () => void;
}) {
  const labeler = useLabeler();
  const noteOf = useOptionNote();
  const naming = useSettings((s) => s.degreeNames);
  const q = keyQuestion(snippet.key);
  const count = snippet.options.length;
  const low = snippet.options[0] ?? 0;
  const groupRef = useRef<HTMLDivElement>(null);
  const [focusKey, setFocusKey] = useState<number | null>(null);
  const tabStop = pick ?? focusKey ?? 0;

  const move = (from: number, by: number | 'first' | 'last') => {
    const next = by === 'first' ? 0 : by === 'last' ? count - 1 : (from + by + count) % count;
    setFocusKey(next);
    groupRef.current
      ?.querySelector<HTMLButtonElement>(`[data-song-tonic-option="${String(next)}"]`)
      ?.focus();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, option: number) => {
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        move(option, 1);
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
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

  const state = (option: number): 'target' | 'wrong' | 'picked' | null => {
    if (checked) {
      if (option === snippet.answer) return 'target';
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
        count === 5 ? 'max-w-md grid-cols-5' : 'max-w-xs grid-cols-3',
      )}
      data-song-tonic-answer={isDebug() ? String(snippet.answer) : undefined}
    >
      {snippet.options.map((pitch, option) => {
        const mark = state(option);
        const degree = snippet.degrees[option] ?? '1';
        const number = option + 1;
        const note = noteOf(snippet, option);
        const place =
          option === 0
            ? t('songbook.tonic.lowest')
            : option === count - 1
              ? t('songbook.tonic.highest')
              : null;
        const label = checked
          ? t('songbook.tonic.optionChecked', { number, degree: degreeNumber(degree), note })
          : [t('songbook.tonic.optionOf', { number, total: count }), place]
              .filter(Boolean)
              .join(', ');
        // Höhe im Rahmen einer Oktave über dem tiefsten Ton: Abstände wie gehört.
        const top = OPTION_PAD + (1 - (pitch - low) / 11) * (100 - 2 * OPTION_PAD);
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={pick === option}
            aria-label={
              mark === 'target'
                ? `${label}, ${t('songbook.tonic.rightMark')}`
                : mark === 'wrong'
                  ? `${label}, ${t('songbook.tonic.yourMark')}`
                  : label
            }
            tabIndex={tabStop === option ? 0 : -1}
            disabled={checked}
            onClick={() => onChoose(option)}
            onKeyDown={(e) => onKeyDown(e, option)}
            onFocus={() => setFocusKey(option)}
            className={cx(
              '@container flex flex-col items-stretch rounded-control px-1 pt-1 pb-2 transition-[scale,background-color,color] duration-150 active:scale-[0.97] disabled:cursor-default disabled:active:scale-100',
              mark === 'picked' && 'bg-accent text-accent-fg',
              mark === 'target' && 'bg-success-soft text-success',
              mark === 'wrong' && 'bg-danger-soft text-danger',
              mark === null &&
                cx(
                  'bg-[var(--fill)]',
                  checked ? 'text-muted' : '[@media(hover:hover)]:hover:bg-[var(--fill-hover)]',
                ),
            )}
            data-song-tonic-option={String(option)}
            data-state={mark ?? undefined}
          >
            {/* Feste Höhe in Pixeln: Das Bild der Tonhöhen wächst nicht mit der Schrift, so passt
                der Knopf auch mit großer Schrift über das Rückmeldeblatt. */}
            <span aria-hidden="true" className="relative h-[80px] short:h-[48px]">
              {/* Ein Stiel unter dem Punkt: So liest sich die Höhe wie eine Tonhöhe. */}
              <span
                className="absolute bottom-0 left-1/2 w-0.5 -translate-x-1/2 rounded-full bg-current opacity-25"
                style={{ top: `${String(top)}%` }}
              />
              {/* Nach dem Prüfen wird der Punkt zum Zeichen: Haken für den Grundton, Kreuz für
                  die falsche Wahl (nicht nur die Farbe sagt es). */}
              {mark === 'target' || mark === 'wrong' ? (
                <span
                  className={cx(
                    'absolute left-1/2 flex size-5 -translate-1/2 items-center justify-center rounded-full text-canvas',
                    mark === 'target' ? 'bg-success' : 'bg-danger',
                  )}
                  style={{ top: `${String(top)}%` }}
                >
                  {mark === 'target' ? (
                    <Check className="size-3.5" strokeWidth={3} />
                  ) : (
                    <X className="size-3.5" strokeWidth={3} />
                  )}
                </span>
              ) : (
                <span
                  className={cx(
                    'absolute left-1/2 size-3.5 -translate-1/2 rounded-full transition-[background-color] duration-150',
                    mark === 'picked' ? 'bg-accent-fg' : 'bg-muted',
                  )}
                  style={{ top: `${String(top)}%` }}
                />
              )}
            </span>
            {/* Schmale Knöpfe (fünf Töne auf kleinen Handys, große Schrift) zeigen nur die Zahl. */}
            <span
              aria-hidden="true"
              className="text-center text-base leading-tight font-semibold whitespace-nowrap"
            >
              {checked ? (
                labeler.degree(degree, q)
              ) : (
                <>
                  <span className="@min-[3.5rem]:hidden">{number}</span>
                  <span className="hidden @min-[3.5rem]:inline">
                    {t('songbook.tonic.option', { number })}
                  </span>
                </>
              )}
            </span>
            {/* Platz für die zweite Zeile schon vor dem Prüfen: Nichts springt. */}
            <span aria-hidden="true" className="h-4 text-center text-xs leading-4 tabular-nums">
              {checked ? (naming === 'notes' ? degreeNumber(degree) : note) : ''}
            </span>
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
  const noteOf = useOptionNote();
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
  const tally = tonicTally(round.snippets, round.answers);
  const next = round.level === 'three' ? 'three' : round.chords ? 'chords' : null;
  const rows: { id: string; label: string; score: TonicScore }[] = [
    { id: 'home', label: t('songbook.tonic.tallyHome'), score: tally.home },
    { id: 'away', label: t('songbook.tonic.tallyAway'), score: tally.away },
    { id: 'minor', label: t('songbook.tonic.tallyMinor'), score: tally.minor },
  ].filter((row) => row.score.total > 0);
  const mixed = tally.mistakes
    .map((m) => {
      const degree = words(m.degree, { tonic: 'C', mode: m.mode });
      return m.count === 1
        ? t('songbook.tonic.mixedOnce', { degree })
        : t('songbook.tonic.mixedMany', { degree, count: m.count });
    })
    .join(', ');
  // Der nächste Schritt bekommt den Fokus.
  const focusPrimary = useCallback((el: HTMLElement | null) => {
    el?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="flex flex-col gap-10">
      <div
        className="flex flex-col items-center gap-4 text-center"
        role="status"
        data-song-tonic-done=""
      >
        <p className="text-2xl font-semibold tracking-tight text-balance" data-song-tonic-score="">
          {correct === total
            ? t('songbook.tonic.doneAll', { total })
            : t('songbook.tonic.done', { correct, total })}
        </p>
        <p className="max-w-[48ch] text-pretty text-muted">
          {t(`songbook.tonic.doneText.${verdict}`)}
        </p>
        {next && correct >= total - 1 ? (
          <p className="max-w-[48ch] text-pretty" data-song-tonic-try-next={next}>
            {t(`songbook.tonic.tryNext.${next}`)}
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
            {t('songbook.tonic.again')}
          </Button>
          <Link
            to={SONGBOOK_PATH}
            className={buttonClasses('secondary', 'lg')}
            data-summary-actions=""
          >
            {t('songbook.tonic.toSongbook')}
          </Link>
        </div>
      </div>

      <section aria-labelledby={tallyId} className="flex flex-col gap-3">
        <h2 id={tallyId} className="text-lg font-semibold">
          {t('songbook.tonic.tally')}
        </h2>
        <dl className="flex flex-col divide-y-[0.5px] divide-[var(--separator)] border-y-[0.5px] border-[var(--separator)]">
          {rows.map((row) => (
            <div
              key={row.id}
              className="flex items-baseline justify-between gap-4 py-3"
              data-song-tonic-tally={row.id}
            >
              <dt className="text-pretty">{row.label}</dt>
              <dd className="flex shrink-0 items-center gap-1 text-muted tabular-nums">
                {row.score.right === row.score.total ? (
                  <Check aria-hidden="true" className="size-3.5 text-success" strokeWidth={3} />
                ) : null}
                {t('songbook.tonic.tallyItem', {
                  right: row.score.right,
                  total: row.score.total,
                })}
              </dd>
            </div>
          ))}
          {mixed ? (
            // Reicht der Platz nicht, rückt die Liste unter die Überschrift der Zeile.
            <div
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3"
              data-song-tonic-tally="mixed"
            >
              <dt>{t('songbook.tonic.mixed')}</dt>
              <dd className="ml-auto text-right text-pretty text-muted">{mixed}</dd>
            </div>
          ) : null}
        </dl>
      </section>

      <section aria-labelledby={reviewId} className="flex flex-col gap-3">
        <h2 id={reviewId} className="text-lg font-semibold">
          {t('songbook.tonic.review')}
        </h2>
        <ol className="flex flex-col divide-y-[0.5px] divide-[var(--separator)] border-y-[0.5px] border-[var(--separator)]">
          {round.snippets.map((snippet, i) => {
            const right = results[i] ?? false;
            const answer = round.answers[i];
            const tonic = noteOf(snippet, snippet.answer);
            const chosen = answer === undefined ? undefined : snippet.degrees[answer];
            const status =
              right || answer === undefined || chosen === undefined
                ? t('songbook.tonic.reviewRight', { note: tonic })
                : t('songbook.tonic.reviewWrong', {
                    note: tonic,
                    answer: t('songbook.tonic.choice', {
                      note: noteOf(snippet, answer),
                      degree: words(chosen, snippet.key),
                    }),
                  });
            const playingThis = listening?.snippet === i;
            return (
              <li
                key={`${snippet.songId}-${String(i)}`}
                className="flex items-center gap-3 py-3"
                data-song-tonic-review={right ? 'right' : 'wrong'}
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
                  label={playingThis ? t('songbook.song.stop') : t('songbook.tonic.listen')}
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
