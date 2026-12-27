import { EyeOff, Flame, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { t } from '@/content/i18n';
import {
  closeStaleSession,
  finishSession,
  recordAttempt,
  startSession,
  type SessionMeta,
} from '@/data/repos';
import { exerciseLogic } from '@/exercises/registry';
import type { Decision } from '@/learning/certainty';
import { ratingFor } from '@/learning/srs/srs';
import {
  advance,
  answerCurrent,
  createSession,
  currentResult,
  currentSlot,
  dropExercise,
  partFor,
  partMaxReplays,
  progress,
  streakAt,
  summarize,
  totalHelps,
  type Helps,
  type SessionSpec,
  type SessionState,
  type SessionSummary,
} from '@/exercises/runner/session';
import type { ExerciseId, ItemKey } from '@/exercises/types';
import { currentSettings, useSettings } from '@/state/settings-store';
import { playCue } from '@/ui/audio/cues';
import { haptic } from '@/ui/feedback/haptics';
import { Button, Dialog, Figures, Notice, ProgressBar } from '@/ui/components';
import { cx } from '@/ui/cx';
import { useWakeLock } from '@/ui/hooks/useWakeLock';
import { FocusHeader } from '@/ui/layout/FocusHeader';
import { windowTitle } from '@/ui/layout/window-title';
import { HearingPhase } from './HearingPhase';
import { QuestionView } from './QuestionView';
import { STREAK_MIN, streakPraise } from './streak';
import {
  clearUnfinished,
  continueFrom,
  resumable,
  saveUnfinished,
  type UnfinishedKind,
  type UnfinishedPlace,
  type UnfinishedSession,
} from './unfinished';

export interface FinishedSession {
  state: SessionState;
  summary: SessionSummary;
  /** Kennung der gespeicherten Sitzung (null, wenn das Speichern fehlschlug). */
  sessionId: number | null;
  /** Prüfung: Die Zeit ist abgelaufen, bevor alle Fragen beantwortet waren. */
  timedOut: boolean;
}

/**
 * Prüfungsbedingungen: Rückmeldung erst am Ende (nach der Antwort geht es sofort weiter)
 * und ein Zeitlimit für die ganze Sitzung.
 */
export interface SessionMode {
  feedback: 'immediate' | 'end';
  timeLimitMs: number | null;
}

const NORMAL_MODE: SessionMode = { feedback: 'immediate', timeLimitMs: null };

export interface SessionScreenProps {
  title: string;
  spec: SessionSpec;
  hearing: { exercise: ExerciseId; items: readonly ItemKey[] } | null;
  /** Regeln für Tests (Meilenstein, Tempo, Springen), am Anfang eingeblendet. */
  rules: string | null;
  meta: SessionMeta;
  /** Titel des Abbrechen-Dialogs (Standard: „Lektion beenden?“). */
  quitTitle?: string;
  quitText: string;
  onQuit: () => void;
  onFinish: (finished: FinishedSession) => void;
  mode?: SessionMode;
  /**
   * Tagestraining: Knopf „Nicht mehr im Tagestraining“ unter der Frage. Nimmt das Thema
   * (die Übung) aus dieser Sitzung und meldet es zum Speichern; mit Rückgängig.
   */
  exclude?: SessionExclude;
  /**
   * Später weitermachen (D-163): Lektionen und Tagestraining merken sich nach jeder Antwort ihren
   * Stand. Mit `from` geht es an dieser Stelle weiter (ohne Hörphase).
   */
  resume?: SessionResume;
}

export interface SessionResume {
  kind: UnfinishedKind;
  key: string;
  place: UnfinishedPlace | null;
  /** Gespeicherter Stand, an dem es weitergeht; null: Die Sitzung beginnt neu. */
  from: UnfinishedSession | null;
}

export interface SessionExclude {
  /** Name des Themas für Knopf und Hinweis. */
  label: (exercise: ExerciseId) => string;
  onExclude: (exercise: ExerciseId) => void;
  onUndo: (exercise: ExerciseId) => void;
}

interface Excluded {
  exercise: ExerciseId;
  /** Stand vor dem Herausnehmen (für Rückgängig). */
  before: SessionState;
  /** Stand direkt danach: Nur solange er noch gilt, kommen die Fragen zurück. */
  after: SessionState;
}

function clock(seconds: number): string {
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function Elapsed() {
  const [start] = useState(() => Date.now());
  const [now, setNow] = useState(start);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <span aria-hidden="true" className="min-w-[3em] text-right text-sm text-muted">
      <Figures>{clock(Math.floor((now - start) / 1000))}</Figures>
    </span>
  );
}

/** Restzeit einer Prüfung; ruft `onTimeUp` einmal auf, wenn sie abgelaufen ist. */
function Countdown({ limitMs, onTimeUp }: { limitMs: number; onTimeUp: () => void }) {
  const [start] = useState(() => Date.now());
  const [now, setNow] = useState(start);
  const timeUp = useRef(onTimeUp);
  useEffect(() => {
    timeUp.current = onTimeUp;
  });
  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current - start >= limitMs) {
        window.clearInterval(timer);
        timeUp.current();
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [start, limitMs]);
  const left = Math.max(0, Math.ceil((limitMs - (now - start)) / 1000));
  const lastMinute = left <= 60;
  return (
    <>
      <span
        aria-hidden="true"
        className={cx(
          'rounded-full px-2.5 py-0.5 text-sm font-medium',
          lastMinute ? 'bg-warning-soft text-warning' : 'bg-surface-2 text-fg',
        )}
      >
        <Figures>{clock(left)}</Figures>
      </span>
      <span className="sr-only" aria-live="polite">
        {left === 300
          ? t('exam.timeLeft', { minutes: 5 })
          : left === 60
            ? t('exam.timeLeftOne')
            : ''}
      </span>
    </>
  );
}

/** Rahmen einer Lektion oder Übungssitzung: Hörphase, Fragen, Speichern, Abbrechen. */
export function SessionScreen({
  title,
  spec,
  hearing,
  rules,
  meta,
  quitTitle,
  quitText,
  onQuit,
  onFinish,
  mode = NORMAL_MODE,
  exclude,
  resume,
}: SessionScreenProps) {
  const autoAdvance = useSettings((s) => s.autoAdvance);
  const [state, setState] = useState(() => {
    if (resume?.from) return continueFrom(resume.from.state);
    // Gesangsübungen liegen im gemessenen Stimmumfang.
    const voiceRange = currentSettings().voiceRange;
    return createSession(voiceRange ? { ...spec, voiceRange } : spec, exerciseLogic);
  });
  const [stage, setStage] = useState<'hearing' | 'questions'>(() =>
    !resume?.from && hearing && hearing.items.length > 0 ? 'hearing' : 'questions',
  );
  // Pro Sitzung fest. Beim Weitermachen zählen die Antworten davor schon für die unterbrochene
  // Sitzung; diese hier bekommt nur die neuen (D-163).
  const resumeRef = useRef(resume);
  const baseline = useRef(resume?.from ? summarize(resume.from.state) : null);
  const savedOnce = useRef(false);
  /** Regulär beendet: Der Stand zum Weitermachen ist gelöscht und wird nicht mehr gespeichert. */
  const forgotten = useRef(false);
  const [quitOpen, setQuitOpen] = useState(false);
  const sessionId = useRef<Promise<number | null> | null>(null);
  const finished = useRef(false);
  const stateRef = useRef(state);
  const pendingCleanup = useRef<number | null>(null);
  // Pro Sitzung fest; über eine Ref, damit `onAnswer` stabil bleibt.
  const metaRef = useRef(meta);
  const modeRef = useRef(mode);
  const goNext = useRef<() => void>(() => undefined);
  /** Prüfung: Zahl gespeicherter Antworten (für die Ansage „Antwort gespeichert“). */
  const [saved, setSaved] = useState(0);
  /** Zuletzt herausgenommenes Thema (Hinweis mit Rückgängig bis zur nächsten Antwort). */
  const [excluded, setExcluded] = useState<Excluded | null>(null);
  /** Zählt Herausnehmen und Rückgängig: Die Frage an derselben Stelle ist dann eine andere. */
  const [revision, setRevision] = useState(0);

  useWakeLock(true);

  useEffect(() => {
    stateRef.current = state;
  });

  // Nach jeder Antwort und jedem Weiter den Stand sichern: Schließt iOS die App im Hintergrund,
  // geht es später hier weiter (D-163). Erst ab der ersten Antwort und mit der Kennung der
  // gespeicherten Sitzung; nach dem regulären Ende nicht mehr.
  useEffect(() => {
    const current = resumeRef.current;
    const pending = sessionId.current;
    if (!current || !pending || !resumable(state)) return;
    const replacing = !savedOnce.current;
    savedOnce.current = true;
    void pending.then((id) => {
      if (forgotten.current) return;
      saveUnfinished(
        {
          kind: current.kind,
          key: current.key,
          place: current.place,
          sessionId: id,
          savedAt: Date.now(),
          state,
        },
        replacing,
      );
    });
  }, [state]);

  useEffect(() => {
    document.title = windowTitle(title);
  }, [title]);

  const closeSession = useCallback(async (outcome: SessionSummary | null) => {
    const id = await sessionId.current;
    if (id === null) return null;
    const partial = outcome ?? summarize(stateRef.current);
    const questions = partial.answered - (baseline.current?.answered ?? 0);
    const correct = partial.correct - (baseline.current?.correct ?? 0);
    await finishSession(id, {
      questions,
      correct,
      accuracy: questions > 0 ? correct / questions : null,
      passed: outcome ? outcome.passed : null,
    }).catch(() => undefined);
    return id;
  }, []);

  /** Sitzung zu Ende: Der Stand zum Weitermachen wird nicht mehr gebraucht. */
  const forgetUnfinished = useCallback(() => {
    forgotten.current = true;
    const current = resumeRef.current;
    if (current) clearUnfinished(current.kind, current.key);
  }, []);

  // Sitzung beim Start anlegen; beim Verlassen der Seite (ohne Ende) als abgebrochen schließen.
  // Der verzögerte Abschluss übersteht das doppelte Einhängen im Strict Mode.
  useEffect(() => {
    if (pendingCleanup.current !== null) {
      window.clearTimeout(pendingCleanup.current);
      pendingCleanup.current = null;
    }
    sessionId.current ??= startSession(meta).catch(() => null);
    // Weitergemacht: Die unterbrochene Sitzung bekommt ihre Antworten und Übungszeit gutgeschrieben.
    const interrupted = resumeRef.current?.from?.sessionId;
    if (interrupted != null) void closeStaleSession(interrupted).catch(() => undefined);
    return () => {
      pendingCleanup.current = window.setTimeout(() => {
        if (!finished.current) {
          finished.current = true;
          void closeSession(null);
        }
      }, 0);
    };
    // meta ist pro Sitzung fest.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const slot = currentSlot(state);
  const result = currentResult(state);
  const { done, total } = progress(state);
  // Solange die Rückmeldung steht, zählt noch die gerade beantwortete Frage.
  const current = Math.max(1, Math.min(result ? done : done + 1, total));
  const part = slot ? partFor(state, slot) : null;
  const partLabel = part?.label ?? null;

  const onAnswer = useCallback(
    (answer: unknown, rtMs: number | null, helps: Helps, decision: Decision | null) => {
      const current = stateRef.current;
      const answeredSlot = currentSlot(current);
      // Doppelte Antworten (z. B. Taste und Klick gleichzeitig) nur einmal werten.
      if (!answeredSlot || current.phase !== 'question') return;
      const next = answerCurrent(current, exerciseLogic, answer, rtMs, helps, decision);
      const res = next.results[current.pos];
      stateRef.current = next;
      setState(next);
      setExcluded(null);
      if (!res) return;
      if (modeRef.current.feedback === 'end') {
        setSaved((n) => n + 1);
        goNext.current();
      } else {
        // Rückmeldung zum Hören und Fühlen; bei 5, 10, 20 … in Folge ein eigener Serien-Klang.
        const correct = res.evaluation.correct;
        const milestone = correct && streakPraise(streakAt(next)) !== null;
        playCue(correct ? (milestone ? 'cueStreak' : 'cueRight') : 'cueWrong');
        haptic(correct ? (milestone ? 'streak' : 'right') : 'wrong');
      }
      const { type, courseId } = metaRef.current;
      const config = partFor(current, answeredSlot).config;
      const card = {
        rating: ratingFor({
          correct: res.evaluation.correct,
          rtMs,
          thresholdMs: exerciseLogic(answeredSlot.exercise).rtThresholdMs(answeredSlot.q),
          helps: totalHelps(helps),
          replays: helps.replays + helps.slower + helps.arpeggio,
          // Viel Hin und Her vor „Prüfen“: kommt früher wieder (D-137).
          certainty: res.decision?.certainty,
        }),
        // Neue Karten entstehen nur in Lektionen, Springen-Tests und der Einstufung
        // (das Tagestraining fragt sie ab).
        create: type === 'lesson' || type === 'jump' || type === 'placement',
        courseId: courseId ?? null,
        params: config.params ?? null,
      };
      void (async () => {
        const id = await sessionId.current;
        if (id === null) return;
        await recordAttempt(
          {
            at: Date.now(),
            sessionId: id,
            exercise: answeredSlot.exercise,
            item: answeredSlot.q.item,
            question: answeredSlot.q,
            answer,
            correct: res.evaluation.correct,
            score: res.evaluation.score,
            rtMs,
            helps,
            confusion: res.evaluation.confusion ?? null,
            retry: answeredSlot.retryOf !== null,
            ...(res.decision
              ? {
                  changes: res.decision.changes,
                  certainty: res.decision.certainty,
                  wavered: res.decision.wavered,
                }
              : {}),
          },
          card,
        ).catch((error: unknown) => {
          console.error('Antwort konnte nicht gespeichert werden', error);
        });
      })();
    },
    [],
  );

  const onNext = useCallback(() => {
    const next = advance(stateRef.current);
    if (next === stateRef.current) return;
    stateRef.current = next;
    setState(next);
    if (next.phase === 'done' && !finished.current) {
      finished.current = true;
      forgetUnfinished();
      const summary = summarize(next);
      void closeSession(summary).then((id) =>
        onFinish({ state: next, summary, sessionId: id, timedOut: false }),
      );
      return;
    }
    window.scrollTo({ top: 0 });
  }, [closeSession, forgetUnfinished, onFinish]);

  useEffect(() => {
    goNext.current = onNext;
  });

  /** Zeit abgelaufen: mit dem bisherigen Stand beenden, offene Fragen zählen nicht. */
  const onTimeUp = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    forgetUnfinished();
    const current = stateRef.current;
    const summary = summarize(current);
    void closeSession(summary).then((id) =>
      onFinish({ state: current, summary, sessionId: id, timedOut: true }),
    );
  }, [closeSession, forgetUnfinished, onFinish]);

  /** Beendet die Sitzung regulär (alle Fragen beantwortet oder keine mehr übrig). */
  const finishNow = useCallback(
    (done: SessionState) => {
      if (finished.current) return;
      finished.current = true;
      forgetUnfinished();
      const summary = summarize(done);
      void closeSession(summary).then((id) =>
        onFinish({ state: done, summary, sessionId: id, timedOut: false }),
      );
    },
    [closeSession, forgetUnfinished, onFinish],
  );

  // Weitergemacht, nachdem schon alles beantwortet war: gleich zum Ergebnis.
  useEffect(() => {
    if (stateRef.current.phase === 'done' && resumeRef.current?.from) {
      finishNow(stateRef.current);
    }
  }, [finishNow]);

  const excludeCurrent = useCallback(() => {
    const before = stateRef.current;
    const current = currentSlot(before);
    if (!exclude || !current) return;
    const after = dropExercise(before, current.exercise);
    stateRef.current = after;
    setState(after);
    // Nur wenn die offene Frage wegfällt, kommt eine neue (nach einer Antwort bleibt sie stehen).
    if (before.phase === 'question') setRevision((r) => r + 1);
    setExcluded({ exercise: current.exercise, before, after });
    exclude.onExclude(current.exercise);
    if (after.phase === 'done') finishNow(after);
  }, [exclude, finishNow]);

  const undoExclude = useCallback(() => {
    if (!exclude || !excluded) return;
    // Noch nichts weiter beantwortet: Die Fragen kommen zurück, sonst nur die Einstellung.
    if (stateRef.current === excluded.after && !finished.current) {
      stateRef.current = excluded.before;
      setState(excluded.before);
      if (excluded.before.phase === 'question') setRevision((r) => r + 1);
    }
    exclude.onUndo(excluded.exercise);
    setExcluded(null);
  }, [exclude, excluded]);

  const quit = useCallback(() => {
    setQuitOpen(false);
    if (!finished.current) {
      finished.current = true;
      void closeSession(null);
    }
    onQuit();
  }, [closeSession, onQuit]);

  // Richtige Antworten in Folge: mit Rückmeldung einschließlich dieser Frage, sonst bis zur
  // vorigen. Bei Prüfungen (Rückmeldung erst am Ende) bleibt die Serie verborgen.
  const combo =
    mode.feedback === 'end'
      ? 0
      : result
        ? streakAt(state)
        : state.pos > 0
          ? streakAt(state, state.pos - 1)
          : 0;

  const willRetry =
    result !== null &&
    !result.evaluation.correct &&
    state.spec.retryWrong &&
    slot?.retryOf === null;

  return (
    <div className="flex flex-col gap-6 short:gap-3">
      <FocusHeader
        title={title}
        subtitle={
          stage === 'hearing'
            ? t('session.hearing.title')
            : partLabel
              ? t('exam.partProgress', {
                  part: partLabel,
                  current,
                  total,
                })
              : t('session.progress', { current, total })
        }
        closeLabel={t('session.quit')}
        onClose={() => setQuitOpen(true)}
        below={
          <div className="mt-3 flex items-center gap-3 short:mt-1.5">
            <ProgressBar
              className="flex-1"
              size="lg"
              glow={combo >= STREAK_MIN}
              value={stage === 'hearing' ? 0 : done}
              max={Math.max(1, total)}
              label={t('session.progressLabel')}
              valueText={t('session.progressValue', { done, total })}
            />
            {/* Serie: ab drei richtigen in Folge steht die Flamme mit der Zahl am Balken. */}
            {combo >= STREAK_MIN ? (
              <span
                key={combo}
                className="ohrwerk-pop -my-1 inline-flex items-center gap-0.5 text-sm font-bold text-warning tabular-nums"
              >
                <Flame aria-hidden="true" className="size-4" />
                {combo}
                <span className="sr-only">{t('session.streak', { count: combo })}</span>
              </span>
            ) : null}
          </div>
        }
      >
        {mode.timeLimitMs !== null ? (
          <Countdown limitMs={mode.timeLimitMs} onTimeUp={onTimeUp} />
        ) : (
          <Elapsed />
        )}
      </FocusHeader>

      {mode.feedback === 'end' ? (
        <p className="sr-only" aria-live="polite">
          {saved > 0 ? t('exam.saved', { count: saved }) : ''}
        </p>
      ) : null}

      {rules && stage === 'questions' && done === 0 && !result ? (
        <Notice tone="info">{rules}</Notice>
      ) : null}

      {exclude && excluded ? (
        <div
          role="status"
          className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card bg-surface-2 py-2 pr-2 pl-4"
        >
          <EyeOff aria-hidden="true" className="size-5 shrink-0 text-muted" />
          <p className="min-w-0 flex-1 basis-48 py-1 text-sm">
            {t('daily.excluded', { topic: exclude.label(excluded.exercise) })}
          </p>
          <Button size="sm" icon={<Undo2 />} onClick={undoExclude}>
            {t('daily.undo')}
          </Button>
        </div>
      ) : null}

      {stage === 'hearing' && hearing ? (
        <HearingPhase
          exercise={hearing.exercise}
          items={hearing.items}
          onDone={() => setStage('questions')}
        />
      ) : null}

      {stage === 'questions' && slot ? (
        <QuestionView
          key={`${String(state.pos)}:${String(revision)}`}
          slot={slot}
          config={part?.config ?? partFor(state, slot).config}
          spec={state.spec}
          maxReplays={part ? partMaxReplays(state.spec, part) : state.spec.maxReplays}
          {...(part?.prepSeconds ? { prepSeconds: part.prepSeconds } : {})}
          result={result}
          streak={result ? streakAt(state) : 0}
          position={state.pos}
          willRetry={willRetry}
          autoAdvance={autoAdvance}
          tips={mode.feedback === 'immediate'}
          onAnswer={onAnswer}
          onNext={onNext}
        />
      ) : null}

      {exclude && stage === 'questions' && slot ? (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={excludeCurrent}
            className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-control px-3 py-1 text-left text-sm text-muted underline-offset-4 transition-colors hover:text-fg hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <EyeOff aria-hidden="true" className="size-4 shrink-0" />
            {t('daily.exclude', { topic: exclude.label(slot.exercise) })}
          </button>
        </div>
      ) : null}

      <Dialog
        open={quitOpen}
        onClose={() => setQuitOpen(false)}
        title={quitTitle ?? t('session.quitTitle')}
        footer={
          <>
            <Button onClick={() => setQuitOpen(false)}>{t('session.keepGoing')}</Button>
            <Button variant="danger" onClick={quit}>
              {t('session.quit')}
            </Button>
          </>
        }
      >
        <p>{quitText}</p>
        {resume && resumable(state) ? (
          <p className="mt-3">
            {t(resume.kind === 'daily' ? 'session.quitResumeToday' : 'session.quitResume', {
              current: Math.min(done + 1, total),
            })}
          </p>
        ) : null}
      </Dialog>
    </div>
  );
}
