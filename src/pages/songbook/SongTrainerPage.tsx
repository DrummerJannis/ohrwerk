import { ArrowDown, ArrowUp, Lightbulb, Play, Snail, Square, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import type { HeldNote } from '@/audio/engine';
import { velocityGain, type MidiNoteEvent } from '@/audio/midi/messages';
import { SEP, t } from '@/content/i18n';
import { finishSession, recordSongRun, saveSongResume, startSession } from '@/data/repos';
import { tonicChord } from '@/exercises/by-ear/melody';
import { SONGS, type SongDef } from '@/exercises/by-ear/songs';
import { appendMusical } from '@/audio/plan';
import {
  CLEAN_MAX,
  cleanKeys,
  hasAccompaniment,
  keyFromSlug,
  keySlug,
  listenRange,
  nextSection,
  originalKey,
  pressKey,
  revealNext,
  songInKey,
  songKeyboardRange,
  songMusical,
  songSections,
  startTrainer,
  suggestedKey,
  trainerProgress,
  wholeSong,
  type PressOutcome,
  type SongbookMode,
  type TrainerState,
} from '@/exercises/by-ear/songbook';
import { useSettings } from '@/state/settings-store';
import type { KeyRef } from '@/theory/keys';
import { AudioGate } from '@/ui/audio/AudioGate';
import { playCue } from '@/ui/audio/cues';
import { ensureEngine } from '@/ui/audio/use-audio';
import { Button, buttonClasses, IconButton, ProgressBar } from '@/ui/components';
import { PianoKeyboard, type KeyMark } from '@/ui/components/PianoKeyboard';
import { cx } from '@/ui/cx';
import { haptic } from '@/ui/feedback/haptics';
import { DayMomentGate } from '@/ui/learn/DayMoment';
import { dayMoment, type DayMoment } from '@/ui/learn/record';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { PAGE_TITLE_ID } from '@/ui/layout/PageHeader';
import { windowTitle } from '@/ui/layout/window-title';
import { answerGridStyle } from '@/ui/session/answer-grid';
import { isDebug, isShortcutEvent, targetHandlesActivation } from '@/ui/session/keys';
import { useHotkey } from '@/ui/hooks/useHotkey';
import { usePlayer } from '@/ui/session/use-player';
import { modeFromSlug, sectionFromParam, SONGBOOK_PATH, songPath, trainerPath } from './paths';
import { resultText } from './stage';

/** So lange bleibt eine falsche Taste markiert. */
const WRONG_MS = 900;

/** Was unter dem Lied steht: Start, Fehlversuch mit Richtung, gezeigte Taste. */
type Message =
  | { kind: 'start' }
  | { kind: 'anchor'; note: string }
  | { kind: 'wrong'; direction: 'up' | 'down' | null }
  | { kind: 'revealed' }
  | { kind: 'hint' }
  | { kind: 'right'; note: string };

const NO_OUTCOME = { questions: 0, correct: 0, accuracy: null, passed: null };

/**
 * Liederbuch-Trainer (D-139) als Fokus-Seite: Heraushören (Abschnitt für Abschnitt, mit
 * Richtung und Hilfen) oder am Stück (aus dem Gedächtnis bis zum Ende). Exakte Tonhöhe zählt,
 * der erste Ton ist vorgegeben.
 */
export function SongTrainerPage() {
  const { id, mode: modeSlug } = useParams();
  const [params] = useSearchParams();
  // Jeder Aufruf ist ein neuer Durchgang, auch „Noch einmal“ zur selben Adresse.
  const { key: visit } = useLocation();
  const def = SONGS.find((s) => s.id === id);
  const mode = modeFromSlug(modeSlug);
  if (!def) return <Navigate to={SONGBOOK_PATH} replace />;
  if (!mode) return <Navigate to={songPath(def.id)} replace />;
  const tonality = keyFromSlug(params.get('tonart'), def.mode);
  const fromSection = mode === 'find' ? sectionFromParam(params.get('abschnitt')) : 0;
  return (
    <AudioGate>
      <Trainer
        key={`${def.id}|${mode}|${keySlug(tonality)}|${String(fromSection)}|${visit}`}
        def={def}
        mode={mode}
        tonality={tonality}
        fromSection={fromSection}
      />
    </AudioGate>
  );
}

function backPath(def: SongDef, tonality: KeyRef): string {
  const original = originalKey(def.mode);
  return songPath(def.id, keySlug(tonality) === keySlug(original) ? null : tonality);
}

function Trainer({
  def,
  mode,
  tonality,
  fromSection,
}: {
  def: SongDef;
  mode: SongbookMode;
  tonality: KeyRef;
  fromSection: number;
}) {
  const names = useNoteNames();
  const voice = useSettings((s) => s.defaultVoice);
  const midiSound = useSettings((s) => s.midiSound);
  const player = usePlayer();
  const slug = keySlug(tonality);
  const sk = useMemo(() => songInKey(def.id, tonality), [def.id, tonality]);
  const sections = useMemo(() => songSections(def), [def]);
  const range = useMemo(() => songKeyboardRange(sk), [sk]);
  const accompanied = hasAccompaniment(sk);
  const back = backPath(def, tonality);

  const [state, setState] = useState<TrainerState>(() =>
    startTrainer(mode, sk.notes, sections, fromSection),
  );
  const stateRef = useRef(state);
  const [message, setMessage] = useState<Message>({ kind: 'start' });
  const [wrongKey, setWrongKey] = useState<number | null>(null);
  const [result, setResult] = useState<{ mistakes: number; hints: number; clean: string[] } | null>(
    null,
  );
  /** Lerntag-Moment (D-134): Ein ganzes Lied zählt wie eine Lektion. */
  const [moment, setMoment] = useState<DayMoment | null>(null);
  /** Abschnitte, in denen „Anhören“ am Stück schon als Hilfe zählte. */
  const listenedIn = useRef(new Set<number>());
  /** Der Grundakkord kommt nur vor dem ersten Anhören. */
  const heard = useRef(false);
  const nextRef = useRef<HTMLButtonElement>(null);

  const commit = useCallback((next: TrainerState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  // Übungszeit: eine Sitzung ohne Fragen, beendet beim Schließen oder am Ende des Liedes.
  const session = useRef<{ id: number | null; done: boolean }>({ id: null, done: false });
  useEffect(() => {
    const current = { id: null as number | null, done: false, closed: false };
    session.current = current;
    void startSession({ type: 'songbook' }).then((id) => {
      current.id = id;
      // Schon fertig oder geschlossen, bevor die Sitzung stand: gleich abschließen.
      if (current.done) void finishSession(id, { ...NO_OUTCOME, passed: true });
      else if (current.closed) void finishSession(id, NO_OUTCOME);
    });
    return () => {
      current.closed = true;
      if (current.id !== null && !current.done) void finishSession(current.id, NO_OUTCOME);
    };
  }, []);

  useEffect(() => {
    document.title = windowTitle(`${def.title}${SEP}${t(`songbook.trainer.${mode}`)}`);
  }, [def.title, mode]);

  // Eine falsche Taste nur kurz markieren.
  useEffect(() => {
    if (wrongKey === null) return;
    const id = window.setTimeout(() => setWrongKey(null), WRONG_MS);
    return () => window.clearTimeout(id);
  }, [wrongKey]);

  const listen = useCallback(
    (
      range: { start: number; end: number },
      opts: { chords: boolean; slower?: boolean; restart?: boolean },
    ) => {
      // Der Hauptknopf schaltet um (Anhören/Anhalten), „Langsamer“ beginnt immer neu.
      if (player.playing && !opts.restart) {
        player.stop();
        return;
      }
      let musical = songMusical(sk, range, opts.chords && accompanied);
      if (!heard.current && mode === 'find')
        musical = appendMusical(tonicChord(sk.tonic, def.mode), musical);
      heard.current = true;
      player.play(musical, { tempo: def.tempo, voice, slower: opts.slower ?? false });
    },
    [player, sk, accompanied, mode, def.mode, def.tempo, voice],
  );

  const finish = useCallback(
    (final: TrainerState) => {
      const score = mode === 'play' ? final.mistakes + final.hints : final.mistakes;
      void recordSongRun({ songId: def.id, mode, key: slug, mistakes: score })
        .then(async (record) => {
          setResult({ mistakes: final.mistakes, hints: final.hints, clean: cleanKeys(record) });
          setMoment(await dayMoment(useSettings.getState().dailyGoal));
        })
        .catch(() => undefined);
      const s = session.current;
      s.done = true;
      if (s.id !== null) void finishSession(s.id, { ...NO_OUTCOME, passed: true });
      playCue('cueDone');
      haptic('done');
    },
    [def.id, mode, slug],
  );

  const onOutcome = useCallback(
    (next: TrainerState, outcome: PressOutcome, midi: number) => {
      if (outcome.kind === 'right') {
        setMessage({ kind: 'right', note: names.midi(midi) });
        setWrongKey(null);
        if (next.phase === 'section-done') {
          const range = sections[next.section];
          void saveSongResume(def.id, { key: slug, section: next.section + 1 });
          haptic('right');
          // Den fertigen Abschnitt im Zusammenhang hören, mit Begleitung.
          if (range) {
            player.play(songMusical(sk, range, accompanied), { tempo: def.tempo, voice });
          }
        } else if (next.phase === 'done') {
          finish(next);
        }
        return;
      }
      if (outcome.kind !== 'wrong') return;
      setWrongKey(midi);
      haptic('wrong');
      setMessage(
        outcome.revealed
          ? { kind: 'revealed' }
          : { kind: 'wrong', direction: outcome.showDirection ? outcome.direction : null },
      );
    },
    [names, sections, def.id, def.tempo, slug, player, sk, accompanied, voice, finish],
  );

  // Tasten: Ton spielen (bei MIDI nur, wenn eingestellt) und auswerten.
  const held = useRef(new Map<number, HeldNote>());
  const noteOn = useCallback(
    (midi: number, from?: MidiNoteEvent) => {
      held.current.get(midi)?.release();
      held.current.delete(midi);
      if (!from || midiSound) {
        const engine = ensureEngine();
        if (engine) {
          const vel = from ? velocityGain(from.velocity) : undefined;
          held.current.set(midi, engine.noteOn(midi, voice, vel));
        }
      }
      const { state: next, outcome } = pressKey(stateRef.current, midi);
      if (outcome.kind === 'ignored') return;
      // Der bekannte Ton davor: nur Orientierung, kein Fehler, das Anhören läuft weiter.
      if (outcome.kind === 'anchor') {
        setMessage({ kind: 'anchor', note: names.midi(midi) });
        return;
      }
      if (player.playing) player.stop();
      commit(next);
      onOutcome(next, outcome, midi);
    },
    [midiSound, voice, names, player, commit, onOutcome],
  );
  const noteOff = useCallback((midi: number) => {
    held.current.get(midi)?.release();
    held.current.delete(midi);
  }, []);
  useEffect(() => {
    const notes = held.current;
    return () => {
      for (const note of notes.values()) note.release();
      notes.clear();
    };
  }, []);

  const section = sections[state.section] ?? { start: 0, end: sk.notes.length };
  const target = sk.notes[state.pos];
  const previous = sk.notes[state.pos - 1];

  const marks = useMemo(() => {
    const map = new Map<number, KeyMark>();
    if (previous !== undefined) map.set(previous, state.pos === 1 ? 'root' : 'correct');
    if (state.shown && target !== undefined && state.phase === 'play') map.set(target, 'hint');
    if (wrongKey !== null) map.set(wrongKey, 'wrong');
    return map;
  }, [previous, target, state.pos, state.shown, state.phase, wrongKey]);

  const showHint = () => {
    const next = revealNext(stateRef.current);
    if (next === stateRef.current) return;
    commit(next);
    setMessage({ kind: 'hint' });
  };

  const listenCurrent = (slower = false) => {
    const starts = slower || !player.playing;
    // Am Stück zählt Anhören mitten im Lied einmal je Abschnitt als Hilfe.
    if (mode === 'play' && starts && state.pos > 1 && !listenedIn.current.has(state.section)) {
      listenedIn.current.add(state.section);
      commit({ ...stateRef.current, hints: stateRef.current.hints + 1 });
    }
    listen(listenRange(stateRef.current), { chords: false, slower, restart: slower });
  };

  const goOn = () => {
    commit(nextSection(stateRef.current));
    setMessage({ kind: 'start' });
    player.stop();
  };

  // Nach einem Abschnitt: Fokus auf „Weiter“ (wie in den Lektionen), sonst bliebe er auf der
  // zuletzt geklickten Taste, und Enter spielte die Taste statt weiterzugehen.
  useEffect(() => {
    if (state.phase === 'section-done') nextRef.current?.focus({ preventScroll: true });
  }, [state.phase, state.section]);

  // Enter: weiter zum nächsten Abschnitt (wie „Weiter“ in den Lektionen).
  useHotkey(
    'Enter',
    (event) => {
      if (!isShortcutEvent(event) || targetHandlesActivation(event.target)) return;
      event.preventDefault();
      goOn();
    },
    { enabled: state.phase === 'section-done' },
  );

  // Leertaste: anhören bzw. anhalten, L: langsamer, wie in den Lektionen. Auf einer Taste der
  // Klaviatur spielt die Leertaste die Taste selbst (die Klaviatur fängt sie vorher ab).
  useHotkey(
    ' ',
    (event) => {
      if (!isShortcutEvent(event) || targetHandlesActivation(event.target)) return;
      event.preventDefault();
      if (stateRef.current.phase === 'section-done') listen(section, { chords: true });
      else listenCurrent(false);
    },
    { enabled: state.phase !== 'done' },
  );
  useHotkey(
    'l',
    (event) => {
      if (!isShortcutEvent(event)) return;
      event.preventDefault();
      listenCurrent(true);
    },
    { enabled: state.phase === 'play' },
  );

  const progress = trainerProgress(state);
  const done = state.phase === 'done';
  const anchor = sk.notes[section.start - 1];
  const startText =
    mode === 'play'
      ? t('songbook.trainer.startPlay')
      : anchor === undefined
        ? t('songbook.trainer.startFind', { note: names.midi(sk.notes[0] ?? sk.tonic) })
        : t('songbook.trainer.startSection', { note: names.midi(anchor) });

  return (
    <div className="flex flex-col gap-5 short:gap-3" data-songbook-trainer={mode}>
      <TrainerHeader
        title={t(`songbook.trainer.${mode}`)}
        subtitle={`${def.title}${SEP}${names.key(tonality)}`}
        back={back}
      >
        <span className="text-sm text-muted tabular-nums" data-song-count="">
          {progress.done}/{progress.total}
        </span>
      </TrainerHeader>

      <ProgressBar
        value={progress.done}
        max={progress.total}
        label={t('songbook.trainer.progress')}
      />

      {done ? (
        <DayMomentGate moment={moment}>
          <DoneView
            def={def}
            mode={mode}
            tonality={tonality}
            result={result}
            onListen={() => listen(wholeSong(sk), { chords: true })}
            playing={player.playing}
            back={back}
          />
        </DayMomentGate>
      ) : (
        <div className="flex flex-col gap-5 short:gap-3">
          <div className="flex flex-col items-center gap-3 text-center">
            <p className="text-sm font-medium text-muted" data-song-position="">
              {mode === 'find'
                ? t('songbook.trainer.section', {
                    number: state.section + 1,
                    total: sections.length,
                  })
                : t('songbook.trainer.note', {
                    number: Math.min(state.pos + 1, sk.notes.length),
                    total: sk.notes.length,
                  })}
            </p>
            {mode === 'find' ? (
              <Slots
                notes={sk.notes}
                start={section.start}
                end={section.end}
                pos={state.pos}
                name={names.midi}
              />
            ) : null}
            <MessageLine message={message} startText={startText} />
          </div>

          {state.phase === 'section-done' ? (
            <div
              className="flex flex-col items-center gap-3 text-center"
              role="status"
              data-song-section-done=""
            >
              <p className="text-lg font-semibold">
                {t('songbook.trainer.sectionDone', { number: state.section + 1 })}
              </p>
              <p className="max-w-[48ch] text-pretty text-muted">
                {t('songbook.trainer.sectionDoneText')}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Button
                  ref={nextRef}
                  variant="primary"
                  size="lg"
                  onClick={goOn}
                  aria-keyshortcuts="Enter"
                >
                  {t('songbook.trainer.next')}
                </Button>
                <Button
                  icon={player.playing ? <Square /> : <Play />}
                  onClick={() => listen(section, { chords: true })}
                  aria-keyshortcuts="Space"
                >
                  {player.playing ? t('songbook.song.stop') : t('songbook.trainer.listenAgain')}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="flex flex-wrap justify-center gap-2">
                <Button
                  icon={player.playing ? <Square /> : <Play />}
                  onClick={() => listenCurrent(false)}
                  aria-keyshortcuts="Space"
                  data-song-listen=""
                >
                  {player.playing ? t('songbook.song.stop') : t('songbook.trainer.listenSection')}
                </Button>
                <Button
                  variant="ghost"
                  icon={<Snail />}
                  onClick={() => listenCurrent(true)}
                  aria-keyshortcuts="L"
                >
                  {t('songbook.trainer.slower')}
                </Button>
                {mode === 'find' ? (
                  <Button
                    variant="ghost"
                    icon={<Lightbulb />}
                    onClick={showHint}
                    disabled={state.shown}
                    data-song-hint=""
                  >
                    {t('songbook.trainer.hint')}
                  </Button>
                ) : null}
              </div>
              {mode === 'play' && state.pos > 1 ? (
                <p className="text-xs text-muted">{t('songbook.trainer.listenCounts')}</p>
              ) : null}
            </div>
          )}
        </div>
      )}

      {done ? null : (
        <div
          className="mt-auto"
          data-song-target={isDebug() && state.phase === 'play' ? String(target ?? '') : undefined}
        >
          <PianoKeyboard
            low={range.low}
            high={range.high}
            labelFor={names.midi}
            showLabels="c"
            marks={marks}
            onNoteOn={noteOn}
            onNoteOff={noteOff}
            label={t('songbook.trainer.keyboard')}
            centerOn={sk.notes[0] ?? sk.tonic}
          />
        </div>
      )}
    </div>
  );
}

/**
 * Felder für die Töne des Abschnitts: bekannt oder gefunden mit Namen, offen gestrichelt. Ab dem
 * zweiten Abschnitt steht vorn der letzte Ton davor, wie im ersten der vorgegebene.
 */
function Slots({
  notes,
  start,
  end,
  pos,
  name,
}: {
  notes: readonly number[];
  start: number;
  end: number;
  pos: number;
  name: (midi: number) => string;
}) {
  const first = Math.max(0, start - 1);
  const count = end - first;
  return (
    <ol
      aria-label={t('songbook.trainer.slotsLabel')}
      className="answer-grid w-full max-w-xl [--answer-gap:0.375rem]"
      style={answerGridStyle(count, [6, 8, 12, 12])}
      data-song-slots=""
    >
      {Array.from({ length: count }, (_, i) => {
        const index = first + i;
        const midi = notes[index] ?? 0;
        const found = index < pos;
        const given = index === 0 || index < start;
        const current = index === pos;
        return (
          <li
            key={index}
            className={cx(
              'flex min-h-11 items-center justify-center rounded-control border px-1 text-sm',
              given && 'border-border bg-surface font-medium',
              !given && found && 'border-success bg-success-soft font-medium text-success',
              !found && 'border-dashed text-muted',
              !found && (current ? 'border-accent' : 'border-border'),
            )}
            data-slot={given ? 'given' : found ? 'found' : 'open'}
          >
            {found ? (
              <>
                <span aria-hidden="true">{name(midi)}</span>
                <span className="sr-only">
                  {t(
                    index === 0
                      ? 'songbook.trainer.slotGiven'
                      : given
                        ? 'songbook.trainer.slotAnchor'
                        : 'songbook.trainer.slotFound',
                    { note: name(midi) },
                  )}
                </span>
              </>
            ) : (
              <span className="sr-only">{t('songbook.trainer.slotOpen')}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Rückmeldung unter dem Lied, für Screenreader angesagt. Feste Höhe, damit nichts springt. */
function MessageLine({ message, startText }: { message: Message; startText: string }) {
  let icon: ReactNode = null;
  let text: string;
  let tone = 'text-muted';
  switch (message.kind) {
    case 'start':
      text = startText;
      break;
    case 'anchor':
      text = t('songbook.trainer.anchor', { note: message.note });
      break;
    case 'wrong':
      tone = 'text-danger';
      if (message.direction === 'up') {
        icon = <ArrowUp aria-hidden="true" className="size-5 shrink-0" />;
        text = t('songbook.trainer.wrongUp');
      } else if (message.direction === 'down') {
        icon = <ArrowDown aria-hidden="true" className="size-5 shrink-0" />;
        text = t('songbook.trainer.wrongDown');
      } else {
        text = t('songbook.trainer.wrong');
      }
      break;
    case 'revealed':
      text = t('songbook.trainer.revealed');
      break;
    case 'hint':
      text = t('songbook.trainer.hintShown');
      break;
    case 'right':
      text = '';
      break;
  }
  return (
    <div className="flex min-h-12 items-center justify-center" aria-live="polite">
      {message.kind === 'right' ? (
        <span className="sr-only">
          {t('songbook.trainer.right')} {message.note}
        </span>
      ) : (
        <p
          className={cx('flex max-w-[52ch] items-center gap-2 text-pretty', tone)}
          data-song-message={message.kind}
        >
          {icon}
          <span>{text}</span>
        </p>
      )}
    </div>
  );
}

function DoneView({
  def,
  mode,
  tonality,
  result,
  onListen,
  playing,
  back,
}: {
  def: SongDef;
  mode: SongbookMode;
  tonality: KeyRef;
  result: { mistakes: number; hints: number; clean: string[] } | null;
  onListen: () => void;
  playing: boolean;
  back: string;
}) {
  const names = useNoteNames();
  const navigate = useNavigate();
  const slug = keySlug(tonality);
  // Der nächste Schritt bekommt den Fokus, auch wenn er nach dem Speichern wechselt.
  const focusPrimary = useCallback((el: HTMLElement | null) => {
    el?.focus({ preventScroll: true });
  }, []);
  const score = result ? (mode === 'play' ? result.mistakes + result.hints : result.mistakes) : 0;
  const clean = mode === 'play' && result !== null && score <= CLEAN_MAX;
  const next = result
    ? suggestedKey(def.mode, {
        foundAt: 1,
        best: Object.fromEntries(result.clean.map((k) => [k, 0])),
        resume: null,
      })
    : null;
  const offerKey = clean && next !== null && keySlug(next) !== slug;
  return (
    <div className="flex flex-col items-center gap-4 text-center" role="status" data-song-done="">
      <p className="text-2xl font-semibold tracking-tight text-balance">
        {mode === 'find'
          ? t('songbook.trainer.doneFind', { title: def.title })
          : t('songbook.trainer.donePlay', { title: def.title })}
      </p>
      {result ? (
        <p className="text-muted" data-song-result="">
          {resultText(result.mistakes, result.hints)}
        </p>
      ) : null}
      {mode === 'play' && result ? (
        <p className={cx('font-medium', clean ? 'text-success' : 'text-fg')}>
          {clean ? t('songbook.trainer.doneClean') : t('songbook.trainer.doneAlmost')}
        </p>
      ) : null}
      <div className="flex flex-wrap justify-center gap-3">
        {mode === 'find' ? (
          <Link
            ref={focusPrimary}
            to={trainerPath(def.id, 'play', tonality)}
            className={buttonClasses('primary', 'lg')}
            data-summary-actions=""
          >
            {t('songbook.trainer.toPlay')}
          </Link>
        ) : offerKey ? (
          <Link
            ref={focusPrimary}
            to={trainerPath(def.id, 'play', next)}
            className={buttonClasses('primary', 'lg')}
            data-summary-actions=""
          >
            {t('songbook.trainer.inKey', { key: names.key(next) })}
          </Link>
        ) : (
          <Button
            ref={focusPrimary}
            data-summary-actions=""
            variant="primary"
            size="lg"
            onClick={() => void navigate(trainerPath(def.id, 'play', tonality), { replace: true })}
          >
            {t('songbook.trainer.again')}
          </Button>
        )}
        <Button icon={playing ? <Square /> : <Play />} onClick={onListen}>
          {playing ? t('songbook.song.stop') : t('songbook.trainer.listenSong')}
        </Button>
      </div>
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

/** Kopf der Fokus-Seite: Schließen, Titel, Lied und Tonart, rechts der Stand. */
function TrainerHeader({
  title,
  subtitle,
  back,
  children,
}: {
  title: string;
  subtitle: string;
  back: string;
  children?: ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <header className="sticky top-[env(safe-area-inset-top)] z-20 -mx-4 -mt-4 border-b border-border bg-canvas/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-10 lg:-mt-8 lg:px-10 short:py-1.5">
      <div className="flex items-center gap-3">
        <IconButton
          label={t('songbook.trainer.close')}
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
            {title}
          </h1>
          <p className="truncate text-sm text-muted">{subtitle}</p>
        </div>
        {children}
      </div>
    </header>
  );
}
