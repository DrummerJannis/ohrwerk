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
import type { PlaybackHandle } from '@/audio/engine';
import { appendMusical, musicalLength, type Musical } from '@/audio/plan';
import { SEP, t } from '@/content/i18n';
import type { SongProgressRecord } from '@/data/db';
import { finishSession, finishWrongNoteRound, startSession } from '@/data/repos';
import { hasAccompaniment, songInKey } from '@/exercises/by-ear/songbook';
import { SONGS } from '@/exercises/by-ear/songs';
import {
  describeChange,
  FIRST_CHANGEABLE,
  isRightAnswer,
  nearMiss,
  planRound,
  snippetMusical,
  snippetSong,
  songWeight,
  WRONG_NOTE_LEVELS,
  WRONG_NOTE_ROUND,
  type WrongNoteAnswer,
  type WrongNoteLevel,
  type WrongNoteSnippet,
} from '@/exercises/by-ear/wrong-note';
import { createRng, randomSeed } from '@/generators/rng';
import { certaintyOf, type DecisionResult } from '@/learning/certainty';
import { getEngine } from '@/state/audio-store';
import { useSettings } from '@/state/settings-store';
import type { PitchClass } from '@/theory/pitch';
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
import { usePlayer } from '@/ui/session/use-player';
import { SONGBOOK_PATH } from './paths';
import { useSongProgress } from './song-refresh';
import { TrainerHeader } from './TrainerHeader';

/** Pause zwischen „Mit Fehler“ und „Richtig“ beim Unterschied (Schläge). */
const DIFFERENCE_GAP = 1.5;
/** Abstand der Punkte zum oberen und unteren Rand einer Melodiezeile (Prozent ihrer Höhe). */
const LINE_PAD = 17;

const NO_OUTCOME = { questions: 0, correct: 0, accuracy: null, passed: null };

type ListenMode = 'altered' | 'original' | 'difference';

interface Round {
  chords: boolean;
  level: WrongNoteLevel;
  snippets: WrongNoteSnippet[];
  index: number;
  answers: WrongNoteAnswer[];
  decisions: DecisionResult[];
  checked: boolean;
  done: boolean;
}

/** Was gerade klingt: Ton der Stelle und ob mit Fehler oder richtig. */
interface Sounding {
  index: number;
  altered: boolean;
}

/** Eine Runde ist eine Sitzung im Liederbuch: Abbrechen zählt nur die Übungszeit. */
function useRoundSession() {
  const current = useRef<{ id: Promise<number>; done: boolean } | null>(null);
  const close = useCallback(() => {
    const s = current.current;
    if (!s || s.done) return;
    s.done = true;
    void s.id.then((id) => finishSession(id, NO_OUTCOME)).catch(() => undefined);
  }, []);
  useEffect(() => close, [close]);
  const begin = useCallback(() => {
    close();
    const id = startSession({ type: 'songbook' });
    id.catch(() => undefined);
    current.current = { id, done: false };
  }, [close]);
  const finish = useCallback(async (questions: number, correct: number) => {
    const s = current.current;
    if (!s || s.done) return;
    s.done = true;
    await finishWrongNoteRound(await s.id, { questions, correct });
  }, []);
  return { begin, finish };
}

/**
 * Falscher Ton (D-144) als Fokus-Seite: kurze Stellen aus Liedern des Liederbuchs, meist mit
 * einem falschen Ton. Man tippt auf den Punkt, an dem es nicht stimmte, oder sagt, dass alles
 * richtig war. Keine Klaviatur nötig, also auch unterwegs mit Kopfhörern.
 */
export function WrongNotePage() {
  // Jeder Aufruf beginnt frisch (auch „Falscher Ton“ aus der Suche, während man schon hier ist).
  const { key: visit } = useLocation();
  return (
    <AudioGate>
      <WrongNoteTrainer key={visit} />
    </AudioGate>
  );
}

function WrongNoteTrainer() {
  const level = useSettings((s) => s.wrongNoteLevel);
  const chords = useSettings((s) => s.wrongNoteChords);
  const setLevel = useSettings((s) => s.setWrongNoteLevel);
  const setChords = useSettings((s) => s.setWrongNoteChords);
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
  const [pick, setPick] = useState<WrongNoteAnswer | null>(null);
  const pickRef = useRef<WrongNoteAnswer | null>(null);
  /** Umentscheidungen vor „Prüfen“ (D-137) und die dabei verworfenen Antworten. */
  const changes = useRef(0);
  const abandoned = useRef<WrongNoteAnswer[]>([]);
  const [moment, setMoment] = useState<DayMoment | null>(null);
  const [sounding, setSounding] = useState<Sounding | null>(null);
  /** Was zuletzt angefangen hat zu klingen (für Knopf-Beschriftungen in der Auswertung). */
  const [listening, setListening] = useState<{ snippet: number; mode: ListenMode } | null>(null);
  const follow = useRef({ token: 0, frame: 0 });
  const titleRef = useRef<HTMLHeadingElement>(null);
  const linesRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    document.title = windowTitle(t('songbook.wrongNote.title'));
  }, []);

  useEffect(
    () => () => {
      follow.current.token += 1;
      cancelAnimationFrame(follow.current.frame);
    },
    [],
  );

  const progress = useMemo(
    () => new Map<string, SongProgressRecord>((records ?? []).map((r) => [r.songId, r])),
    [records],
  );
  const pool = useMemo(
    () => SONGS.filter((def) => songWeight(def, progress.get(def.id)) > 0).length,
    [progress],
  );

  /** Hebt hervor, welcher Ton gerade klingt, im Takt der Wiedergabe. */
  const track = useCallback((handle: PlaybackHandle, notes: number, mode: ListenMode) => {
    const engine = getEngine();
    const state = follow.current;
    state.token += 1;
    const token = state.token;
    cancelAnimationFrame(state.frame);
    setSounding(null);
    if (!engine || notes === 0) return;
    const melody = handle.notes.filter((n) => n.tag === 'melody').sort((a, b) => a.time - b.time);
    let shown = -1;
    const tick = () => {
      if (state.token !== token) return;
      const heard = engine.heardTime(performance.now());
      let at = -1;
      for (let i = 0; i < melody.length; i++) {
        if ((melody[i]?.time ?? Infinity) <= heard) at = i;
        else break;
      }
      const last = melody[melody.length - 1];
      const over = at === melody.length - 1 && last !== undefined && heard >= last.time + last.dur;
      const index = over ? -1 : at;
      if (index !== shown) {
        shown = index;
        const pass = Math.floor(index / notes);
        setSounding(
          index < 0
            ? null
            : {
                index: index % notes,
                altered: mode === 'altered' || (mode === 'difference' && pass === 0),
              },
        );
      }
      state.frame = requestAnimationFrame(tick);
    };
    state.frame = requestAnimationFrame(tick);
    void handle.finished.then(() => {
      if (state.token !== token) return;
      state.token += 1;
      cancelAnimationFrame(state.frame);
      setSounding(null);
      setListening(null);
    });
  }, []);

  const listen = useCallback(
    (snippetIndex: number, mode: ListenMode, options: { slower?: boolean; from?: Round } = {}) => {
      const current = options.from ?? roundRef.current;
      const snippet = current?.snippets[snippetIndex];
      if (!current || !snippet) return;
      const sk = songInKey(snippet.songId, snippet.key);
      const withChords = current.chords && hasAccompaniment(sk);
      // Ohne Begleitung klingt vorher der Grundakkord, damit die Tonart im Ohr ist.
      const lead = !withChords;
      let musical: Musical;
      if (mode === 'difference') {
        const first = snippetMusical(snippet, { altered: true, chords: withChords, lead });
        const second = snippetMusical(snippet, { altered: false, chords: withChords, lead: false });
        musical = appendMusical(
          { ...first, length: musicalLength(first) + DIFFERENCE_GAP },
          second,
        );
      } else {
        musical = snippetMusical(snippet, {
          altered: mode === 'altered',
          chords: withChords,
          lead,
        });
      }
      const handle = player.play(musical, {
        tempo: sk.song.def.tempo,
        voice,
        slower: options.slower ?? false,
      });
      if (!handle) return;
      setListening({ snippet: snippetIndex, mode });
      track(handle, snippet.range.end - snippet.range.start, mode);
    },
    [player, voice, track],
  );

  const stop = useCallback(() => {
    player.stop();
    follow.current.token += 1;
    cancelAnimationFrame(follow.current.frame);
    setSounding(null);
    setListening(null);
  }, [player]);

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
    listen(0, 'altered', { from: fresh });
  };

  const choose = (answer: WrongNoteAnswer) => {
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
  };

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
    listen(next.index, 'altered', { from: next });
  };

  // Nach „Prüfen“ liegt der Fokus auf „Weiter“, bei einer neuen Stelle auf ihrem Titel.
  const phaseKey = round
    ? `${String(round.index)}|${String(round.checked)}|${String(round.done)}`
    : '';
  // Eine neue Stelle und das Ergebnis beginnen oben (vom Start oder vom Blatt her ist die Seite
  // sonst noch weiter unten, am kleinen Handy mitten in der Melodie).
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
      else listen(round.index, 'altered');
    },
    { enabled: asking },
  );
  useHotkey(
    'l',
    (event) => {
      if (!isShortcutEvent(event) || !round) return;
      event.preventDefault();
      listen(round.index, 'altered', { slower: true });
    },
    { enabled: asking },
  );

  if (!round) {
    return (
      <StartView
        level={level}
        chords={chords}
        pool={pool}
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
        title={t('songbook.wrongNote.title')}
        subtitle={
          round.done
            ? t('songbook.title')
            : t('songbook.wrongNote.position', { number: round.index + 1, total })
        }
        back={SONGBOOK_PATH}
      >
        <span className="text-sm text-muted tabular-nums" data-wrong-note-count="">
          {doneCount}/{total}
        </span>
      </TrainerHeader>

      <ProgressBar value={doneCount} max={total} label={t('songbook.wrongNote.progress')} />

      {round.done ? (
        <DayMomentGate moment={moment}>
          <DoneView
            round={round}
            listening={listening}
            onListen={(i, mode) => {
              if (listening?.snippet === i && player.playing) stop();
              else listen(i, mode);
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
          playing={player.playing}
          titleRef={titleRef}
          linesRef={linesRef}
          nextRef={nextRef}
          onChoose={choose}
          onCheck={check}
          onNext={goOn}
          onListen={(mode, slower) => {
            if (player.playing && !slower && mode === 'altered' && !round.checked) stop();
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
  pool,
  ready,
  onLevel,
  onChords,
  onStart,
}: {
  level: WrongNoteLevel;
  chords: boolean;
  pool: number;
  ready: boolean;
  onLevel: (level: WrongNoteLevel) => void;
  onChords: (chords: boolean) => void;
  onStart: () => void;
}) {
  const startRef = useRef<HTMLButtonElement>(null);
  return (
    <div className="flex flex-col gap-6">
      <TrainerHeader
        title={t('songbook.wrongNote.title')}
        subtitle={t('songbook.title')}
        back={SONGBOOK_PATH}
      />
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p className="text-pretty">{t('songbook.wrongNote.intro')}</p>
          <p className="text-sm text-pretty text-muted" data-wrong-note-pool="">
            {t('songbook.wrongNote.round', { count: WRONG_NOTE_ROUND })}{' '}
            {pool >= SONGS.length
              ? t('songbook.wrongNote.poolAll', { count: pool })
              : t('songbook.wrongNote.pool', { count: pool })}
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <SegmentedControl
            label={t('songbook.wrongNote.level')}
            options={WRONG_NOTE_LEVELS.map((value) => ({
              value,
              label: t(`songbook.wrongNote.levels.${value}`),
            }))}
            value={level}
            onChange={onLevel}
          />
          <p className="text-sm text-pretty text-muted" data-wrong-note-level-text="">
            {t(`songbook.wrongNote.levelText.${level}`)}
          </p>
        </div>
        <Switch
          label={t('songbook.wrongNote.chords')}
          description={t('songbook.wrongNote.chordsHint')}
          checked={chords}
          onChange={onChords}
        />
        <div className="flex justify-center pt-2">
          <Button
            ref={startRef}
            variant="primary"
            size="lg"
            disabled={!ready}
            onClick={onStart}
            data-wrong-note-start=""
          >
            {t('songbook.wrongNote.start')}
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
  pick: WrongNoteAnswer | null;
  sounding: Sounding | null;
  playing: boolean;
  titleRef: RefObject<HTMLHeadingElement | null>;
  linesRef: RefObject<HTMLDivElement | null>;
  nextRef: RefObject<HTMLButtonElement | null>;
  onChoose: (answer: WrongNoteAnswer) => void;
  onCheck: () => void;
  onNext: () => void;
  onListen: (mode: ListenMode, slower: boolean) => void;
}) {
  const names = useNoteNames();
  const snippet = round.snippets[round.index];
  if (!snippet) return null;
  const def = snippetSong(snippet);
  const answer = round.checked ? (round.answers[round.index] ?? null) : null;
  const right = answer !== null && isRightAnswer(snippet, answer);
  const last = round.index + 1 >= round.snippets.length;
  const part =
    snippet.lines.length > 1
      ? t('songbook.wrongNote.part', { from: snippet.section + 1, to: snippet.section + 2 })
      : t('songbook.wrongNote.partOne', { number: snippet.section + 1 });
  // Richtige Antworten in Folge innerhalb der Runde, einschließlich dieser.
  let streak = 0;
  for (let i = round.answers.length - 1; i >= 0; i--) {
    const s = round.snippets[i];
    const a = round.answers[i];
    if (!s || a === undefined || !isRightAnswer(s, a)) break;
    streak += 1;
  }
  return (
    <div className="flex flex-1 flex-col gap-6 short:gap-3">
      <div className="flex flex-col items-center gap-1 text-center">
        <h2
          ref={titleRef}
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight text-balance outline-none"
          data-wrong-note-song={snippet.songId}
        >
          {def.title}
        </h2>
        <p className="text-sm text-muted">{[part, names.key(snippet.key)].join(SEP)}</p>
      </div>

      {round.checked ? null : (
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            icon={playing ? <Square /> : <Play />}
            onClick={() => onListen('altered', false)}
            aria-keyshortcuts="Space"
            data-wrong-note-listen=""
          >
            {playing ? t('songbook.song.stop') : t('songbook.wrongNote.listenAgain')}
          </Button>
          <Button
            variant="ghost"
            icon={<Snail />}
            onClick={() => onListen('altered', true)}
            aria-keyshortcuts="L"
          >
            {t('songbook.trainer.slower')}
          </Button>
        </div>
      )}

      <MelodyPick
        snippet={snippet}
        pick={round.checked ? answer : pick}
        checked={round.checked}
        sounding={sounding}
        linesRef={linesRef}
        onChoose={onChoose}
        onCheck={onCheck}
      />

      <div className="mt-auto">
        {round.checked && answer !== null ? (
          <FeedbackPanel
            correct={right}
            partly={null}
            plain
            solution={solutionText(snippet, names.pitchClass)}
            answer={answerText(snippet, answer)}
            streak={right ? streak : 0}
            position={round.index}
            willRetry={false}
            tempo={null}
            decision={round.decisions[round.index] ?? null}
            hearAlways
            hearLabels={
              snippet.change
                ? {
                    yours: t('songbook.wrongNote.withError'),
                    correct: t('songbook.wrongNote.original'),
                  }
                : { correct: t('songbook.wrongNote.listenAgain') }
            }
            onHearYours={snippet.change ? () => onListen('altered', false) : null}
            onHearCorrect={() => onListen(snippet.change ? 'original' : 'altered', false)}
            onHearDifference={snippet.change ? () => onListen('difference', false) : null}
            onNext={onNext}
            nextRef={nextRef}
            nextLabel={last ? t('songbook.wrongNote.last') : undefined}
            revealRef={linesRef}
          />
        ) : (
          <CheckBar disabled={pick === null} onCheck={onCheck} />
        )}
      </div>
    </div>
  );
}

/** „Der 7. Ton war einen Halbton zu tief: Es statt E.“ oder „Diesmal stimmte jeder Ton.“ */
function solutionText(snippet: WrongNoteSnippet, pitchClass: (pc: PitchClass) => string): string {
  if (!snippet.change) return t('songbook.wrongNote.solution.none');
  const change = describeChange(snippet.change, snippet.key);
  return t(`songbook.wrongNote.solution.${change.direction}`, {
    number: snippet.change.index + 1,
    step: t(
      change.semitones === 2 ? 'songbook.wrongNote.step.whole' : 'songbook.wrongNote.step.half',
    ),
    from: pitchClass(change.from),
    to: pitchClass(change.to),
  });
}

function answerText(snippet: WrongNoteSnippet, answer: WrongNoteAnswer): string {
  const base =
    answer === 'none'
      ? t('songbook.wrongNote.answer.none')
      : t('songbook.wrongNote.answer.note', { number: answer + 1 });
  const near = nearMiss(snippet, answer);
  return near ? `${base} ${t(`songbook.wrongNote.near.${near}`)}` : base;
}

/**
 * Die Melodie der Stelle als Punkte, Zeile für Zeile wie im Lied: so hoch, wie die Töne klingen
 * sollen, verbunden zu einer Linie. Ein Tipp wählt einen Ton; die ersten beiden stimmen immer.
 * Pfeiltasten wandern, Leertaste wählt, Enter auf dem gewählten Ton prüft.
 */
function MelodyPick({
  snippet,
  pick,
  checked,
  sounding,
  linesRef,
  onChoose,
  onCheck,
}: {
  snippet: WrongNoteSnippet;
  pick: WrongNoteAnswer | null;
  checked: boolean;
  sounding: Sounding | null;
  linesRef: RefObject<HTMLDivElement | null>;
  onChoose: (answer: WrongNoteAnswer) => void;
  onCheck: () => void;
}) {
  const labelId = useId();
  const hintId = useId();
  const pitches = useMemo(
    () =>
      songInKey(snippet.songId, snippet.key).notes.slice(snippet.range.start, snippet.range.end),
    [snippet],
  );
  const low = Math.min(...pitches);
  const high = Math.max(...pitches);
  const columns = Math.max(...snippet.lines);
  /** Höhe eines Tons in der Zeile (0 tief bis 1 hoch) und seine Lage von oben in Prozent. */
  const level = (pitch: number) => (high === low ? 0.5 : (pitch - low) / (high - low));
  const y = (pitch: number) => LINE_PAD + (1 - level(pitch)) * (100 - 2 * LINE_PAD);
  /** Wählbare Antworten in Reihenfolge: Töne ab dem dritten, dann „Kein falscher Ton“. */
  const options: WrongNoteAnswer[] = [
    ...pitches.map((_, i) => i).filter((i) => i >= FIRST_CHANGEABLE),
    'none',
  ];
  const groupRef = useRef<HTMLDivElement>(null);
  const [focusKey, setFocusKey] = useState<WrongNoteAnswer | null>(null);
  const tabStop = pick ?? focusKey ?? options[0] ?? 'none';
  const target: WrongNoteAnswer = snippet.change?.index ?? 'none';

  const move = (from: WrongNoteAnswer, by: number | 'first' | 'last') => {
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
      ?.querySelector<HTMLButtonElement>(`[data-wrong-note-option="${String(next)}"]`)
      ?.focus();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, option: WrongNoteAnswer) => {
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

  const state = (option: WrongNoteAnswer): 'target' | 'wrong' | 'picked' | null => {
    if (checked) {
      if (option === target) return 'target';
      if (option === pick) return 'wrong';
      return null;
    }
    return option === pick ? 'picked' : null;
  };

  const rows = lineRows(snippet.lines);

  const nowLabel =
    checked && sounding
      ? sounding.altered
        ? t('songbook.wrongNote.nowAltered')
        : t('songbook.wrongNote.nowOriginal')
      : null;

  return (
    <div ref={linesRef} className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <p id={labelId} className="font-medium">
          {t('songbook.wrongNote.where')}
        </p>
        {nowLabel ? (
          <p aria-hidden="true" className="text-sm font-medium text-muted" data-wrong-note-now="">
            {nowLabel}
          </p>
        ) : null}
      </div>
      <p id={hintId} className="-mt-2 text-sm text-pretty text-muted">
        {t('songbook.wrongNote.whereHint')}
      </p>
      <div
        ref={groupRef}
        role="radiogroup"
        aria-labelledby={labelId}
        aria-describedby={hintId}
        className="flex flex-col gap-2"
        data-wrong-note-answer={isDebug() ? String(target) : undefined}
      >
        {rows.map((row, r) => (
          <div
            key={r}
            className="relative h-[4.5rem] rounded-control bg-surface shadow-[inset_0_0_0_1px_var(--border)] [@media(min-height:800px)]:h-24"
          >
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 size-full text-border-strong"
              viewBox={`0 0 ${String(columns)} 100`}
              preserveAspectRatio="none"
            >
              <polyline
                points={row
                  .map((note, i) => `${String(i + 0.5)},${String(y(pitches[note] ?? low))}`)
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
                const top = y(pitches[note] ?? low);
                const now = sounding?.index === note;
                if (note < FIRST_CHANGEABLE) {
                  return (
                    <span
                      key={note}
                      aria-hidden="true"
                      className="relative"
                      data-wrong-note-anchor=""
                    >
                      <span
                        className={cx(
                          'absolute left-1/2 size-3 -translate-1/2 rounded-full border-2 bg-surface transition-[scale] duration-150',
                          now ? 'scale-150 border-fg' : 'border-muted',
                        )}
                        style={{ top: `${String(top)}%` }}
                      />
                    </span>
                  );
                }
                const mark = state(note);
                return (
                  <button
                    key={note}
                    type="button"
                    role="radio"
                    aria-checked={pick === note}
                    aria-label={
                      mark === 'target'
                        ? `${t('songbook.wrongNote.note', { number: note + 1 })}, ${t('songbook.wrongNote.wrongMark')}`
                        : mark === 'wrong'
                          ? `${t('songbook.wrongNote.note', { number: note + 1 })}, ${t('songbook.wrongNote.yourMark')}`
                          : t('songbook.wrongNote.note', { number: note + 1 })
                    }
                    tabIndex={tabStop === note ? 0 : -1}
                    disabled={checked}
                    onClick={() => onChoose(note)}
                    onKeyDown={(e) => onKeyDown(e, note)}
                    onFocus={() => setFocusKey(note)}
                    className={cx(
                      'group relative h-full rounded-control outline-offset-[-3px] transition-colors duration-150 disabled:cursor-default',
                      mark === 'picked' && 'bg-accent-soft',
                      mark === 'target' && 'bg-success-soft',
                      mark === 'wrong' && 'bg-danger-soft',
                      mark === null && now && 'bg-surface-2',
                      mark === null && !checked && '[@media(hover:hover)]:hover:bg-surface-2',
                    )}
                    data-wrong-note-option={String(note)}
                    data-state={mark ?? undefined}
                  >
                    <span
                      aria-hidden="true"
                      className={cx(
                        'absolute left-1/2 -translate-1/2 rounded-full transition-[scale,background-color] duration-150',
                        mark === 'picked'
                          ? 'size-4 bg-accent shadow-[0_0_0_3px_var(--color-surface),0_0_0_5px_var(--color-accent)]'
                          : mark === 'target'
                            ? 'size-4 bg-success'
                            : mark === 'wrong'
                              ? 'size-4 bg-danger'
                              : 'size-3 bg-muted',
                        now && 'scale-150',
                        now && mark === null && 'bg-fg',
                      )}
                      style={{ top: `${String(top)}%` }}
                    />
                    {mark === 'target' || mark === 'wrong' ? (
                      <span
                        aria-hidden="true"
                        className={cx(
                          'absolute inset-x-0 flex justify-center [&>svg]:size-3.5',
                          // Haken und Kreuz auf der freien Seite: unter hohen, über tiefen Tönen.
                          level(pitches[note] ?? low) >= 0.5 ? 'bottom-0.5' : 'top-0.5',
                          mark === 'target' ? 'text-success' : 'text-danger',
                        )}
                      >
                        {mark === 'target' ? <Check strokeWidth={3} /> : <X strokeWidth={3} />}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <div className="flex justify-center pt-1">
          <button
            type="button"
            role="radio"
            aria-checked={pick === 'none'}
            aria-label={
              state('none') === 'target'
                ? `${t('songbook.wrongNote.none')}, ${t('songbook.wrongNote.noneFound')}`
                : state('none') === 'wrong'
                  ? `${t('songbook.wrongNote.none')}, ${t('songbook.wrongNote.yourMark')}`
                  : undefined
            }
            tabIndex={tabStop === 'none' ? 0 : -1}
            disabled={checked}
            onClick={() => onChoose('none')}
            onKeyDown={(e) => onKeyDown(e, 'none')}
            onFocus={() => setFocusKey('none')}
            className={cx(
              'inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors duration-150 disabled:cursor-default',
              state('none') === 'picked' && 'bg-accent text-accent-fg',
              state('none') === 'target' && 'bg-success-soft text-success',
              state('none') === 'wrong' && 'bg-danger-soft text-danger',
              state('none') === null &&
                'text-muted shadow-[inset_0_0_0_1px_var(--border)] [@media(hover:hover)]:hover:text-fg',
            )}
            data-wrong-note-option="none"
            data-state={state('none') ?? undefined}
          >
            {state('none') === 'target' ? (
              <Check aria-hidden="true" className="size-4" strokeWidth={3} />
            ) : state('none') === 'wrong' ? (
              <X aria-hidden="true" className="size-4" strokeWidth={3} />
            ) : null}
            {t('songbook.wrongNote.none')}
          </button>
        </div>
      </div>
      {checked ? <Legend target={target} pick={pick} /> : null}
    </div>
  );
}

/** Töne (ab 0) je Zeile der Anzeige. */
function lineRows(lines: readonly number[]): number[][] {
  const rows: number[][] = [];
  let start = 0;
  for (const count of lines) {
    rows.push(Array.from({ length: count }, (_, i) => start + i));
    start += count;
  }
  return rows;
}

/** Nach dem Prüfen: was Haken und Kreuz in der Melodie bedeuten. */
function Legend({ target, pick }: { target: WrongNoteAnswer; pick: WrongNoteAnswer | null }) {
  const showTarget = target !== 'none';
  const showPick = pick !== null && pick !== 'none' && pick !== target;
  if (!showTarget && !showPick) return null;
  return (
    <p
      aria-hidden="true"
      className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-muted"
    >
      {showTarget ? (
        <span className="inline-flex items-center gap-1.5">
          <Check className="size-4 text-success" strokeWidth={3} />
          {t('songbook.wrongNote.wrongMark')}
        </span>
      ) : null}
      {showPick ? (
        <span className="inline-flex items-center gap-1.5">
          <X className="size-4 text-danger" strokeWidth={3} />
          {t('songbook.wrongNote.yourMark')}
        </span>
      ) : null}
    </p>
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
  onListen: (snippet: number, mode: ListenMode) => void;
  onAgain: () => void;
}) {
  const names = useNoteNames();
  const reviewId = useId();
  const total = round.snippets.length;
  const results = round.snippets.map((s, i) => {
    const answer = round.answers[i];
    return answer !== undefined && isRightAnswer(s, answer);
  });
  const correct = results.filter(Boolean).length;
  const verdict = correct === total ? 'great' : correct * 2 >= total ? 'good' : 'keepGoing';
  // Der nächste Schritt bekommt den Fokus.
  const focusPrimary = useCallback((el: HTMLElement | null) => {
    el?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="flex flex-col gap-10">
      <div
        className="flex flex-col items-center gap-4 text-center"
        role="status"
        data-wrong-note-done=""
      >
        <p className="text-2xl font-semibold tracking-tight text-balance" data-wrong-note-score="">
          {correct === total
            ? t('songbook.wrongNote.doneAll', { total })
            : t('songbook.wrongNote.done', { correct, total })}
        </p>
        <p className="max-w-[48ch] text-pretty text-muted">
          {t(`songbook.wrongNote.doneText.${verdict}`)}
        </p>
        {round.level === 'clear' && correct >= total - 1 ? (
          <p className="max-w-[48ch] text-pretty" data-wrong-note-try-fine="">
            {t('songbook.wrongNote.tryFine')}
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
            {t('songbook.wrongNote.again')}
          </Button>
          <Link
            to={SONGBOOK_PATH}
            className={buttonClasses('secondary', 'lg')}
            data-summary-actions=""
          >
            {t('songbook.wrongNote.toSongbook')}
          </Link>
        </div>
      </div>

      <section aria-labelledby={reviewId} className="flex flex-col gap-3">
        <h2 id={reviewId} className="text-lg font-semibold">
          {t('songbook.wrongNote.review')}
        </h2>
        <ol className="flex flex-col divide-y divide-border border-y border-border">
          {round.snippets.map((snippet, i) => {
            const right = results[i] ?? false;
            const status = snippet.change
              ? right
                ? t('songbook.wrongNote.found')
                : t('songbook.wrongNote.missed')
              : right
                ? t('songbook.wrongNote.noneFound')
                : t('songbook.wrongNote.noneMissed');
            const mode: ListenMode = snippet.change ? 'difference' : 'altered';
            const playingThis = listening?.snippet === i;
            return (
              <li
                key={`${snippet.songId}-${String(i)}`}
                className="flex items-center gap-3 py-3"
                data-wrong-note-review={right ? 'right' : 'wrong'}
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
                  label={
                    playingThis
                      ? t('songbook.song.stop')
                      : snippet.change
                        ? t('songbook.wrongNote.difference')
                        : t('songbook.wrongNote.listen')
                  }
                  icon={playingThis ? <Square /> : <Play />}
                  onClick={() => onListen(i, mode)}
                />
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
