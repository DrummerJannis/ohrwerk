import { AudioLines, Monitor, Moon, Play, RotateCcw, Sun } from 'lucide-react';
import { Link } from 'react-router';
import { render, toneMusical } from '@/audio/plan';
import { PITCHED_VOICES } from '@/audio/types';
import { t } from '@/content/i18n';
import {
  A4_RANGE,
  FONT_SCALE,
  useSettings,
  type ThemePreference,
  type VolumeSettings,
} from '@/state/settings-store';
import { ensureEngine } from '@/ui/audio/use-audio';
import {
  Button,
  buttonClasses,
  Card,
  SegmentedControl,
  Select,
  Slider,
  Switch,
  toast,
} from '@/ui/components';
import { useMediaQuery } from '@/ui/hooks/useMediaQuery';
import { useNoteNames } from '@/ui/hooks/useNoteNames';
import { PageHeader } from '@/ui/layout/PageHeader';
import { VOICE_LABEL } from './sound-check/shared';

const THEME_OPTIONS = [
  { value: 'dark', label: t('settings.theme.dark'), icon: <Moon /> },
  { value: 'light', label: t('settings.theme.light'), icon: <Sun /> },
  { value: 'system', label: t('settings.theme.system'), icon: <Monitor /> },
] as const satisfies readonly { value: ThemePreference; label: string; icon: React.ReactNode }[];

const VOLUME_LABELS = {
  music: 'settings.volumes.music',
  metronome: 'settings.volumes.metronome',
  feedback: 'settings.volumes.feedback',
} as const satisfies Record<keyof VolumeSettings, string>;

function AppearanceCard() {
  const theme = useSettings((s) => s.theme);
  const fontScale = useSettings((s) => s.fontScale);
  const reduceMotion = useSettings((s) => s.reduceMotion);
  const { setTheme, setFontScale, setReduceMotion, resetAppearance } = useSettings.getState();
  const systemReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  return (
    <Card title={t('settings.appearance')}>
      <div className="flex flex-col gap-6">
        <SegmentedControl
          label={t('settings.theme.label')}
          options={THEME_OPTIONS}
          value={theme}
          onChange={setTheme}
        />
        <Slider
          label={t('settings.fontScale.label')}
          description={t('settings.fontScale.hint')}
          value={fontScale}
          min={FONT_SCALE.min}
          max={FONT_SCALE.max}
          step={FONT_SCALE.step}
          onChange={setFontScale}
          formatValue={(v) => t('common.percent', { value: Math.round(v * 100) })}
        />
        <Switch
          label={t('settings.reduceMotion.label')}
          description={
            systemReducedMotion && !reduceMotion
              ? t('settings.reduceMotion.systemActive')
              : t('settings.reduceMotion.hint')
          }
          checked={reduceMotion}
          onChange={setReduceMotion}
        />
        <div>
          <Button
            icon={<RotateCcw />}
            onClick={() => {
              resetAppearance();
              toast({ message: t('settings.resetDone'), tone: 'success' });
            }}
          >
            {t('settings.reset')}
          </Button>
        </div>
      </div>
    </Card>
  );
}

function NamesCard() {
  const noteNaming = useSettings((s) => s.noteNaming);
  const octaveNotation = useSettings((s) => s.octaveNotation);
  const intervalNames = useSettings((s) => s.intervalNames);
  const { setNoteNaming, setOctaveNotation, setIntervalNames } = useSettings.getState();
  const names = useNoteNames();

  return (
    <Card title={t('settings.names')}>
      <div className="flex flex-col gap-6">
        <div>
          <SegmentedControl
            label={t('settings.noteNaming.label')}
            options={[
              { value: 'de', label: t('settings.noteNaming.de') },
              { value: 'intl', label: t('settings.noteNaming.intl') },
              { value: 'solfege', label: t('settings.noteNaming.solfege') },
            ]}
            value={noteNaming}
            onChange={setNoteNaming}
          />
          <p className="mt-2 text-sm text-muted">{t('settings.noteNaming.hint')}</p>
        </div>
        <SegmentedControl
          label={t('settings.octaveNotation.label')}
          options={[
            { value: 'helmholtz', label: t('settings.octaveNotation.helmholtz') },
            { value: 'scientific', label: t('settings.octaveNotation.scientific') },
          ]}
          value={octaveNotation}
          onChange={setOctaveNotation}
        />
        <SegmentedControl
          label={t('settings.intervalNames.label')}
          options={[
            { value: 'long', label: t('settings.intervalNames.long') },
            { value: 'short', label: t('settings.intervalNames.short') },
          ]}
          value={intervalNames}
          onChange={setIntervalNames}
        />
        <p className="tabular rounded-control bg-surface-2 px-4 py-3 text-sm" aria-live="polite">
          {t('settings.preview', {
            note: ['F#4', 'Bb3', 'B4', 'Eb5'].map(names.note).join(', '),
            interval: names.interval('k6'),
          })}
        </p>
      </div>
    </Card>
  );
}

function SoundCard() {
  const a4 = useSettings((s) => s.a4);
  const volumes = useSettings((s) => s.volumes);
  const defaultVoice = useSettings((s) => s.defaultVoice);
  const { setA4, setVolume, setDefaultVoice, resetSound } = useSettings.getState();

  const testSound = () => {
    const engine = ensureEngine();
    if (!engine) return;
    const plan = render(toneMusical(defaultVoice === 'bass' ? 45 : 69, 2), {
      voice: defaultVoice,
      tempo: 90,
    });
    if (defaultVoice === 'piano') void engine.whenPianoReady().then(() => engine.play(plan));
    else engine.play(plan);
  };

  return (
    <Card title={t('settings.sound')}>
      <div className="flex flex-col gap-6">
        <div>
          <Select
            label={t('settings.defaultVoice.label')}
            options={PITCHED_VOICES.map((v) => ({ value: v, label: t(VOICE_LABEL[v]) }))}
            value={defaultVoice}
            onChange={setDefaultVoice}
          />
          <p className="mt-2 text-sm text-muted">{t('settings.defaultVoice.hint')}</p>
        </div>
        <Slider
          label={t('settings.a4.label')}
          description={t('settings.a4.hint')}
          value={a4}
          min={A4_RANGE.min}
          max={A4_RANGE.max}
          step={1}
          onChange={setA4}
          formatValue={(v) => t('settings.a4.value', { value: v })}
        />
        {(Object.keys(VOLUME_LABELS) as (keyof VolumeSettings)[]).map((bus) => (
          <Slider
            key={bus}
            label={t(VOLUME_LABELS[bus])}
            value={volumes[bus]}
            min={0}
            max={1}
            step={0.05}
            onChange={(v) => {
              setVolume(bus, v);
            }}
            formatValue={(v) => t('common.percent', { value: Math.round(v * 100) })}
          />
        ))}
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" icon={<Play />} onClick={testSound}>
            {t('settings.testSound')}
          </Button>
          <Link to="/sound-check" className={buttonClasses('secondary')}>
            <AudioLines aria-hidden="true" className="size-5" />
            {t('settings.soundCheckLink')}
          </Link>
          <Button
            variant="ghost"
            icon={<RotateCcw />}
            onClick={() => {
              resetSound();
              toast({ message: t('settings.resetSoundDone'), tone: 'success' });
            }}
          >
            {t('settings.resetSound')}
          </Button>
        </div>
      </div>
    </Card>
  );
}

export function SettingsPage() {
  return (
    <>
      <PageHeader title={t('settings.title')} intro={t('settings.intro')} />
      <div className="flex flex-col gap-4">
        <AppearanceCard />
        <NamesCard />
        <SoundCard />
      </div>
    </>
  );
}
