import { Check, Play, Snail, Square, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import type { Musical } from '@/audio/plan';
import { SEP, t } from '@/content/i18n';
import type { SongProgressRecord } from '@/data/db';
import { againLines, pickAgain } from '@/exercises/by-ear/song-misses';
import {
  againFits,
  choiceSnippet,
  differenceMusical,
  isRightAnswer,
  passageMusical,
  planRound,
  questionMusical,
  questionTempo,
  roundScore,
  SONG_WHICH_PLACES,
  SONG_WHICH_ROUND,
  SONG_WHICH_SOUNDS,
  whichSong,
  wholeSongMusical,
  type SongWhichPlace,
  type SongWhichSound,
  type WhichSnippet,
} from '@/exercises/by-ear/song-which';
import { songInKey } from '@/exercises/by-ear/songbook';
import { SONGS } from '@/exercises/by-ear/songs';
import { createRng, randomSeed } from '@/generators/rng';
import { certaintyOf, type DecisionResult } from '@/learning/certainty';
import { useSettings } from '@/state/settings-store';
import { AudioGate } from '@/ui/audio/AudioGate';
import { playCue } from '@/ui/audio/cues';
import { Button, buttonClasses, IconButton, ProgressBar, SegmentedControl } from '@/ui/components';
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
import { AgainDone, AgainMarker, AgainStart } from './AgainNotes';
import { MelodyLine } from './MelodyLine';
import { songPath, SONGBOOK_PATH } from './paths';
import { againReviewText, useMelodyFollow, useNoteLine, useRoundSession } from './song-round';
import { useSongProgress } from './song-refresh';
import { TrainerHeader } from './TrainerHeader';

/** Nach „Prüfen“ klingt die Stelle wie im Lied, nach einer kurzen Pause. */
const WHOLE_DELAY_MS = 450;

/**
 * Was klingt: die Frage, die Stelle wie im Lied, das ganze Lied, der Anfang der eigenen Wahl oder
 * beides hintereinander (Unterschied).
 */
type ListenMode = 'question' | 'whole' | 'song' | 'yours' | 'difference';

interface Round {
  sound: SongWhichSound;
  place: SongWhichPlace;
  snippets: WhichSnippet[];
  index: number;
  answers: string[];
  decisions: DecisionResult[];
  checked: boolean;
  done: boolean;
}

/**
 * Was gerade klingt. Die Punkte zeigen nur die Stelle: Ihr erster Ton ist der Ton `first` der
 * Wiedergabe (beim Unterschied nach der eigenen Wahl, beim ganzen Lied an ihrem Platz im Lied).
 */
interface Listening {
  snippet: number;
  mode: ListenMode;
  first: number;
  count: number;
}

/** Abschnitte einer Stelle in Worten: „Anfang“ oder „Abschnitt 3 und 4“. */
function partText(snippet: WhichSnippet): string {
  return snippet.section === 0
    ? t('songbook.which.partStart')
    : t('songbook.which.part', { from: snippet.section + 1, to: snippet.section + 2 });
}

/**
 * Welches Lied? (D-153) als Fokus-Seite: Eine Stelle aus einem Lied des Liederbuchs klingt, als
 * Melodie, nur mit ihren Tönen oder nur im Rhythmus, und man wählt aus vier Liedern, welches es
 * ist. Keine Klaviatur nötig, also auch unterwegs mit Kopfhörern.
 */
export function SongWhichPage() {
  // Jeder Aufruf beginnt frisch (auch aus der Suche, während man schon hier ist).
  const { key: visit } = useLocation();
  return (
    <AudioGate>
      <SongWhichTrainer key={visit} />
    </AudioGate>
  );
}

function SongWhichTrainer() {
  const sound = useSettings((s) => s.songWhichSound);
  const place = useSettings((s) => s.songWhichPlace);
  const setSound = useSettings((s) => s.setSongWhichSound);
  const setPlace = useSettings((s) => s.setSongWhichPlace);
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
  const [pick, setPick] = useState<string | null>(null);
  const pickRef = useRef<string | null>(null);
  /** Umentscheidungen vor „Prüfen“ (D-137) und die dabei verworfenen Antworten. */
  const changes = useRef(0);
  const abandoned = useRef<string[]>([]);
  const [moment, setMoment] = useState<DayMoment | null>(null);
  /** Was zuletzt angefangen hat zu klingen (für Knopf-Beschriftungen und den Mitlauf). */
  const [listening, setListening] = useState<Listening | null>(null);
  const follow = useMelodyFollow();
  const { track, clear: clearFollow } = follow;
  const wholeTimer = useRef(0);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const linesRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  // Der Mitlauf zeigt die Stelle selbst: beim Anfang der eigenen Wahl nichts, beim Unterschied
  // erst ab der Stelle, beim ganzen Lied, wenn sie drankommt.
  let sounding: number | null = null;
  let nowLabel: string | null = null;
  if (listening && follow.sounding && listening.mode !== 'yours') {
    const note = follow.sounding.index - listening.first;
    sounding = note >= 0 && note < listening.count ? note : null;
    if (listening.mode === 'difference')
      nowLabel = note < 0 ? t('songbook.which.nowYours') : t('songbook.which.nowOriginal');
  }

  useEffect(() => {
    document.title = windowTitle(t('songbook.which.title'));
  }, []);
  useEffect(() => () => window.clearTimeout(wholeTimer.current), []);

  const progress = useMemo(
    () => new Map<string, SongProgressRecord>((records ?? []).map((r) => [r.songId, r])),
    [records],
  );
  // Stellen, die beim letzten Mal danebenlagen (D-148), und wie viele davon diesmal kommen.
  const again = useMemo(() => againLines(records ?? [], 'which'), [records]);
  const comingBack = useMemo(
    () => pickAgain(again, (line) => againFits(line, place)).length,
    [again, place],
  );
  const noteLine = useNoteLine('which');

  const listen = useCallback(
    (snippetIndex: number, mode: ListenMode, options: { slower?: boolean; from?: Round } = {}) => {
      window.clearTimeout(wholeTimer.current);
      const current = options.from ?? roundRef.current;
      const snippet = current?.snippets[snippetIndex];
      if (!current || !snippet) return;
      const answer = current.answers[snippetIndex];
      const notes = snippet.range.end - snippet.range.start;
      let musical: Musical;
      let tempo = whichSong(snippet.songId).tempo;
      let perPass = notes;
      let first = 0;
      switch (mode) {
        case 'question':
          musical = questionMusical(snippet, current.sound);
          tempo = questionTempo(snippet, current.sound);
          break;
        case 'whole':
          musical = passageMusical(snippet);
          break;
        case 'song':
          musical = wholeSongMusical(snippet);
          perPass = musical.notes.filter((n) => n.tag === 'melody').length;
          first = snippet.range.start;
          break;
        case 'yours': {
          if (answer === undefined) return;
          const choice = choiceSnippet(snippet, answer);
          musical = passageMusical(choice);
          tempo = whichSong(answer).tempo;
          perPass = choice.range.end - choice.range.start;
          break;
        }
        case 'difference': {
          if (answer === undefined) return;
          const both = differenceMusical(snippet, answer);
          musical = both.musical;
          tempo = both.tempo;
          first = both.first;
          perPass = both.first + notes;
          break;
        }
      }
      const handle = player.play(musical, { tempo, voice, slower: options.slower ?? false });
      if (!handle) return;
      setListening({ snippet: snippetIndex, mode, first, count: notes });
      track(handle, perPass, () => setListening(null));
    },
    [player, voice, track],
  );

  const stop = useCallback(() => {
    window.clearTimeout(wholeTimer.current);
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
      sound,
      place,
      createRng(seedRef.current ?? randomSeed()),
      SONG_WHICH_ROUND,
      again,
    );
    seedRef.current = null;
    if (snippets.length === 0) return;
    const fresh: Round = {
      sound,
      place,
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

  const choose = useCallback((answer: string) => {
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
    noteLine({ songId: snippet.songId, section: snippet.section, key: snippet.key.tonic }, right);
    const next: Round = {
      ...current,
      checked: true,
      answers: [...current.answers, answer],
      decisions: [...current.decisions, decision],
    };
    commit(next);
    playCue(right ? 'cueRight' : 'cueWrong');
    haptic(right ? 'right' : 'wrong');
    // Danach klingt die Stelle wie im Lied: mit Rhythmus, Tönen und Begleitung.
    wholeTimer.current = window.setTimeout(() => {
      listen(next.index, 'whole', { from: next });
    }, WHOLE_DELAY_MS);
  };

  const goOn = () => {
    const current = roundRef.current;
    if (!current?.checked) return;
    resetPick();
    if (current.index + 1 >= current.snippets.length) {
      stop();
      const finished: Round = { ...current, done: true };
      commit(finished);
      void session
        .finish(finished.snippets.length, roundScore(finished.snippets, finished.answers))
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

  // Nach „Prüfen“ liegt der Fokus auf „Weiter“, bei einer neuen Stelle auf der Frage. Eine neue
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
  // Ziffern 1 bis 4 wählen das Lied in der Reihenfolge der Knöpfe.
  const askedChoices = asking ? (round.snippets[round.index]?.choices ?? null) : null;
  useEffect(() => {
    if (!askedChoices) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isShortcutEvent(event)) return;
      const digit = /^(?:Digit|Numpad)([1-9])$/.exec(event.code);
      if (!digit) return;
      const option = askedChoices[Number(digit[1]) - 1];
      if (option === undefined) return;
      event.preventDefault();
      choose(option);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [askedChoices, choose]);

  if (!round) {
    return (
      <StartView
        sound={sound}
        place={place}
        comingBack={comingBack}
        ready={records !== undefined}
        onSound={setSound}
        onPlace={setPlace}
        onStart={startRound}
      />
    );
  }

  const total = round.snippets.length;
  const doneCount = round.answers.length;

  return (
    <div className="flex min-h-[calc(100dvh-2rem)] flex-col gap-6 lg:min-h-[calc(100dvh-4rem)] short:gap-3">
      <TrainerHeader
        title={t('songbook.which.title')}
        subtitle={
          round.done
            ? t('songbook.title')
            : t('songbook.which.position', { number: round.index + 1, total })
        }
        back={SONGBOOK_PATH}
      >
        <span className="text-sm text-muted tabular-nums" data-song-which-count="">
          {doneCount}/{total}
        </span>
      </TrainerHeader>

      <ProgressBar value={doneCount} max={total} label={t('songbook.which.progress')} />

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
          nowLabel={nowLabel}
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
  sound,
  place,
  comingBack,
  ready,
  onSound,
  onPlace,
  onStart,
}: {
  sound: SongWhichSound;
  place: SongWhichPlace;
  comingBack: number;
  ready: boolean;
  onSound: (sound: SongWhichSound) => void;
  onPlace: (place: SongWhichPlace) => void;
  onStart: () => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <TrainerHeader
        title={t('songbook.which.title')}
        subtitle={t('songbook.title')}
        back={SONGBOOK_PATH}
      />
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p className="text-pretty">{t('songbook.which.intro')}</p>
          <p className="text-sm text-pretty text-muted" data-song-which-pool="">
            {t('songbook.which.round', { count: SONG_WHICH_ROUND })}{' '}
            {t('songbook.which.pool', { count: SONGS.length })}
          </p>
          <AgainStart count={comingBack} unit="spots" />
        </div>
        <div className="flex flex-col gap-2">
          <SegmentedControl
            label={t('songbook.which.sound')}
            options={SONG_WHICH_SOUNDS.map((value) => ({
              value,
              label: t(`songbook.which.sounds.${value}`),
            }))}
            value={sound}
            onChange={onSound}
          />
          <p className="text-sm text-pretty text-muted" data-song-which-sound-text="">
            {t(`songbook.which.soundText.${sound}`)}
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <SegmentedControl
            label={t('songbook.which.place')}
            options={SONG_WHICH_PLACES.map((value) => ({
              value,
              label: t(`songbook.which.places.${value}`),
            }))}
            value={place}
            onChange={onPlace}
          />
          <p className="text-sm text-pretty text-muted" data-song-which-place-text="">
            {t(`songbook.which.placeText.${place}`)}
          </p>
        </div>
        <div className="flex justify-center pt-2">
          <Button
            variant="primary"
            size="lg"
            disabled={!ready}
            onClick={onStart}
            data-song-which-start=""
          >
            {t('songbook.which.start')}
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
  nowLabel,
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
  pick: string | null;
  sounding: number | null;
  nowLabel: string | null;
  listening: ListenMode | null;
  playing: boolean;
  titleRef: RefObject<HTMLHeadingElement | null>;
  linesRef: RefObject<HTMLDivElement | null>;
  nextRef: RefObject<HTMLButtonElement | null>;
  onChoose: (answer: string) => void;
  onCheck: () => void;
  onNext: () => void;
  onListen: (mode: ListenMode, slower: boolean) => void;
}) {
  const names = useNoteNames();
  const snippet = round.snippets[round.index];
  if (!snippet) return null;
  const def = whichSong(snippet.songId);
  const answer = round.checked ? (round.answers[round.index] ?? null) : null;
  const right = answer !== null && isRightAnswer(snippet, answer);
  const last = round.index + 1 >= round.snippets.length;
  const part = partText(snippet);
  // Richtige Antworten in Folge innerhalb der Runde, einschließlich dieser.
  let streak = 0;
  for (let i = round.answers.length - 1; i >= 0; i--) {
    const s = round.snippets[i];
    const a = round.answers[i];
    if (!s || a === undefined || !isRightAnswer(s, a)) break;
    streak += 1;
  }
  const solution = t('songbook.which.solution', {
    title: def.title,
    part,
    key: names.key(snippet.key),
  });
  const answerText =
    answer === null ? '' : t('songbook.which.answer', { title: whichSong(answer).title });
  const toggleLabel = (mode: ListenMode, label: string) =>
    playing && listening === mode ? t('songbook.song.stop') : label;
  return (
    <div
      className="flex flex-1 flex-col gap-6 short:gap-3"
      data-song-which-playing={playing && listening ? listening : undefined}
    >
      {/* Vor dem Prüfen verrät nichts das Lied, auch nicht die Tonart (Dur oder Moll). */}
      <div className="flex flex-col items-center gap-1 text-center">
        <h2
          ref={titleRef}
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight text-balance outline-none short:text-xl"
          data-song-which-title={round.checked ? snippet.songId : ''}
          data-song-key={round.checked ? snippet.key.tonic : undefined}
        >
          {round.checked ? def.title : t('songbook.which.question')}
        </h2>
        <p className="text-sm text-muted" data-song-which-part="">
          {round.checked ? [part, names.key(snippet.key)].join(SEP) : part}
        </p>
        {round.checked && snippet.again ? <AgainMarker /> : null}
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {round.checked ? (
          <>
            <Button
              icon={playing && listening === 'song' ? <Square /> : <Play />}
              onClick={() => onListen('song', false)}
              data-song-which-song=""
            >
              {toggleLabel('song', t('songbook.which.song'))}
            </Button>
            {round.sound === 'melody' ? null : (
              <Button
                variant="ghost"
                icon={playing && listening === 'question' ? <Square /> : <Play />}
                onClick={() => onListen('question', false)}
                data-song-which-asked=""
              >
                {toggleLabel('question', t('songbook.which.asked'))}
              </Button>
            )}
          </>
        ) : (
          <>
            <Button
              icon={playing && listening === 'question' ? <Square /> : <Play />}
              onClick={() => onListen('question', false)}
              aria-keyshortcuts="Space"
              data-song-which-listen=""
            >
              {toggleLabel('question', t('songbook.which.listenAgain'))}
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
          <p className="text-sm text-pretty text-muted short:hidden">
            {t(`songbook.which.questionHint.${round.sound}`)}
          </p>
          {nowLabel ? (
            <p
              aria-hidden="true"
              className="shrink-0 text-sm font-medium text-muted"
              data-song-which-now=""
            >
              {nowLabel}
            </p>
          ) : null}
        </div>
        <WhichLine snippet={snippet} checked={round.checked} sounding={sounding} />
        <SongChoices
          snippet={snippet}
          pick={round.checked ? answer : pick}
          checked={round.checked}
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
            hearAlways
            hearLabels={{
              yours: t('songbook.which.yours'),
              correct: t('songbook.which.original'),
            }}
            onHearYours={right ? null : () => onListen('yours', false)}
            onHearCorrect={() => onListen('whole', false)}
            onHearDifference={right ? null : () => onListen('difference', false)}
            onNext={onNext}
            nextRef={nextRef}
            nextLabel={last ? t('songbook.which.last') : undefined}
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
 * Die Stelle als Punkte, Zeile für Zeile wie im Lied, der klingende Ton wächst mit. Vor dem
 * Prüfen auf einer Linie (sonst verriete die Höhe die Melodie, gerade bei „Nur Rhythmus“), danach
 * entfaltet sie sich zur Melodie.
 */
function WhichLine({
  snippet,
  checked,
  sounding,
}: {
  snippet: WhichSnippet;
  checked: boolean;
  sounding: number | null;
}) {
  const names = useNoteNames();
  const pitches = useMemo(
    () =>
      songInKey(snippet.songId, snippet.key).notes.slice(snippet.range.start, snippet.range.end),
    [snippet],
  );
  const low = Math.min(...pitches);
  const high = Math.max(...pitches);
  return (
    <MelodyLine
      pitches={pitches}
      lines={snippet.lines}
      contour={checked}
      dot={() => 'plain'}
      label={() => null}
      sounding={sounding}
      testId="song-which"
      srText={
        checked
          ? t('songbook.which.melodyShape', {
              count: pitches.length,
              low: names.midi(low),
              high: names.midi(high),
            })
          : null
      }
    />
  );
}

/**
 * Die vier Lieder zur Wahl: Tippen wählt, Pfeiltasten wandern, Enter auf dem gewählten prüft. Bei
 * genug Platz zu zweit nebeneinander, sonst untereinander; lange Titel brechen um.
 */
function SongChoices({
  snippet,
  pick,
  checked,
  onChoose,
  onCheck,
}: {
  snippet: WhichSnippet;
  pick: string | null;
  checked: boolean;
  onChoose: (answer: string) => void;
  onCheck: () => void;
}) {
  const options = snippet.choices;
  const groupRef = useRef<HTMLDivElement>(null);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const tabStop = pick ?? focusKey ?? options[0];

  const move = (from: string, by: number | 'first' | 'last') => {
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
      ?.querySelector<HTMLButtonElement>(`[data-song-which-option="${next}"]`)
      ?.focus();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, option: string) => {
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

  const state = (option: string): 'target' | 'wrong' | 'picked' | null => {
    if (checked) {
      if (option === snippet.songId) return 'target';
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
        aria-label={t('songbook.which.choices')}
        className="mx-auto grid w-full max-w-xl grid-cols-1 gap-2 @min-[28rem]:grid-cols-2"
        data-song-which-answer={isDebug() ? snippet.songId : undefined}
      >
        {options.map((option) => {
          const mark = state(option);
          const title = whichSong(option).title;
          const Icon = mark === 'target' ? Check : mark === 'wrong' ? X : null;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={pick === option}
              aria-label={
                mark === 'target'
                  ? `${title}, ${t('songbook.which.rightMark')}`
                  : mark === 'wrong'
                    ? `${title}, ${t('songbook.which.yourMark')}`
                    : title
              }
              tabIndex={tabStop === option ? 0 : -1}
              disabled={checked}
              onClick={() => onChoose(option)}
              onKeyDown={(e) => onKeyDown(e, option)}
              onFocus={() => setFocusKey(option)}
              className={cx(
                'flex min-h-14 items-center justify-center gap-2 rounded-control px-4 py-2 text-center font-medium text-balance break-words hyphens-auto transition-[scale,background-color,color] duration-150 active:scale-[0.98] disabled:cursor-default disabled:active:scale-100',
                mark === 'picked' && 'bg-accent text-accent-fg',
                mark === 'target' && 'bg-success-soft text-success',
                mark === 'wrong' && 'bg-danger-soft text-danger',
                mark === null &&
                  cx(
                    'bg-surface shadow-[inset_0_0_0_1px_var(--border)]',
                    checked ? 'text-muted' : '[@media(hover:hover)]:hover:bg-surface-2',
                  ),
              )}
              data-song-which-option={option}
              data-state={mark ?? undefined}
            >
              {Icon ? (
                <Icon aria-hidden="true" className="size-4 shrink-0" strokeWidth={3} />
              ) : null}
              <span className="min-w-0">{title}</span>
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
  const total = round.snippets.length;
  const results = round.snippets.map((s, i) => {
    const answer = round.answers[i];
    return answer !== undefined && isRightAnswer(s, answer);
  });
  const correct = results.filter(Boolean).length;
  const settled = round.snippets.filter((s, i) => s.again && results[i]).length;
  const verdict = correct === total ? 'great' : correct * 2 >= total ? 'good' : 'keepGoing';
  // Der nächste Schritt: erst ohne Rhythmus, dann ohne Töne, dann mittendrin.
  const next =
    round.sound === 'melody'
      ? 'pitches'
      : round.sound === 'pitches'
        ? 'rhythm'
        : round.place === 'start'
          ? 'middle'
          : null;
  // Der nächste Schritt bekommt den Fokus.
  const focusPrimary = useCallback((el: HTMLElement | null) => {
    el?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="flex flex-col gap-10">
      <div
        className="flex flex-col items-center gap-4 text-center"
        role="status"
        data-song-which-done=""
      >
        <p className="text-2xl font-semibold tracking-tight text-balance" data-song-which-score="">
          {correct === total
            ? t('songbook.which.doneAll', { total })
            : t('songbook.which.done', { correct, total })}
        </p>
        <p className="max-w-[48ch] text-pretty text-muted">
          {t(`songbook.which.doneText.${verdict}`)}
        </p>
        {next && correct >= total - 1 ? (
          <p className="max-w-[48ch] text-pretty" data-song-which-try-next={next}>
            {t(`songbook.which.tryNext.${next}`)}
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
            {t('songbook.which.again')}
          </Button>
          <Link
            to={SONGBOOK_PATH}
            className={buttonClasses('secondary', 'lg')}
            data-summary-actions=""
          >
            {t('songbook.which.toSongbook')}
          </Link>
        </div>
      </div>

      <section aria-labelledby="song-which-review" className="flex flex-col gap-3">
        <h2 id="song-which-review" className="text-lg font-semibold">
          {t('songbook.which.review')}
        </h2>
        <ol className="flex flex-col divide-y divide-border border-y border-border">
          {round.snippets.map((snippet, i) => {
            const right = results[i] ?? false;
            const answer = round.answers[i];
            const def = whichSong(snippet.songId);
            // Richtig sagen Zeichen und Vorlesetext; daneben steht, was man gewählt hatte.
            const status =
              right || answer === undefined
                ? null
                : t('songbook.which.reviewWrong', { answer: whichSong(answer).title });
            const playingThis = listening?.snippet === i;
            return (
              <li
                key={`${snippet.songId}-${String(i)}`}
                className="flex items-center gap-3 py-3"
                data-song-which-review={right ? 'right' : 'wrong'}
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
                    <Link
                      to={songPath(snippet.songId)}
                      className="underline decoration-border-strong underline-offset-4 hover:decoration-current"
                      data-song-which-review-link=""
                    >
                      {def.title}
                    </Link>
                  </p>
                  <p className="text-sm text-muted">
                    <span className="sr-only">
                      {right ? t('session.correct') : t('session.wrong')}
                      {SEP}
                    </span>
                    {[
                      partText(snippet),
                      names.key(snippet.key),
                      status,
                      againReviewText(snippet.again, right),
                    ]
                      .filter(Boolean)
                      .join(SEP)}
                  </p>
                </div>
                <IconButton
                  label={playingThis ? t('songbook.song.stop') : t('songbook.which.listen')}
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
