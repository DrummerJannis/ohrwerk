import { AudioLines, Lightbulb, Play, Snail, Target, Timer, Waves } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AbSide } from '@/audio/effects';
import { appendMusical, musicalLength, type Musical } from '@/audio/plan';
import { hearingTips } from '@/content/hearing-tips';
import { t } from '@/content/i18n';
import { soundTrait } from '@/content/sound-traits';
import type { ChordsQuestion } from '@/exercises/by-ear/chords';
import { leadSheet } from '@/exercises/by-ear/lead-sheet';
import { isHandsAnswer, type MelodyQuestion } from '@/exercises/by-ear/melody';
import { parseIntervalItem } from '@/exercises/intervals/items';
import { exerciseLogic } from '@/exercises/registry';
import {
  NO_HELPS,
  type Helps,
  type SessionSpec,
  type Slot,
  type SlotResult,
} from '@/exercises/runner/session';
import {
  dictationReview,
  isMelodyAnswer,
  type MelodyAnswer,
  type MelodyDictationQuestion,
} from '@/exercises/melody/dictation';
import {
  answerRhythm,
  cellFitsAt,
  type RhythmDictationQuestion,
} from '@/exercises/rhythm/dictation';
import { isTapAnswer } from '@/exercises/rhythm/tapping';
import { isSingAnswer } from '@/exercises/sing/shared';
import type { Decision } from '@/learning/certainty';
import { answerModeOf, type ExerciseConfig } from '@/exercises/types';
import { useSettings } from '@/state/settings-store';
import { nextSlot } from '@/theory/rhythm';
import { useEngine } from '@/ui/audio/use-audio';
import { Button, Kbd } from '@/ui/components';
import { cx } from '@/ui/cx';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { ChainAnswer } from './ChainAnswer';
import { ChoiceAnswer } from './ChoiceAnswer';
import { CheckBar } from './CheckBar';
import { FeedbackPanel, type SoundTraitLine } from './FeedbackPanel';
import { PrepTimer } from './PrepTimer';
import { answerIndexForCode, isDebug, isShortcutEvent, targetHandlesActivation } from './keys';
import { keyboardViewOf } from './keyboard-view';
import { ChordsInput } from './ChordsInput';
import { HandsInput } from './HandsInput';
import { KeyboardAnswer } from './KeyboardAnswer';
import { LeadSheetReview } from './LeadSheetReview';
import { MelodyInput } from './MelodyInput';
import { useLabeler } from './labels';
import { questionSpeller } from './spelling';
import { usePlayer } from './use-player';
import { RhythmBuilder } from './RhythmBuilder';
import { TapAnswer } from './TapAnswer';
import { Notation } from '@/ui/notation/Notation';
import { choiceModes, hash32, keyMode } from '@/ui/figures/chladni';
import { SoundPlate } from '@/ui/figures/SoundPlate';
import { plateWaves } from './plate-waves';
import { SingAnswer } from '@/ui/sing/SingAnswer';

/** Gegebene Antwort als Tastenliste (eine Taste oder ein Akkord). */
function answerKeys(answer: unknown): number[] {
  if (typeof answer === 'number') return [answer];
  return Array.isArray(answer) ? answer.filter((a): a is number => typeof a === 'number') : [];
}

/** Teile einer zusammengesetzten Antwort: Noten aller Stimmen, Töne beider Hände oder aller Akkorde. */
function answerParts(value: unknown): number {
  if (isMelodyAnswer(value)) return value.voices.reduce((n, v) => n + v.length, 0);
  if (isHandsAnswer(value)) return value.melody.length + value.bass.length;
  if (Array.isArray(value)) {
    return value.reduce<number>((n, v) => n + (Array.isArray(v) ? v.length : 1), 0);
  }
  return 1;
}

/** Pause vor dem automatischen Abspielen einer neuen Frage. */
const AUTOPLAY_DELAY_MS = 350;
/** Nach einer richtigen Antwort automatisch weiter (Einstellung „Automatisch weiter“). */
export const AUTO_ADVANCE_MS = 1200;
/** Pause zwischen Antwort und Auflösung (z. B. Tonstufe → Grundton). */
const AFTER_ANSWER_DELAY_MS = 300;
/** Nach einer Auflösung: kurz nachklingen lassen, dann automatisch weiter. */
const AFTER_RESOLUTION_MS = 500;
/** Nach einem Fehler: Rückmeldeklang ausklingen lassen, dann die Lösung einmal vorspielen. */
const SOLUTION_REPLAY_DELAY_MS = 750;
/** Nur kurze Klänge spielen von selbst (Sekunden); lange Melodien bleiben auf Knopfdruck. */
const SOLUTION_REPLAY_MAX_S = 4.5;
/** „Unterschied hören“: Pause zwischen deiner und der richtigen Antwort. */
const COMPARE_GAP_MS = 600;

type PlayKind = 'first' | 'replay' | 'slower' | 'arpeggio';

const TIP_ID = 'hearing-tip';

/** „Hörtipp“: blättert durch die Tipps der Übungsart (Taste H). */
function TipButton({ open, more, onClick }: { open: boolean; more: boolean; onClick: () => void }) {
  return (
    <Button
      size="sm"
      variant="ghost"
      icon={<Lightbulb />}
      onClick={onClick}
      aria-expanded={open}
      aria-controls={open ? TIP_ID : undefined}
      aria-keyshortcuts="H"
    >
      {open && more ? t('session.hearingTipMore') : t('session.hearingTip')}
    </Button>
  );
}

/**
 * Der aufgeschlagene Tipp: leise unter den Werkzeugen, ohne die Frage zu verdecken. Eine
 * unsichtbare Ansage liest jeden neuen Tipp vor (sie steht außerhalb des Flusses).
 */
function TipLine({ tip }: { tip: string | undefined }) {
  return (
    <>
      {tip ? (
        <p
          key={tip}
          id={TIP_ID}
          className="ohrwerk-enter flex max-w-md items-start gap-2 text-left text-sm text-pretty"
        >
          <Lightbulb aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
          <span>{tip}</span>
        </p>
      ) : null}
      <span className="sr-only" aria-live="polite">
        {tip ?? ''}
      </span>
    </>
  );
}

export interface QuestionViewProps {
  slot: Slot;
  config: ExerciseConfig;
  spec: SessionSpec;
  /** Höchstzahl „Nochmal“ für diese Frage (aus Sitzung oder Prüfungsteil); null = unbegrenzt. */
  maxReplays: number | null;
  /** Vorbereitungszeit in Sekunden (Vom-Blatt-Singen in Prüfungen). */
  prepSeconds?: number;
  result: SlotResult | null;
  /** Richtige Antworten in Folge einschließlich dieser (nur mit Ergebnis). */
  streak?: number;
  /** Position in der Sitzung (wählt das Lob in der Rückmeldung). */
  position?: number;
  willRetry: boolean;
  autoAdvance: boolean;
  /** Hörtipps anbieten (in Prüfungen aus). */
  tips?: boolean;
  /** Antwort mit Reaktionszeit, Hilfen und (bei „Prüfen“) den Umentscheidungen davor (D-137). */
  onAnswer: (answer: unknown, rtMs: number | null, helps: Helps, decision: Decision | null) => void;
  onNext: () => void;
}

/** Eine Frage: abspielen, Hilfen, Antwort und Rückmeldung. Wird pro Frage neu aufgebaut. */
export function QuestionView({
  slot,
  config,
  spec,
  maxReplays,
  prepSeconds,
  result,
  streak = 0,
  position = 0,
  willRetry,
  autoAdvance,
  tips: tipsEnabled = true,
  onAnswer,
  onNext,
}: QuestionViewProps) {
  const { q, exercise } = slot;
  const logic = exerciseLogic(exercise);
  const mode = answerModeOf(logic, q);
  const labeler = useLabeler();
  const names = useNoteNames();
  const engine = useEngine();
  const player = usePlayer();
  const playback = useMemo(() => logic.playback(q), [logic, q]);
  // Tontechnik: A/B-Vergleich statt einfachem Abspielen.
  const ab = playback.ab;
  // Wissensfragen (z. B. Tasten benennen) klingen erst nach der Antwort.
  const listening = playback.autoPlay !== false;
  const keyboardView = useMemo(() => keyboardViewOf(exercise, q, names), [exercise, q, names]);
  // Gewählte Töne heißen wie in der Lösung: gis in a-Moll, eis in Cis-Dur (D-173).
  const noteOf = useMemo(() => {
    const spell = questionSpeller(exercise, q);
    return (midi: number) => names.note(spell(midi));
  }, [exercise, q, names]);
  // Fragen mit Akkorden zeigen nach dem Prüfen, wie man sie aufschreibt (D-170).
  const lead = useMemo(
    () =>
      exercise === 'byEar.melody' && (mode === 'hands' || mode === 'melody')
        ? leadSheet(q as MelodyQuestion)
        : null,
    [exercise, mode, q],
  );
  const choices = useMemo(
    () =>
      mode === 'keyboard' ||
      mode === 'chord' ||
      mode === 'melody' ||
      mode === 'tap' ||
      mode === 'notation' ||
      mode === 'sing' ||
      mode === 'hands' ||
      mode === 'chords'
        ? []
        : logic.choices(config, q).map((value) => ({
            value,
            label: labeler.choice(exercise, value, q),
          })),
    [mode, logic, config, q, labeler, exercise],
  );
  const solution = useMemo(() => logic.solution(q), [logic, q]);
  // Klangfigur der Lösung: bei Auswahlfragen dieselbe wie auf dem richtigen Antwortknopf.
  const figureKey = typeof solution === 'string' ? solution : q.item;
  const figureModes = useMemo(() => choiceModes(choices.map((c) => c.value)), [choices]);
  const plateFigure = figureModes.get(figureKey) ?? keyMode(figureKey);
  const plateSeed = useMemo(() => hash32(`${q.item}:${exercise}`), [q.item, exercise]);
  // Toneinsätze als Wellen auf der Platte, nur soweit sie nichts von der Lösung verraten.
  const waves = plateWaves(exercise);
  const platePulses = useMemo(() => {
    const pulses = player.pulses;
    if (!pulses || waves === 'none') return null;
    return waves === 'start' ? { ...pulses, onsets: pulses.onsets.slice(0, 1) } : pulses;
  }, [player.pulses, waves]);
  const medallionRef = useRef<HTMLSpanElement>(null);
  const questionScore = useMemo(() => logic.notation?.(q) ?? null, [logic, q]);
  const rhythmQ = mode === 'rhythm' ? (q as RhythmDictationQuestion) : null;
  const melodyQ = mode === 'notation' ? (q as MelodyDictationQuestion) : null;
  const tapTask = useMemo(
    () => (mode === 'tap' ? (logic.tapTask?.(q) ?? null) : null),
    [mode, logic, q],
  );
  const singTask = useMemo(
    () => (mode === 'sing' ? (logic.singTask?.(q) ?? null) : null),
    [mode, logic, q],
  );
  const [debug] = useState(isDebug);
  const replaySolution = useSettings((s) => s.replaySolution);
  // Hörtipps: Strategien für diese Übungsart (verraten nie die Antwort, zählen nicht als Hilfe).
  const tips = useMemo(
    () =>
      tipsEnabled ? hearingTips(exercise, parseIntervalItem(q.item)?.direction === 'harmonic') : [],
    [tipsEnabled, exercise, q.item],
  );
  const [tipIndex, setTipIndex] = useState<number | null>(null);
  const nextTip = useCallback(() => {
    if (tips.length === 0) return;
    setTipIndex((i) => (i === null ? 0 : (i + 1) % tips.length));
  }, [tips.length]);

  const [helps, setHelps] = useState<Helps>(NO_HELPS);
  const [played, setPlayed] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState<readonly number[]>([]);
  const [chain, setChain] = useState<string[]>([]);
  /** Melodiediktat: vollständige Eingabe (alle Takte voll) oder null. */
  const [written, setWritten] = useState<MelodyAnswer | null>(null);
  /** Zwei Hände oder Akkordfolge: vollständige Antwort aus der Eingabe oder null. */
  const [built, setBuilt] = useState<unknown>(null);
  /**
   * Umentscheidungen vor „Prüfen“ (D-137): zurückgenommene oder ausgetauschte Eingaben. Bei einer
   * einzelnen Taste merkt sich die Frage auch die verworfenen Tasten.
   */
  const [changes, setChanges] = useState(0);
  /** Vollständige Antworten, die vor „Prüfen“ wieder verworfen wurden (D-137). */
  const [abandoned, setAbandoned] = useState<readonly unknown[]>([]);
  const revise = useCallback((count: number) => {
    if (count > 0) setChanges((c) => c + count);
  }, []);
  const [interacted, setInteracted] = useState(false);
  /** Die Auflösung nach der Antwort ist verklungen (oder wurde übersprungen). */
  const [afterDone, setAfterDone] = useState(false);
  const rtStart = useRef<number | null>(null);
  /** Zählt jedes Abspielen: Geplante Klänge (Vergleich, Lösung) spielen nur, wenn nichts dazwischenkam. */
  const playGeneration = useRef(0);
  const pendingTimer = useRef<number | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const leadRef = useRef<HTMLElement>(null);
  // Antwort mit eigener Fläche und „Prüfen“-Leiste (Klaviatur, Bausteine, Noten …): Am Handy
  // wird die Klangplatte kleiner. Dann muss die Seite beim Start weniger weit rollen, damit die
  // Antwort ganz über der Leiste steht, und die Platte bleibt öfter im Bild (D-161).
  const dock = mode !== 'choice' && mode !== 'tap' && mode !== 'sing';

  const answered = result !== null;
  const replaysUsed = helps.replays + helps.slower + helps.arpeggio;
  const canReplay = answered || maxReplays === null || replaysUsed < maxReplays;
  const replaysLeft =
    !answered && maxReplays !== null ? Math.max(0, maxReplays - replaysUsed) : null;
  // Name des Abspielknopfs: auf der Klangplatte und am Handy auch in der Leiste unten.
  const plateLabel =
    replaysLeft !== null && played
      ? t('session.replaysLeft', { count: replaysLeft })
      : played
        ? t('session.replay')
        : t('session.play');

  const cancelPending = useCallback(() => {
    playGeneration.current += 1;
    if (pendingTimer.current !== null) window.clearTimeout(pendingTimer.current);
    pendingTimer.current = null;
  }, []);

  const playMusical = useCallback(
    (musical: Musical, options: { slower?: boolean; arpeggiate?: boolean } = {}) => {
      cancelPending();
      return player.play(musical, { voice: q.voice, tempo: playback.tempo, ...options });
    },
    [cancelPending, player, q.voice, playback.tempo],
  );

  /** Spielt `musical` nach `delayMs`, außer es wurde inzwischen etwas anderes abgespielt. */
  const playLater = useCallback(
    (musical: Musical, delayMs: number) => {
      const generation = playGeneration.current;
      if (pendingTimer.current !== null) window.clearTimeout(pendingTimer.current);
      pendingTimer.current = window.setTimeout(() => {
        pendingTimer.current = null;
        if (generation === playGeneration.current) playMusical(musical);
      }, delayMs);
    },
    [playMusical],
  );

  // Beim Verlassen der Frage: nichts Geplantes mehr abspielen.
  useEffect(() => cancelPending, [cancelPending]);

  /** Reaktionszeit ab dem Ende des ersten vollständigen Abspielens. */
  const startRtOnEnd = useCallback((finished: Promise<'ended' | 'cancelled'>) => {
    void finished.then((reason) => {
      if (reason === 'ended' && rtStart.current === null) rtStart.current = performance.now();
    });
  }, []);

  const { playAB, switchSide, prepare } = player;

  // Vergleich vorbereiten, sobald Ton läuft: Dann startet das Vorspielen ohne Wartezeit.
  useEffect(() => {
    if (ab && engine) prepare(ab);
  }, [ab, engine, prepare]);

  const playMain = useCallback(
    (kind: PlayKind) => {
      if (kind !== 'first' && !canReplay) return;
      if (!listening && !answered) return;
      if (ab) {
        if (kind === 'slower' || kind === 'arpeggio') return;
        cancelPending();
        const pending = playAB(ab);
        setPlayed(true);
        if (!answered && kind === 'replay') setHelps((h) => ({ ...h, replays: h.replays + 1 }));
        if (answered) setInteracted(true);
        void pending.then((handle) => {
          if (handle) startRtOnEnd(handle.finished);
        });
        return;
      }
      // Störtöne (z. B. beim absoluten Hören) nur beim ersten Abspielen.
      const musical =
        kind === 'first' && playback.prelude
          ? appendMusical(playback.prelude, playback.main)
          : playback.main;
      const handle = playMusical(musical, {
        slower: kind === 'slower',
        arpeggiate: kind === 'arpeggio',
      });
      if (!handle) return;
      setPlayed(true);
      if (!answered && kind !== 'first') {
        setHelps((h) => ({
          ...h,
          replays: h.replays + (kind === 'replay' ? 1 : 0),
          slower: h.slower + (kind === 'slower' ? 1 : 0),
          arpeggio: h.arpeggio + (kind === 'arpeggio' ? 1 : 0),
        }));
      }
      if (answered) setInteracted(true);
      startRtOnEnd(handle.finished);
    },
    [
      ab,
      answered,
      canReplay,
      cancelPending,
      listening,
      playAB,
      playMusical,
      playback.main,
      playback.prelude,
      startRtOnEnd,
    ],
  );

  /**
   * A/B-Schalter: schaltet einen laufenden Vergleich um (zählt nicht als Wiederholung) oder
   * startet freies Hören ab dieser Seite.
   */
  const chooseSide = useCallback(
    (side: AbSide) => {
      if (!ab) return;
      if (answered) setInteracted(true);
      if (switchSide(side)) return;
      if (!canReplay) return;
      const pending = playAB(ab, { side });
      if (!answered && played) setHelps((h) => ({ ...h, replays: h.replays + 1 }));
      setPlayed(true);
      void pending.then((handle) => {
        if (handle) startRtOnEnd(handle.finished);
      });
    },
    [ab, answered, canReplay, playAB, played, startRtOnEnd, switchSide],
  );

  // Tappen gestartet: Das automatische Vorspielen darf die Aufnahme nicht abbrechen.
  const markPlayed = useCallback(() => setPlayed(true), []);

  const playReference = useCallback(() => {
    if (!playback.reference) return;
    if (!playMusical(playback.reference)) return;
    if (!answered) setHelps((h) => ({ ...h, reference: h.reference + 1 }));
    else setInteracted(true);
  }, [answered, playMusical, playback.reference]);

  // Neue Frage: automatisch abspielen, sobald Ton verfügbar ist.
  useEffect(() => {
    if (!listening || !engine || played || answered) return;
    const timer = window.setTimeout(() => playMain('first'), AUTOPLAY_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [listening, engine, played, answered, playMain]);

  // Wissensfragen: Die Reaktionszeit läuft ab dem Erscheinen der Frage.
  useEffect(() => {
    if (!listening && rtStart.current === null) rtStart.current = performance.now();
  }, [listening]);

  const submit = useCallback(
    (answer: unknown, decision: Decision | null = null) => {
      if (answered) return;
      const rtMs =
        rtStart.current !== null
          ? Math.round(performance.now() - rtStart.current)
          : played
            ? 0
            : null;
      player.stop();
      onAnswer(answer, rtMs, helps, decision);
    },
    [answered, played, player, onAnswer, helps],
  );

  // Nach der Antwort: Fokus auf „Weiter“, bei richtiger Antwort ggf. automatisch weiter.
  useEffect(() => {
    if (!result) return;
    nextRef.current?.focus({ preventScroll: true });
  }, [result]);

  // Nach der Antwort: Auflösung automatisch abspielen (einmal).
  const afterAnswer = playback.afterAnswer;
  useEffect(() => {
    if (!result || !afterAnswer) return;
    const timer = window.setTimeout(() => {
      const handle = playMusical(afterAnswer);
      if (!handle) {
        setAfterDone(true);
        return;
      }
      void handle.finished.then(() => setAfterDone(true));
    }, AFTER_ANSWER_DELAY_MS);
    return () => window.clearTimeout(timer);
    // Nur beim Wechsel zu „beantwortet“, nicht bei jedem neuen Abspieler.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result !== null, afterAnswer]);

  // Nach einem Fehler: die Lösung einmal von selbst vorspielen (Einstellung, nur kurze Klänge).
  // So hört man den richtigen Klang, während der richtige Name dasteht.
  const wrong = result !== null && !result.evaluation.correct;
  useEffect(() => {
    if (!wrong || !replaySolution || !listening || ab || afterAnswer) return;
    if (mode === 'sing' || mode === 'tap') return;
    const musical = playback.solution ?? playback.main;
    const seconds = (musicalLength(musical) * 60) / playback.tempo;
    if (seconds > SOLUTION_REPLAY_MAX_S) return;
    playLater(musical, SOLUTION_REPLAY_DELAY_MS);
    // Nur beim Wechsel zu „falsch beantwortet“.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wrong]);

  const waitingForResolution = afterAnswer !== undefined && !afterDone;
  useEffect(() => {
    if (!result?.evaluation.correct || !autoAdvance || interacted || waitingForResolution) return;
    const delay = afterAnswer ? AFTER_RESOLUTION_MS : AUTO_ADVANCE_MS;
    const timer = window.setTimeout(onNext, delay);
    return () => window.clearTimeout(timer);
  }, [result, autoAdvance, interacted, waitingForResolution, afterAnswer, onNext]);

  // Folgen-Übungen: so viele Felder, wie die Lösung Schritte hat.
  const chainLength = mode === 'sequence' && Array.isArray(solution) ? solution.length : 0;
  // Melodie: so viele Töne, wie nach dem vorgegebenen Startton folgen.
  const melodyLength = mode === 'melody' && Array.isArray(solution) ? solution.length : 0;
  const fixedRoot = mode === 'chord' ? (keyboardView?.root ?? null) : null;
  const chordKeys = selectedKeys.filter((m) => m !== fixedRoot);
  const readyToCheck =
    mode === 'keyboard'
      ? selectedKeys.length === 1
      : mode === 'chord'
        ? chordKeys.length > 0
        : mode === 'sequence'
          ? chain.length === chainLength
          : mode === 'melody'
            ? selectedKeys.length === melodyLength
            : mode === 'rhythm' && rhythmQ
              ? answerRhythm(rhythmQ, chain) !== null
              : mode === 'notation'
                ? written !== null
                : mode === 'hands' || mode === 'chords'
                  ? built !== null
                  : false;

  /**
   * Einzeltaste: ersetzen. Akkord: an- und abwählen (der vorgegebene Grundton bleibt).
   * Melodie: der Reihe nach anhängen, bis alle Töne da sind.
   */
  const selectKey = useCallback(
    (midi: number) => {
      if (mode === 'melody') {
        setSelectedKeys((keys) => (keys.length < melodyLength ? [...keys, midi] : keys));
      } else if (mode === 'chord') {
        if (midi === fixedRoot) return;
        // Eine gewählte Taste wieder abwählen heißt: umentschieden.
        if (selectedKeys.includes(midi)) revise(1);
        setSelectedKeys((keys) =>
          keys.includes(midi) ? keys.filter((k) => k !== midi) : [...keys, midi],
        );
      } else {
        const previous = selectedKeys[0];
        if (previous !== undefined && previous !== midi) {
          revise(1);
          setAbandoned((keys) => [...keys, previous]);
        }
        setSelectedKeys([midi]);
      }
    },
    [mode, fixedRoot, melodyLength, selectedKeys, revise],
  );

  /** Akkord vom MIDI-Keyboard: ersetzt die Auswahl (der vorgegebene Grundton bleibt außen vor). */
  const selectChord = useCallback(
    (notes: number[]) => {
      const next = notes.filter((n) => n !== fixedRoot);
      revise(selectedKeys.filter((k) => !next.includes(k)).length);
      setSelectedKeys(next);
    },
    [fixedRoot, selectedKeys, revise],
  );

  /** Letzten Ton der Melodie zurücknehmen: zählt als Umentscheidung. */
  const undoKey = useCallback(() => {
    if (selectedKeys.length === 0) return;
    revise(1);
    // War die Melodie schon vollständig, war sie eine mögliche Antwort.
    if (selectedKeys.length === melodyLength) setAbandoned((a) => [...a, [...selectedKeys]]);
    setSelectedKeys((keys) => keys.slice(0, -1));
  }, [selectedKeys, melodyLength, revise]);

  /** Letzten Schritt bzw. Baustein zurücknehmen: zählt als Umentscheidung. */
  const undoStep = useCallback(() => {
    if (chain.length === 0) return;
    revise(1);
    const complete =
      mode === 'sequence'
        ? chain.length === chainLength
        : mode === 'rhythm' && rhythmQ !== null && answerRhythm(rhythmQ, chain) !== null;
    if (complete) setAbandoned((a) => [...a, [...chain]]);
    setChain((c) => c.slice(0, -1));
  }, [chain, chainLength, mode, rhythmQ, revise]);

  const check = useCallback(() => {
    // Was vor „Prüfen“ passiert ist; die Teile ordnen die Umentscheidungen ein (D-137).
    const decide = (parts: number, candidates: readonly unknown[] = []): Decision => ({
      changes,
      parts: Math.max(1, parts),
      abandoned: candidates,
    });
    const key = selectedKeys[0];
    if (mode === 'keyboard' && key !== undefined) {
      submit(
        key,
        decide(
          1,
          abandoned.filter((k) => k !== key),
        ),
      );
    }
    if (mode === 'chord' && chordKeys.length > 0) {
      submit(
        [...chordKeys].sort((a, b) => a - b),
        decide(chordKeys.length),
      );
    }
    if (mode === 'sequence' && chain.length === chainLength) {
      submit(chain, decide(chain.length, abandoned));
    }
    if (mode === 'melody' && selectedKeys.length === melodyLength) {
      submit([...selectedKeys], decide(selectedKeys.length, abandoned));
    }
    if (mode === 'rhythm' && rhythmQ && answerRhythm(rhythmQ, chain) !== null) {
      submit([...chain], decide(chain.length, abandoned));
    }
    if (mode === 'notation' && written) submit(written, decide(answerParts(written)));
    if ((mode === 'hands' || mode === 'chords') && built !== null) {
      submit(built, decide(answerParts(built)));
    }
  }, [
    mode,
    selectedKeys,
    chordKeys,
    chain,
    chainLength,
    melodyLength,
    rhythmQ,
    written,
    built,
    changes,
    abandoned,
    submit,
  ]);

  /** Rhythmus: Baustein anhängen, wenn er an die nächste Stelle passt. */
  const addCell = useCallback(
    (id: string) => {
      if (!rhythmQ) return;
      setChain((cells) => {
        const next = nextSlot(rhythmQ.rhythm.meter, cells, rhythmQ.rhythm.bars.length);
        return next && cellFitsAt(rhythmQ.rhythm.meter, next.index, id) ? [...cells, id] : cells;
      });
    },
    [rhythmQ],
  );

  // Tastenkürzel.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isShortcutEvent(event)) return;
      const activation = targetHandlesActivation(event.target);
      if (event.code === 'Space') {
        if (activation) return;
        event.preventDefault();
        playMain(played ? 'replay' : 'first');
        return;
      }
      if (event.key === 'Enter') {
        if (activation) return;
        event.preventDefault();
        if (answered) onNext();
        else check();
        return;
      }
      // Beim Aufschreiben sind Buchstaben Töne (G, A …), keine Kürzel.
      if (mode === 'notation' && /^Key[A-H]$/.test(event.code)) return;
      if (ab && (event.code === 'KeyA' || event.code === 'KeyB')) {
        event.preventDefault();
        chooseSide(event.code === 'KeyA' ? 'a' : 'b');
        return;
      }
      if (event.code === 'KeyL' && spec.allowSlower && !ab) {
        playMain('slower');
        return;
      }
      if (event.code === 'KeyA' && playback.canArpeggiate) {
        playMain('arpeggio');
        return;
      }
      if (event.code === 'KeyG') {
        playReference();
        return;
      }
      if (event.code === 'KeyH' && tips.length > 0) {
        nextTip();
        return;
      }
      if (answered) return;
      if (event.key === 'Backspace' && (mode === 'sequence' || mode === 'rhythm')) {
        event.preventDefault();
        undoStep();
        return;
      }
      if (event.key === 'Backspace' && mode === 'melody') {
        event.preventDefault();
        undoKey();
        return;
      }
      const index = answerIndexForCode(event.code);
      const choice = index >= 0 ? choices[index] : undefined;
      if (!choice) return;
      event.preventDefault();
      if (mode === 'choice') submit(choice.value);
      else if (mode === 'rhythm') addCell(choice.value);
      else if (mode === 'sequence') {
        setChain((c) => (c.length < chainLength ? [...c, choice.value] : c));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    ab,
    addCell,
    answered,
    check,
    chainLength,
    chooseSide,
    choices,
    mode,
    nextTip,
    onNext,
    playMain,
    playReference,
    playback.canArpeggiate,
    played,
    spec.allowSlower,
    submit,
    tips.length,
    undoKey,
    undoStep,
  ]);

  const evaluation = result?.evaluation ?? null;
  const answerMusical = result ? logic.answerPlayback(q, result.answer) : null;
  const correctMusical = playback.solution ?? (ab ? null : playback.main);
  // Hörmerkmale nach einem Fehler: woran man die Lösung erkennt und worin sich die eigene
  // Antwort unterscheidet.
  const traits = useMemo<SoundTraitLine[]>(() => {
    if (!evaluation || evaluation.correct) return [];
    const expected = evaluation.confusion?.expected ?? q.item;
    const lines: SoundTraitLine[] = [];
    const expectedTrait = soundTrait(expected);
    if (expectedTrait)
      lines.push({ label: labeler.item(expected), text: expectedTrait, yours: false });
    const given = evaluation.confusion?.given;
    const givenTrait = given && given !== expected ? soundTrait(given) : null;
    if (given && givenTrait)
      lines.push({ label: labeler.item(given), text: givenTrait, yours: true });
    return lines;
  }, [evaluation, q.item, labeler]);
  /** Erst die eigene, dann die richtige Antwort – der direkte Vergleich schärft das Ohr. */
  const hearDifference = useCallback(() => {
    if (!answerMusical || !correctMusical) return;
    setInteracted(true);
    const handle = playMusical(answerMusical);
    if (!handle) return;
    const generation = playGeneration.current;
    void handle.finished.then((reason) => {
      if (reason === 'ended' && generation === playGeneration.current) {
        playLater(correctMusical, COMPARE_GAP_MS);
      }
    });
  }, [answerMusical, correctMusical, playLater, playMusical]);
  const tempoNote =
    result && evaluation?.correct && spec.tempo ? (result.fast ? 'fast' : 'slow') : null;
  const tempoGoalMs = spec.tempo ? (spec.rtGoalMs ?? logic.rtThresholdMs(q)) : null;
  const partly =
    exercise === 'interval.chain' && evaluation
      ? { correct: Math.round(evaluation.score * chainLength), total: chainLength }
      : null;

  return (
    <div
      className="flex flex-col gap-6 short:gap-3"
      data-solution={debug ? JSON.stringify(solution) : undefined}
    >
      <div className="flex flex-col items-center gap-4 text-center short:gap-2">
        <p className="text-lg font-medium text-balance sm:text-xl short:text-base">
          {labeler.prompt(exercise, q)}
        </p>
        {questionScore ? (
          <Notation
            score={questionScore}
            label={t('session.noteImage')}
            className={cx('w-full', questionScore.bars.length > 4 ? 'max-w-2xl' : 'max-w-lg')}
            {...(questionScore.bars.reduce((n, b) => n + b.notes.length, 0) <= 1
              ? // Einzelne Note groß, damit sie gut lesbar ist.
                { width: questionScore.clef === 'rhythm' ? 150 : 250, scale: 1.4 }
              : {})}
          />
        ) : null}
        {slot.retryOf !== null || tempoGoalMs !== null ? (
          <div className="flex flex-wrap justify-center gap-2">
            {slot.retryOf !== null ? (
              <span className="rounded-full bg-warning-soft px-3 py-0.5 text-xs font-medium text-warning">
                {t('session.retry')}
              </span>
            ) : null}
            {tempoGoalMs !== null ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-3 py-0.5 text-xs font-medium text-accent">
                <Timer aria-hidden="true" className="size-3.5" />
                {t('session.tempoGoal', {
                  value: (tempoGoalMs / 1000).toLocaleString('de-DE', {
                    maximumFractionDigits: 1,
                  }),
                })}
              </span>
            ) : null}
          </div>
        ) : null}
        {listening ? (
          <>
            {/* Die Platte ist der Abspielknopf: Beim Hören tanzt der Sand, nach der Antwort
                legt er sich in die Figur der Lösung. */}
            <button
              type="button"
              onClick={() => playMain(played ? 'replay' : 'first')}
              disabled={!canReplay}
              aria-keyshortcuts="Space"
              aria-label={plateLabel}
              data-plate=""
              className={cx(
                'group relative flex size-48 items-center justify-center rounded-full disabled:cursor-not-allowed sm:size-56 short:size-24',
                dock && 'max-sm:size-32',
              )}
            >
              <SoundPlate
                figure={answered ? plateFigure : null}
                shiver={player.playing}
                pulses={platePulses}
                striker={medallionRef}
                seed={plateSeed}
                carry="frage"
              />
              <span
                ref={medallionRef}
                aria-hidden="true"
                className={cx(
                  'relative flex size-16 items-center justify-center rounded-full transition-[filter,transform] duration-150 group-active:scale-95 sm:size-[4.5rem] short:size-12',
                  dock && 'max-sm:size-12',
                  canReplay
                    ? 'medallion text-accent-fg group-hover:brightness-110'
                    : 'bg-surface-3 text-muted',
                )}
              >
                {player.playing ? (
                  <AudioLines className={cx('size-8 short:size-6', dock && 'max-sm:size-6')} />
                ) : (
                  <Play className={cx('ml-1 size-8 short:size-6', dock && 'max-sm:size-6')} />
                )}
              </span>
            </button>
            <p className="min-h-5 text-sm text-muted" aria-live="polite">
              {player.preparing
                ? t('session.ab.preparing')
                : player.playing
                  ? player.abSide
                    ? t('session.ab.now', { side: player.abSide.toUpperCase() })
                    : t('session.listening')
                  : replaysLeft !== null && played
                    ? t('session.replaysLeft', { count: replaysLeft })
                    : null}
              <span aria-hidden="true" className="ml-2 hidden [@media(pointer:fine)]:inline">
                <Kbd>{t('session.spaceKey')}</Kbd>
              </span>
            </p>
            {ab ? (
              <div className="flex flex-col items-center gap-2">
                <div role="group" aria-label={t('session.ab.label')} className="flex gap-3">
                  {(['a', 'b'] as const).map((side) => (
                    <button
                      key={side}
                      type="button"
                      onClick={() => chooseSide(side)}
                      disabled={!canReplay && !player.playing}
                      aria-pressed={player.abSide === side}
                      aria-keyshortcuts={side.toUpperCase()}
                      data-side={side}
                      className={cx(
                        'flex h-14 w-20 items-center justify-center rounded-control border text-2xl font-semibold transition-colors duration-150 disabled:opacity-50',
                        player.abSide === side
                          ? 'border-accent bg-accent text-accent-fg'
                          : 'border-border bg-surface-2 hover:bg-surface-3',
                      )}
                    >
                      {side.toUpperCase()}
                    </button>
                  ))}
                </div>
                <p className="max-w-sm text-sm text-pretty text-muted">{t('session.ab.hint')}</p>
              </div>
            ) : null}
            <div className="flex flex-wrap justify-center gap-2">
              {spec.allowSlower && !ab ? (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Snail />}
                  onClick={() => playMain('slower')}
                  disabled={!canReplay}
                  aria-keyshortcuts="L"
                >
                  {t('session.slower')}
                </Button>
              ) : null}
              {playback.canArpeggiate ? (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Waves />}
                  onClick={() => playMain('arpeggio')}
                  disabled={!canReplay}
                  aria-keyshortcuts="A"
                >
                  {t('session.arpeggio')}
                </Button>
              ) : null}
              {playback.reference ? (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Target />}
                  onClick={playReference}
                  aria-keyshortcuts="G"
                >
                  {t('session.reference')}
                </Button>
              ) : null}
              {tips.length > 0 ? (
                <TipButton open={tipIndex !== null} more={tips.length > 1} onClick={nextTip} />
              ) : null}
            </div>
          </>
        ) : tips.length > 0 ? (
          <TipButton open={tipIndex !== null} more={tips.length > 1} onClick={nextTip} />
        ) : null}
        {tips.length > 0 ? <TipLine tip={tipIndex !== null ? tips[tipIndex] : undefined} /> : null}
      </div>

      {/* Antwortbereich: bleibt nach der Antwort über dem Rückmeldeblatt sichtbar. */}
      <div ref={answerRef} className="flex flex-col gap-6 short:gap-3">
        {mode === 'choice' && keyboardView ? (
          <KeyboardAnswer view={keyboardView} voice={q.voice} />
        ) : null}

        {mode === 'choice' ? (
          <ChoiceAnswer
            label={t('session.answers')}
            choices={choices}
            onChoose={submit}
            wide={choices.length <= 2}
            figures={figureModes}
            marks={
              result
                ? {
                    chosen: typeof result.answer === 'string' ? [result.answer] : [],
                    correct: [String(solution)],
                  }
                : null
            }
            debugCorrect={debug ? String(solution) : null}
          />
        ) : null}

        {mode === 'melody' ? (
          <ChainAnswer
            choices={[]}
            length={melodyLength}
            values={(result ? answerKeys(result.answer) : selectedKeys).map(String)}
            onAdd={() => undefined}
            onUndo={undoKey}
            expected={result ? answerKeys(solution).map(String) : null}
            labelOf={(value) => noteOf(Number(value))}
            unit="tone"
            first={keyboardView && keyboardView.root !== null ? noteOf(keyboardView.root) : null}
          />
        ) : null}

        {(mode === 'keyboard' || mode === 'chord' || mode === 'melody') && keyboardView ? (
          <KeyboardAnswer
            view={keyboardView}
            voice={q.voice}
            selected={selectedKeys}
            showSelection={mode !== 'melody'}
            nameOf={noteOf}
            onSelect={selectKey}
            {...(mode === 'chord' ? { onChord: selectChord } : {})}
            result={
              result
                ? { answer: answerKeys(result.answer), correct: result.evaluation.correct }
                : null
            }
          />
        ) : null}

        {mode === 'hands' ? (
          <HandsInput
            q={q as MelodyQuestion}
            voice={q.voice}
            result={result ? { answer: result.answer, correct: result.evaluation.correct } : null}
            onChange={setBuilt}
            onRevise={revise}
          />
        ) : null}

        {result && lead ? (
          <LeadSheetReview ref={leadRef} q={q as MelodyQuestion} sheet={lead} />
        ) : null}

        {mode === 'chords' && keyboardView ? (
          <ChordsInput
            q={q as ChordsQuestion}
            view={keyboardView}
            voice={q.voice}
            result={result ? { answer: result.answer, correct: result.evaluation.correct } : null}
            onChange={setBuilt}
            onRevise={revise}
          />
        ) : null}

        {mode === 'rhythm' && rhythmQ ? (
          <RhythmBuilder
            meter={rhythmQ.rhythm.meter}
            bars={rhythmQ.rhythm.bars.length}
            palette={rhythmQ.palette}
            cells={chain}
            onAdd={addCell}
            onUndo={undoStep}
            labelOf={(id) => labeler.choice(exercise, id, q)}
            review={result ? (logic.review?.(q, result.answer) ?? null) : null}
            debugNext={
              debug && Array.isArray(solution)
                ? ((solution as string[])[chain.length] ?? null)
                : null
            }
          />
        ) : null}

        {mode === 'tap' && tapTask ? (
          <TapAnswer
            task={tapTask}
            voice={q.voice}
            play={player.play}
            answered={answered}
            review={result ? (logic.tapReview?.(q, result.answer) ?? null) : null}
            solutionScore={result ? (logic.review?.(q, result.answer)?.solution ?? null) : null}
            given={result && isTapAnswer(result.answer) ? result.answer : null}
            onSubmit={submit}
            onStart={markPlayed}
            debugSolution={debug && isTapAnswer(solution) ? solution : null}
          />
        ) : null}

        {mode === 'sing' && singTask && prepSeconds && !answered ? (
          <PrepTimer seconds={prepSeconds} />
        ) : null}

        {mode === 'sing' && singTask ? (
          <SingAnswer
            task={singTask}
            voice={q.voice}
            play={player.play}
            stopPlayback={player.stop}
            answered={answered}
            given={result && isSingAnswer(result.answer) ? result.answer : null}
            onSubmit={submit}
            onStart={markPlayed}
            debugSolution={debug && isSingAnswer(solution) ? solution : null}
            nameOf={noteOf}
          />
        ) : null}

        {mode === 'notation' && melodyQ ? (
          <MelodyInput
            q={melodyQ}
            voice={q.voice}
            onChange={setWritten}
            onRevise={revise}
            onListen={(draft) => {
              const musical = logic.answerPlayback(q, draft);
              if (musical) playMusical(musical);
            }}
            review={result ? dictationReview(melodyQ, result.answer) : null}
          />
        ) : null}

        {mode === 'sequence' ? (
          <ChainAnswer
            choices={choices}
            length={chainLength}
            values={result && Array.isArray(result.answer) ? (result.answer as string[]) : chain}
            onAdd={(value) => setChain((c) => (c.length < chainLength ? [...c, value] : c))}
            onUndo={undoStep}
            expected={result && Array.isArray(solution) ? (solution as string[]) : null}
            labelOf={(value) => labeler.choice(exercise, value, q)}
            unit={
              exercise === 'interval.chain' || exercise === 'poly.motion'
                ? 'step'
                : exercise === 'harmony.dictation'
                  ? 'chord'
                  : 'tone'
            }
            debugNext={
              debug && Array.isArray(solution)
                ? ((solution as string[])[chain.length] ?? null)
                : null
            }
          />
        ) : null}
      </div>

      {!answered && mode !== 'choice' && mode !== 'tap' && mode !== 'sing' ? (
        <CheckBar
          disabled={!readyToCheck}
          onCheck={check}
          revealRef={answerRef}
          replay={
            listening
              ? {
                  label: plateLabel,
                  playing: player.playing,
                  disabled: !canReplay,
                  left: replaysLeft !== null && played ? replaysLeft : null,
                  onReplay: () => playMain(played ? 'replay' : 'first'),
                }
              : null
          }
        />
      ) : null}

      <div aria-live="polite">
        {result && evaluation ? (
          <FeedbackPanel
            correct={evaluation.correct}
            partly={partly}
            solution={labeler.solution(exercise, q)}
            answer={labeler.answer(exercise, q, result.answer)}
            item={q.item}
            streak={streak}
            position={position}
            // Richtig: Das Lead Sheet steht über dem Blatt. Falsch: der Anfang der Antwort mit den
            // markierten Tönen (das Lead Sheet steht darunter).
            revealRef={evaluation.correct && lead ? leadRef : answerRef}
            willRetry={willRetry}
            tempo={tempoNote}
            decision={result.decision}
            onHearYours={
              answerMusical
                ? () => {
                    setInteracted(true);
                    playMusical(answerMusical);
                  }
                : null
            }
            onHearCorrect={() => {
              if (playback.solution) {
                setInteracted(true);
                playMusical(playback.solution);
              } else playMain('replay');
            }}
            onHearDifference={answerMusical && correctMusical ? hearDifference : null}
            traits={traits}
            onNext={onNext}
            nextRef={nextRef}
          />
        ) : null}
      </div>
    </div>
  );
}
