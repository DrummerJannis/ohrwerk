import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, ArrowRight, Check, Minus, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import type { HeldNote, PlaybackHandle } from '@/audio/engine';
import { velocityGain } from '@/audio/midi/messages';
import { SEP, t } from '@/content/i18n';
import { db } from '@/data/db';
import { recordSongRun } from '@/data/repos';
import { hasAccompaniment, keyFromSlug, keySlug, songInKey } from '@/exercises/by-ear/songbook';
import {
  chordFromNotes,
  chordGripIn,
  chordPalette,
  chordSlots,
  OTHER_CHORD,
  sameChord,
  soundsLikeChord,
  type ChordRow,
  type ChordSlot,
  type PaletteChord,
} from '@/exercises/by-ear/songbook-chords';
import {
  barsPerLine,
  changeSpans,
  countInBeats,
  createChordGrabber,
  evaluateTimed,
  offsetMs,
  pulseBeats,
  pulseNumber,
  pulsesPerBar,
  rowAt,
  rowCells,
  settledStatus,
  slotAt,
  suggestedTimedKey,
  timedBacking,
  timedClean,
  timedCleanKeys,
  TIMED_SLOWER,
  timelineLines,
  type ChangeStatus,
  type TimedInput,
  type TimedResult,
} from '@/exercises/by-ear/songbook-timed';
import { requireSong, SONGS, type ParsedSong, type SongDef } from '@/exercises/by-ear/songs';
import { getEngine } from '@/state/audio-store';
import { useSettings } from '@/state/settings-store';
import type { KeyRef } from '@/theory/keys';
import type { TapInput } from '@/theory/timing';
import { AudioGate } from '@/ui/audio/AudioGate';
import { playCue } from '@/ui/audio/cues';
import { ensureEngine } from '@/ui/audio/use-audio';
import { Button, buttonClasses, Switch } from '@/ui/components';
import { cx } from '@/ui/cx';
import { haptic } from '@/ui/feedback/haptics';
import { useHotkey } from '@/ui/hooks/useHotkey';
import { useMediaQuery } from '@/ui/hooks/useMediaQuery';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { DayMomentGate } from '@/ui/learn/DayMoment';
import { dayMoment, type DayMoment } from '@/ui/learn/record';
import { windowTitle } from '@/ui/layout/window-title';
import { onMidiNote } from '@/ui/midi/midi-store';
import { answerGridStyle } from '@/ui/session/answer-grid';
import {
  answerIndexForCode,
  answerKeyLabel,
  isDebug,
  isShortcutEvent,
  targetHandlesActivation,
} from '@/ui/session/keys';
import { usePlayer } from '@/ui/session/use-player';
import { settingsSectionPath } from '../settings/sections';
import { useChordLabels, type ChordLabels } from './chord-labels';
import { SONGBOOK_PATH, songBackPath, songPath, timedPath } from './paths';
import { slipsText } from './stage';
import { TrainerHeader } from './TrainerHeader';
import { useSongSession } from './use-song-session';

declare global {
  interface Window {
    /** Nur im Testmodus: Ereigniszeit (ms), zu der ein Anschlag genau auf Liedschlag `beat` liegt. */
    __ohrwerkChordAt?: (beat: number) => number;
  }
}

/** Nach dem Ende der Melodie noch so lange auf späte Akkorde warten (ms). */
const GRACE_MS = 400;
/** So lange zeigt ein Knopf einen falschen Akkord (ms). */
const WRONG_FLASH_MS = 700;
/** Lautstärke der eigenen Akkorde: unter der Melodie. */
const CHORD_VEL = 0.45;
const EPS = 1e-6;

type Phase = 'ready' | 'running' | 'done';

/** Was gerade läuft, auf dem Raster des Grundschlags (neu gezeichnet nur bei jedem Schlag). */
interface Clock {
  /** Liedschlag des aktuellen Grundschlags. */
  beat: number;
  /** Zeile der Zeitleiste. */
  line: number;
  /** Akkord, der gerade gilt (Index), -1 davor. */
  slot: number;
  /** Zählzeit im Takt (ab 1), 0 vor dem Start. */
  pulse: number;
  /** Im Einzähler die Zählzeit, sonst null. */
  count: number | null;
  /** Takt im Lied (ab 1), im Einzähler 0. */
  bar: number;
}

const IDLE_CLOCK: Clock = { beat: -Infinity, line: 0, slot: -1, pulse: 0, count: null, bar: 0 };

interface Run {
  /** Audio-Zeit von Schlag 0 der Spur (erster Klick des Einzählers). */
  start: number;
  sec: number;
  lead: number;
  tempo: number;
  inputs: TimedInput[];
  kinds: TapInput[];
  handle: PlaybackHandle;
  frame: number;
}

interface Final {
  result: TimedResult;
  tempo: number;
  slower: boolean;
  /** Mindestens die Hälfte der Wechsel gespielt: zählt fürs Tagesziel. */
  counts: boolean;
  /** Meistgenutzte Eingabe (für den Hinweis zur Tipp-Latenz). */
  input: TapInput | null;
  /** Tonarten, in denen es danach im Takt sitzt (nach dem Speichern). */
  clean: string[] | null;
}

function reducedMotion(): boolean {
  return document.documentElement.dataset.motion === 'reduced';
}

function mostUsed(kinds: readonly TapInput[]): TapInput | null {
  const counts = new Map<TapInput, number>();
  for (const kind of kinds) counts.set(kind, (counts.get(kind) ?? 0) + 1);
  let best: TapInput | null = null;
  for (const [kind, count] of counts)
    if (best === null || count > (counts.get(best) ?? 0)) best = kind;
  return best;
}

/**
 * Im Takt begleiten (D-141) als Fokus-Seite: Ohrwerk zählt ein und spielt die Melodie, du setzt
 * die Akkorde genau auf die Wechsel (Knöpfe, Tasten 1–6 oder MIDI-Keyboard). Am Ende steht,
 * welche Wechsel im Takt saßen, welche zu früh oder zu spät kamen und wohin du neigst.
 */
export function TimedChordPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  // Jeder Aufruf ist ein neuer Durchgang, auch „Noch einmal“ zur selben Adresse.
  const { key: visit } = useLocation();
  const def = SONGS.find((s) => s.id === id);
  if (!def) return <Navigate to={SONGBOOK_PATH} replace />;
  if (!hasAccompaniment({ song: requireSong(def.id) })) {
    return <Navigate to={songPath(def.id)} replace />;
  }
  const tonality = keyFromSlug(params.get('tonart'), def.mode);
  return (
    <AudioGate>
      <TimedTrainer
        key={`${def.id}|${keySlug(tonality)}|${visit}`}
        def={def}
        tonality={tonality}
        initialSlower={params.get('tempo') === 'langsam'}
        initialClick={params.get('klick') !== 'aus'}
      />
    </AudioGate>
  );
}

function TimedTrainer({
  def,
  tonality,
  initialSlower,
  initialClick,
}: {
  def: SongDef;
  tonality: KeyRef;
  initialSlower: boolean;
  initialClick: boolean;
}) {
  const names = useNoteNames();
  const labels = useChordLabels(tonality);
  const voice = useSettings((s) => s.defaultVoice);
  const latencies = useSettings((s) => s.tapLatency);
  const player = usePlayer();
  const wide = useMediaQuery('(min-width: 40rem)');
  const slug = keySlug(tonality);
  const sk = useMemo(() => songInKey(def.id, tonality), [def.id, tonality]);
  const song = sk.song;
  const slots = useMemo(() => chordSlots(song), [song]);
  const palette = useMemo(() => chordPalette(def.mode, slots), [def.mode, slots]);
  const spans = useMemo(() => changeSpans(slots, song.bar), [slots, song.bar]);
  const lines = useMemo(
    () => timelineLines(song, slots, barsPerLine(song, wide)),
    [song, slots, wide],
  );
  const back = songBackPath(def, tonality);
  const sessionDone = useSongSession();
  const record = useLiveQuery(async () => (await db.songProgress.get(def.id)) ?? null, [def.id]);

  const [slower, setSlower] = useState(initialSlower);
  const [click, setClick] = useState(initialClick);
  const tempo = def.tempo * (slower ? TIMED_SLOWER : 1);
  const [phase, setPhaseState] = useState<Phase>('ready');
  const phaseRef = useRef<Phase>('ready');
  const setPhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);
  const [clock, setClock] = useState<Clock>(IDLE_CLOCK);
  const lineRef = useRef(0);
  const [result, setResult] = useState<TimedResult>(() =>
    evaluateTimed(slots, [], tempo, song.bar),
  );
  const resultRef = useRef(result);
  const [sounding, setSounding] = useState<string | null>(null);
  const [flash, setFlash] = useState<{ token: string; n: number } | null>(null);
  const [final, setFinal] = useState<Final | null>(null);
  /** Lerntag-Moment (D-134): Ein ganzes Lied zählt wie eine Lektion. */
  const [moment, setMoment] = useState<DayMoment | null>(null);
  const run = useRef<Run | null>(null);
  const playhead = useRef<HTMLSpanElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    document.title = windowTitle(`${def.title}${SEP}${t('songbook.timed.title')}`);
  }, [def.title]);

  useEffect(() => {
    if (flash === null) return;
    const timer = window.setTimeout(() => setFlash(null), WRONG_FLASH_MS);
    return () => window.clearTimeout(timer);
  }, [flash]);

  // Der eigene Akkord klingt, bis der nächste kommt (eine Oktave tiefer: linke Hand).
  const held = useRef<HeldNote[]>([]);
  const silenceChord = useCallback(() => {
    for (const note of held.current) note.release();
    held.current = [];
  }, []);
  const holdChord = useCallback(
    (token: string) => {
      silenceChord();
      const engine = ensureEngine();
      if (!engine) return;
      const shown = palette.find((p) => p.token === token)?.display ?? token;
      held.current = chordGripIn(tonality, shown, sk.tonic).map((p) =>
        engine.noteOn(p - 12, voice, CHORD_VEL),
      );
    },
    [silenceChord, palette, tonality, sk.tonic, voice],
  );

  /** Ein Akkord kommt: Knopf, Taste oder Griff, mit der Zeit des Anschlags. */
  const input = useCallback(
    (token: string, eventMs: number, kind: TapInput, grabbed = false) => {
      if (grabbed) silenceChord();
      else holdChord(token);
      setSounding(token === OTHER_CHORD ? null : token);
      const current = run.current;
      const engine = getEngine();
      if (!current || !engine || phaseRef.current !== 'running') return;
      const latency = (useSettings.getState().tapLatency[kind] ?? 0) / 1000;
      const heard = engine.heardTime(eventMs) - latency;
      current.inputs.push({ beat: (heard - current.start) / current.sec - current.lead, token });
      current.kinds.push(kind);
      const next = evaluateTimed(slots, current.inputs, current.tempo, song.bar);
      if (next.wrong > resultRef.current.wrong) setFlash({ token, n: current.inputs.length });
      resultRef.current = next;
      setResult(next);
    },
    [silenceChord, holdChord, slots, song.bar],
  );

  const finish = useCallback(
    (current: Run) => {
      silenceChord();
      setSounding(null);
      const done = evaluateTimed(slots, current.inputs, current.tempo, song.bar);
      const counts = done.missed * 2 <= slots.length;
      setFinal({
        result: done,
        tempo: current.tempo,
        slower,
        counts,
        input: mostUsed(current.kinds),
        clean: null,
      });
      setPhase('done');
      if (!counts) return;
      void recordSongRun({
        songId: def.id,
        mode: 'play',
        key: slug,
        mistakes: done.slips,
        part: 'timed',
        slower,
      })
        .then(async (saved) => {
          // Erst den Lerntag-Moment holen, dann beides zugleich zeigen: Der nächste Schritt geht
          // sonst einen Augenblick lang am Moment vorbei.
          const next = await dayMoment(useSettings.getState().dailyGoal);
          setFinal((f) => (f ? { ...f, clean: timedCleanKeys(saved.chordsTimedBest) } : f));
          setMoment(next);
        })
        .catch(() => undefined);
      sessionDone();
      playCue('cueDone');
      haptic('done');
    },
    [silenceChord, slots, song.bar, slower, setPhase, def.id, slug, sessionDone],
  );

  const start = useCallback(() => {
    if (phaseRef.current !== 'ready') return;
    silenceChord();
    setSounding(null);
    const handle = player.play(timedBacking(sk, { click }), { tempo, voice });
    const engine = getEngine();
    if (!handle || !engine) return;
    const current: Run = {
      start: handle.startTime,
      sec: 60 / tempo,
      lead: countInBeats(song),
      tempo,
      inputs: [],
      kinds: [],
      handle,
      frame: 0,
    };
    run.current = current;
    // Testmodus: Browser-Tests fragen, wann ein Anschlag kommen muss, um auf Schlag x zu liegen.
    if (isDebug()) {
      window.__ohrwerkChordAt = (beat: number) =>
        engine.eventMsFor(current.start + (beat + current.lead) * current.sec);
    }
    const empty = evaluateTimed(slots, [], tempo, song.bar);
    resultRef.current = empty;
    setResult(empty);
    lineRef.current = 0;
    setClock(IDLE_CLOCK);
    setPhase('running');

    const pulse = pulseBeats(song);
    const firstNote = song.notes[0]?.beat ?? 0;
    const still = reducedMotion();
    let shown = Number.NEGATIVE_INFINITY;
    const tick = () => {
      if (run.current !== current) return;
      const beat =
        (engine.heardTime(performance.now()) - current.start) / current.sec - current.lead;
      const index = Math.floor((beat + current.lead) / pulse + EPS);
      const at = index * pulse - current.lead;
      if (index !== shown && index >= 0) {
        shown = index;
        const line = rowAt(lines, at);
        lineRef.current = line;
        setClock({
          beat: at,
          line,
          slot: slotAt(slots, at),
          pulse: pulseNumber(song, at),
          count: at < firstNote - EPS ? pulseNumber(song, at) : null,
          bar: at < 0 ? 0 : Math.floor(at / song.bar + EPS) + 1,
        });
      }
      // Die Leiste läuft mit der Musik, bei reduzierter Bewegung schlagweise.
      const line = lines[lineRef.current];
      if (line && playhead.current) {
        const position = still ? at : beat;
        const fraction = Math.min(1, Math.max(0, (position - line.from) / (line.to - line.from)));
        playhead.current.style.setProperty('--p', fraction.toFixed(4));
      }
      current.frame = requestAnimationFrame(tick);
    };
    current.frame = requestAnimationFrame(tick);

    void handle.finished.then((reason) => {
      if (run.current !== current) return;
      if (reason === 'cancelled') {
        cancelAnimationFrame(current.frame);
        run.current = null;
        silenceChord();
        setSounding(null);
        setClock(IDLE_CLOCK);
        setResult(evaluateTimed(slots, [], tempo, song.bar));
        setPhase('ready');
        return;
      }
      window.setTimeout(() => {
        if (run.current !== current) return;
        cancelAnimationFrame(current.frame);
        run.current = null;
        finish(current);
      }, GRACE_MS);
    });
  }, [silenceChord, player, sk, click, tempo, voice, song, slots, lines, setPhase, finish]);

  const cancel = useCallback(() => {
    run.current?.handle.cancel();
  }, []);

  // Beim Verlassen: Musik und eigener Akkord aus.
  useEffect(
    () => () => {
      const current = run.current;
      if (current) {
        cancelAnimationFrame(current.frame);
        current.handle.cancel();
      }
      run.current = null;
      silenceChord();
      delete window.__ohrwerkChordAt;
    },
    [silenceChord],
  );

  // Wechselt das Handy in eine andere App, hält Ohrwerk an: Die Zeiten stimmten sonst nicht mehr.
  useEffect(() => {
    if (phase !== 'running') return;
    const onHide = () => {
      if (document.visibilityState === 'hidden') run.current?.handle.cancel();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [phase]);

  // Tasten 1–6 wie die Antworten in den Lektionen, mit der Zeit des Tastendrucks.
  useEffect(() => {
    if (phase === 'done') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat && answerIndexForCode(event.code) >= 0) {
        event.preventDefault();
        return;
      }
      if (!isShortcutEvent(event)) return;
      const entry = palette[answerIndexForCode(event.code)];
      if (!entry) return;
      event.preventDefault();
      input(entry.token, event.timeStamp, 'keyboard');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, palette, input]);

  // MIDI-Keyboard: Töne klingen, gegriffene Akkorde zählen mit der Zeit des Anschlags.
  const grabber = useMemo(
    () =>
      createChordGrabber(
        (notes) =>
          chordFromNotes(tonality, palette, notes) ?? (soundsLikeChord(notes) ? OTHER_CHORD : null),
      ),
    [tonality, palette],
  );
  useEffect(() => {
    if (phase === 'done') return;
    const sounding = new Map<number, HeldNote>();
    const off = onMidiNote((event) => {
      if (event.type === 'on') {
        sounding.get(event.note)?.release();
        sounding.delete(event.note);
        const engine = useSettings.getState().midiSound ? ensureEngine() : null;
        if (engine) {
          sounding.set(event.note, engine.noteOn(event.note, voice, velocityGain(event.velocity)));
        }
        const grab = grabber.press(event.note, event.time);
        if (grab) input(grab.token, grab.ms, 'midi', true);
      } else {
        sounding.get(event.note)?.release();
        sounding.delete(event.note);
        const grab = grabber.release(event.note);
        if (grab) input(grab.token, grab.ms, 'midi', true);
      }
    });
    return () => {
      off();
      for (const note of sounding.values()) note.release();
    };
  }, [phase, grabber, voice, input]);

  // Enter oder Leertaste startet, Escape bricht ab.
  const startKey = (event: KeyboardEvent) => {
    if (!isShortcutEvent(event) || targetHandlesActivation(event.target)) return;
    event.preventDefault();
    start();
  };
  useHotkey('Enter', startKey, { enabled: phase === 'ready' });
  useHotkey(' ', startKey, { enabled: phase === 'ready' });
  useHotkey(
    'Escape',
    (event) => {
      if (!isShortcutEvent(event)) return;
      event.preventDefault();
      cancel();
    },
    { enabled: phase === 'running' },
  );

  // Nach dem Abbrechen: Fokus zurück auf „Los geht’s“.
  const wasRunning = useRef(false);
  useEffect(() => {
    if (phase === 'ready' && wasRunning.current) startRef.current?.focus({ preventScroll: true });
    wasRunning.current = phase === 'running';
  }, [phase]);

  const bpm = Math.round(tempo / pulseBeats(song));
  const best = record?.chordsTimedBest?.[slug];
  const measured = Object.keys(latencies).length > 0;

  return (
    <div
      className={cx(
        'flex flex-col gap-5 short:gap-3',
        // Am Handy füllt die Übung den Bildschirm: Die Akkorde liegen unten im Daumenbereich.
        phase !== 'done' && 'max-sm:focus-fill',
      )}
      data-timed-trainer={phase}
    >
      <TrainerHeader
        title={t('songbook.timed.title')}
        subtitle={`${def.title}${SEP}${names.key(tonality)}`}
        back={back}
      >
        <span className="text-sm text-muted tabular-nums">
          <span aria-hidden="true" data-timed-tempo="">
            {t('songbook.timed.tempo', { bpm })}
          </span>
          <span className="sr-only">{t('songbook.timed.tempoLabel', { bpm })}</span>
        </span>
      </TrainerHeader>

      {phase === 'done' && final ? (
        <DayMomentGate moment={moment}>
          <DoneView
            def={def}
            tonality={tonality}
            song={song}
            slots={slots}
            lines={lines}
            labels={labels}
            final={final}
            measured={final.input === null || latencies[final.input] !== undefined}
            click={click}
            back={back}
          />
        </DayMomentGate>
      ) : (
        <>
          {/* Beim Spielen am Handy etwa auf Augenhöhe zwischen Kopf und Akkorden. */}
          <div
            className={cx(
              'flex flex-col gap-5 short:gap-3',
              phase === 'running' && 'max-sm:my-auto',
            )}
          >
            {phase === 'running' ? (
              <RunningHead song={song} clock={clock} />
            ) : (
              <div className="flex flex-col gap-2 text-center">
                <p className="mx-auto max-w-[52ch] text-pretty">{t('songbook.timed.intro')}</p>
                <p className="mx-auto max-w-[52ch] text-sm text-pretty text-muted">
                  {t('songbook.timed.inputs', { count: palette.length })}
                </p>
              </div>
            )}

            <Timeline
              song={song}
              slots={slots}
              lines={lines}
              labels={labels}
              live={phase === 'running' ? clock : null}
              marks={(i) =>
                phase === 'running'
                  ? {
                      status: settledStatus(result, spans, i, clock.beat),
                      wrong: result.changes[i]?.wrong ?? 0,
                      ms: null,
                    }
                  : null
              }
              playhead={playhead}
            />
          </div>

          {phase === 'ready' ? (
            <div className="flex flex-col gap-5">
              <div className="mx-auto flex w-full max-w-md flex-col gap-4">
                <Switch
                  label={t('songbook.timed.slower')}
                  description={t('songbook.timed.slowerHint')}
                  checked={slower}
                  onChange={setSlower}
                />
                <Switch
                  label={t('songbook.timed.click')}
                  description={t('songbook.timed.clickHint')}
                  checked={click}
                  onChange={setClick}
                />
              </div>
              <div className="flex flex-col items-center gap-2 text-center">
                <Button
                  ref={startRef}
                  variant="primary"
                  size="lg"
                  onClick={start}
                  aria-keyshortcuts="Enter Space"
                  data-timed-start=""
                >
                  {t('songbook.timed.start')}
                </Button>
                {best !== undefined ? (
                  <p className="text-sm text-muted" data-timed-best="">
                    {timedClean(best)
                      ? t('songbook.timed.bestClean', { key: names.key(tonality) })
                      : t('songbook.timed.best', {
                          key: names.key(tonality),
                          result: slipsText(best),
                        })}
                  </p>
                ) : null}
                {measured ? null : (
                  <p className="max-w-[52ch] text-sm text-pretty text-muted">
                    {t('songbook.timed.latency')}{' '}
                    <Link
                      to={settingsSectionPath('rhythmus')}
                      className="font-medium text-accent underline-offset-4 hover:underline"
                    >
                      {t('settings.latency.start')}
                    </Link>
                  </p>
                )}
              </div>
            </div>
          ) : null}

          <div className="mt-auto flex flex-col gap-3">
            {phase === 'ready' ? (
              <p className="text-center text-sm text-muted">{t('songbook.timed.warmUp')}</p>
            ) : null}
            <TimedPalette
              palette={palette}
              labels={labels}
              sounding={sounding}
              flash={flash?.token ?? null}
              onInput={input}
            />
            {phase === 'running' ? (
              <div className="flex justify-center">
                <Button
                  variant="ghost"
                  onClick={cancel}
                  aria-keyshortcuts="Escape"
                  data-timed-stop=""
                >
                  {t('songbook.timed.stop')}
                </Button>
              </div>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

/** Über der Zeitleiste: Einzähler groß, danach Takt und Zählzeiten. */
function RunningHead({ song, clock }: { song: ParsedSong; clock: Clock }) {
  const pulses = pulsesPerBar(song);
  const bars = Math.ceil(song.length / song.bar - EPS);
  return (
    <div className="flex flex-col items-center gap-2" data-timed-head="">
      <p className="min-h-6 text-sm font-medium text-muted">
        {clock.count !== null || clock.pulse === 0
          ? clock.pulse === 0
            ? t('songbook.timed.getReady')
            : t('songbook.timed.countIn')
          : t('songbook.timed.bar', { number: clock.bar, total: bars })}
      </p>
      {/* Angesagt wird nur der Abschnitt, nicht jeder Takt: Das spräche sonst über die Musik. */}
      <p className="sr-only" aria-live="polite">
        {clock.pulse === 0
          ? t('songbook.timed.getReady')
          : clock.count !== null
            ? t('songbook.timed.countIn')
            : t('songbook.timed.running')}
      </p>
      <div className="flex h-12 items-center justify-center" aria-hidden="true">
        {clock.count !== null ? (
          <span className="text-5xl font-semibold tracking-tight tabular-nums" data-timed-count="">
            {clock.count}
          </span>
        ) : (
          <span className="flex items-center gap-3">
            {Array.from({ length: pulses }, (_, i) => (
              <span
                key={i}
                className={cx(
                  'rounded-full',
                  i === 0 ? 'size-3.5' : 'size-2.5',
                  clock.pulse === i + 1
                    ? 'bg-accent'
                    : 'shadow-[inset_0_0_0_1.5px_var(--color-border-strong)]',
                )}
              />
            ))}
          </span>
        )}
      </div>
    </div>
  );
}

interface CellMark {
  status: ChangeStatus | null;
  wrong: number;
  /** Abweichung in ms (nur in der Auswertung). */
  ms: number | null;
}

/**
 * Die Akkorde als Zeitleiste wie ein Leadsheet: je Zeile gleich viele Takte, jedes Feld so breit,
 * wie der Akkord klingt. Beim Spielen nur die aktuelle und die nächste Zeile, mit Laufleiste.
 */
function Timeline({
  song,
  slots,
  lines,
  labels,
  live,
  marks,
  playhead,
}: {
  song: ParsedSong;
  slots: readonly ChordSlot[];
  lines: readonly ChordRow[];
  labels: ChordLabels;
  /** Beim Spielen der aktuelle Stand, sonst null (ganzes Blatt). */
  live: Clock | null;
  marks: (index: number) => CellMark | null;
  playhead?: RefObject<HTMLSpanElement | null>;
}) {
  const shown = live
    ? lines.slice(live.line, live.line + 2).map((line, i) => ({ line, index: live.line + i }))
    : lines.map((line, index) => ({ line, index }));
  return (
    <section
      aria-label={live ? t('songbook.timed.sheetNow') : t('songbook.timed.sheet')}
      className="mx-auto flex w-full max-w-2xl flex-col gap-3"
      data-timed-sheet={live ? 'live' : 'full'}
    >
      {shown.map(({ line, index }) => (
        <TimelineLine
          key={index}
          song={song}
          slots={slots}
          line={line}
          labels={labels}
          current={live !== null && index === live.line}
          upcoming={live !== null && index !== live.line}
          nowSlot={live?.slot ?? -1}
          marks={marks}
          playhead={live !== null && index === live.line ? playhead : undefined}
        />
      ))}
    </section>
  );
}

function TimelineLine({
  song,
  slots,
  line,
  labels,
  current,
  upcoming,
  nowSlot,
  marks,
  playhead,
}: {
  song: ParsedSong;
  slots: readonly ChordSlot[];
  line: ChordRow;
  labels: ChordLabels;
  current: boolean;
  upcoming: boolean;
  nowSlot: number;
  marks: (index: number) => CellMark | null;
  playhead?: RefObject<HTMLSpanElement | null> | undefined;
}) {
  const cells = rowCells(line, slots);
  const length = line.to - line.from;
  const pulse = pulseBeats(song);
  const ticks: { at: number; one: boolean }[] = [];
  for (let b = line.from; b < line.to - EPS; b += pulse) {
    ticks.push({ at: (b - line.from) / length, one: pulseNumber(song, b) === 1 });
  }
  return (
    <div
      className="flex flex-col gap-1.5"
      data-timed-line={upcoming ? 'next' : current ? 'now' : ''}
    >
      <ol className="relative flex gap-0.5">
        {cells.map((cell) => {
          const style: CSSProperties = { flexGrow: cell.to - cell.from, flexBasis: 0 };
          if (cell.kind !== 'slot') {
            // Klingt weiter: das Zeichen leise, damit man weiß, was gerade klingt.
            const token = cell.kind === 'hold' ? slots[cell.index]?.token : null;
            return (
              <li
                key={`${cell.kind}-${String(cell.from)}`}
                style={style}
                className={cx(
                  'flex min-w-0 items-center rounded-control px-2.5',
                  current ? 'h-16' : 'h-12',
                  cell.kind === 'hold' &&
                    // „Jetzt“ nur in der Zeile mit der Laufleiste, nicht schon in der nächsten.
                    (current && cell.index === nowSlot
                      ? 'bg-surface-2/60 shadow-[inset_0_0_0_2px_var(--accent)]'
                      : 'bg-surface-2/60 shadow-[inset_0_0_0_1px_var(--color-border)]'),
                )}
                data-cell={cell.kind}
              >
                {token ? (
                  <span
                    aria-hidden="true"
                    className="flex min-w-0 items-center gap-2 text-sm text-muted"
                  >
                    <span className="truncate">{labels.symbol(token)}</span>
                    <span className="h-px w-6 shrink-0 bg-border-strong" />
                  </span>
                ) : null}
                <span className="sr-only">
                  {token
                    ? `${labels.symbol(token)}, ${t('songbook.timed.hold')}`
                    : t('songbook.timed.rest')}
                </span>
              </li>
            );
          }
          const slot = slots[cell.index];
          if (!slot) return null;
          return (
            <ChordCell
              key={`slot-${String(cell.index)}`}
              style={style}
              slot={slot}
              labels={labels}
              tall={current}
              now={cell.index === nowSlot}
              mark={marks(cell.index)}
            />
          );
        })}
        {playhead ? (
          <span
            ref={playhead}
            aria-hidden="true"
            className="pointer-events-none absolute -inset-y-1 left-[calc(var(--p,0)*100%)] w-0.5 -translate-x-1/2 rounded-full bg-accent"
            data-timed-playhead=""
          />
        ) : null}
      </ol>
      <span aria-hidden="true" className="relative h-1.5">
        {ticks.map((tick) => (
          <span
            key={tick.at}
            className={cx(
              'absolute top-0 -translate-x-1/2 rounded-full bg-border-strong',
              tick.one ? 'h-1.5 w-0.5' : 'size-1 opacity-70',
            )}
            style={{ left: `${(tick.at * 100).toFixed(3)}%` }}
          />
        ))}
      </span>
    </div>
  );
}

const STATUS_ICON: Record<ChangeStatus, typeof Check> = {
  good: Check,
  early: ArrowLeft,
  late: ArrowRight,
  missed: Minus,
};

function ChordCell({
  slot,
  labels,
  tall,
  now,
  mark,
  style,
}: {
  slot: ChordSlot;
  labels: ChordLabels;
  tall: boolean;
  now: boolean;
  mark: CellMark | null;
  style: CSSProperties;
}) {
  const status = mark?.status ?? null;
  const wrong = mark?.wrong ?? 0;
  const Icon = status ? STATUS_ICON[status] : null;
  const symbol = labels.symbol(slot.token);
  const degree = labels.degree(slot.token);
  const detail = [
    status ? t(`songbook.timed.cell.${status}`) : null,
    mark?.ms != null && status !== 'good'
      ? t('songbook.timed.ms', { ms: signedMs(mark.ms) })
      : null,
    wrong > 0 ? t('songbook.timed.cellWrong', { count: wrong }) : null,
    now ? t('songbook.timed.cellNow') : null,
  ].filter((p) => p !== null);
  return (
    <li
      style={style}
      className={cx(
        '@container relative flex min-w-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-control px-1 text-center',
        tall ? 'h-16' : 'h-12',
        status === 'good' &&
          'bg-success-soft text-success shadow-[inset_0_0_0_1.5px_var(--success)]',
        (status === 'early' || status === 'late') &&
          'bg-warning-soft shadow-[inset_0_0_0_1.5px_var(--warning)]',
        status === 'missed' &&
          'text-danger shadow-[inset_0_0_0_1.5px_var(--danger)] [background:repeating-linear-gradient(135deg,transparent_0_6px,var(--danger-soft)_6px_9px)]',
        status === null &&
          (now
            ? 'bg-surface shadow-[inset_0_0_0_2px_var(--accent)]'
            : 'bg-surface shadow-[inset_0_0_0_1px_var(--color-border)]'),
      )}
      data-cell={status ?? (now ? 'now' : 'open')}
      data-wrong={wrong > 0 ? String(wrong) : undefined}
    >
      <span
        aria-hidden="true"
        className="max-w-full truncate text-base leading-tight font-semibold"
      >
        {symbol}
      </span>
      <span
        aria-hidden="true"
        className={cx(
          'flex max-w-full items-center gap-1 truncate text-xs leading-tight',
          status === null && 'text-muted',
          (status === 'early' || status === 'late') && 'text-warning',
        )}
      >
        {Icon ? <Icon className="size-3.5 shrink-0" strokeWidth={2.5} /> : degree}
        {mark?.ms != null && status !== 'good' && status !== null ? (
          <span className="hidden tabular-nums @[4.5rem]:inline">{signedMs(mark.ms)}</span>
        ) : null}
      </span>
      {wrong > 0 ? (
        <span
          aria-hidden="true"
          className="absolute top-0.5 right-0.5 flex items-center rounded-full bg-danger-soft px-1 text-[0.625rem] leading-4 font-semibold text-danger tabular-nums"
        >
          <X className="size-2.5" strokeWidth={3} />
          {wrong > 1 ? wrong : null}
        </span>
      ) : null}
      <span className="sr-only">
        {`${symbol} (${degree})`}
        {detail.length > 0 ? `, ${detail.join(', ')}` : ''}
      </span>
    </li>
  );
}

/** „−80 ms“ mit echtem Minus, „+120 ms“. */
function signedMs(ms: number): string {
  if (ms === 0) return '0';
  return ms < 0 ? `−${String(Math.abs(ms))}` : `+${String(ms)}`;
}

/**
 * Die Akkorde zum Anschlagen. Gezählt wird beim Herunterdrücken (nicht erst beim Loslassen),
 * mit der Zeit des Ereignisses; per Tastatur fokussiert lösen Enter und Leertaste aus.
 */
function TimedPalette({
  palette,
  labels,
  sounding,
  flash,
  onInput,
}: {
  palette: readonly PaletteChord[];
  labels: ChordLabels;
  sounding: string | null;
  flash: string | null;
  onInput: (token: string, eventMs: number, kind: TapInput) => void;
}) {
  return (
    <div
      role="group"
      aria-label={t('songbook.timed.palette')}
      className="answer-grid mx-auto w-full max-w-xl"
      style={answerGridStyle(palette.length, [3, 4, 6, 6])}
      data-timed-palette=""
    >
      {palette.map((entry, index) => {
        const key = answerKeyLabel(index);
        const on = sounding !== null && sameChord(sounding, entry.token);
        const wrong = flash !== null && flash === entry.token;
        return (
          <button
            key={entry.token}
            type="button"
            aria-keyshortcuts={key ?? undefined}
            aria-pressed={on}
            data-chord-value={entry.token}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              // Maus: Fokus bleibt, wo er war (sonst startete Enter danach diesen Akkord).
              if (event.pointerType === 'mouse') event.preventDefault();
              onInput(
                entry.token,
                event.timeStamp,
                event.pointerType === 'mouse' ? 'mouse' : 'touch',
              );
            }}
            onClick={(event) => {
              // Nur per Tastatur ausgelöst (Enter, Leertaste); Zeiger zählen schon beim Drücken.
              if (event.detail === 0) onInput(entry.token, event.timeStamp, 'keyboard');
            }}
            className={cx(
              'relative flex min-h-16 key-travel touch-manipulation flex-col items-center justify-center gap-0.5 rounded-control px-2 text-center select-none',
              wrong
                ? 'answer-shake bg-danger-soft text-danger shadow-[inset_0_0_0_1.5px_var(--danger)]'
                : on
                  ? 'bg-surface-3 text-fg shadow-[inset_0_0_0_2px_var(--color-border-strong),var(--key-press)]'
                  : 'bg-surface text-fg shadow-[inset_0_0_0_1px_var(--border),var(--key-lift)] hover:bg-surface-2 active:bg-surface-3 active:shadow-[inset_0_0_0_1px_var(--border-strong),var(--key-press)]',
            )}
          >
            <span className="flex items-center gap-1.5 text-lg font-semibold">
              {wrong ? <X aria-hidden="true" className="size-4 shrink-0" /> : null}
              {labels.symbol(entry.display)}
            </span>
            <span className="sr-only">, </span>
            <span className={cx('text-xs', wrong ? '' : 'text-muted')}>
              {labels.degree(entry.display)}
            </span>
            {wrong ? <span className="sr-only">, {t('songbook.timed.wrongMark')}</span> : null}
            {key ? (
              <span
                aria-hidden="true"
                className="absolute top-1 right-1.5 hidden font-mono text-[0.625rem] text-muted [@media(pointer:fine)]:block"
              >
                {key}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function DoneView({
  def,
  tonality,
  song,
  slots,
  lines,
  labels,
  final,
  measured,
  click,
  back,
}: {
  def: SongDef;
  tonality: KeyRef;
  song: ParsedSong;
  slots: readonly ChordSlot[];
  lines: readonly ChordRow[];
  labels: ChordLabels;
  final: Final;
  measured: boolean;
  click: boolean;
  back: string;
}) {
  const names = useNoteNames();
  const navigate = useNavigate();
  const { result } = final;
  const total = slots.length;
  const clean = final.counts && timedClean(result.slips);
  // Knapp daneben: wenige Wackler (höchstens zwei oder ein Viertel der Wechsel).
  const almost = !clean && result.slips <= Math.max(2, Math.ceil(total / 4));
  const verdict = !final.counts ? 'few' : clean ? 'clean' : almost ? 'almost' : 'keepGoing';
  const slug = keySlug(tonality);
  const next =
    clean && !final.slower && final.clean !== null
      ? suggestedTimedKey(def.mode, Object.fromEntries(final.clean.map((k) => [k, 0])))
      : null;
  const offerKey = next !== null && keySlug(next) !== slug;
  // Der nächste Schritt bekommt den Fokus, auch wenn er nach dem Speichern wechselt.
  const focusPrimary = useCallback((el: HTMLElement | null) => {
    el?.focus({ preventScroll: true });
  }, []);
  const again = (slower: boolean) =>
    void navigate(timedPath(def.id, tonality, { slower, click }), { replace: true });

  const details = [
    result.early > 0 ? t('songbook.timed.early', { count: result.early }) : null,
    result.late > 0 ? t('songbook.timed.late', { count: result.late }) : null,
    result.missed > 0 ? t('songbook.timed.missed', { count: result.missed }) : null,
    result.wrong === 1
      ? t('songbook.timed.wrongOne')
      : result.wrong > 1
        ? t('songbook.timed.wrong', { count: result.wrong })
        : null,
  ].filter((p) => p !== null);
  const mean = result.meanMs === null ? null : Math.round(Math.abs(result.meanMs));

  return (
    <div className="flex flex-col items-center gap-5 text-center" role="status" data-timed-done="">
      <div className="flex flex-col items-center gap-2">
        <p className="text-2xl font-semibold tracking-tight text-balance">
          {t('songbook.timed.done', { title: def.title })}
        </p>
        <p className="text-lg font-medium tabular-nums" data-timed-score="">
          {result.good === total
            ? t('songbook.timed.scoreAll', { total })
            : t('songbook.timed.score', { good: result.good, total })}
        </p>
        {details.length > 0 ? (
          <p className="text-muted" data-timed-details="">
            {details.join(SEP)}
          </p>
        ) : null}
        {result.tendency !== null && mean !== null ? (
          <p className="max-w-[52ch] text-pretty text-muted" data-timed-tendency={result.tendency}>
            {t(`songbook.timed.tendency.${result.tendency}`, { ms: mean })}
          </p>
        ) : null}
        <p
          className={cx('max-w-[52ch] font-medium text-pretty', clean ? 'text-success' : 'text-fg')}
          data-timed-verdict={verdict}
        >
          {t(`songbook.timed.verdict.${verdict}`)}
        </p>
        {final.slower && final.counts ? (
          <p className="max-w-[52ch] text-sm text-pretty text-muted">
            {t('songbook.timed.slowerDone')}
          </p>
        ) : null}
      </div>

      {/* Jeder nächste Schritt geht über den Lerntag-Moment (D-134). */}
      <div className="flex flex-wrap justify-center gap-3" data-summary-actions="">
        {offerKey ? (
          <Link
            ref={focusPrimary}
            to={timedPath(def.id, next, { click })}
            className={buttonClasses('primary', 'lg')}
          >
            {t('songbook.timed.inKey', { key: names.key(next) })}
          </Link>
        ) : clean && final.slower ? (
          <Button ref={focusPrimary} variant="primary" size="lg" onClick={() => again(false)}>
            {t('songbook.timed.fullTempo')}
          </Button>
        ) : (
          <Button
            ref={focusPrimary}
            variant="primary"
            size="lg"
            onClick={() => again(final.slower)}
          >
            {t('songbook.timed.again')}
          </Button>
        )}
        {offerKey || (clean && final.slower) ? (
          <Button onClick={() => again(final.slower)}>{t('songbook.timed.again')}</Button>
        ) : !clean && !final.slower ? (
          <Button onClick={() => again(true)}>{t('songbook.timed.slower')}</Button>
        ) : null}
      </div>

      <div className="flex w-full flex-col gap-3">
        <h2 className="text-sm font-medium text-muted">{t('songbook.timed.review')}</h2>
        <Timeline
          song={song}
          slots={slots}
          lines={lines}
          labels={labels}
          live={null}
          marks={(i) => {
            const change = result.changes[i];
            return change
              ? { status: change.status, wrong: change.wrong, ms: offsetMs(change, final.tempo) }
              : null;
          }}
        />
        <Legend />
      </div>

      {measured ? null : (
        <p className="max-w-[52ch] text-sm text-pretty text-muted">
          {t('session.tap.latencyMissing', {
            input: t(`session.tap.inputs.${final.input ?? 'touch'}`),
          })}
        </p>
      )}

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

/** Was die Zeichen in der Auswertung bedeuten (Form und Wort, nicht nur Farbe). */
function Legend() {
  const items: { status: ChangeStatus; className: string }[] = [
    { status: 'good', className: 'text-success' },
    { status: 'early', className: 'text-warning' },
    { status: 'late', className: 'text-warning' },
    { status: 'missed', className: 'text-danger' },
  ];
  return (
    <ul
      className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted"
      aria-hidden="true"
    >
      {items.map(({ status, className }) => {
        const Icon = STATUS_ICON[status];
        return (
          <li key={status} className="flex items-center gap-1">
            <Icon className={cx('size-3.5', className)} strokeWidth={2.5} />
            {t(`songbook.timed.cell.${status}`)}
          </li>
        );
      })}
      <li className="flex items-center gap-1">
        <X className="size-3.5 text-danger" strokeWidth={2.5} />
        {t('songbook.timed.wrongMark')}
      </li>
    </ul>
  );
}
