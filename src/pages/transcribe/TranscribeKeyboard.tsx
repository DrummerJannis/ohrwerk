import { ChevronLeft, ChevronRight, NotebookPen, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { HeldNote } from '@/audio/engine';
import { velocityGain } from '@/audio/midi/messages';
import { t } from '@/content/i18n';
import { useSettings } from '@/state/settings-store';
import { ensureEngine } from '@/ui/audio/use-audio';
import { Button, Card, IconButton } from '@/ui/components';
import { PianoKeyboard, type KeyMark } from '@/ui/components/PianoKeyboard';
import { useNoteNames } from '@/ui/hooks/useNoteNames';

/** Zwei Oktaven: Am Handy passen sie in zwei Reihen, am Mac in eine. */
const SPAN = 24;
const LOWEST = 21;
const HIGHEST = 108;
/** So viele gespielte Töne bleiben sichtbar. */
const TRAIL = 16;

/**
 * Klaviatur zum Töne-Suchen (D-142): spielt mit der gewählten Klangfarbe, auch über ein
 * MIDI-Keyboard. Die zuletzt gespielten Töne stehen darunter und lassen sich mit einem Tipp in die
 * Notizen übernehmen, damit Gefundenes nicht verloren geht.
 */
export function TranscribeKeyboard({
  onPlayed,
  onToNotes,
}: {
  /** Jeder Ton zählt als Übung (für die ehrliche Übungszeit). */
  onPlayed: () => void;
  onToNotes: (text: string) => void;
}) {
  const names = useNoteNames();
  const voice = useSettings((s) => s.defaultVoice);
  const midiSound = useSettings((s) => s.midiSound);
  const [low, setLow] = useState(48);
  const [down, setDown] = useState<ReadonlySet<number>>(() => new Set());
  const [trail, setTrail] = useState<readonly number[]>([]);
  const [copied, setCopied] = useState(false);
  const held = useRef(new Map<number, HeldNote>());
  const high = Math.min(HIGHEST, low + SPAN);

  useEffect(() => {
    const notes = held.current;
    return () => {
      for (const note of notes.values()) note.release();
      notes.clear();
    };
  }, []);

  const marks = useMemo(() => {
    const map = new Map<number, KeyMark>();
    for (const p of down) map.set(p, 'active');
    return map;
  }, [down]);

  const release = (midi: number) => {
    held.current.get(midi)?.release();
    held.current.delete(midi);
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
      <PianoKeyboard
        low={low}
        high={high}
        label={t('keyboard.label')}
        labelFor={names.midi}
        showLabels="c"
        marks={marks}
        centerOn={low + 12}
        onNoteOn={(midi, from) => {
          onPlayed();
          release(midi);
          setDown((d) => new Set(d).add(midi));
          setTrail((list) => [...list, midi].slice(-TRAIL));
          setCopied(false);
          if (from && !midiSound) return;
          const engine = ensureEngine();
          if (!engine) return;
          const vel = from ? velocityGain(from.velocity) : undefined;
          held.current.set(midi, engine.noteOn(midi, voice, vel));
        }}
        onNoteOff={(midi) => {
          release(midi);
          setDown((d) => {
            if (!d.has(midi)) return d;
            const next = new Set(d);
            next.delete(midi);
            return next;
          });
        }}
      />
      {trail.length > 0 ? (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="min-w-0 flex-1 basis-48 text-sm">
            <span className="text-muted">{t('transcribe.keys.trail')}: </span>
            <span className="font-medium tabular-nums" data-trail="">
              {trail.map((m) => names.midi(m)).join(' ')}
            </span>
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="secondary"
              size="sm"
              icon={<NotebookPen />}
              onClick={() => {
                onToNotes(trail.map((m) => names.midi(m)).join(' '));
                setTrail([]);
                setCopied(true);
              }}
            >
              {t('transcribe.keys.toNotes')}
            </Button>
            <IconButton
              size="sm"
              label={t('transcribe.keys.clearTrail')}
              icon={<X />}
              onClick={() => setTrail([])}
            />
          </div>
        </div>
      ) : null}
      <p aria-live="polite" className={copied ? 'mt-4 text-sm text-muted' : 'sr-only'}>
        {copied ? t('transcribe.keys.copied') : ''}
      </p>
    </Card>
  );
}
