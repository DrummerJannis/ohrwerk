import { useLiveQuery } from 'dexie-react-hooks';
import { Headphones, Pause, Play, RotateCcw, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { musicalLength } from '@/audio/plan';
import { exerciseTitle } from '@/content/exercise-titles';
import { t } from '@/content/i18n';
import { soundTrait } from '@/content/sound-traits';
import { db } from '@/data/db';
import { exerciseLogic } from '@/exercises/registry';
import type { ExerciseId, ItemKey } from '@/exercises/types';
import { createRng, randomSeed } from '@/generators/rng';
import {
  cardListenGroups,
  lessonListenGroup,
  nextListen,
  type ListenGroup,
  type ListenPick,
} from '@/learning/listen';
import { dayKey } from '@/learning/streak';
import { LISTEN_MINUTES, useSettings, type ListenMinutes } from '@/state/settings-store';
import { AudioGate } from '@/ui/audio/AudioGate';
import {
  Button,
  buttonClasses,
  Figures,
  IconButton,
  Notice,
  SegmentedControl,
  Switch,
} from '@/ui/components';
import { keyMode } from '@/ui/figures/chladni';
import { SoundPlate } from '@/ui/figures/SoundPlate';
import {
  cancelSpeech,
  speak,
  spokenLabel,
  unlockSpeech,
  useGermanVoice,
} from '@/ui/hooks/useGermanVoice';
import { useDayKey } from '@/ui/hooks/useDayKey';
import { useWakeLock } from '@/ui/hooks/useWakeLock';
import { PAGE_TITLE_ID } from '@/ui/layout/PageHeader';
import { windowTitle } from '@/ui/layout/window-title';
import { availableUnits, courseById, unitIndex, unitLessons } from '@/ui/learn/catalog';
import { unitPath } from '@/ui/learn/paths';
import { useLabeler } from '@/ui/session/labels';
import { plateWaves } from '@/ui/session/plate-waves';
import { usePlayer } from '@/ui/session/use-player';

/** Stille zum Raten nach dem Klang. */
const GUESS_MS = 1800;
/** So lange steht der Name mindestens da, bevor der Klang noch einmal kommt. */
const REVEAL_MS = 1400;
/** Pause vor dem nächsten Klang. */
const GAP_MS = 1300;
/** Kurze Klänge erklingen mit dem Namen noch einmal: So verbinden sich Klang und Name. */
const ECHO_MAX_S = 4.5;
/** Ein Streubild für die ganze Runde: Der Sand springt vor jedem Klang dorthin zurück. */
const PLATE_SEED = 7;
/** Wie oft eine Karte scheitern darf (Übung kann sie nicht bauen), bevor die Runde endet. */
const MAX_FAILS = 12;

type Phase = 'idle' | 'sound' | 'guess' | 'reveal' | 'paused' | 'done';

interface Current {
  exercise: ExerciseId;
  item: ItemKey;
  label: string;
  trait: string | null;
  /** Zählt mit, damit derselbe Name bei der nächsten Runde neu erscheint. */
  serial: number;
}

interface Source {
  title: string;
  groups: ListenGroup[];
  back: string;
  /** Kurz, woraus die Klänge kommen. */
  from: string;
  /** Feste Rundenlänge (Abendrunde); null = wie eingestellt. */
  minutes: ListenMinutes | null;
  /** Hinweis, wenn es keine passenden Klänge gibt. */
  empty: string;
}

/** Die Abendrunde ist kurz: drei Minuten vor dem Schlafen. */
const EVENING_MINUTES: ListenMinutes = '3';

const FROM_MAX = 8;

function clock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(total / 60))}:${String(total % 60).padStart(2, '0')}`;
}

/** Klänge einer Einheit (?kurs=…&einheit=…) oder alles, was man schon kennt. */
function useSource(): Source | null | undefined {
  const [params] = useSearchParams();
  const courseId = params.get('kurs');
  const slug = params.get('einheit');
  const today = params.get('heute') === '1';
  const day = useDayKey();
  const defaultVoice = useSettings((s) => s.defaultVoice);
  const labeler = useLabeler();
  const cards = useLiveQuery(() => (courseId ? [] : db.cards.toArray()), [courseId]);

  return useMemo(() => {
    if (courseId) {
      const course = courseById(courseId);
      const index = course && slug ? unitIndex(course, slug) : -1;
      const unit = course ? availableUnits(course)[index] : undefined;
      if (!course || !unit) return null;
      const group = lessonListenGroup(unitLessons(course, index), unit.newItems, defaultVoice);
      const items = group?.config.items ?? [];
      const names = items.slice(0, FROM_MAX).map((item) => labeler.item(item));
      return {
        title: unit.title,
        groups: group ? [group] : [],
        back: unitPath(course.id, unit.slug),
        from: `${names.join(', ')}${items.length > FROM_MAX ? ' …' : ''}`,
        minutes: null,
        empty: t('listen.empty'),
      };
    }
    if (!cards) return undefined;
    // Abendrunde: nur, was heute neu dazukam oder wiederholt wurde.
    const chosen = today
      ? cards.filter((c) => c.lastReviewDay === day || dayKey(new Date(c.introducedAt)) === day)
      : cards;
    const groups = cardListenGroups(chosen, defaultVoice);
    const titles = [...new Set(groups.map((g) => exerciseTitle(g.exercise)))];
    return {
      title: today ? t('start.earDay.eveningTitle') : t('listen.mine'),
      groups,
      back: today ? '/' : '/ueben',
      from: titles.join(', '),
      minutes: today ? EVENING_MINUTES : null,
      empty: today ? t('listen.emptyToday') : t('listen.empty'),
    };
  }, [courseId, slug, today, day, cards, defaultVoice, labeler]);
}

/**
 * Nebenbei hören (D-135): Ohrwerk spielt bekannte Klänge, lässt kurz Zeit zum stillen Raten und
 * zeigt dann den Namen (auf Wunsch angesagt). Kurze Klänge kommen mit dem Namen noch einmal.
 * Nichts wird gewertet oder gespeichert.
 */
function ListenScreen({ source }: { source: Source }) {
  const labeler = useLabeler();
  const player = usePlayer();
  const voice = useGermanVoice();
  const speakOn = useSettings((s) => s.listenSpeak);
  const setSpeakOn = useSettings((s) => s.setListenSpeak);
  const chosenMinutes = useSettings((s) => s.listenMinutes);
  const minutes = source.minutes ?? chosenMinutes;
  const setMinutes = useSettings((s) => s.setListenMinutes);

  const [phase, setPhase] = useState<Phase>('idle');
  const [current, setCurrent] = useState<Current | null>(null);
  const [heard, setHeard] = useState(0);
  /** Gespielte Zeit fürs Anzeigen (die Uhr selbst läuft in Refs). */
  const [shownElapsed, setShownElapsed] = useState(0);

  const run = useRef(0);
  const last = useRef<ListenPick | null>(null);
  const rng = useRef(createRng(randomSeed()));
  const elapsedBefore = useRef(0);
  const runningSince = useRef<number | null>(null);
  const serial = useRef(0);
  // Die Runde läuft über viele Renderings: Sie liest Spieler, Stimme und Schalter frisch.
  const live = useRef({ player, voice, speakOn, labeler });
  useEffect(() => {
    live.current = { player, voice, speakOn, labeler };
  });

  const running = phase === 'sound' || phase === 'guess' || phase === 'reveal';
  const durationMs = Number(minutes) * 60_000;
  useWakeLock(running);

  const elapsed = useCallback(
    (at = performance.now()) =>
      elapsedBefore.current + (runningSince.current !== null ? at - runningSince.current : 0),
    [],
  );

  // Restzeit: läuft nur, solange die Runde läuft.
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setShownElapsed(elapsed()), 1000);
    return () => window.clearInterval(id);
  }, [running, elapsed]);

  const halt = useCallback(() => {
    run.current += 1;
    live.current.player.stop();
    cancelSpeech();
    if (runningSince.current !== null) {
      elapsedBefore.current += performance.now() - runningSince.current;
      runningSince.current = null;
    }
    setShownElapsed(elapsedBefore.current);
  }, []);

  const loop = useCallback(
    async (gen: number) => {
      const alive = () => run.current === gen;
      const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
      const groups = source.groups.map((g) => ({ ...g, config: { ...g.config } }));
      let fails = 0;
      while (alive()) {
        if (elapsed() >= durationMs) {
          halt();
          setPhase('done');
          return;
        }
        const pick = nextListen(groups, rng.current, last.current);
        const group = pick ? groups[pick.group] : undefined;
        if (!pick || !group) {
          halt();
          setPhase('done');
          return;
        }
        last.current = pick;
        const logic = exerciseLogic(group.exercise);
        let built: {
          q: ReturnType<typeof logic.generate>;
          playback: ReturnType<typeof logic.playback>;
        };
        try {
          const q = logic.generate(group.config, rng.current, { target: pick.item });
          built = { q, playback: logic.playback(q) };
        } catch {
          fails += 1;
          if (fails >= MAX_FAILS) {
            halt();
            setPhase('done');
            return;
          }
          continue;
        }
        const { q, playback } = built;
        const { player: p, labeler: names } = live.current;
        serial.current += 1;
        const label = names.item(pick.item);
        setCurrent({
          exercise: group.exercise,
          item: pick.item,
          label,
          trait: soundTrait(pick.item),
          serial: serial.current,
        });
        setPhase('sound');
        const handle = p.play(playback.main, { voice: q.voice, tempo: playback.tempo });
        if (!handle) {
          halt();
          setPhase('paused');
          return;
        }
        if ((await handle.finished) === 'cancelled' || !alive()) return;

        setPhase('guess');
        await wait(GUESS_MS);
        if (!alive()) return;

        setPhase('reveal');
        setHeard((n) => n + 1);
        const { voice: v, speakOn: say } = live.current;
        await Promise.all([say && v ? speak(spokenLabel(label), v) : null, wait(REVEAL_MS)]);
        if (!alive()) return;

        const seconds = (musicalLength(playback.main) * 60) / playback.tempo;
        if (seconds <= ECHO_MAX_S) {
          const echo = live.current.player.play(playback.main, {
            voice: q.voice,
            tempo: playback.tempo,
          });
          if (echo && ((await echo.finished) === 'cancelled' || !alive())) return;
        }
        await wait(GAP_MS);
      }
    },
    [source.groups, durationMs, elapsed, halt],
  );

  const start = useCallback(
    (fresh: boolean) => {
      // iOS spricht nur, wenn die erste Ansage aus einem Antippen kommt.
      if (live.current.speakOn) unlockSpeech();
      run.current += 1;
      if (fresh) {
        elapsedBefore.current = 0;
        setShownElapsed(0);
        setHeard(0);
        setCurrent(null);
      }
      runningSince.current = performance.now();
      setPhase('sound');
      void loop(run.current);
    },
    [loop],
  );

  const pause = useCallback(() => {
    halt();
    setPhase('paused');
  }, [halt]);

  // Im Hintergrund schweigt das Audio ohnehin: dann sauber pausieren statt hängen zu bleiben.
  useEffect(() => {
    if (!running) return;
    const onHide = () => {
      if (document.visibilityState === 'hidden') pause();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [running, pause]);

  useEffect(
    () => () => {
      run.current += 1;
      cancelSpeech();
    },
    [],
  );

  const toggle = useCallback(() => {
    if (running) pause();
    else start(phase === 'idle' || phase === 'done');
  }, [running, pause, start, phase]);

  // Leertaste: Start, Pause, Weiter.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat || event.metaKey || event.ctrlKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('button, a, input, select, textarea, [role="radio"], [role="switch"]'))
        return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);

  const revealed = (phase === 'reveal' || phase === 'done' || phase === 'paused') && current;
  const waves = current ? plateWaves(current.exercise) : 'none';
  const pulses =
    phase === 'sound' && player.pulses && waves !== 'none'
      ? waves === 'start'
        ? { ...player.pulses, onsets: player.pulses.onsets.slice(0, 1) }
        : player.pulses
      : null;
  const remaining = durationMs - shownElapsed;
  const settings = phase === 'idle' || phase === 'paused' || phase === 'done';

  return (
    <div className="flex flex-col gap-6 short:gap-3">
      <ListenHeader subtitle={source.title} back={source.back}>
        {phase !== 'idle' ? (
          <span className="text-sm text-muted" data-remaining="">
            <Figures>{t('listen.remaining', { time: clock(remaining) })}</Figures>
          </span>
        ) : null}
      </ListenHeader>

      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 text-center short:gap-3">
        <div aria-hidden="true" className="relative size-48 sm:size-56 short:size-24">
          <SoundPlate
            figure={revealed ? keyMode(current.item) : null}
            shiver={player.playing}
            pulses={pulses}
            seed={PLATE_SEED}
            boss
          />
        </div>

        <div
          className="flex min-h-36 w-full flex-col items-center gap-2 sm:min-h-32"
          data-listen={phase}
        >
          {revealed ? (
            <div key={current.serial} className="ohrwerk-enter flex flex-col items-center gap-2">
              <p className="text-2xl font-semibold tracking-tight text-balance" data-listen-name="">
                {current.label}
              </p>
              {current.trait ? (
                <p className="max-w-[48ch] text-pretty text-muted">{current.trait}</p>
              ) : null}
            </div>
          ) : running ? (
            <p className="text-xl text-muted">{t('listen.guess')}</p>
          ) : (
            <p className="max-w-[52ch] text-pretty text-muted">{t('listen.intro')}</p>
          )}
        </div>
        {/* Screenreader: nur der Name, nicht jedes „Was hörst du?“. */}
        <span className="sr-only" aria-live="polite">
          {phase === 'reveal' && current ? current.label : ''}
        </span>

        {phase === 'done' ? (
          <p className="font-medium text-success" role="status">
            {t('listen.done', {
              count: heard,
              minutes: Math.max(1, Math.round(shownElapsed / 60_000)),
            })}
          </p>
        ) : phase !== 'idle' ? (
          <p className="text-sm text-muted tabular-nums">
            {heard === 1 ? t('listen.countOne') : t('listen.count', { count: heard })}
          </p>
        ) : null}

        <Button
          variant={running ? 'secondary' : 'primary'}
          size="lg"
          icon={running ? <Pause /> : phase === 'done' ? <RotateCcw /> : <Play />}
          onClick={toggle}
          aria-keyshortcuts="Space"
          className="min-w-44"
        >
          {running
            ? t('listen.pause')
            : phase === 'paused'
              ? t('listen.resume')
              : phase === 'done'
                ? t('listen.again')
                : t('listen.start')}
        </Button>

        {settings ? (
          <div className="flex w-full max-w-md flex-col gap-4 text-left">
            {phase !== 'paused' && source.minutes === null ? (
              <SegmentedControl
                label={t('listen.duration')}
                options={LISTEN_MINUTES.map((value) => ({
                  value,
                  label: t('listen.minutes', { value }),
                }))}
                value={minutes}
                onChange={setMinutes}
              />
            ) : null}
            {voice ? (
              <Switch
                label={t('listen.speak')}
                description={t('listen.speakHint')}
                checked={speakOn}
                onChange={setSpeakOn}
              />
            ) : null}
            {source.from ? (
              <p className="flex gap-2 text-sm text-muted">
                <Headphones aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>{t('listen.from', { names: source.from })}</span>
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Kopf der Fokus-Seite: Schließen, Titel, Herkunft der Klänge, rechts Platz für die Restzeit. */
function ListenHeader({
  subtitle,
  back,
  children,
}: {
  subtitle: string | null;
  back: string;
  children?: ReactNode;
}) {
  const navigate = useNavigate();
  useEffect(() => {
    document.title = windowTitle(t('listen.title'));
  }, []);
  return (
    <header className="sticky top-[env(safe-area-inset-top)] z-20 -mx-4 -mt-4 border-b border-border bg-canvas/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-10 lg:-mt-8 lg:px-10 short:py-1.5">
      <div className="flex items-center gap-3">
        <IconButton
          label={t('listen.close')}
          icon={<X />}
          variant="ghost"
          onClick={() => void navigate(back)}
        />
        <div className="min-w-0 flex-1">
          <h1
            id={PAGE_TITLE_ID}
            tabIndex={-1}
            className="truncate text-base font-semibold outline-none"
          >
            {t('listen.title')}
          </h1>
          {subtitle ? <p className="truncate text-sm text-muted">{subtitle}</p> : null}
        </div>
        {children}
      </div>
    </header>
  );
}

/** Ohne Klänge (unbekannte Einheit, noch nichts gelernt): Hinweis und ein Weg weiter. */
function ListenEmpty({ source }: { source: Source | null }) {
  return (
    <div className="flex flex-col gap-6">
      <ListenHeader subtitle={source?.title ?? null} back={source?.back ?? '/ueben'} />
      <div className="flex flex-col items-start gap-4">
        <Notice tone={source ? 'info' : 'warning'}>
          {source ? source.empty : t('listen.notFound')}
        </Notice>
        <Link to={source ? '/lernen' : '/ueben'} className={buttonClasses('secondary')}>
          {source ? t('listen.emptyAction') : t('practice.title')}
        </Link>
      </div>
    </div>
  );
}

export function ListenPage() {
  const source = useSource();
  if (source === undefined) return null;
  if (source === null || source.groups.length === 0) return <ListenEmpty source={source} />;
  return (
    <AudioGate>
      <ListenScreen source={source} />
    </AudioGate>
  );
}
