import {
  AudioLines,
  ChevronLeft,
  ChevronRight,
  ListMusic,
  Music,
  NotebookPen,
  Play,
  Square,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { DroneHandle, HeldNote, PlaybackHandle } from '@/audio/engine';
import { velocityGain } from '@/audio/midi/messages';
import { chordMusical, render } from '@/audio/plan';
import { t } from '@/content/i18n';
import { createRng, randomSeed } from '@/generators/rng';
import { useSettings } from '@/state/settings-store';
import { chromaOf, type KeyRef } from '@/theory';
import { identifyChord, keysForNotes } from '@/theory/identify';
import { keyScale } from '@/theory/keys';
import { ensureEngine } from '@/ui/audio/use-audio';
import { Button, Card, IconButton, SegmentedControl, Select } from '@/ui/components';
import { PianoKeyboard, type KeyMark } from '@/ui/components/PianoKeyboard';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import {
  keyFromValue,
  keyLine,
  keyOptions,
  keyValue,
  readChord,
  readTrail,
  spellInKey,
} from './finder-text';
import { cadenceMusical, dronePitches } from './key-sound';

/** Zwei Oktaven: Am Handy passen sie in zwei Reihen, am Mac in eine. */
const SPAN = 24;
const LOWEST = 21;
const HIGHEST = 108;
/** So viele gespielte Töne bleiben sichtbar. */
const TRAIL = 16;

type Mode = 'notes' | 'chord';

/**
 * Klaviatur zum Töne-Suchen (D-142): spielt mit der gewählten Klangfarbe, auch über ein
 * MIDI-Keyboard. Die zuletzt gespielten Töne stehen darunter und lassen sich mit einem Tipp in die
 * Notizen übernehmen, damit Gefundenes nicht verloren geht.
 *
 * Heraushör-Hilfen (D-176): Zu den gespielten Tönen nennt sie passende Tonarten, gleichzeitig
 * gegriffene Töne benennt sie als Akkord. Im Modus „Akkord bauen“ sammelt jeder Tipp einen Ton,
 * bis der Akkord zur Aufnahme passt; „Zusammen“ und „Nacheinander“ spielen ihn vor.
 *
 * Tonart der Aufnahme (D-177): Ist sie festgelegt, zeigt die Klaviatur ihre Töne und den
 * Grundton, gespielte Töne stehen auch als Stufen da und Akkorde mit ihrer römischen Ziffer.
 * Dazu spielt „Kadenz“ die Tonart vor, und „Grundton halten“ legt ihren Grundton leise unter
 * die Aufnahme (D-178): Klingt er nach Zuhause, stimmt die Tonart.
 */
export function TranscribeKeyboard({
  onPlayed,
  onToNotes,
  songKey,
  onSongKey,
}: {
  /** Jeder Ton zählt als Übung (für die ehrliche Übungszeit). */
  onPlayed: () => void;
  onToNotes: (text: string) => void;
  /** Festgelegte Tonart der Aufnahme; null: noch offen. */
  songKey: KeyRef | null;
  onSongKey: (key: KeyRef | null) => void;
}) {
  const names = useNoteNames();
  const naming = useSettings((s) => s.noteNaming);
  const voice = useSettings((s) => s.defaultVoice);
  const midiSound = useSettings((s) => s.midiSound);
  const [low, setLow] = useState(48);
  const [mode, setMode] = useState<Mode>('notes');
  const [down, setDown] = useState<ReadonlySet<number>>(() => new Set());
  const [trail, setTrail] = useState<readonly number[]>([]);
  const [built, setBuilt] = useState<ReadonlySet<number>>(() => new Set());
  const [grabbed, setGrabbed] = useState<readonly number[] | null>(null);
  const [copied, setCopied] = useState(false);
  const held = useRef(new Map<number, HeldNote>());
  /** Gedrückte Tasten ohne Warten auf das nächste Rendern (MIDI-Akkorde kommen schnell). */
  const pressed = useRef(new Set<number>());
  const playback = useRef<PlaybackHandle | null>(null);
  /** „Grundton halten“ (D-178): an, solange eine Tonart festgelegt ist. */
  const [holding, setHolding] = useState(false);
  const drone = useRef<DroneHandle | null>(null);
  const high = Math.min(HIGHEST, low + SPAN);

  useEffect(() => {
    const notes = held.current;
    return () => {
      for (const note of notes.values()) note.release();
      notes.clear();
      playback.current?.cancel();
    };
  }, []);

  const marks = useMemo(() => {
    const map = new Map<number, KeyMark>();
    if (songKey) {
      const tonic = chromaOf(songKey.tonic);
      // Die Tonleiter selbst, in Moll die natürliche; Leitton und erhöhte 6 zeigen die Stufen.
      const inScale = new Set(keyScale(songKey).map(chromaOf));
      for (let p = LOWEST; p <= HIGHEST; p++) {
        const chroma = p % 12;
        if (chroma === tonic) map.set(p, 'root');
        else if (inScale.has(chroma)) map.set(p, 'scale');
      }
    }
    if (mode === 'chord') for (const p of built) map.set(p, 'chord');
    for (const p of down) map.set(p, 'active');
    return map;
  }, [down, built, mode, songKey]);

  /** Namen der Hervorhebungen für Screenreader, passend zum Heraushören. */
  const markLabels = useMemo(() => ({ scale: t('transcribe.keys.markScale') }), []);
  /** Mit Tonart heißen die Tasten für Screenreader so, wie die Tonart sie schreibt. */
  const spoken = useMemo(
    () => (songKey ? (m: number) => names.note(spellInKey(m, songKey)) : undefined),
    [songKey, names],
  );
  const finding = useMemo(() => keysForNotes(trail), [trail]);
  const keys = useMemo(
    () => (trail.length > 0 ? keyLine(finding, names) : null),
    [trail, finding, names],
  );
  const options = useMemo(() => keyOptions(finding, names), [finding, names]);
  const played = useMemo(() => readTrail(trail, names, songKey), [trail, names, songKey]);
  const grabbedChord = useMemo(
    () => (grabbed ? readChord(grabbed, names, naming, songKey) : null),
    [grabbed, names, naming, songKey],
  );
  const chord = useMemo(
    () => readChord([...built], names, naming, songKey),
    [built, names, naming, songKey],
  );

  // Der Halteton folgt der Tonart; ohne Tonart, beim Verlassen und bei „Alles stoppen“ endet er.
  useEffect(() => {
    if (!holding || !songKey) return;
    const engine = ensureEngine();
    if (!engine) return;
    const handle = engine.startDrone(dronePitches(songKey), 'pad', 0.4);
    drone.current = handle;
    const off = engine.onStopAll(() => {
      setHolding(false);
    });
    return () => {
      off();
      handle.stop(0.25);
      if (drone.current === handle) drone.current = null;
    };
  }, [holding, songKey]);

  const release = (midi: number) => {
    held.current.get(midi)?.release();
    held.current.delete(midi);
  };

  const sound = (midi: number, from?: { velocity: number }) => {
    if (from && !midiSound) return;
    const engine = ensureEngine();
    if (!engine) return;
    const vel = from ? velocityGain(from.velocity) : undefined;
    held.current.set(midi, engine.noteOn(midi, voice, vel));
  };

  const playBuilt = (arpeggiate: boolean) => {
    const engine = ensureEngine();
    if (!engine || built.size === 0) return;
    onPlayed();
    playback.current?.cancel();
    const pitches = [...built].sort((a, b) => a - b);
    playback.current = engine.play(
      render(chordMusical(pitches, 2.5), { voice, tempo: 80, arpeggiate }),
    );
  };

  const playCadence = () => {
    const engine = ensureEngine();
    if (!engine || !songKey) return;
    onPlayed();
    playback.current?.cancel();
    playback.current = engine.play(
      render(cadenceMusical(createRng(randomSeed()), songKey), { voice, tempo: 92 }),
    );
  };

  const toggleDrone = () => {
    // Im Klick entsperren: Safari erlaubt Ton nur aus einer Berührung heraus.
    if (!holding && !ensureEngine()) return;
    onPlayed();
    setHolding((h) => !h);
  };

  const clearTrail = () => {
    setTrail([]);
    setGrabbed(null);
  };

  return (
    <Card
      title={t('transcribe.keys.title')}
      description={t('transcribe.keys.text')}
      actions={
        <div className="flex gap-1">
          <IconButton
            label={t('keyboard.octaveDown')}
            icon={<ChevronLeft />}
            disabled={low - 12 < LOWEST - 3}
            onClick={() => setLow((l) => Math.max(LOWEST, l - 12))}
          />
          <IconButton
            label={t('keyboard.octaveUp')}
            icon={<ChevronRight />}
            disabled={low + 12 + SPAN > HIGHEST}
            onClick={() => setLow((l) => Math.min(HIGHEST - SPAN, l + 12))}
          />
        </div>
      }
    >
      <SegmentedControl
        label={t('transcribe.keys.mode')}
        hideLabel
        className="mb-4"
        options={[
          { value: 'notes', label: t('transcribe.keys.modeNotes') },
          { value: 'chord', label: t('transcribe.keys.modeChord') },
        ]}
        value={mode}
        onChange={(next: Mode) => {
          setMode(next);
          setCopied(false);
        }}
      />
      <PianoKeyboard
        low={low}
        high={high}
        label={t('keyboard.label')}
        labelFor={names.midi}
        spokenLabelFor={spoken}
        showLabels="c"
        marks={marks}
        markLabels={markLabels}
        centerOn={low + 12}
        onNoteOn={(midi, from) => {
          onPlayed();
          release(midi);
          pressed.current.add(midi);
          setDown(new Set(pressed.current));
          setCopied(false);
          if (mode === 'chord') {
            if (built.has(midi)) {
              setBuilt((b) => {
                const next = new Set(b);
                next.delete(midi);
                return next;
              });
              return;
            }
            setBuilt((b) => new Set(b).add(midi));
          } else {
            setTrail((list) => [...list, midi].slice(-TRAIL));
            // Gleichzeitig gegriffen (MIDI oder mehrere Finger): Der erkannte Akkord bleibt stehen.
            const together = [...pressed.current];
            if (together.length >= 3 && identifyChord(together)) setGrabbed(together);
          }
          sound(midi, from);
        }}
        onNoteOff={(midi) => {
          release(midi);
          if (!pressed.current.delete(midi)) return;
          setDown(new Set(pressed.current));
        }}
      />
      {mode === 'notes' && trail.length > 0 ? (
        <div className="mt-4 flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="min-w-0 flex-1 basis-48 text-sm">
              <span className="text-muted">{t('transcribe.keys.trail')}: </span>
              <span className="font-medium tabular-nums" data-trail="">
                {played.notes}
              </span>
            </p>
            <div className="flex items-center gap-1">
              <Button
                variant="secondary"
                size="sm"
                icon={<NotebookPen />}
                onClick={() => {
                  onToNotes(played.memo);
                  clearTrail();
                  setCopied(true);
                }}
              >
                {t('transcribe.keys.toNotes')}
              </Button>
              <IconButton
                size="sm"
                label={t('transcribe.keys.clearTrail')}
                icon={<X />}
                onClick={clearTrail}
              />
            </div>
          </div>
          {grabbedChord ? (
            <p className="text-sm" data-grabbed="">
              <span className="text-muted">{t('transcribe.keys.grabbed')}: </span>
              <span className="font-semibold">{grabbedChord.title}</span>
              {grabbedChord.detail ? (
                <span className="text-muted"> · {grabbedChord.detail}</span>
              ) : null}
              {grabbedChord.degree ? (
                <span className="text-muted"> · {grabbedChord.degree}</span>
              ) : null}
            </p>
          ) : null}
          {songKey && played.degrees ? (
            <p className="text-sm" data-degrees="">
              <span className="text-muted">
                {t('transcribe.keys.degrees', { key: names.key(songKey) })}:{' '}
              </span>
              <span className="font-medium tabular-nums">{played.degrees}</span>
            </p>
          ) : keys ? (
            <div className="text-sm" data-keys={keys.kind}>
              <p>
                <span className="text-muted">{t('transcribe.keys.key')}: </span>
                <span className={keys.kind === 'match' ? 'font-medium' : 'text-muted'}>
                  {keys.text}
                </span>
              </p>
              {keys.kind === 'match' ? (
                <p className="mt-1 text-muted">{t('transcribe.keys.keyHint')}</p>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
      {mode === 'chord' ? (
        <div className="mt-4 flex flex-col gap-3" data-chord-builder="">
          <div aria-live="polite" className="text-sm">
            <p>
              {built.size > 0 ? (
                <span className="text-muted">{t('transcribe.keys.chord')}: </span>
              ) : null}
              <span
                className={chord.detail ? 'font-semibold' : built.size > 0 ? '' : 'text-muted'}
                data-chord=""
              >
                {chord.title}
              </span>
              {chord.detail ? <span className="text-muted"> · {chord.detail}</span> : null}
            </p>
            {chord.degree ? (
              <p className="mt-1 font-medium" data-chord-degree="">
                {chord.degree}
              </p>
            ) : null}
            {chord.notes ? <p className="mt-1 text-muted tabular-nums">{chord.notes}</p> : null}
          </div>
          {built.size > 0 ? (
            <div className="flex flex-wrap items-center gap-1">
              <Button
                variant="secondary"
                size="sm"
                icon={<Play />}
                onClick={() => playBuilt(false)}
              >
                {t('transcribe.keys.chordPlay')}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={<ListMusic />}
                onClick={() => playBuilt(true)}
              >
                {t('transcribe.keys.chordArpeggio')}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={<NotebookPen />}
                onClick={() => {
                  onToNotes(chord.memo);
                  setBuilt(new Set());
                  setCopied(true);
                }}
              >
                {t('transcribe.keys.toNotes')}
              </Button>
              <IconButton
                size="sm"
                label={t('transcribe.keys.chordClear')}
                icon={<X />}
                onClick={() => setBuilt(new Set())}
              />
            </div>
          ) : null}
        </div>
      ) : null}
      <p aria-live="polite" className={copied ? 'mt-4 text-sm text-muted' : 'sr-only'}>
        {copied ? t('transcribe.keys.copied') : ''}
      </p>
      <div className="mt-4 border-t-[0.5px] border-[var(--separator)] pt-4">
        <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
          <Select
            label={t('transcribe.keys.songKey')}
            className="w-full sm:w-64"
            options={options}
            value={keyValue(songKey)}
            onChange={(value) => {
              const next = keyFromValue(value);
              if (!next) setHolding(false);
              onSongKey(next);
            }}
          />
          {songKey ? (
            <div className="flex flex-wrap gap-2" data-key-tools="">
              <Button variant="secondary" icon={<Music />} onClick={playCadence}>
                {t('transcribe.keys.cadence')}
              </Button>
              <Button
                variant="secondary"
                icon={holding ? <Square /> : <AudioLines />}
                onClick={toggleDrone}
              >
                {holding ? t('transcribe.keys.droneStop') : t('transcribe.keys.droneStart')}
              </Button>
            </div>
          ) : null}
        </div>
        {songKey ? (
          <p className="mt-2 text-sm text-muted">{t('transcribe.keys.droneHint')}</p>
        ) : null}
      </div>
    </Card>
  );
}
