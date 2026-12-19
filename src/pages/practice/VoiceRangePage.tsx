import { ArrowDown, ArrowUp, Check, Mic, Play, RotateCcw, Square } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import {
  segmentNotes,
  smoothTrack,
  stableNote,
  voiceRangeOf,
  voiceTypeOf,
} from '@/audio/pitch/analysis';
import { t } from '@/content/i18n';
import { db } from '@/data/db';
import { addMeasurement } from '@/data/repos';
import { useSettings, type VoiceRange } from '@/state/settings-store';
import { AudioGate } from '@/ui/audio/AudioGate';
import { Button, Card, Notice, toast } from '@/ui/components';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { BackLink } from '@/ui/layout/BackLink';
import { PageHeader } from '@/ui/layout/PageHeader';
import { usePlayer } from '@/ui/session/use-player';
import { MicGate } from '@/ui/sing/MicGate';
import { PitchMeter } from '@/ui/sing/PitchMeter';
import { usePitch } from '@/ui/sing/use-pitch';

type Step = 'low' | 'high';

/** So lange muss ein Ton ruhig gehalten werden (Sekunden). */
const HOLD = 1;
/** Spätestens dann wird die Aufnahme beendet (Sekunden). */
const MAX = 8;

function RangeText({ range }: { range: VoiceRange }) {
  const names = useNoteNames();
  return (
    <>
      {t('voiceRange.rangeValue', {
        low: names.midi(range.low),
        high: names.midi(range.high),
        count: range.high - range.low,
      })}
    </>
  );
}

function History() {
  const rows = useLiveQuery(
    () => db.measurements.where('kind').equals('voiceRange').reverse().sortBy('at'),
    [],
  );
  const names = useNoteNames();
  if (!rows || rows.length === 0) return null;
  return (
    <Card title={t('voiceRange.history')}>
      <ul className="flex flex-col gap-1 text-sm tabular-nums">
        {rows.slice(0, 8).map((row) => {
          const low = typeof row.details.low === 'number' ? row.details.low : null;
          const high = typeof row.details.high === 'number' ? row.details.high : null;
          if (low === null || high === null) return null;
          return (
            <li key={row.id}>
              {t('voiceRange.historyItem', {
                date: new Date(row.at).toLocaleDateString('de-DE'),
                low: names.midi(low),
                high: names.midi(high),
              })}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** Ein Schritt: tiefsten oder höchsten bequemen Ton singen und halten. */
function Capture({ step, onFound }: { step: Step; onFound: (midi: number) => void }) {
  const names = useNoteNames();
  const [found, setFound] = useState<number | null | 'none'>(null);
  const pitch = usePitch({
    onTake: (frames) => {
      const notes = segmentNotes(smoothTrack(frames));
      const stable = stableNote(notes, HOLD);
      const elapsed = frames.at(-1)?.t ?? 0;
      if (stable !== null) {
        pitch.stop();
        setFound(stable);
      } else if (elapsed > MAX) {
        pitch.stop();
        setFound(stableNote(notes, 0.5) ?? 'none');
      }
    },
  });
  const { recording, stop } = pitch;

  const Icon = step === 'low' ? ArrowDown : ArrowUp;
  return (
    <Card>
      <div className="flex flex-col items-center gap-4 text-center">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Icon aria-hidden="true" className="size-5 text-accent" />
          {t(`voiceRange.steps.${step}.title`)}
        </h2>
        <p className="max-w-prose text-sm text-muted">{t(`voiceRange.steps.${step}.text`)}</p>
        <PitchMeter midi={pitch.live?.midi ?? null} level={pitch.live?.level ?? 0} />
        <p
          className="min-h-6 text-sm font-medium"
          aria-live="polite"
          data-found={typeof found === 'number' ? found : ''}
        >
          {recording
            ? t('voiceRange.recording')
            : typeof found === 'number'
              ? t('voiceRange.found', { note: names.midi(found) })
              : found === 'none'
                ? t('voiceRange.notFound')
                : null}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {recording ? (
            <Button icon={<Square />} onClick={() => stop()}>
              {t('voiceRange.stop')}
            </Button>
          ) : (
            <Button
              variant={typeof found === 'number' ? 'secondary' : 'primary'}
              icon={typeof found === 'number' ? <RotateCcw /> : <Mic />}
              onClick={() => {
                setFound(null);
                pitch.start();
              }}
            >
              {typeof found === 'number' ? t('voiceRange.again') : t('voiceRange.record')}
            </Button>
          )}
          {typeof found === 'number' && !recording ? (
            <Button variant="primary" icon={<Check />} onClick={() => onFound(found)}>
              {t('voiceRange.use')}
            </Button>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

function Result({
  range,
  onAgain,
  onSaved,
}: {
  range: VoiceRange;
  onAgain: () => void;
  onSaved: () => void;
}) {
  const player = usePlayer();
  const setVoiceRange = useSettings((s) => s.setVoiceRange);
  const save = () => {
    setVoiceRange(range);
    void addMeasurement('voiceRange', range.high - range.low, { ...range }).catch(() =>
      toast({ message: t('voiceRange.saveError'), tone: 'warning' }),
    );
    toast({ message: t('voiceRange.saved'), tone: 'success' });
    onSaved();
  };
  return (
    <Card title={t('voiceRange.resultTitle')}>
      <div className="flex flex-col gap-4">
        <p className="text-2xl font-semibold" data-range={`${range.low}-${range.high}`}>
          <RangeText range={range} />
        </p>
        <p className="text-sm text-muted">
          {t('voiceRange.voiceType', { type: t(`voiceRange.types.${voiceTypeOf(range)}`) })}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<Play />}
            onClick={() =>
              player.play(
                {
                  notes: [
                    { beat: 0, beats: 1.5, pitch: range.low },
                    { beat: 2, beats: 1.5, pitch: range.high },
                  ],
                },
                { tempo: 90 },
              )
            }
          >
            {t('voiceRange.listen')}
          </Button>
          <Button icon={<RotateCcw />} onClick={onAgain}>
            {t('voiceRange.again')}
          </Button>
          <Button variant="primary" icon={<Check />} onClick={save}>
            {t('voiceRange.save')}
          </Button>
        </div>
      </div>
    </Card>
  );
}

/** Stimmumfang-Assistent: tiefster und höchster bequemer Ton, gehalten gesungen. */
export function VoiceRangePage() {
  const current = useSettings((s) => s.voiceRange);
  const [low, setLow] = useState<number | null>(null);
  const [high, setHigh] = useState<number | null>(null);
  const [run, setRun] = useState(0);
  const range = low !== null && high !== null ? voiceRangeOf(low, high) : null;

  const restart = () => {
    setLow(null);
    setHigh(null);
    setRun((r) => r + 1);
  };

  return (
    <>
      <BackLink to="/ueben" label={t('practice.title')} />
      <PageHeader title={t('voiceRange.title')} intro={t('voiceRange.intro')} />
      <div className="flex flex-col gap-6">
        <Notice tone="info" title={t('voiceRange.currentTitle')}>
          {current ? <RangeText range={current} /> : t('voiceRange.none')}
        </Notice>
        <AudioGate>
          <MicGate>
            {low === null ? (
              <Capture key={`low${run}`} step="low" onFound={setLow} />
            ) : high === null ? (
              <Capture key={`high${run}`} step="high" onFound={setHigh} />
            ) : range ? (
              <Result range={range} onAgain={restart} onSaved={restart} />
            ) : (
              <Notice tone="warning" title={t('voiceRange.tooSmallTitle')}>
                <p>{t('voiceRange.tooSmall')}</p>
                <Button className="mt-3" icon={<RotateCcw />} onClick={restart}>
                  {t('voiceRange.again')}
                </Button>
              </Notice>
            )}
          </MicGate>
        </AudioGate>
        <History />
      </div>
    </>
  );
}
