import { Delete, Headphones, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { PitchedVoice } from '@/audio/types';
import { t } from '@/content/i18n';
import {
  DICTATION_KEYBOARD,
  spellingMatters,
  voiceScore,
  voiceTicks,
  type MelodyAnswer,
  type MelodyDictationQuestion,
  type VoiceReview,
} from '@/exercises/melody/dictation';
import {
  appendEvent,
  extendLast,
  fillRhythm,
  INPUT_VALUES,
  lastPitched,
  letterForCode,
  letterPitch,
  pitchSlots,
  positionAt,
  replaceLastPitch,
  respell,
  RHYTHM_PITCH,
  spellInKey,
  stepPitch,
  usedTicks,
  valueFits,
} from '@/exercises/melody/notation-input';
import { melodyScore, type MelodyEvent } from '@/theory/melody';
import type { Score } from '@/theory/notation';
import { midiOf, type NoteName } from '@/theory/pitch';
import type { NoteValue } from '@/theory/rhythm';
import { ensureEngine } from '@/ui/audio/use-audio';
import { Button, SegmentedControl } from '@/ui/components';
import { cx } from '@/ui/cx';
import { Notation } from '@/ui/notation/Notation';
import { KeyboardAnswer } from './KeyboardAnswer';
import { dictationCore, type KeyboardView } from './keyboard-view';
import { isShortcutEvent } from './keys';

export interface MelodyInputProps {
  q: MelodyDictationQuestion;
  voice: PitchedVoice;
  /** Vollständige Antwort (alle Stimmen voll) oder `null`. */
  onChange: (answer: MelodyAnswer | null) => void;
  /**
   * Eingegebene Noten wurden gelöscht (D-137): so viele. Verschieben mit den Pfeiltasten und
   * Umdeuten zählen nicht, sie gehören zum Eingeben (Oktavlage, Schreibweise).
   */
  onRevise?: (count: number) => void;
  /** Bisherige Eingabe anhören. */
  onListen: (draft: MelodyAnswer) => void;
  /** Nach der Antwort: Lösung und Eingabe je Stimme. */
  review: readonly VoiceReview[] | null;
}

const VALUE_KEY = {
  1: 'whole',
  2: 'half',
  4: 'quarter',
  8: 'eighth',
  16: 'sixteenth',
} as const satisfies Record<NoteValue, string>;

/** Notenwert-Symbol für die Knöpfe. */
function valueScore(value: NoteValue, dots: 0 | 1, rest: boolean): Score {
  return melodyScore(
    {
      meter: '4/4',
      pickup: 0,
      events: [{ pitch: rest ? null : RHYTHM_PITCH, value, dots, tie: false }],
    },
    { clef: 'rhythm', time: false, end: 'none' },
  );
}

function formatBeat(beat: number): string {
  return beat.toLocaleString('de-DE', { maximumFractionDigits: 2 });
}

/** Ton kurz anspielen (bei Eingabe über Buchstaben und Pfeiltasten). */
function preview(name: NoteName, voice: PitchedVoice): void {
  const engine = ensureEngine();
  if (!engine) return;
  const note = engine.noteOn(midiOf(name), voice);
  window.setTimeout(() => note.release(), 450);
}

/**
 * Melodiediktat aufschreiben: Notenwert wählen und Taste tippen (oder Buchstaben C–H), das
 * Notenbild wächst mit. Bei „nur Rhythmus“ fügen die Notenwerte direkt an, bei „nur Tonhöhe“ ist
 * der Rhythmus vorgegeben und nur die Töne fehlen.
 */
export function MelodyInput({ q, voice, onChange, onRevise, onListen, review }: MelodyInputProps) {
  const { mode, voices } = q;
  const total = voiceTicks(q);
  // Umdeuten nur, wo die Schreibweise offen sein kann (D-162).
  const respellable = spellingMatters(q);
  const [active, setActive] = useState(0);
  const [drafts, setDrafts] = useState<MelodyEvent[][]>(() => voices.map(() => []));
  const [pitches, setPitches] = useState<NoteName[][]>(() => voices.map(() => []));
  const [value, setValue] = useState<NoteValue>(4);
  const [dot, setDot] = useState(false);
  const [restNext, setRestNext] = useState(false);
  const dots: 0 | 1 = dot ? 1 : 0;

  const slots = useMemo(() => voices.map((v) => pitchSlots(v.melody.events)), [voices]);
  const eventsOf = useCallback(
    (i: number): MelodyEvent[] =>
      mode === 'pitch'
        ? fillRhythm(voices[i]?.melody.events ?? [], pitches[i] ?? [])
        : (drafts[i] ?? []),
    [mode, voices, pitches, drafts],
  );
  const completeOf = useCallback(
    (i: number) =>
      mode === 'pitch'
        ? (pitches[i]?.length ?? 0) >= (slots[i] ?? 0)
        : usedTicks(drafts[i] ?? []) === total,
    [mode, pitches, slots, drafts, total],
  );

  const answer = useMemo(
    (): MelodyAnswer | null =>
      voices.every((_, i) => completeOf(i)) ? { voices: voices.map((_, i) => eventsOf(i)) } : null,
    [voices, completeOf, eventsOf],
  );
  useEffect(() => onChange(answer), [answer, onChange]);

  const current = useMemo(() => eventsOf(active), [eventsOf, active]);
  const currentPitches = useMemo(() => pitches[active] ?? [], [pitches, active]);
  const complete = completeOf(active);
  const target = voices[active] ?? voices[0];
  const clef = target?.clef ?? 'treble';
  const start = q.starts[active] ?? q.starts[0] ?? 'C4';

  const setCurrent = useCallback(
    (events: MelodyEvent[]) => setDrafts((all) => all.map((e, i) => (i === active ? events : e))),
    [active],
  );
  const setCurrentPitches = useCallback(
    (next: NoteName[]) => setPitches((all) => all.map((p, i) => (i === active ? next : p))),
    [active],
  );

  const addPitch = useCallback(
    (name: NoteName) => {
      if (mode === 'rhythm') return;
      if (mode === 'pitch') {
        if (currentPitches.length < (slots[active] ?? 0))
          setCurrentPitches([...currentPitches, name]);
        return;
      }
      const next = appendEvent(current, total, name, value, dots);
      if (!next) return;
      setCurrent(next);
      setDot(false);
    },
    [
      mode,
      currentPitches,
      slots,
      active,
      setCurrentPitches,
      current,
      total,
      value,
      dots,
      setCurrent,
    ],
  );

  /** „Nur Rhythmus“: Notenwert direkt anhängen (Pause, wenn gewählt). */
  const addRhythm = useCallback(
    (v: NoteValue) => {
      const next = appendEvent(current, total, restNext ? null : RHYTHM_PITCH, v, dots);
      if (!next) return;
      setCurrent(next);
      setDot(false);
      setRestNext(false);
    },
    [current, total, restNext, dots, setCurrent],
  );

  const addRest = useCallback(() => {
    if (mode === 'rhythm') {
      setRestNext((r) => !r);
      return;
    }
    const next = appendEvent(current, total, null, value, dots);
    if (!next) return;
    setCurrent(next);
    setDot(false);
  }, [mode, current, total, value, dots, setCurrent]);

  const extend = useCallback(() => {
    const next = extendLast(current, total, value, dots);
    if (!next) return;
    setCurrent(next);
    setDot(false);
  }, [current, total, value, dots, setCurrent]);

  /** Letzten Ton ändern (Pfeiltasten, Umdeuten). */
  const changeLast = useCallback(
    (change: (pitch: NoteName) => NoteName) => {
      if (mode === 'pitch') {
        const last = currentPitches.at(-1);
        if (last === undefined) return;
        const pitch = change(last);
        setCurrentPitches([...currentPitches.slice(0, -1), pitch]);
        preview(pitch, voice);
        return;
      }
      const last = current.at(-1);
      if (!last?.pitch) return;
      const next = replaceLastPitch(current, change);
      setCurrent(next);
      const pitch = next.at(-1)?.pitch;
      if (pitch) preview(pitch, voice);
    },
    [mode, currentPitches, setCurrentPitches, current, setCurrent, voice],
  );

  const undo = useCallback(() => {
    if (mode === 'pitch') {
      if (currentPitches.length > 0) onRevise?.(1);
      setCurrentPitches(currentPitches.slice(0, -1));
      return;
    }
    if (current.length > 0) onRevise?.(1);
    const next = current.slice(0, -1);
    const last = next.at(-1);
    // Kein Haltebogen ins Leere.
    if (last?.tie) next[next.length - 1] = { ...last, tie: false };
    setCurrent(next);
  }, [mode, currentPitches, setCurrentPitches, current, setCurrent, onRevise]);

  const clear = useCallback(() => {
    onRevise?.(mode === 'pitch' ? currentPitches.length : current.length);
    if (mode === 'pitch') setCurrentPitches([]);
    else setCurrent([]);
  }, [mode, currentPitches.length, current.length, setCurrentPitches, setCurrent, onRevise]);

  const listen = useCallback(
    () => onListen({ voices: voices.map((_, i) => eventsOf(i)) }),
    [onListen, voices, eventsOf],
  );

  const lastPitch =
    mode === 'pitch' ? (currentPitches.at(-1) ?? null) : (lastPitched(current)?.pitch ?? null);
  const lastIsNote = mode === 'both' && current.at(-1)?.pitch != null;

  // Tastenkürzel (nur solange noch geschrieben wird).
  useEffect(() => {
    if (review) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isShortcutEvent(event)) return;
      const inWidget =
        event.target instanceof Element &&
        event.target.closest('[data-midi], [role="radiogroup"]') !== null;
      const digit = /^(?:Digit|Numpad)([1-5])$/.exec(event.code);
      const index = digit ? Number(digit[1]) - 1 : -1;
      const v = INPUT_VALUES[index];
      if (v !== undefined && mode !== 'pitch') {
        event.preventDefault();
        if (mode === 'rhythm') addRhythm(v);
        else setValue(v);
        return;
      }
      if ((event.code === 'Period' || event.code === 'NumpadDecimal') && mode !== 'pitch') {
        event.preventDefault();
        setDot((d) => !d);
        return;
      }
      if (event.code === 'KeyP' && mode !== 'pitch') {
        event.preventDefault();
        addRest();
        return;
      }
      if (event.key === 'Backspace') {
        event.preventDefault();
        undo();
        return;
      }
      if (mode === 'rhythm') return;
      if (event.code === 'KeyU' && respellable) {
        event.preventDefault();
        changeLast(respell);
        return;
      }
      if ((event.key === 'ArrowUp' || event.key === 'ArrowDown') && !inWidget) {
        event.preventDefault();
        const steps = (event.key === 'ArrowUp' ? 1 : -1) * (event.shiftKey ? 7 : 1);
        changeLast((p) => stepPitch(p, steps, q.signature));
        return;
      }
      const letter = letterForCode(event.code);
      if (letter && !event.shiftKey) {
        event.preventDefault();
        const near = midiOf(lastPitch ?? start);
        const name = letterPitch(letter, near, q.signature);
        addPitch(name);
        preview(name, voice);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    review,
    mode,
    addRhythm,
    addRest,
    undo,
    changeLast,
    addPitch,
    lastPitch,
    start,
    q.signature,
    voice,
    respellable,
  ]);

  const staffFor = useCallback(
    (i: number) => voiceScore(q, i, eventsOf(i), { partial: !completeOf(i) }),
    [q, eventsOf, completeOf],
  );
  const givenRhythm = useMemo(
    () =>
      mode === 'pitch' && target
        ? melodyScore(target.melody, { clef: 'rhythm', end: 'final' })
        : null,
    [mode, target],
  );
  const palette = useMemo(
    () => new Map(INPUT_VALUES.map((v) => [v, valueScore(v, dots, restNext)])),
    [dots, restNext],
  );
  const keyboardView = useMemo((): KeyboardView => {
    // Am Handy nur die Lagen, in denen die Melodie liegen kann, meist in einer Reihe (D-162).
    const core = dictationCore(q, active);
    return {
      ...DICTATION_KEYBOARD[clef],
      root: midiOf(start),
      marked: [],
      targets: [],
      matchBy: 'pitch',
      hint: null,
      labels: 'c',
      ...(core ? { core } : {}),
    };
  }, [q, active, clef, start]);

  if (review) {
    return (
      <div className="flex flex-col gap-5">
        {review.map((r, i) => (
          <section key={i} className="flex flex-col gap-3">
            {review.length > 1 ? (
              <h3 className="text-sm font-semibold">
                {t(i === 0 ? 'notationInput.upper' : 'notationInput.lower')}
              </h3>
            ) : null}
            <figure className="flex flex-col gap-1">
              <figcaption className="text-sm font-medium text-muted">
                {t('notationInput.solution')}
              </figcaption>
              <Notation score={r.solution} label={t('notationInput.solutionStaff')} />
            </figure>
            <figure className="flex flex-col gap-1">
              <figcaption className="text-sm font-medium text-muted">
                {t('notationInput.yours')}
              </figcaption>
              {r.answer ? (
                <Notation score={r.answer} label={t('notationInput.staff')} />
              ) : (
                <p className="text-sm text-muted">{t('notationInput.nothing')}</p>
              )}
            </figure>
          </section>
        ))}
      </div>
    );
  }

  const used = usedTicks(current);
  const position = positionAt(q.meter, target?.melody.pickup ?? 0, used);
  const fitsNow = valueFits(current, total, value, dots);
  const status =
    mode === 'pitch'
      ? complete
        ? t('notationInput.pitchDone')
        : `${t('notationInput.helpPitch')} ${t('notationInput.pitchProgress', {
            current: currentPitches.length + 1,
            total: slots[active] ?? 0,
          })}`
      : complete
        ? t('notationInput.full')
        : [
            current.length === 0
              ? t(mode === 'rhythm' ? 'notationInput.helpRhythm' : 'notationInput.helpBoth')
              : null,
            position.bar === 0
              ? t('notationInput.positionPickup', { beat: formatBeat(position.beat) })
              : t('notationInput.position', {
                  bar: position.bar,
                  beat: formatBeat(position.beat),
                }),
            mode === 'both' && !fitsNow ? t('notationInput.tooLong') : null,
          ]
            .filter(Boolean)
            .join(' ');
  const empty = mode === 'pitch' ? currentPitches.length === 0 : current.length === 0;

  return (
    <div className="flex flex-col gap-4" data-notation-mode={mode}>
      {voices.length > 1 ? (
        <SegmentedControl
          label={t('notationInput.voice')}
          hideLabel
          className="self-center"
          options={voices.map((_, i) => ({
            value: String(i),
            label: `${t(i === 0 ? 'notationInput.upper' : 'notationInput.lower')}${
              completeOf(i) ? ' ✓' : ''
            }`,
          }))}
          value={String(active)}
          onChange={(v) => setActive(Number(v))}
        />
      ) : null}

      {givenRhythm ? (
        <figure className="flex flex-col gap-1">
          <figcaption className="text-sm font-medium text-muted">
            {t('notationInput.givenRhythm')}
          </figcaption>
          <Notation score={givenRhythm} label={t('notationInput.givenRhythm')} />
        </figure>
      ) : null}

      {/* Am Handy rollt die Frage beim Start höchstens bis hierher (D-162): Das Notenblatt und
          die Klaviatur darunter stehen im Bild, der vorgegebene Rhythmus darf unter den Kopf.
          Bei zwei Stimmen bleibt die Stimmenwahl oben stehen. */}
      <div className="flex flex-col gap-2" data-reveal-keep={voices.length === 1 ? '' : undefined}>
        {voices.map((_, i) =>
          voices.length > 1 || i === active ? (
            <div
              key={i}
              className={cx(
                'rounded-card border bg-surface p-3 transition-colors duration-150',
                i === active ? 'border-accent' : 'border-border opacity-60',
              )}
            >
              {i === active ? (
                // Der Stand braucht 8rem neben den Knöpfen; sonst (große Schrift, kleines Handy)
                // steht er über die ganze Breite und die Knöpfe rücken darunter nach rechts.
                <div className="mb-1 flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                  <p
                    className="min-h-5 min-w-0 grow basis-32 text-sm text-muted"
                    aria-live="polite"
                  >
                    {status}
                  </p>
                  <div className="ml-auto flex shrink-0 gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Headphones />}
                      onClick={listen}
                      disabled={voices.every((__, k) => eventsOf(k).length === 0)}
                      aria-label={t('notationInput.listenLong')}
                    >
                      <span className="hidden sm:inline">{t('notationInput.listen')}</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Delete />}
                      onClick={undo}
                      disabled={empty}
                      aria-keyshortcuts="Backspace"
                      aria-label={t('notationInput.undo')}
                    >
                      <span className="hidden sm:inline">{t('notationInput.undo')}</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 />}
                      onClick={clear}
                      disabled={empty}
                      aria-label={t('notationInput.clear')}
                    >
                      <span className="hidden sm:inline">{t('notationInput.clear')}</span>
                    </Button>
                  </div>
                </div>
              ) : null}
              <Notation score={staffFor(i)} label={t('notationInput.staff')} />
            </div>
          ) : null,
        )}
      </div>

      {mode !== 'pitch' ? (
        <div className="@container flex flex-col gap-2">
          {/* Fünf Notenwerte in einer Reihe; wird es dafür zu eng (große Schrift, kleines Handy),
              stehen sie zu dritt und zu zweit, beide Reihen mittig, statt „Ganze“ abzuschneiden. */}
          <div
            role="group"
            aria-label={t('notationInput.valuesLabel')}
            className="flex flex-wrap justify-center gap-(--gap) [--gap:0.375rem] sm:[--gap:0.5rem]"
          >
            {INPUT_VALUES.map((v, index) => {
              const fits = valueFits(current, total, v, dots) && !(v === 1 && dot);
              const selected = mode === 'both' && v === value;
              const label = t(`notationInput.values.${VALUE_KEY[v]}`);
              return (
                <button
                  key={v}
                  type="button"
                  data-value={v}
                  disabled={!fits}
                  aria-pressed={mode === 'both' ? selected : undefined}
                  aria-keyshortcuts={String(index + 1)}
                  onClick={() => (mode === 'rhythm' ? addRhythm(v) : setValue(v))}
                  className={cx(
                    'relative flex min-h-16 w-[calc((100%-4*var(--gap))/5)] min-w-0 flex-col items-center justify-center gap-0.5 rounded-control border px-0.5 pt-1 pb-1.5 transition-colors duration-150 @max-[17.5rem]:w-[calc((100%-2*var(--gap))/3)]',
                    selected
                      ? 'border-accent bg-accent-soft'
                      : 'border-border bg-surface-2 hover:border-accent hover:bg-accent-soft',
                    !fits && 'opacity-35 hover:border-border hover:bg-surface-2',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="absolute top-1 left-1.5 hidden font-mono text-[0.625rem] text-muted [@media(pointer:fine)]:block"
                  >
                    {index + 1}
                  </span>
                  <Notation
                    score={palette.get(v) ?? valueScore(v, dots, restNext)}
                    width={40}
                    scale={0.62}
                  />
                  <span className="max-w-full text-[0.6875rem] leading-tight font-medium hyphens-auto">
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
          <div
            role="group"
            aria-label={t('notationInput.tools')}
            className="flex flex-wrap justify-center gap-2"
          >
            <Button
              size="sm"
              data-dot=""
              aria-pressed={dot}
              disabled={complete}
              aria-keyshortcuts="."
              onClick={() => setDot((d) => !d)}
              className={cx(dot && 'border-accent bg-accent-soft')}
            >
              {t('notationInput.dot')}
            </Button>
            {mode === 'rhythm' ? (
              <Button
                size="sm"
                data-rest=""
                aria-pressed={restNext}
                aria-keyshortcuts="P"
                onClick={addRest}
                className={cx(restNext && 'border-accent bg-accent-soft')}
              >
                {t('notationInput.rest')}
              </Button>
            ) : (
              <>
                <Button
                  size="sm"
                  data-rest=""
                  aria-keyshortcuts="P"
                  onClick={addRest}
                  disabled={!fitsNow}
                >
                  {t('notationInput.restAdd')}
                </Button>
                <Button
                  size="sm"
                  onClick={extend}
                  disabled={!lastIsNote || !fitsNow}
                  aria-label={t('notationInput.extendLong')}
                >
                  {t('notationInput.extend')}
                </Button>
                {respellable ? (
                  <Button
                    size="sm"
                    onClick={() => changeLast(respell)}
                    disabled={lastPitch === null}
                    aria-keyshortcuts="U"
                    aria-label={t('notationInput.respellLong')}
                  >
                    {t('notationInput.respell')}
                  </Button>
                ) : null}
              </>
            )}
          </div>
        </div>
      ) : respellable ? (
        <div className="flex justify-center">
          <Button
            size="sm"
            onClick={() => changeLast(respell)}
            disabled={lastPitch === null}
            aria-keyshortcuts="U"
            aria-label={t('notationInput.respellLong')}
          >
            {t('notationInput.respell')}
          </Button>
        </div>
      ) : null}

      {mode !== 'rhythm' ? (
        <div className={cx(complete && 'opacity-60')}>
          <KeyboardAnswer
            key={active}
            view={keyboardView}
            voice={voice}
            showSelection={false}
            onSelect={(midi) => addPitch(spellInKey(midi, q.signature))}
          />
        </div>
      ) : null}

      <p className="hidden text-center text-xs text-muted [@media(pointer:fine)]:block">
        {t(
          mode === 'rhythm' || respellable
            ? `notationInput.keysHint.${mode}`
            : `notationInput.keysHint.${mode}InKey`,
        )}
      </p>
    </div>
  );
}
