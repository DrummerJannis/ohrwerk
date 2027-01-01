import { Check, ChevronRight, Hand, Play, RotateCcw, Square, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { appendMusical, musicalLength, type Musical } from '@/audio/plan';
import { SEP, t } from '@/content/i18n';
import type { SongProgressRecord } from '@/data/db';
import { againLines, pickAgain } from '@/exercises/by-ear/song-misses';
import {
  DIFFERENCE_GAP,
  gradeRhythm,
  planRound,
  questionMusical,
  rhythmLineFits,
  rhythmTally,
  rhythmTapTask,
  rhythmTempo,
  snippetRhythm,
  snippetSong,
  snippetSpan,
  snippetTargets,
  SONG_RHYTHM_ROUND,
  yoursMusical,
  type NoteMark,
  type RhythmResult,
  type RhythmSnippet,
} from '@/exercises/by-ear/song-rhythm';
import {
  SONG_RHYTHM_SOUNDS,
  SONG_RHYTHM_TEMPOS,
  type SongRhythmSound,
  type SongRhythmTempo,
} from '@/exercises/by-ear/song-rhythm-options';
import { SONGS } from '@/exercises/by-ear/songs';
import { beatSeconds, buildTapAnswer } from '@/exercises/rhythm/tapping';
import type { TapAnswer } from '@/exercises/types';
import { createRng, randomSeed } from '@/generators/rng';
import { useSettings } from '@/state/settings-store';
import { tendency } from '@/theory/timing';
import { AudioGate } from '@/ui/audio/AudioGate';
import { playCue } from '@/ui/audio/cues';
import {
  Button,
  buttonClasses,
  IconButton,
  Kbd,
  ProgressBar,
  SegmentedControl,
} from '@/ui/components';
import { cx } from '@/ui/cx';
import { haptic } from '@/ui/feedback/haptics';
import { useHotkey } from '@/ui/hooks/useHotkey';
import { windowTitle } from '@/ui/layout/window-title';
import { DayMomentGate } from '@/ui/learn/DayMoment';
import { dayMoment, type DayMoment } from '@/ui/learn/record';
import { signedMs } from '@/ui/rhythm/format';
import { TapChart } from '@/ui/rhythm/TapChart';
import { TapPad } from '@/ui/rhythm/TapPad';
import { useTapRecorder } from '@/ui/rhythm/use-tap-recorder';
import { FeedbackPanel } from '@/ui/session/FeedbackPanel';
import { isDebug, isShortcutEvent, targetHandlesActivation } from '@/ui/session/keys';
import { usePlayer } from '@/ui/session/use-player';
import { settingsSectionPath } from '../settings/sections';
import { AgainDone, AgainMarker, AgainStart } from './AgainNotes';
import { SONGBOOK_PATH } from './paths';
import { ReviewSongTitle } from './ReviewSongTitle';
import { RhythmLine } from './RhythmLine';
import { againReviewText, useMelodyFollow, useNoteLine, useRoundSession } from './song-round';
import { useSongProgress } from './song-refresh';
import { TrainerHeader } from './TrainerHeader';

/** Was klingt: die Stelle, deine Fassung, das Original, beide hintereinander. */
type ListenMode = 'question' | 'yours' | 'original' | 'difference';

interface Shown {
  result: RhythmResult;
  answer: TapAnswer;
  /** Ein weiterer Versuch nach dem ersten: zählt nicht für die Runde. */
  practice: boolean;
}

interface Round {
  sound: SongRhythmSound;
  tempo: SongRhythmTempo;
  snippets: RhythmSnippet[];
  index: number;
  /** Erster Versuch je Zeile: Er zählt für die Runde. */
  results: RhythmResult[];
  /** Ergebnis, das gerade zu sehen ist (null: Die Zeile wartet aufs Klopfen). */
  shown: Shown | null;
  done: boolean;
}

interface Listening {
  snippet: number;
  mode: ListenMode;
  /** Reihenfolge der klingenden Melodietöne → Ton der Zeile. */
  order: number[];
  /** Beim Unterschied: Ab hier klingt das Original. */
  split: number;
}

/** Getroffene Töne in der Reihenfolge, in der deine Fassung sie spielt. */
/** So weit unter dem Seitenrand beginnt das Rhythmusbild, wenn es zurück ins Bild rückt (unter dem Kopf). */
const PICTURE_ROOM = 96;

function scrollBehavior(): ScrollBehavior {
  return document.documentElement.dataset.motion === 'reduced' ? 'auto' : 'smooth';
}

function yoursOrder(result: RhythmResult): number[] {
  return result.offsets.flatMap((offset, i) => (offset === null ? [] : [i]));
}

/** „Ton 3 zu spät (+140 ms)“: Abweichung nur, wo ein Tipp dazu passte. */
function slipList(result: RhythmResult): string {
  return result.marks
    .flatMap((mark, i) => {
      if (mark === 'hit') return [];
      const offset = result.offsets[i];
      const vars = { number: i + 1, mark: t(`songbook.rhythm.marks.${mark}`) };
      return [
        offset === null || offset === undefined
          ? t('songbook.rhythm.slip', vars)
          : t('songbook.rhythm.slipMs', { ...vars, value: signedMs(offset * 1000) }),
      ];
    })
    .join(', ');
}

function hits(result: RhythmResult): number {
  return result.marks.filter((m) => m === 'hit').length;
}

/** „Dazu ein Tipp zu viel.“ (null ohne überzählige Tipps) */
function extraText(result: RhythmResult): string | null {
  const extra = result.grade.extra;
  if (extra === 0) return null;
  return extra === 1
    ? t('songbook.rhythm.extraOne')
    : t('songbook.rhythm.extraMany', { count: extra });
}

/** „6 von 7 Tönen im Takt. Dazu ein Tipp zu viel.“ */
function resultText(result: RhythmResult): string {
  const total = result.marks.length;
  const hit = hits(result);
  return [
    hit === total
      ? t('songbook.rhythm.resultAll', { total })
      : t('songbook.rhythm.result', { hit, total }),
    extraText(result),
  ]
    .filter(Boolean)
    .join(' ');
}

/**
 * Rhythmus im Lied (D-147): Eine Zeile aus einem Lied des Liederbuchs klingt über einem leisen
 * Puls, dann klopft man ihren Rhythmus aus dem Kopf. Keine Klaviatur nötig, also auch unterwegs.
 */
export function SongRhythmPage() {
  // Jeder Aufruf beginnt frisch (auch aus der Suche, während man schon hier ist).
  const { key: visit } = useLocation();
  return (
    <AudioGate>
      <SongRhythmTrainer key={visit} />
    </AudioGate>
  );
}

function SongRhythmTrainer() {
  const sound = useSettings((s) => s.songRhythmSound);
  const tempo = useSettings((s) => s.songRhythmTempo);
  const setSound = useSettings((s) => s.setSongRhythmSound);
  const setTempo = useSettings((s) => s.setSongRhythmTempo);
  const voice = useSettings((s) => s.defaultVoice);
  const measured = useSettings((s) => Object.keys(s.tapLatency).length > 0);
  const records = useSongProgress();
  const player = usePlayer();
  const recorder = useTapRecorder(player.play, voice);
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
  const [moment, setMoment] = useState<DayMoment | null>(null);
  const [listening, setListening] = useState<Listening | null>(null);
  const follow = useMelodyFollow();
  const { track, clear: clearFollow } = follow;
  const sounding =
    listening && follow.sounding
      ? {
          index: listening.order[follow.sounding.index] ?? null,
          pass: follow.sounding.index >= listening.split ? 1 : 0,
        }
      : null;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const tapAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = windowTitle(t('songbook.rhythm.title'));
  }, []);

  const progress = useMemo(
    () => new Map<string, SongProgressRecord>((records ?? []).map((r) => [r.songId, r])),
    [records],
  );
  // Zeilen, die beim letzten Mal danebenlagen (D-148), und wie viele davon diesmal kommen.
  const again = useMemo(() => againLines(records ?? [], 'rhythm'), [records]);
  const comingBack = useMemo(() => pickAgain(again, rhythmLineFits).length, [again]);
  const noteLine = useNoteLine('rhythm');

  const listen = useCallback(
    (snippetIndex: number, mode: ListenMode, from?: Round) => {
      const current = from ?? roundRef.current;
      const snippet = current?.snippets[snippetIndex];
      if (!current || !snippet) return;
      const all = snippetTargets(snippet).map((_, i) => i);
      // In der Rückschau zählt das Ergebnis der Runde, in der Zeile das gerade gezeigte.
      const result = current.done ? current.results[snippetIndex] : current.shown?.result;
      let musical: Musical;
      let order = all;
      let split = Infinity;
      switch (mode) {
        case 'question':
        case 'original':
          musical = questionMusical(snippet);
          break;
        case 'yours':
          if (!result) return;
          musical = yoursMusical(snippet, result, current.tempo);
          order = yoursOrder(result);
          break;
        case 'difference': {
          if (!result) return;
          const first = yoursMusical(snippet, result, current.tempo);
          musical = appendMusical(
            { ...first, length: musicalLength(first) + DIFFERENCE_GAP },
            questionMusical(snippet),
          );
          order = [...yoursOrder(result), ...all];
          split = yoursOrder(result).length;
          break;
        }
      }
      const handle = player.play(musical, { tempo: rhythmTempo(snippet, current.tempo), voice });
      if (!handle) return;
      setListening({ snippet: snippetIndex, mode, order, split });
      track(handle, Math.max(1, order.length), () => setListening(null));
    },
    [player, voice, track],
  );

  const stop = useCallback(() => {
    player.stop();
    clearFollow();
    setListening(null);
  }, [player, clearFollow]);

  const startRound = () => {
    if (!records) return;
    const snippets = planRound(
      progress,
      createRng(seedRef.current ?? randomSeed()),
      SONG_RHYTHM_ROUND,
      again,
    );
    seedRef.current = null;
    if (snippets.length === 0) return;
    const fresh: Round = {
      sound,
      tempo,
      snippets,
      index: 0,
      results: [],
      shown: null,
      done: false,
    };
    session.begin();
    recorder.reset();
    setMoment(null);
    commit(fresh);
    listen(0, 'question', fresh);
  };

  /** Nach dem Klopfen: auswerten, beim ersten Versuch für die Runde merken. */
  const grade = useCallback(
    (answer: TapAnswer) => {
      const current = roundRef.current;
      const snippet = current?.snippets[current.index];
      if (!current || !snippet || current.done) return;
      const result = gradeRhythm(snippet, answer, current.tempo);
      const first = current.results.length === current.index;
      if (first) {
        const line = { songId: snippet.songId, section: snippet.section, key: snippet.key.tonic };
        noteLine(line, result.passed);
      }
      commit({
        ...current,
        results: first ? [...current.results, result] : current.results,
        shown: { result, answer, practice: !first },
      });
      playCue(result.passed ? 'cueRight' : 'cueWrong');
      haptic(result.passed ? 'right' : 'wrong');
    },
    [commit, noteLine],
  );

  const tapNow = useCallback(() => {
    const current = roundRef.current;
    const snippet = current?.snippets[current.index];
    if (!current || !snippet || current.done) return;
    if (recorder.state === 'countIn' || recorder.state === 'recording') return;
    stop();
    if (current.shown) commit({ ...current, shown: null });
    const task = rhythmTapTask(snippet, { sound: current.sound, tempo: current.tempo });
    recorder.start(task, (raw) => {
      grade(buildTapAnswer(raw, task, useSettings.getState().tapLatency));
    });
  }, [recorder, stop, commit, grade]);

  const goOn = () => {
    const current = roundRef.current;
    if (!current?.shown || current.done) return;
    stop();
    recorder.reset();
    if (current.index + 1 >= current.snippets.length) {
      const finished: Round = { ...current, shown: null, done: true };
      commit(finished);
      const passed = finished.results.filter((r) => r.passed).length;
      void session
        .finish(finished.snippets.length, passed)
        .then(async () => {
          setMoment(await dayMoment(useSettings.getState().dailyGoal));
        })
        .catch(() => undefined);
      playCue('cueDone');
      haptic('done');
      return;
    }
    const next: Round = { ...current, index: current.index + 1, shown: null };
    commit(next);
    listen(next.index, 'question', next);
  };

  // Nach dem Klopfen liegt der Fokus auf „Weiter“, bei einer neuen Zeile auf ihrem Titel. Eine
  // neue Zeile und das Ergebnis beginnen oben.
  const resultKey = round?.shown ? (round.shown.practice ? 'practice' : 'first') : 'none';
  const phaseKey = round ? `${String(round.index)}|${String(round.done)}` : '';
  useEffect(() => {
    const current = roundRef.current;
    if (!current) return;
    window.scrollTo({ top: 0 });
    if (!current.done) titleRef.current?.focus({ preventScroll: true });
  }, [phaseKey]);
  useEffect(() => {
    if (resultKey !== 'none') nextRef.current?.focus({ preventScroll: true });
  }, [resultKey]);
  // Liegt das Rhythmusbild nach dem Klopfen unter dem Kopf (quer oder mit großer Schrift rückt das
  // Tippfeld ins Bild), kommt es zurück; über das Rückmeldeblatt rollt es das Blatt selbst.
  useLayoutEffect(() => {
    if (resultKey === 'none') return;
    const box = lineRef.current?.getBoundingClientRect();
    if (box && box.top < PICTURE_ROOM) window.scrollBy({ top: box.top - PICTURE_ROOM });
  }, [resultKey]);

  const running = recorder.state === 'countIn' || recorder.state === 'recording';
  // Beim Klopfen rückt das Tippfeld ganz ins Bild.
  useEffect(() => {
    if (!running) return;
    tapAreaRef.current?.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() });
  }, [running]);
  const asking = round !== null && !round.done && round.shown === null && !running;
  const answered = round !== null && !round.done && round.shown !== null;

  useHotkey(
    'Enter',
    (event) => {
      if (!isShortcutEvent(event) || targetHandlesActivation(event.target)) return;
      event.preventDefault();
      if (answered) goOn();
      else tapNow();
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

  if (!round) {
    return (
      <StartView
        sound={sound}
        tempo={tempo}
        measured={measured}
        comingBack={comingBack}
        ready={records !== undefined}
        onSound={setSound}
        onTempo={setTempo}
        onStart={startRound}
      />
    );
  }

  const total = round.snippets.length;
  const doneCount = round.results.length;

  return (
    <div className="flex min-h-[calc(100dvh-2rem)] flex-col gap-6 lg:min-h-[calc(100dvh-4rem)] short:gap-3">
      <TrainerHeader
        title={t('songbook.rhythm.title')}
        subtitle={
          round.done
            ? t('songbook.title')
            : t('songbook.rhythm.position', { number: round.index + 1, total })
        }
        back={SONGBOOK_PATH}
      >
        <span className="text-sm text-muted tabular-nums" data-song-rhythm-count="">
          {doneCount}/{total}
        </span>
      </TrainerHeader>

      <ProgressBar value={doneCount} max={total} label={t('songbook.rhythm.progress')} />

      {round.done ? (
        <DayMomentGate moment={moment}>
          <DoneView
            round={round}
            listening={listening}
            onListen={(i) => {
              if (listening?.snippet === i && player.playing) stop();
              else listen(i, 'original');
            }}
            onAgain={startRound}
          />
        </DayMomentGate>
      ) : (
        <Question
          key={round.index}
          round={round}
          recorder={recorder}
          sounding={sounding}
          listening={listening?.snippet === round.index ? listening.mode : null}
          playing={player.playing}
          titleRef={titleRef}
          lineRef={lineRef}
          tapAreaRef={tapAreaRef}
          nextRef={nextRef}
          onTap={tapNow}
          onCancel={stop}
          onNext={goOn}
          onDebug={grade}
          onListen={(mode) => {
            if (player.playing && listening?.mode === mode) stop();
            else listen(round.index, mode);
          }}
        />
      )}
    </div>
  );
}

function StartView({
  sound,
  tempo,
  measured,
  comingBack,
  ready,
  onSound,
  onTempo,
  onStart,
}: {
  sound: SongRhythmSound;
  tempo: SongRhythmTempo;
  measured: boolean;
  comingBack: number;
  ready: boolean;
  onSound: (sound: SongRhythmSound) => void;
  onTempo: (tempo: SongRhythmTempo) => void;
  onStart: () => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <TrainerHeader
        title={t('songbook.rhythm.title')}
        subtitle={t('songbook.title')}
        back={SONGBOOK_PATH}
      />
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p className="text-pretty">{t('songbook.rhythm.intro')}</p>
          <p className="text-sm text-pretty text-muted" data-song-rhythm-pool="">
            {t('songbook.rhythm.round', { count: SONG_RHYTHM_ROUND })}{' '}
            {t('songbook.rhythm.pool', { count: SONGS.length })}
          </p>
          <AgainStart count={comingBack} unit="lines" />
        </div>
        <div className="flex flex-col gap-2">
          <SegmentedControl
            label={t('songbook.rhythm.sound')}
            options={SONG_RHYTHM_SOUNDS.map((value) => ({
              value,
              label: t(`songbook.rhythm.sounds.${value}`),
            }))}
            value={sound}
            onChange={onSound}
          />
          <p className="text-sm text-pretty text-muted" data-song-rhythm-sound-text="">
            {t(`songbook.rhythm.soundText.${sound}`)}
          </p>
        </div>
        <SegmentedControl
          label={t('songbook.rhythm.tempo')}
          options={SONG_RHYTHM_TEMPOS.map((value) => ({
            value,
            label: t(`songbook.rhythm.tempos.${value}`),
          }))}
          value={tempo}
          onChange={onTempo}
        />
        {measured ? null : (
          <p className="text-sm text-pretty text-muted" data-song-rhythm-latency="">
            {t('songbook.rhythm.latency')}{' '}
            <Link
              to={settingsSectionPath('rhythmus')}
              className="font-medium text-accent underline-offset-4 hover:underline"
            >
              {t('settings.latency.start')}
            </Link>
          </p>
        )}
        <div className="flex justify-center pt-2">
          <Button
            variant="primary"
            size="lg"
            disabled={!ready}
            onClick={onStart}
            data-song-rhythm-start=""
          >
            {t('songbook.rhythm.start')}
          </Button>
        </div>
      </div>
    </div>
  );
}

type Recorder = ReturnType<typeof useTapRecorder>;

function Question({
  round,
  recorder,
  sounding,
  listening,
  playing,
  titleRef,
  lineRef,
  tapAreaRef,
  nextRef,
  onTap,
  onCancel,
  onNext,
  onDebug,
  onListen,
}: {
  round: Round;
  recorder: Recorder;
  sounding: { index: number | null; pass: number } | null;
  listening: ListenMode | null;
  playing: boolean;
  titleRef: RefObject<HTMLHeadingElement | null>;
  lineRef: RefObject<HTMLDivElement | null>;
  tapAreaRef: RefObject<HTMLDivElement | null>;
  nextRef: RefObject<HTMLButtonElement | null>;
  onTap: () => void;
  onCancel: () => void;
  onNext: () => void;
  onDebug: (answer: TapAnswer) => void;
  onListen: (mode: ListenMode) => void;
}) {
  // Die Abweichungen in Millisekunden gibt es auf Wunsch (jede Zeile beginnt zugeklappt).
  const [chartOpen, setChartOpen] = useState(false);
  const chartId = useId();
  const snippet = round.snippets[round.index];
  if (!snippet) return null;
  const def = snippetSong(snippet);
  const shown = round.shown;
  const result = shown?.result ?? null;
  const last = round.index + 1 >= round.snippets.length;
  const notes = snippetRhythm(snippet);
  const span = snippetSpan(snippet);
  const sec = beatSeconds(rhythmTempo(snippet, round.tempo));
  const running = recorder.state === 'countIn' || recorder.state === 'recording';
  const markText = (mark: NoteMark) => t(`songbook.rhythm.marks.${mark}`);
  const srText = result
    ? t('songbook.rhythm.lineTimed', {
        notes: result.marks
          .map((mark, i) => t('songbook.rhythm.noteText', { number: i + 1, mark: markText(mark) }))
          .join(', '),
      })
    : t('songbook.rhythm.lineEven', { count: notes.length });
  // Geschaffte Zeilen in Folge innerhalb der Runde (erste Versuche), einschließlich dieser.
  let streak = 0;
  for (let i = round.results.length - 1; i >= 0; i--) {
    if (!round.results[i]?.passed) break;
    streak += 1;
  }
  const matched = result ? yoursOrder(result).length : 0;
  const stats = result?.review.stats ?? null;
  // Geschafft: Überschrift ist das Lob, alles Weitere steht darunter. Sonst steht die Zahl der
  // Töne im Takt oben, darunter was danebenlag, die Tendenz leiser.
  let slips: string | null = null;
  if (result && matched === 0) slips = t('songbook.rhythm.noTaps');
  else if (result?.marks.some((m) => m !== 'hit')) {
    slips = t('songbook.rhythm.slips', { list: slipList(result) });
  }
  const detail = [
    // Der Median: Ein einzelner Ausreißer macht noch kein Eilen oder Schleppen.
    stats ? t(`session.tap.tendency.${tendency(stats.medianMs)}`) : null,
    shown?.practice ? t('songbook.rhythm.practice') : null,
  ]
    .filter(Boolean)
    .join(' ');
  const solutionText = result
    ? result.passed
      ? [resultText(result), slips, detail].filter(Boolean).join(' ')
      : [slips, extraText(result)].filter(Boolean).join(' ') || resultText(result)
    : '';
  const answerText = result && !result.passed ? detail : '';
  const nowLabel =
    listening === 'difference' && sounding
      ? sounding.pass === 0
        ? t('songbook.rhythm.nowYours')
        : t('songbook.rhythm.nowRight')
      : null;
  const toggle = (mode: ListenMode, label: string) =>
    playing && listening === mode ? t('songbook.song.stop') : label;
  // Testmodus: Tipps genau auf die Einsätze oder mit zwei fehlenden Tönen.
  const debug = isDebug();
  const targets = snippetTargets(snippet).map((beat) => beat * sec);
  const debugAnswer = (times: readonly number[]): TapAnswer => ({
    taps: [...times],
    hands: times.map(() => 0),
    input: 'touch',
    latencyMs: 0,
  });
  return (
    <div className="flex flex-1 flex-col gap-6 short:gap-3">
      <div className="flex flex-col items-center gap-1 text-center">
        <h2
          ref={titleRef}
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight text-balance outline-none short:text-xl"
          data-song-rhythm-song={snippet.songId}
          data-song-key={snippet.key.tonic}
        >
          {def.title}
        </h2>
        <p className="text-sm text-muted" data-song-rhythm-part="">
          {[
            t('songbook.rhythm.part', { number: snippet.section + 1 }),
            t('songbook.rhythm.meter', { meter: def.meter }),
          ].join(SEP)}
        </p>
        {snippet.again ? <AgainMarker /> : null}
      </div>

      {result ? null : (
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            icon={playing && listening === 'question' ? <Square /> : <Play />}
            disabled={running}
            onClick={() => onListen('question')}
            aria-keyshortcuts="Space"
            data-song-rhythm-listen=""
          >
            {toggle('question', t('songbook.rhythm.listenAgain'))}
          </Button>
        </div>
      )}

      <div
        className="mx-auto flex w-full max-w-2xl flex-col gap-4 short:gap-2"
        data-song-rhythm-targets={debug ? targets.map((x) => x.toFixed(4)).join(',') : undefined}
      >
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-medium">{t('songbook.rhythm.question')}</p>
          {nowLabel ? (
            <p
              aria-hidden="true"
              className="text-sm font-medium text-muted"
              data-song-rhythm-now=""
            >
              {nowLabel}
            </p>
          ) : (
            <p className="text-sm text-muted tabular-nums">
              {t('songbook.rhythm.notes', { count: notes.length })}
            </p>
          )}
        </div>
        {result ? null : (
          <p className="-mt-3 text-sm text-pretty text-muted short:hidden">
            {t('songbook.rhythm.questionHint')}
          </p>
        )}
        <div ref={lineRef}>
          <RhythmLine
            notes={notes}
            span={span}
            timed={result !== null}
            marks={result?.marks ?? null}
            taps={shown ? shown.answer.taps.map((tap) => tap / sec) : []}
            lit={running ? recorder.count : 0}
            tapping={running}
            sounding={sounding?.index ?? null}
            srText={srText}
          />
        </div>
        {result ? (
          <div className="flex flex-col gap-3 short:gap-2">
            {/* Noch einmal klopfen und die Abweichungen in einer Reihe: So passt das Rhythmusbild
                auch quer noch über das Rückmeldeblatt. */}
            <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
              <Button
                size="sm"
                variant="ghost"
                icon={<RotateCcw />}
                onClick={onTap}
                data-song-rhythm-again=""
              >
                {t('songbook.rhythm.tapAgain')}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                icon={
                  <ChevronRight
                    className={cx('transition-transform', chartOpen ? 'rotate-90' : null)}
                  />
                }
                onClick={() => setChartOpen((open) => !open)}
                aria-expanded={chartOpen}
                aria-controls={chartOpen ? chartId : undefined}
                data-song-rhythm-details=""
              >
                {t('songbook.rhythm.details')}
              </Button>
            </div>
            {chartOpen ? (
              <div id={chartId} className="text-sm">
                <TapChart
                  review={result.review}
                  summary={
                    stats
                      ? t('session.tap.stats', {
                          mean: signedMs(stats.meanMs),
                          sd: Math.round(stats.sdMs),
                          max: Math.round(stats.maxAbsMs),
                        })
                      : t('session.noTaps')
                  }
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-auto">
        {result && shown ? (
          <FeedbackPanel
            correct={result.passed}
            partly={null}
            wrongHeadline={t('songbook.rhythm.headlineSome', {
              hit: hits(result),
              total: result.marks.length,
            })}
            plain
            solution={solutionText}
            answer={answerText}
            streak={result.passed && !shown.practice ? streak : 0}
            position={round.index}
            willRetry={false}
            tempo={null}
            hearLabels={{
              yours: t('songbook.rhythm.yours'),
              correct: t('songbook.rhythm.original'),
            }}
            hearAlways
            onHearYours={matched > 0 ? () => onListen('yours') : null}
            onHearCorrect={() => onListen('original')}
            onHearDifference={matched > 0 ? () => onListen('difference') : null}
            onNext={onNext}
            nextRef={nextRef}
            nextLabel={last ? t('songbook.rhythm.last') : undefined}
            revealRef={lineRef}
          />
        ) : (
          <div ref={tapAreaRef} className="mx-auto flex w-full max-w-2xl flex-col gap-3">
            <div
              className="flex min-h-8 items-center justify-center text-center"
              aria-live="assertive"
              data-song-rhythm-state={recorder.state}
            >
              {recorder.state === 'countIn' ? (
                <p className="text-2xl font-semibold tabular-nums">
                  {t('session.tap.countIn', { beat: recorder.countBeat })}
                </p>
              ) : recorder.state === 'recording' ? (
                <p className="text-2xl font-semibold">
                  {t('songbook.rhythm.tapping')}{' '}
                  {/* Angesagt werden Einzähler und Start, nicht jeder Tipp: Sprache über dem
                      Klopfen stört beim Hören. */}
                  <span
                    aria-hidden="true"
                    className="text-base font-normal text-muted tabular-nums"
                  >
                    {recorder.count === 1
                      ? t('songbook.rhythm.tapped.one')
                      : t('songbook.rhythm.tapped.many', { count: recorder.count })}
                  </span>
                </p>
              ) : (
                <p className="text-sm text-pretty text-muted">
                  {t(`songbook.rhythm.tapHint.${round.sound}`)}
                </p>
              )}
            </div>
            {running ? (
              <>
                <TapPad hands={1} active lastTap={recorder.lastTap} onTap={recorder.tap} />
                <div className="flex justify-center">
                  <Button size="sm" variant="ghost" icon={<X />} onClick={onCancel}>
                    {t('songbook.rhythm.cancel')}
                  </Button>
                </div>
              </>
            ) : (
              <>
                {/* Der Start liegt dort, wo gleich geklopft wird: Der Daumen ist schon da. */}
                <button
                  type="button"
                  onClick={onTap}
                  aria-keyshortcuts="Enter"
                  className="flex h-40 w-full flex-col items-center justify-center gap-2 rounded-card border-2 border-accent bg-accent-soft text-lg font-semibold text-fg select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:h-48"
                  data-song-rhythm-tap=""
                >
                  <Hand aria-hidden="true" className="size-7" />
                  {t('songbook.rhythm.tapNow')}
                  <span
                    aria-hidden="true"
                    className="hidden text-sm font-normal text-muted [@media(pointer:fine)]:inline"
                  >
                    <Kbd>Enter</Kbd>
                  </span>
                </button>
                {debug ? (
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      data-correct="true"
                      onClick={() => onDebug(debugAnswer(targets))}
                    >
                      {t('session.tap.debugPerfect')}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      data-song-rhythm-debug-slips=""
                      onClick={() =>
                        onDebug(debugAnswer(targets.filter((_, i) => i !== 1 && i !== 2)))
                      }
                    >
                      {t('songbook.rhythm.debugSlips')}
                    </Button>
                  </div>
                ) : null}
              </>
            )}
          </div>
        )}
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
  const reviewId = useId();
  const tallyId = useId();
  const total = round.snippets.length;
  const tally = rhythmTally(round.results);
  const passed = tally.passed;
  const settled = round.snippets.filter((s, i) => s.again && round.results[i]?.passed).length;
  const verdict = passed === total ? 'great' : passed * 2 >= total ? 'good' : 'keepGoing';
  const next = round.sound === 'melody' ? 'melody' : round.tempo === 'slower' ? 'slower' : null;
  const mean = tally.timing?.medianMs ?? null;
  // Der nächste Schritt bekommt den Fokus.
  const focusPrimary = useCallback((el: HTMLElement | null) => {
    el?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="flex flex-col gap-10">
      <div
        className="flex flex-col items-center gap-4 text-center"
        role="status"
        data-song-rhythm-done=""
      >
        <p className="text-2xl font-semibold tracking-tight text-balance" data-song-rhythm-score="">
          {passed === total
            ? t('songbook.rhythm.doneAll', { total })
            : t('songbook.rhythm.done', { passed, total })}
        </p>
        <p className="max-w-[48ch] text-pretty text-muted">
          {t(`songbook.rhythm.doneText.${verdict}`)}
        </p>
        {next && passed >= total - 1 ? (
          <p className="max-w-[48ch] text-pretty" data-song-rhythm-try-next={next}>
            {t(`songbook.rhythm.tryNext.${next}`)}
          </p>
        ) : null}
        <AgainDone settled={settled} missed={total - passed} unit="lines" />
        <div className="flex flex-wrap justify-center gap-3">
          <Button
            ref={focusPrimary}
            variant="primary"
            size="lg"
            onClick={onAgain}
            data-summary-actions=""
          >
            {t('songbook.rhythm.again')}
          </Button>
          <Link
            to={SONGBOOK_PATH}
            className={buttonClasses('secondary', 'lg')}
            data-summary-actions=""
          >
            {t('songbook.rhythm.toSongbook')}
          </Link>
        </div>
      </div>

      <section aria-labelledby={tallyId} className="flex flex-col gap-3">
        <h2 id={tallyId} className="text-lg font-semibold">
          {t('songbook.rhythm.tally')}
        </h2>
        <dl className="flex flex-col divide-y-[0.5px] divide-[var(--separator)] border-y-[0.5px] border-[var(--separator)]">
          <div
            className="flex items-baseline justify-between gap-4 py-3"
            data-song-rhythm-tally="notes"
          >
            <dt className="text-pretty">{t('songbook.rhythm.tallyNotes')}</dt>
            <dd className="flex shrink-0 items-center gap-1 text-muted tabular-nums">
              {tally.notes.hit === tally.notes.total ? (
                <Check aria-hidden="true" className="size-3.5 text-success" strokeWidth={3} />
              ) : null}
              {t('songbook.rhythm.tallyItem', {
                right: tally.notes.hit,
                total: tally.notes.total,
              })}
            </dd>
          </div>
          {mean !== null ? (
            <div
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3"
              data-song-rhythm-tally="timing"
            >
              <dt>{t('songbook.rhythm.tallyTiming')}</dt>
              <dd className="ml-auto text-right text-pretty text-muted tabular-nums">
                {t(`songbook.rhythm.timing.${tendency(mean)}`, {
                  value: Math.round(Math.abs(mean)),
                })}
              </dd>
            </div>
          ) : null}
        </dl>
      </section>

      <section aria-labelledby={reviewId} className="flex flex-col gap-3">
        <h2 id={reviewId} className="text-lg font-semibold">
          {t('songbook.rhythm.review')}
        </h2>
        <ol className="flex flex-col divide-y-[0.5px] divide-[var(--separator)] border-y-[0.5px] border-[var(--separator)]">
          {round.snippets.map((snippet, i) => {
            const result = round.results[i];
            const right = result?.passed ?? false;
            const status = result
              ? t('songbook.rhythm.reviewItem', { hit: hits(result), total: result.marks.length })
              : '';
            const playingThis = listening?.snippet === i;
            return (
              <li
                key={`${snippet.songId}-${String(i)}`}
                className="flex items-center gap-3 py-3"
                data-song-rhythm-review={right ? 'right' : 'wrong'}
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
                    {[
                      t('songbook.rhythm.part', { number: snippet.section + 1 }),
                      status,
                      againReviewText(snippet.again, right),
                    ]
                      .filter(Boolean)
                      .join(SEP)}
                  </p>
                </div>
                <IconButton
                  label={playingThis ? t('songbook.song.stop') : t('songbook.rhythm.listen')}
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
