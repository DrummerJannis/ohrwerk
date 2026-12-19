import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { t } from '@/content/i18n';
import { finishSession, recordAttempt, startSession, type SessionMeta } from '@/data/repos';
import { exerciseLogic } from '@/exercises/registry';
import { ratingFor } from '@/learning/srs/srs';
import {
  advance,
  answerCurrent,
  createSession,
  currentResult,
  currentSlot,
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
import { Button, Dialog, IconButton, Notice, ProgressBar } from '@/ui/components';
import { cx } from '@/ui/cx';
import { useWakeLock } from '@/ui/hooks/useWakeLock';
import { PAGE_TITLE_ID } from '@/ui/layout/PageHeader';
import { windowTitle } from '@/ui/layout/window-title';
import { HearingPhase } from './HearingPhase';
import { QuestionView } from './QuestionView';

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
    <span aria-hidden="true" className="w-12 text-right text-sm text-muted tabular-nums">
      {clock(Math.floor((now - start) / 1000))}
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
          'rounded-full px-2.5 py-0.5 text-sm font-medium tabular-nums',
          lastMinute ? 'bg-warning-soft text-warning' : 'bg-surface-2 text-fg',
        )}
      >
        {clock(left)}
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
}: SessionScreenProps) {
  const autoAdvance = useSettings((s) => s.autoAdvance);
  const [state, setState] = useState(() => {
    // Gesangsübungen liegen im gemessenen Stimmumfang.
    const voiceRange = currentSettings().voiceRange;
    return createSession(voiceRange ? { ...spec, voiceRange } : spec, exerciseLogic);
  });
  const [stage, setStage] = useState<'hearing' | 'questions'>(() =>
    hearing && hearing.items.length > 0 ? 'hearing' : 'questions',
  );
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

  useWakeLock(true);

  useEffect(() => {
    stateRef.current = state;
  });

  useEffect(() => {
    document.title = windowTitle(title);
  }, [title]);

  const closeSession = useCallback(async (outcome: SessionSummary | null) => {
    const id = await sessionId.current;
    if (id === null) return null;
    const partial = outcome ?? summarize(stateRef.current);
    await finishSession(id, {
      questions: partial.answered,
      correct: partial.correct,
      accuracy: partial.answered > 0 ? partial.accuracy : null,
      passed: outcome ? outcome.passed : null,
    }).catch(() => undefined);
    return id;
  }, []);

  // Sitzung beim Start anlegen; beim Verlassen der Seite (ohne Ende) als abgebrochen schließen.
  // Der verzögerte Abschluss übersteht das doppelte Einhängen im Strict Mode.
  useEffect(() => {
    if (pendingCleanup.current !== null) {
      window.clearTimeout(pendingCleanup.current);
      pendingCleanup.current = null;
    }
    sessionId.current ??= startSession(meta).catch(() => null);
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

  const onAnswer = useCallback((answer: unknown, rtMs: number | null, helps: Helps) => {
    const current = stateRef.current;
    const answeredSlot = currentSlot(current);
    // Doppelte Antworten (z. B. Taste und Klick gleichzeitig) nur einmal werten.
    if (!answeredSlot || current.phase !== 'question') return;
    const next = answerCurrent(current, exerciseLogic, answer, rtMs, helps);
    const res = next.results[current.pos];
    stateRef.current = next;
    setState(next);
    if (!res) return;
    if (modeRef.current.feedback === 'end') {
      setSaved((n) => n + 1);
      goNext.current();
    } else {
      playCue(res.evaluation.correct ? 'cueRight' : 'cueWrong');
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
        },
        card,
      ).catch(() => undefined);
    })();
  }, []);

  const onNext = useCallback(() => {
    const next = advance(stateRef.current);
    if (next === stateRef.current) return;
    stateRef.current = next;
    setState(next);
    if (next.phase === 'done' && !finished.current) {
      finished.current = true;
      const summary = summarize(next);
      void closeSession(summary).then((id) =>
        onFinish({ state: next, summary, sessionId: id, timedOut: false }),
      );
      return;
    }
    window.scrollTo({ top: 0 });
  }, [closeSession, onFinish]);

  useEffect(() => {
    goNext.current = onNext;
  });

  /** Zeit abgelaufen: mit dem bisherigen Stand beenden, offene Fragen zählen nicht. */
  const onTimeUp = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const current = stateRef.current;
    const summary = summarize(current);
    void closeSession(summary).then((id) =>
      onFinish({ state: current, summary, sessionId: id, timedOut: true }),
    );
  }, [closeSession, onFinish]);

  const quit = useCallback(() => {
    setQuitOpen(false);
    if (!finished.current) {
      finished.current = true;
      void closeSession(null);
    }
    onQuit();
  }, [closeSession, onQuit]);

  const willRetry =
    result !== null &&
    !result.evaluation.correct &&
    state.spec.retryWrong &&
    slot?.retryOf === null;

  return (
    <div className="flex flex-col gap-6 short:gap-3">
      <header className="sticky top-[env(safe-area-inset-top)] z-20 -mx-4 -mt-4 border-b border-border bg-canvas/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-10 lg:-mt-8 lg:px-10 short:py-1.5">
        <div className="flex items-center gap-3">
          <IconButton
            label={t('session.quit')}
            icon={<X />}
            variant="ghost"
            onClick={() => setQuitOpen(true)}
          />
          <div className="min-w-0 flex-1">
            <h1
              id={PAGE_TITLE_ID}
              tabIndex={-1}
              className="truncate text-base font-semibold outline-none"
            >
              {title}
            </h1>
            <p className="truncate text-sm text-muted tabular-nums">
              {stage === 'hearing'
                ? t('session.hearing.title')
                : partLabel
                  ? t('exam.partProgress', {
                      part: partLabel,
                      current,
                      total,
                    })
                  : t('session.progress', { current, total })}
            </p>
          </div>
          {mode.timeLimitMs !== null ? (
            <Countdown limitMs={mode.timeLimitMs} onTimeUp={onTimeUp} />
          ) : (
            <Elapsed />
          )}
        </div>
        <ProgressBar
          className="mt-3 short:mt-1.5"
          value={stage === 'hearing' ? 0 : done}
          max={Math.max(1, total)}
          label={t('session.progressLabel')}
          valueText={t('session.progressValue', { done, total })}
        />
      </header>

      {mode.feedback === 'end' ? (
        <p className="sr-only" aria-live="polite">
          {saved > 0 ? t('exam.saved', { count: saved }) : ''}
        </p>
      ) : null}

      {rules && stage === 'questions' && done === 0 && !result ? (
        <Notice tone="info">{rules}</Notice>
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
          key={state.pos}
          slot={slot}
          config={part?.config ?? partFor(state, slot).config}
          spec={state.spec}
          maxReplays={part ? partMaxReplays(state.spec, part) : state.spec.maxReplays}
          {...(part?.prepSeconds ? { prepSeconds: part.prepSeconds } : {})}
          result={result}
          streak={result ? streakAt(state) : 0}
          willRetry={willRetry}
          autoAdvance={autoAdvance}
          onAnswer={onAnswer}
          onNext={onNext}
        />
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
      </Dialog>
    </div>
  );
}
