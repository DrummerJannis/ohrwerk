import { Check, Lightbulb, Play, Square, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import type { HeldNote } from '@/audio/engine';
import { velocityGain, type MidiNoteEvent } from '@/audio/midi/messages';
import { appendMusical, type Musical } from '@/audio/plan';
import { SEP, t } from '@/content/i18n';
import { recordSongRun } from '@/data/repos';
import { tonicChord } from '@/exercises/by-ear/melody';
import {
  CLEAN_MAX,
  hasAccompaniment,
  keyFromSlug,
  keySlug,
  songInKey,
  songMusical,
  wholeSong,
  type SongbookMode,
} from '@/exercises/by-ear/songbook';
import {
  chordCleanKeys,
  chordFromNotes,
  chordGripIn,
  chordKeyboardRange,
  chordPalette,
  chordRows,
  chordSlots,
  chordTrainerProgress,
  nextChordRow,
  OTHER_CHORD,
  pickChord,
  revealChord,
  sameChord,
  soundsLikeChord,
  startChordTrainer,
  suggestedChordKey,
  windowMusical,
  type ChordRow,
  type ChordSlot,
  type ChordTrainerState,
  type PaletteChord,
} from '@/exercises/by-ear/songbook-chords';
import { requireSong, SONGS, type SongDef } from '@/exercises/by-ear/songs';
import { tokenChord, tokenLabel } from '@/generators/progression';
import { useSettings } from '@/state/settings-store';
import { chordPitchClasses } from '@/theory/chords';
import type { KeyRef } from '@/theory/keys';
import { AudioGate } from '@/ui/audio/AudioGate';
import { playCue } from '@/ui/audio/cues';
import { ensureEngine } from '@/ui/audio/use-audio';
import { Button, buttonClasses, ProgressBar } from '@/ui/components';
import { PianoKeyboard, type KeyMark } from '@/ui/components/PianoKeyboard';
import { cx } from '@/ui/cx';
import { haptic } from '@/ui/feedback/haptics';
import { useHotkey } from '@/ui/hooks/useHotkey';
import { useMediaQuery } from '@/ui/hooks/useMediaQuery';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { DayMomentGate } from '@/ui/learn/DayMoment';
import { dayMoment, type DayMoment } from '@/ui/learn/record';
import { windowTitle } from '@/ui/layout/window-title';
import { answerGridStyle } from '@/ui/session/answer-grid';
import {
  answerIndexForCode,
  answerKeyLabel,
  isDebug,
  isShortcutEvent,
  targetHandlesActivation,
} from '@/ui/session/keys';
import { usePlayer } from '@/ui/session/use-player';
import {
  chordModeFromSlug,
  chordTrainerPath,
  SONGBOOK_PATH,
  songBackPath,
  songPath,
} from './paths';
import { GripDiagram } from './GripDiagram';
import { resultText } from './stage';
import { TrainerHeader } from './TrainerHeader';
import { useSongSession } from './use-song-session';

/** So lange bleibt ein getippter Akkord markiert (richtig oder falsch). */
const FLASH_MS = 900;
/** So lange klingt ein getippter Akkord. */
const STRUM_MS = 1400;

type Message =
  | { kind: 'start' }
  | { kind: 'wrong' }
  | { kind: 'revealed' }
  | { kind: 'hint' }
  | { kind: 'right'; chord: string };

/**
 * Begleiten (D-140) als Fokus-Seite: zu einem Lied aus dem Liederbuch die Akkorde heraushören
 * (Zeile für Zeile, mit Melodie und Begleitung) oder aus dem Kopf setzen (nur die Melodie
 * klingt). Getippt wird in einer kleinen Auswahl der Akkorde des Liedes; die Klaviatur zeigt
 * den Griff und nimmt auch selbst gegriffene Akkorde an.
 */
export function ChordTrainerPage() {
  const { id, mode: modeSlug } = useParams();
  const [params] = useSearchParams();
  // Jeder Aufruf ist ein neuer Durchgang, auch „Noch einmal“ zur selben Adresse.
  const { key: visit } = useLocation();
  const def = SONGS.find((s) => s.id === id);
  const mode = chordModeFromSlug(modeSlug);
  if (!def) return <Navigate to={SONGBOOK_PATH} replace />;
  if (!mode || !hasAccompaniment({ song: requireSong(def.id) })) {
    return <Navigate to={songPath(def.id)} replace />;
  }
  const tonality = keyFromSlug(params.get('tonart'), def.mode);
  return (
    <AudioGate>
      <ChordTrainer
        key={`${def.id}|${mode}|${keySlug(tonality)}|${visit}`}
        def={def}
        mode={mode}
        tonality={tonality}
      />
    </AudioGate>
  );
}

/** Akkordsymbol und Stufe einer Stufe in der Tonart, nach den Einstellungen benannt. */
function useChordLabels(tonality: KeyRef) {
  const names = useNoteNames();
  const harmony = useSettings((s) => s.harmonyNames);
  return useMemo(
    () => ({
      symbol: (token: string) => {
        const chord = tokenChord(tonality, token);
        return names.chord(chord.root, chord.type);
      },
      degree: (token: string) => tokenLabel(tonality, token, harmony),
      tones: (token: string) => {
        const chord = tokenChord(tonality, token);
        return chordPitchClasses(chord.root, chord.type).map(names.pitchClass);
      },
    }),
    [tonality, names, harmony],
  );
}

function ChordTrainer({
  def,
  mode,
  tonality,
}: {
  def: SongDef;
  mode: SongbookMode;
  tonality: KeyRef;
}) {
  const names = useNoteNames();
  const labels = useChordLabels(tonality);
  const voice = useSettings((s) => s.defaultVoice);
  const midiSound = useSettings((s) => s.midiSound);
  const player = usePlayer();
  const slug = keySlug(tonality);
  const sk = useMemo(() => songInKey(def.id, tonality), [def.id, tonality]);
  const slots = useMemo(() => chordSlots(sk.song), [sk.song]);
  const rows = useMemo(() => chordRows(sk.song, slots), [sk.song, slots]);
  const palette = useMemo(() => chordPalette(def.mode, slots), [def.mode, slots]);
  const range = useMemo(() => chordKeyboardRange(sk.tonic), [sk.tonic]);
  // Am Handy hochkant passt die spielbare Klaviatur nur in zwei Reihen: Dort zeigt ein flaches
  // Griffbild den Griff, getippt wird in der Auswahl.
  const wide = useMediaQuery('(min-width: 40rem)');
  const back = songBackPath(def, tonality);
  const sessionDone = useSongSession();

  const [state, setState] = useState<ChordTrainerState>(() => startChordTrainer(mode, slots, rows));
  const stateRef = useRef(state);
  const [message, setMessage] = useState<Message>({ kind: 'start' });
  const [flash, setFlash] = useState<{ token: string; right: boolean } | null>(null);
  /** Griff des zuletzt gefundenen Akkords (Stufe und Töne). */
  const [grip, setGrip] = useState<{ token: string; notes: number[] } | null>(null);
  const [result, setResult] = useState<{ mistakes: number; hints: number; clean: string[] } | null>(
    null,
  );
  /** Lerntag-Moment (D-134): Ein ganzes Lied zählt wie eine Lektion. */
  const [moment, setMoment] = useState<DayMoment | null>(null);
  /** Der Grundakkord kommt beim Heraushören nur vor dem ersten Anhören. */
  const heard = useRef(false);
  const nextRef = useRef<HTMLButtonElement>(null);

  const commit = useCallback((next: ChordTrainerState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  useEffect(() => {
    document.title = windowTitle(`${def.title}${SEP}${t(`songbook.chords.${mode}`)}`);
  }, [def.title, mode]);

  useEffect(() => {
    if (flash === null) return;
    const id = window.setTimeout(() => setFlash(null), FLASH_MS);
    return () => window.clearTimeout(id);
  }, [flash]);

  // Getippte Akkorde klingen kurz an; ein neuer löst den alten ab.
  const sounding = useRef<{ notes: HeldNote[]; timer: number } | null>(null);
  const silence = useCallback(() => {
    const current = sounding.current;
    if (!current) return;
    window.clearTimeout(current.timer);
    for (const note of current.notes) note.release();
    sounding.current = null;
  }, []);
  const strum = useCallback(
    (pitches: readonly number[]) => {
      silence();
      const engine = ensureEngine();
      if (!engine) return;
      const notes = pitches.map((p) => engine.noteOn(p, voice, 0.6));
      sounding.current = { notes, timer: window.setTimeout(silence, STRUM_MS) };
    },
    [voice, silence],
  );
  useEffect(() => silence, [silence]);

  const play = useCallback(
    (musical: Musical) => {
      silence();
      let music = musical;
      if (!heard.current && mode === 'find')
        music = appendMusical(tonicChord(sk.tonic, def.mode), music);
      heard.current = true;
      player.play(music, { tempo: def.tempo, voice });
    },
    [silence, mode, sk.tonic, def.mode, def.tempo, player, voice],
  );

  /** Die aktuelle Zeile: beim Heraushören mit Begleitung, aus dem Kopf nur die Melodie. */
  const listenRow = useCallback(
    (withChords = mode === 'find') => {
      if (player.playing) {
        player.stop();
        return;
      }
      const row = rows[stateRef.current.row];
      if (row) play(windowMusical(sk, row.from, row.to, withChords));
    },
    [mode, player, rows, play, sk],
  );

  /** Nur der gesuchte Akkord mit seiner Stelle der Melodie. */
  const listenSpot = () => {
    const slot = slots[stateRef.current.pos];
    if (slot) play(windowMusical(sk, slot.beat, slot.beat + slot.beats, true));
  };

  const finish = useCallback(
    (final: ChordTrainerState) => {
      const score = mode === 'play' ? final.mistakes + final.hints : final.mistakes;
      void recordSongRun({ songId: def.id, mode, key: slug, mistakes: score, part: 'chords' })
        .then(async (record) => {
          setResult({
            mistakes: final.mistakes,
            hints: final.hints,
            clean: chordCleanKeys(record),
          });
          setMoment(await dayMoment(useSettings.getState().dailyGoal));
        })
        .catch(() => undefined);
      sessionDone();
      playCue('cueDone');
      haptic('done');
    },
    [def.id, mode, slug, sessionDone],
  );

  /** Ein Akkord ist gewählt (Knopf, Taste 1–6 oder gegriffen). */
  const choose = useCallback(
    (token: string, sounded = false) => {
      const current = stateRef.current;
      const target = slots[current.pos];
      if (current.phase !== 'play' || !target) return;
      if (player.playing) player.stop();
      // Es klingt, was auf dem Knopf steht: richtig der Akkord des Liedes (V oder V⁷), falsch
      // der getippte, so wie er in der Auswahl heißt.
      if (!sounded) {
        const shown = palette.find((p) => p.token === token)?.display ?? token;
        strum(
          chordGripIn(tonality, sameChord(token, target.token) ? target.token : shown, sk.tonic),
        );
      }
      const { state: next, outcome } = pickChord(current, token);
      if (outcome.kind === 'ignored') return;
      commit(next);
      setFlash({ token, right: outcome.kind === 'right' });
      if (outcome.kind === 'right') {
        setGrip({ token: target.token, notes: chordGripIn(tonality, target.token, sk.tonic) });
        setMessage({ kind: 'right', chord: labels.symbol(target.token) });
        if (next.phase === 'row-done') {
          const row = rows[next.row];
          haptic('right');
          // Die fertige Zeile im Zusammenhang hören, mit allen Akkorden.
          if (row) play(windowMusical(sk, row.from, row.to, true));
        } else if (next.phase === 'done') {
          finish(next);
        }
        return;
      }
      haptic('wrong');
      setMessage(outcome.revealed ? { kind: 'revealed' } : { kind: 'wrong' });
    },
    [slots, player, palette, strum, tonality, sk, commit, labels, rows, play, finish],
  );

  // Klaviatur: Töne klingen; drei und mehr zugleich gehaltene zählen als gegriffener Akkord.
  const held = useRef(new Map<number, HeldNote>());
  const pressed = useRef(new Set<number>());
  /** Nach einem erkannten Griff erst wieder, wenn alle Tasten los sind. */
  const armed = useRef(true);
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
      pressed.current.add(midi);
      if (!armed.current) return;
      const notes = [...pressed.current];
      // Ein Akkord außerhalb der Auswahl ist auch eine Antwort, nur eine falsche. Lose Töne und
      // Cluster zählen nicht.
      const token =
        chordFromNotes(tonality, palette, notes) ?? (soundsLikeChord(notes) ? OTHER_CHORD : null);
      if (token === null) return;
      armed.current = false;
      choose(token, true);
    },
    [midiSound, voice, tonality, palette, choose],
  );
  const noteOff = useCallback((midi: number) => {
    held.current.get(midi)?.release();
    held.current.delete(midi);
    pressed.current.delete(midi);
    if (pressed.current.size === 0) armed.current = true;
  }, []);
  useEffect(() => {
    const notes = held.current;
    return () => {
      for (const note of notes.values()) note.release();
      notes.clear();
    };
  }, []);

  const showHint = () => {
    const next = revealChord(stateRef.current);
    if (next === stateRef.current) return;
    commit(next);
    setMessage({ kind: 'hint' });
  };

  const goOn = () => {
    commit(nextChordRow(stateRef.current));
    setMessage({ kind: 'start' });
    player.stop();
  };

  // Nach einer Zeile: Fokus auf „Weiter“ (wie in den Lektionen).
  useEffect(() => {
    if (state.phase === 'row-done') nextRef.current?.focus({ preventScroll: true });
  }, [state.phase, state.row]);

  useHotkey(
    'Enter',
    (event) => {
      if (!isShortcutEvent(event) || targetHandlesActivation(event.target)) return;
      event.preventDefault();
      goOn();
    },
    { enabled: state.phase === 'row-done' },
  );
  // Leertaste: anhören bzw. anhalten, wie in den Lektionen.
  useHotkey(
    ' ',
    (event) => {
      if (!isShortcutEvent(event) || targetHandlesActivation(event.target)) return;
      event.preventDefault();
      listenRow(stateRef.current.phase === 'row-done' ? true : undefined);
    },
    { enabled: state.phase !== 'done' },
  );
  // Akkorde wie Antworten in den Lektionen: 1, 2, 3 … nach ihrer Reihenfolge.
  useEffect(() => {
    if (state.phase !== 'play') return;
    const onKey = (event: KeyboardEvent) => {
      if (!isShortcutEvent(event)) return;
      const entry = palette[answerIndexForCode(event.code)];
      if (!entry) return;
      event.preventDefault();
      choose(entry.token);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state.phase, palette, choose]);

  const progress = chordTrainerProgress(state);
  const done = state.phase === 'done';
  const row = rows[state.row] ?? rows[0];
  const target = slots[state.pos];

  const marks = useMemo(() => {
    const map = new Map<number, KeyMark>();
    for (const note of grip?.notes ?? []) map.set(note, 'correct');
    return map;
  }, [grip]);

  return (
    <div className="flex flex-col gap-5 short:gap-3" data-chord-trainer={mode}>
      <TrainerHeader
        title={t(`songbook.chords.${mode}`)}
        subtitle={`${def.title}${SEP}${names.key(tonality)}`}
        back={back}
      >
        <span className="text-sm text-muted tabular-nums" data-chord-count="">
          {progress.done}/{progress.total}
        </span>
      </TrainerHeader>

      <ProgressBar
        value={progress.done}
        max={progress.total}
        label={t('songbook.chords.progress')}
      />

      {done ? (
        <DayMomentGate moment={moment}>
          <DoneView
            def={def}
            mode={mode}
            tonality={tonality}
            slots={slots}
            rows={rows}
            result={result}
            onListen={() => {
              if (player.playing) player.stop();
              else play(songMusical(sk, wholeSong(sk), true));
            }}
            playing={player.playing}
            back={back}
          />
        </DayMomentGate>
      ) : (
        <div className="flex flex-col gap-5 short:gap-3">
          <div className="flex flex-col items-center gap-3 text-center">
            <p className="text-sm font-medium text-muted" data-chord-position="">
              {mode === 'find'
                ? t('songbook.chords.row', { number: state.row + 1, total: rows.length })
                : t('songbook.chords.chord', {
                    number: Math.min(state.pos + 1, slots.length),
                    total: slots.length,
                  })}
            </p>
            {row ? <RowSlots slots={slots} row={row} pos={state.pos} labels={labels} /> : null}
            <MessageLine message={message} mode={mode} />
          </div>

          {state.phase === 'row-done' ? (
            <div
              className="flex flex-col items-center gap-3 text-center"
              role="status"
              data-chord-row-done=""
            >
              <p className="text-lg font-semibold">
                {t('songbook.chords.rowDone', { number: state.row + 1 })}
              </p>
              <p className="max-w-[48ch] text-pretty text-muted">
                {t('songbook.chords.rowDoneText')}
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
                  onClick={() => listenRow(true)}
                  aria-keyshortcuts="Space"
                >
                  {player.playing ? t('songbook.song.stop') : t('songbook.trainer.listenAgain')}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                icon={player.playing ? <Square /> : <Play />}
                onClick={() => listenRow()}
                aria-keyshortcuts="Space"
                data-chord-listen=""
              >
                {player.playing
                  ? t('songbook.song.stop')
                  : mode === 'find'
                    ? t('songbook.chords.listenRow')
                    : t('songbook.chords.listenMelody')}
              </Button>
              {mode === 'find' ? (
                <>
                  <Button variant="ghost" onClick={listenSpot} data-chord-spot="">
                    {t('songbook.chords.listenSpot')}
                  </Button>
                  <Button
                    variant="ghost"
                    icon={<Lightbulb />}
                    onClick={showHint}
                    disabled={state.shown}
                    data-chord-hint=""
                  >
                    {t('songbook.chords.hint')}
                  </Button>
                </>
              ) : null}
            </div>
          )}
        </div>
      )}

      {done ? null : (
        <div className="mt-auto flex flex-col gap-4">
          <Palette
            palette={palette}
            labels={labels}
            disabled={state.phase !== 'play'}
            shown={state.shown && target ? target.token : null}
            flash={flash}
            correct={isDebug() && state.phase === 'play' && target ? target.token : null}
            onChoose={(token) => choose(token)}
          />
          <div className="flex flex-col gap-2">
            <p className="min-h-5 text-center text-sm text-muted" data-chord-grip="">
              {grip
                ? t('songbook.chords.grip', {
                    chord: labels.symbol(grip.token),
                    notes: labels.tones(grip.token).join(' – '),
                  })
                : null}
            </p>
            {wide ? (
              <PianoKeyboard
                low={range.low}
                high={range.high}
                labelFor={names.midi}
                showLabels="c"
                marks={marks}
                onNoteOn={noteOn}
                onNoteOff={noteOff}
                label={t('songbook.chords.keyboard')}
                centerOn={sk.tonic}
              />
            ) : (
              <GripDiagram low={range.low} high={range.high} notes={grip?.notes ?? []} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

type ChordLabels = ReturnType<typeof useChordLabels>;

/** Die Akkorde der Zeile: gefunden mit Namen und Stufe, offen gestrichelt, der gesuchte betont. */
function RowSlots({
  slots,
  row,
  pos,
  labels,
}: {
  slots: readonly ChordSlot[];
  row: ChordRow;
  pos: number;
  labels: ChordLabels;
}) {
  const count = row.end - row.start;
  return (
    <ol
      aria-label={t('songbook.chords.slotsLabel')}
      className="answer-grid w-full max-w-md [--answer-gap:0.5rem]"
      style={answerGridStyle(count, [4, 6, 8, 8])}
      data-chord-slots=""
    >
      {slots.slice(row.start, row.end).map((slot, i) => {
        const index = row.start + i;
        const found = index < pos;
        const current = index === pos;
        return (
          <li
            key={index}
            aria-current={current ? 'step' : undefined}
            className={cx(
              'flex min-h-14 flex-col items-center justify-center rounded-control border px-1',
              found && 'border-success bg-success-soft text-success',
              !found && 'border-dashed text-muted',
              !found && (current ? 'border-accent' : 'border-border'),
            )}
            data-slot={found ? 'found' : 'open'}
          >
            {found ? (
              <>
                <span aria-hidden="true" className="text-base font-semibold">
                  {labels.symbol(slot.token)}
                </span>
                <span aria-hidden="true" className="text-xs">
                  {labels.degree(slot.token)}
                </span>
                <span className="sr-only">
                  {t('songbook.chords.slotFound', {
                    chord: `${labels.symbol(slot.token)} (${labels.degree(slot.token)})`,
                  })}
                </span>
              </>
            ) : (
              <span className="sr-only">{t('songbook.chords.slotOpen')}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Die Akkorde zur Auswahl, mit Tastenkürzeln wie die Antworten in den Lektionen. */
function Palette({
  palette,
  labels,
  disabled,
  shown,
  flash,
  correct,
  onChoose,
}: {
  palette: readonly PaletteChord[];
  labels: ChordLabels;
  disabled: boolean;
  /** Gezeigter Akkord (Hilfe oder nach Fehlversuchen). */
  shown: string | null;
  flash: { token: string; right: boolean } | null;
  /** Nur im Debug-Modus: der gesuchte Akkord für automatische Tests. */
  correct: string | null;
  onChoose: (token: string) => void;
}) {
  return (
    <div
      role="group"
      aria-label={t('songbook.chords.palette')}
      className="answer-grid mx-auto w-full max-w-xl"
      style={answerGridStyle(palette.length, [3, 4, 6, 6])}
      data-chord-palette=""
    >
      {palette.map((entry, index) => {
        const key = answerKeyLabel(index);
        const isShown = shown !== null && sameChord(shown, entry.token);
        const isFlash = flash !== null && flash.token === entry.token;
        const right = isFlash && flash.right;
        const wrong = isFlash && !flash.right;
        return (
          <button
            key={entry.token}
            type="button"
            disabled={disabled}
            aria-keyshortcuts={key ?? undefined}
            data-chord-value={entry.token}
            data-correct={correct !== null && sameChord(correct, entry.token) ? 'true' : undefined}
            // Mit der Maus angeklickt bleibt der Fokus, wo er war: Sonst spielte die Leertaste
            // danach diesen Akkord noch einmal, statt die Zeile anzuhören.
            onPointerDown={(event) => {
              if (event.pointerType === 'mouse') event.preventDefault();
            }}
            onClick={() => onChoose(entry.token)}
            className={cx(
              'relative flex min-h-16 key-travel flex-col items-center justify-center gap-0.5 rounded-control px-2 text-center',
              right
                ? 'answer-pop bg-success-soft text-success shadow-[inset_0_0_0_1.5px_var(--success)]'
                : wrong
                  ? 'answer-shake bg-danger-soft text-danger shadow-[inset_0_0_0_1.5px_var(--danger)]'
                  : isShown
                    ? 'bg-surface text-fg shadow-[inset_0_0_0_2px_var(--accent),var(--key-lift)]'
                    : 'bg-surface text-fg shadow-[inset_0_0_0_1px_var(--border),var(--key-lift)] hover:bg-surface-2 hover:shadow-[inset_0_0_0_1px_var(--border-strong),var(--key-lift)] active:bg-surface-3 active:shadow-[inset_0_0_0_1px_var(--border-strong),var(--key-press)] disabled:opacity-60',
            )}
          >
            <span className="flex items-center gap-1.5 text-lg font-semibold">
              {right ? <Check aria-hidden="true" className="size-4 shrink-0" /> : null}
              {wrong ? <X aria-hidden="true" className="size-4 shrink-0" /> : null}
              {isShown && !isFlash ? (
                <Lightbulb aria-hidden="true" className="size-4 shrink-0 text-accent" />
              ) : null}
              {labels.symbol(entry.display)}
            </span>
            <span className="sr-only">, </span>
            <span className={cx('text-xs', isFlash ? '' : 'text-muted')}>
              {labels.degree(entry.display)}
            </span>
            {isShown ? <span className="sr-only">, {t('songbook.chords.shownLabel')}</span> : null}
            {key && !disabled ? (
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

/** Rückmeldung unter der Zeile, für Screenreader angesagt. Feste Höhe, damit nichts springt. */
function MessageLine({ message, mode }: { message: Message; mode: SongbookMode }) {
  let text: string;
  let tone = 'text-muted';
  switch (message.kind) {
    case 'start':
      text = mode === 'find' ? t('songbook.chords.startFind') : t('songbook.chords.startPlay');
      break;
    case 'wrong':
      tone = 'text-danger';
      text = mode === 'find' ? t('songbook.chords.wrongFind') : t('songbook.chords.wrongPlay');
      break;
    case 'revealed':
      text = t('songbook.chords.revealed');
      break;
    case 'hint':
      text = t('songbook.chords.hintShown');
      break;
    case 'right':
      text = '';
      break;
  }
  return (
    <div className="flex min-h-12 items-center justify-center" aria-live="polite">
      {message.kind === 'right' ? (
        <span className="sr-only">{t('songbook.chords.right', { chord: message.chord })}</span>
      ) : (
        <p
          className={cx('flex max-w-[52ch] items-center gap-2 text-pretty', tone)}
          data-chord-message={message.kind}
        >
          {message.kind === 'wrong' ? <X aria-hidden="true" className="size-5 shrink-0" /> : null}
          <span>{text}</span>
        </p>
      )}
    </div>
  );
}

/** Die ganze Begleitung Zeile für Zeile, zum Mitspielen nach dem Durchgang. */
function Sheet({
  slots,
  rows,
  labels,
}: {
  slots: readonly ChordSlot[];
  rows: readonly ChordRow[];
  labels: ChordLabels;
}) {
  return (
    <section className="flex w-full max-w-md flex-col gap-3 text-left" data-chord-sheet="">
      <h2 className="text-center text-sm font-medium text-muted">{t('songbook.chords.sheet')}</h2>
      <ol className="flex flex-col gap-2">
        {rows.map((row, i) => (
          <li key={row.start} className="flex items-baseline gap-3">
            <span className="w-14 shrink-0 text-xs text-muted tabular-nums">
              {t('songbook.chords.sheetRow', { number: i + 1 })}
            </span>
            <span className="flex flex-wrap gap-x-4 gap-y-1">
              {slots.slice(row.start, row.end).map((slot, j) => (
                <span key={j} className="inline-flex items-baseline gap-1">
                  <span className="font-semibold">{labels.symbol(slot.token)}</span>
                  <span className="text-xs text-muted">{labels.degree(slot.token)}</span>
                </span>
              ))}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function DoneView({
  def,
  mode,
  tonality,
  slots,
  rows,
  result,
  onListen,
  playing,
  back,
}: {
  def: SongDef;
  mode: SongbookMode;
  tonality: KeyRef;
  slots: readonly ChordSlot[];
  rows: readonly ChordRow[];
  result: { mistakes: number; hints: number; clean: string[] } | null;
  onListen: () => void;
  playing: boolean;
  back: string;
}) {
  const names = useNoteNames();
  const labels = useChordLabels(tonality);
  const navigate = useNavigate();
  const slug = keySlug(tonality);
  // Der nächste Schritt bekommt den Fokus, auch wenn er nach dem Speichern wechselt.
  const focusPrimary = useCallback((el: HTMLElement | null) => {
    el?.focus({ preventScroll: true });
  }, []);
  const score = result ? (mode === 'play' ? result.mistakes + result.hints : result.mistakes) : 0;
  const clean = mode === 'play' && result !== null && score <= CLEAN_MAX;
  const next = result
    ? suggestedChordKey(def.mode, {
        chordsBest: Object.fromEntries(result.clean.map((k) => [k, 0])),
      })
    : null;
  const offerKey = clean && next !== null && keySlug(next) !== slug;
  return (
    <div className="flex flex-col items-center gap-5 text-center" role="status" data-chord-done="">
      <div className="flex flex-col items-center gap-2">
        <p className="text-2xl font-semibold tracking-tight text-balance">
          {mode === 'find'
            ? t('songbook.chords.doneFind', { title: def.title })
            : t('songbook.chords.donePlay', { title: def.title })}
        </p>
        {result ? (
          <p className="text-muted" data-chord-result="">
            {resultText(result.mistakes, result.hints)}
          </p>
        ) : null}
        {mode === 'play' && result ? (
          <p className={cx('font-medium', clean ? 'text-success' : 'text-fg')}>
            {clean ? t('songbook.chords.doneClean') : t('songbook.chords.doneAlmost')}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {mode === 'find' ? (
          <Link
            ref={focusPrimary}
            to={chordTrainerPath(def.id, 'play', tonality)}
            className={buttonClasses('primary', 'lg')}
            data-summary-actions=""
          >
            {t('songbook.chords.toPlay')}
          </Link>
        ) : offerKey ? (
          <Link
            ref={focusPrimary}
            to={chordTrainerPath(def.id, 'play', next)}
            className={buttonClasses('primary', 'lg')}
            data-summary-actions=""
          >
            {t('songbook.chords.inKey', { key: names.key(next) })}
          </Link>
        ) : (
          <Button
            ref={focusPrimary}
            data-summary-actions=""
            variant="primary"
            size="lg"
            onClick={() =>
              void navigate(chordTrainerPath(def.id, 'play', tonality), { replace: true })
            }
          >
            {t('songbook.trainer.again')}
          </Button>
        )}
        <Button icon={playing ? <Square /> : <Play />} onClick={onListen}>
          {playing ? t('songbook.song.stop') : t('songbook.trainer.listenSong')}
        </Button>
      </div>
      <Sheet slots={slots} rows={rows} labels={labels} />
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
