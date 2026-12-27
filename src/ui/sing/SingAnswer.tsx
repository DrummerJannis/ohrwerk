import { Mic, Play, Square } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PlaybackHandle } from '@/audio/engine';
import type { Musical, RenderOptions } from '@/audio/plan';
import { segmentNotes, smoothTrack, type PitchFrame, type SungNote } from '@/audio/pitch/analysis';
import { recordTake, type Take } from '@/audio/pitch/mic';
import type { PitchedVoice } from '@/audio/types';
import { SEP, t } from '@/content/i18n';
import { matchSing, tonesNeeded, tonesSung } from '@/exercises/sing/shared';
import type { SingAnswer as SingAnswerData, SingTask } from '@/exercises/types';
import { useSettings } from '@/state/settings-store';
import { Button, Kbd, Notice } from '@/ui/components';
import { cx } from '@/ui/cx';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { MicGate } from './MicGate';
import { useMicStore } from './mic-store';
import { PitchCurve, type CurveTarget } from './PitchCurve';
import { PitchMeter } from './PitchMeter';
import { usePitch } from './use-pitch';

export interface SingAnswerProps {
  task: SingTask;
  voice: PitchedVoice;
  play: (musical: Musical, options: RenderOptions) => PlaybackHandle | null;
  /** Vorgabe abbrechen, sobald frei gesungen wird. */
  stopPlayback: () => void;
  answered: boolean;
  given: SingAnswerData | null;
  onSubmit: (answer: SingAnswerData) => void;
  /** Aufnahme gestartet (das automatische Vorspielen entfällt dann). */
  onStart?: () => void;
  /** Stand der Aufnahme, damit die Seite währenddessen nichts abspielt (Singen im Lied, D-152). */
  onPhase?: (phase: SingPhase) => void;
  /** Testmodus: ideale Antwort zum direkten Abgeben. */
  debugSolution: SingAnswerData | null;
  /** Name eines Zieltons in der Schreibweise der Aufgabe, etwa gis im E-Dur-Akkord (D-173). */
  nameOf?: (midi: number) => string;
}

export type SingPhase = 'idle' | 'countIn' | 'recording';

/** Freies Singen endet nach so viel Stille hinter dem letzten erwarteten Ton (Sekunden). */
const END_SILENCE = 1;

function round(value: number, digits: number): number {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}

function roundNote(note: SungNote): SungNote {
  return { start: round(note.start, 3), end: round(note.end, 3), midi: round(note.midi, 2) };
}

interface TakeResult {
  frames: PitchFrame[];
  url: string | null;
}

/** Antwortart „Singen“: aufnehmen, live anzeigen, auswerten, eigene Aufnahme anhören. */
export function SingAnswer(props: SingAnswerProps) {
  const { task, answered, given, debugSolution, onSubmit, nameOf } = props;
  const [take, setTake] = useState<TakeResult | null>(null);

  // Blob-URL der eigenen Aufnahme freigeben, wenn sie nicht mehr gebraucht wird.
  useEffect(() => {
    const url = take?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [take?.url]);

  const onTake = useCallback((frames: PitchFrame[], url: Promise<string | null>) => {
    setTake({ frames, url: null });
    void url.then((resolved) => {
      if (resolved) setTake((current) => (current ? { ...current, url: resolved } : current));
    });
  }, []);

  if (answered && given) {
    return <SingReview task={task} given={given} take={take} nameOf={nameOf} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <MicGate strongHeadphones={task.strongHeadphones}>
        <SingRecorder {...props} onTake={onTake} />
      </MicGate>
      {debugSolution && !answered ? (
        <div className="flex justify-center">
          <Button
            size="sm"
            variant="ghost"
            data-correct="true"
            onClick={() => onSubmit(debugSolution)}
          >
            {t('sing.debugPerfect')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

interface Run {
  take: Take | null;
  handle: PlaybackHandle | null;
  timers: number[];
  finished: boolean;
}

function SingRecorder({
  task,
  voice,
  play,
  stopPlayback,
  onSubmit,
  onStart,
  onPhase,
  onTake,
}: SingAnswerProps & {
  onTake: (frames: PitchFrame[], url: Promise<string | null>) => void;
}) {
  const session = useMicStore((s) => s.session);
  const tolerance = useSettings((s) => s.singTolerance);
  const octave = useSettings((s) => s.singOctave);
  const [phase, setPhase] = useState<SingPhase>('idle');
  const [nothing, setNothing] = useState(false);
  const run = useRef<Run | null>(null);
  const finishRef = useRef<() => void>(() => undefined);
  const maxFree = 6 + task.targets.length * 2.5;

  const pitch = usePitch({
    onTake: (frames) => {
      if (task.timed || !run.current || run.current.finished) return;
      const last = frames.at(-1)?.t ?? 0;
      const notes = segmentNotes(smoothTrack(frames));
      const lastNote = notes.at(-1);
      const enough = tonesSung(task, notes) >= tonesNeeded(task);
      if ((enough && lastNote && last - lastNote.end >= END_SILENCE) || last > maxFree) {
        finishRef.current();
      }
    },
  });
  const { stop: stopPitch, start: startPitch } = pitch;

  const finish = useCallback(() => {
    const current = run.current;
    if (!current || current.finished) return;
    current.finished = true;
    run.current = null;
    current.timers.forEach((id) => window.clearTimeout(id));
    current.handle?.cancel();
    const frames = stopPitch();
    setPhase('idle');
    const notes = segmentNotes(smoothTrack(frames)).map(roundNote);
    const url = current.take?.stop() ?? Promise.resolve(null);
    if (notes.length === 0) {
      setNothing(true);
      void url.then((u) => {
        if (u) URL.revokeObjectURL(u);
      });
      return;
    }
    onTake(frames, url);
    onSubmit({ notes, tolerance, octave });
  }, [stopPitch, onTake, onSubmit, tolerance, octave]);

  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);

  useEffect(() => {
    onPhase?.(phase);
  }, [phase, onPhase]);
  // Ohne Aufnahme (Auswertung oder verlassen) ist wieder Ruhe.
  useEffect(() => () => onPhase?.('idle'), [onPhase]);

  // Beim Verlassen: Uhren, Begleitung und Aufnahme beenden.
  useEffect(
    () => () => {
      const current = run.current;
      if (!current) return;
      current.finished = true;
      current.timers.forEach((id) => window.clearTimeout(id));
      current.handle?.cancel();
      void current.take?.stop().then((u) => {
        if (u) URL.revokeObjectURL(u);
      });
    },
    [],
  );

  const start = useCallback(() => {
    if (!session || run.current) return;
    setNothing(false);
    onStart?.();
    const take = recordTake(session);
    if (task.timed) {
      const handle = play(task.timed.backing, { voice, tempo: task.timed.tempo });
      if (!handle) {
        void take.stop();
        return;
      }
      const spb = 60 / task.timed.tempo;
      startPitch(handle.startTime);
      const now = session.ctx.currentTime;
      const toRecording = Math.max(0, (handle.startTime + task.timed.countIn * spb - now) * 1000);
      const toEnd = Math.max(0, (handle.startTime + task.timed.until * spb - now) * 1000) + 250;
      run.current = {
        take,
        handle,
        finished: false,
        timers: [
          window.setTimeout(() => setPhase('recording'), toRecording),
          window.setTimeout(() => finishRef.current(), toEnd),
        ],
      };
      setPhase('countIn');
    } else {
      stopPlayback();
      startPitch();
      run.current = { take, handle: null, finished: false, timers: [] };
      setPhase('recording');
    }
  }, [session, onStart, task, play, voice, startPitch, stopPlayback]);

  // Enter startet bzw. beendet freies Singen (vor den Tastenkürzeln der Frage).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || event.repeat) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('button, a, input, select, textarea')) return;
      if (phase === 'countIn' || (phase === 'recording' && task.timed)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (phase === 'recording') finish();
      else start();
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [phase, task.timed, start, finish]);

  const lastT = pitch.frames.at(-1)?.t ?? 0;
  const until = task.timed ? task.timed.until * (60 / task.timed.tempo) : Math.max(4, lastT + 0.5);
  const target = task.showTarget ? (task.targets[0]?.midi ?? null) : null;

  return (
    <div className="flex flex-col items-center gap-4 text-center" data-sing={phase}>
      <PitchMeter
        midi={pitch.live?.midi ?? null}
        level={pitch.live?.level ?? 0}
        target={target}
        tolerance={tolerance}
        octave={octave}
      />
      {phase !== 'idle' ? (
        <PitchCurve frames={pitch.frames} from={0} until={until} label={t('sing.curve')} />
      ) : null}
      <p className="min-h-6 text-lg font-semibold" aria-live="assertive">
        {phase === 'countIn'
          ? t('sing.countIn')
          : phase === 'recording'
            ? t('sing.recording')
            : null}
      </p>
      {phase === 'idle' ? (
        <>
          <Button
            variant="primary"
            size="lg"
            icon={<Mic />}
            onClick={start}
            aria-keyshortcuts="Enter"
          >
            {task.timed ? t('sing.startTimed') : t('sing.start')}
          </Button>
          <p className="text-sm text-muted">
            {task.timed ? t('sing.startHintTimed') : t('sing.startHint')}
            <span aria-hidden="true" className="ml-2 hidden [@media(pointer:fine)]:inline">
              <Kbd>Enter</Kbd>
            </span>
          </p>
        </>
      ) : phase === 'recording' && !task.timed ? (
        <Button icon={<Square />} onClick={finish} aria-keyshortcuts="Enter">
          {t('sing.finish')}
        </Button>
      ) : null}
      {nothing ? (
        <Notice tone="warning" title={t('sing.nothingTitle')} className="w-full text-left">
          <p>{t('sing.nothing')}</p>
          <Button
            size="sm"
            variant="ghost"
            className="mt-2"
            onClick={() => onSubmit({ notes: [], tolerance, octave })}
          >
            {t('sing.giveUp')}
          </Button>
        </Notice>
      ) : null}
    </div>
  );
}

function signedCents(cents: number): string {
  return t('sing.cents', { value: cents > 0 ? `+${String(cents)}` : String(cents) });
}

/** Nach dem Singen: Kurve mit getroffenen und verfehlten Tönen, Ton für Ton, eigene Aufnahme. */
function SingReview({
  task,
  given,
  take,
  nameOf,
}: {
  task: SingTask;
  given: SingAnswerData;
  take: TakeResult | null;
  nameOf: ((midi: number) => string) | undefined;
}) {
  const names = useNoteNames();
  const match = useMemo(() => matchSing(task, given), [task, given]);
  // Bei Liedern zählen gleiche Töne hintereinander als einer (D-152): einmal zeigen.
  const shown = task.joinRepeats
    ? match.notes.filter((note, i) => match.notes[i - 1]?.target !== note.target)
    : match.notes;

  const targets: CurveTarget[] = task.timed
    ? task.targets.map((target, i) => {
        const note = match.notes[i];
        const start = target.start ?? 0;
        return {
          midi: target.midi,
          start,
          end: start + (target.duration ?? 0.5),
          mark: note?.pitchOk && note.timeOk ? 'right' : 'wrong',
        };
      })
    : shown.flatMap((note): CurveTarget[] => {
        const sung = note.index === null ? undefined : given.notes[note.index];
        return sung
          ? [
              {
                midi: note.target,
                start: sung.start,
                end: sung.end,
                mark: note.pitchOk ? 'right' : 'wrong',
              },
            ]
          : [];
      });

  // Ohne Aufnahme (Testmodus): die erkannten Töne als Kurve.
  const frames: PitchFrame[] =
    take && take.frames.length > 0
      ? take.frames
      : given.notes.flatMap((n) => [
          { t: n.start, midi: n.midi },
          { t: n.end, midi: n.midi },
          { t: n.end + 0.01, midi: null },
        ]);
  const until =
    Math.max(
      frames.at(-1)?.t ?? 0,
      ...given.notes.map((n) => n.end),
      ...targets.map((tg) => tg.end ?? 0),
    ) + 0.3;

  return (
    <div className="flex flex-col items-center gap-4">
      <PitchCurve
        frames={frames}
        from={0}
        until={until}
        targets={targets}
        tolerance={given.tolerance}
        label={t('sing.curve')}
      />
      <ul aria-label={t('sing.noteList')} className="flex flex-wrap justify-center gap-2">
        {shown.map((note, i) => {
          const ok = note.pitchOk && note.timeOk;
          const name = (nameOf ?? names.midi)(note.target);
          const timing =
            note.onsetMs !== null && !note.timeOk
              ? note.onsetMs > 0
                ? t('sing.late', { ms: note.onsetMs })
                : t('sing.early', { ms: -note.onsetMs })
              : null;
          return (
            <li
              key={i}
              data-note-ok={ok ? 'true' : 'false'}
              className={cx(
                'rounded-full px-3 py-1 text-sm font-medium',
                ok ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger',
              )}
            >
              {note.cents === null
                ? t('sing.noteMissing', { note: name })
                : t('sing.noteSung', { note: name, cents: signedCents(note.cents) })}
              {timing ? `${SEP}${timing}` : null}
            </li>
          );
        })}
      </ul>
      {take?.url ? (
        <Button
          size="sm"
          icon={<Play />}
          onClick={() => {
            if (take.url) void new Audio(take.url).play().catch(() => undefined);
          }}
        >
          {t('sing.yourTake')}
        </Button>
      ) : null}
    </div>
  );
}
