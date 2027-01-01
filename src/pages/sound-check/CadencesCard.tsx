import { Play } from 'lucide-react';
import { useState } from 'react';
import { progressionMusical, render } from '@/audio/plan';
import { t } from '@/content/i18n';
import {
  cadencesFor,
  chordVoices,
  generateCadence,
  type Cadence,
  type CadenceId,
} from '@/generators/cadence';
import {
  functionLabel,
  keysUpTo,
  midiOf,
  pitchClassOf,
  romanNumeral,
  type KeyRef,
  type Mode,
} from '@/theory';
import { Button, Card, Select } from '@/ui/components';
import { cx } from '@/ui/cx';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import type { SectionProps } from './shared';

const KEYS = [...keysUpTo(6, 'major'), ...keysUpTo(6, 'minor')];
const keyValue = (k: KeyRef) => `${k.tonic}:${k.mode}`;

export function CadencesCard({
  rng,
  voice,
  play,
  activeTags,
}: Omit<SectionProps, 'engine'> & { activeTags: ReadonlySet<string> }) {
  const names = useNoteNames();
  const [keyId, setKeyId] = useState('C:major');
  const [pattern, setPattern] = useState<CadenceId | 'random'>('random');
  const [cadence, setCadence] = useState<Cadence | null>(null);

  const [tonic = 'C', modeRaw = 'major'] = keyId.split(':');
  const key: KeyRef = { tonic, mode: modeRaw as Mode };
  const patterns = cadencesFor(key.mode);
  const effectivePattern =
    pattern !== 'random' && patterns.some((p) => p.id === pattern) ? pattern : 'random';

  const playCadence = () => {
    const generated = generateCadence(
      rng,
      key,
      effectivePattern === 'random' ? {} : { pattern: effectivePattern },
    );
    setCadence(generated);
    const music = progressionMusical(
      generated.chords.map((c) => ({ pitches: chordVoices(c).map(midiOf), beats: c.beats })),
    );
    play(
      render(music, { voice: voice === 'bass' ? 'piano' : voice, tempo: 92 }),
      voice === 'bass' ? 'piano' : voice,
    );
  };

  return (
    <Card title={t('soundCheck.cadences.title')} description={t('soundCheck.cadences.description')}>
      <div className="flex flex-col gap-4">
        <Select
          label={t('soundCheck.cadences.key')}
          options={KEYS.map((k) => ({ value: keyValue(k), label: names.key(k) }))}
          value={keyId}
          onChange={setKeyId}
        />
        <Select
          label={t('soundCheck.cadences.pattern')}
          options={[
            { value: 'random', label: t('soundCheck.cadences.random') },
            ...patterns.map((p) => ({ value: p.id, label: p.label })),
          ]}
          value={effectivePattern}
          onChange={(v) => {
            setPattern(v);
          }}
        />
        <div>
          <Button variant="primary" icon={<Play />} onClick={playCadence}>
            {t('soundCheck.cadences.play')}
          </Button>
        </div>
      </div>
      {cadence ? (
        <div className="mt-4">
          <h3 className="mb-2 text-sm text-muted">
            {t('soundCheck.cadences.analysis')}: {names.key(cadence.key)}
          </h3>
          <ol className="flex flex-wrap gap-2">
            {cadence.chords.map((c, i) => {
              const ref = { root: c.root, type: c.type, inversion: c.inversion };
              const active = activeTags.has(`c${String(i)}`);
              return (
                <li
                  key={`${String(i)}-${c.root}`}
                  className={cx(
                    'min-w-16 rounded-control px-3 py-2 text-center transition-colors',
                    active
                      ? 'bg-accent-soft shadow-[inset_0_0_0_1.5px_var(--accent)]'
                      : 'bg-[var(--fill)]',
                  )}
                >
                  <span className="block font-semibold">
                    {names.chord(
                      c.root,
                      c.type,
                      c.inversion > 0 ? pitchClassOf(c.bass) : undefined,
                    )}
                  </span>
                  <span className="block text-sm text-muted">{romanNumeral(cadence.key, ref)}</span>
                  <span className="block text-sm text-muted">
                    {functionLabel(cadence.key, ref) ?? ''}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}
    </Card>
  );
}
