import {
  AudioLines,
  Download,
  Info,
  Mic,
  Monitor,
  Moon,
  Play,
  RotateCcw,
  Sun,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router';
import { render, toneMusical } from '@/audio/plan';
import { PITCHED_VOICES } from '@/audio/types';
import { t } from '@/content/i18n';
import {
  BackupError,
  backupFileName,
  createBackup,
  parseBackup,
  restoreBackup,
  type BackupFile,
} from '@/data/backup';
import { requestPersistentStorage } from '@/data/repos';
import type { KeyContext } from '@/exercises/degrees/context';
import { DIATONIC, type DegreeId } from '@/exercises/degrees/items';
import { DIATONIC_TRIADS } from '@/generators/progression';
import type { BaseQuestion } from '@/exercises/types';
import { DAILY_MINUTES } from '@/learning/daily';
import { DAILY_GOALS } from '@/learning/streak';
import {
  A4_RANGE,
  currentSettings,
  FONT_SCALE,
  SING_TOLERANCES,
  useSettings,
  type ThemePreference,
  type VolumeSettings,
} from '@/state/settings-store';
import { ensureEngine } from '@/ui/audio/use-audio';
import { MidiCard } from '@/ui/midi/MidiCard';
import { LatencyCard } from '@/ui/rhythm/LatencyCard';
import { useLabeler } from '@/ui/session/labels';
import {
  Button,
  buttonClasses,
  Card,
  Dialog,
  Notice,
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

type PreviewKey = BaseQuestion & KeyContext;

/** Tonarten für die Vorschau der Tonstufen: C-Dur und c-Moll. */
const PREVIEW_MAJOR: PreviewKey = {
  item: 'degree:major:1',
  voice: 'piano',
  context: 'major',
  frame: 'cadence',
  tonic: 'C4',
  cadence: null,
};
const PREVIEW_MINOR: PreviewKey = { ...PREVIEW_MAJOR, item: 'degree:minor:1', context: 'minor' };

function NamesCard() {
  const noteNaming = useSettings((s) => s.noteNaming);
  const octaveNotation = useSettings((s) => s.octaveNotation);
  const intervalNames = useSettings((s) => s.intervalNames);
  const degreeNames = useSettings((s) => s.degreeNames);
  const minorSolfege = useSettings((s) => s.minorSolfege);
  const harmonyNames = useSettings((s) => s.harmonyNames);
  const {
    setNoteNaming,
    setOctaveNotation,
    setIntervalNames,
    setDegreeNames,
    setMinorSolfege,
    setHarmonyNames,
  } = useSettings.getState();
  const names = useNoteNames();
  const labeler = useLabeler();
  const degreePreview = (q: PreviewKey, ids: readonly DegreeId[]) =>
    ids.map((id) => labeler.choice('degree.single', id, q)).join(' ');
  const chordPreview = (mode: 'major' | 'minor') =>
    DIATONIC_TRIADS[mode]
      .map((token) =>
        labeler.choice('harmony.chordDegree', token, { ...PREVIEW_MAJOR, mode } as BaseQuestion),
      )
      .join(' ');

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
        <div>
          <SegmentedControl
            label={t('settings.degreeNames.label')}
            options={[
              { value: 'numbers', label: t('settings.degreeNames.numbers') },
              { value: 'solfege', label: t('settings.degreeNames.solfege') },
              { value: 'notes', label: t('settings.degreeNames.notes') },
            ]}
            value={degreeNames}
            onChange={setDegreeNames}
          />
          <p className="mt-2 text-sm text-muted">{t('settings.degreeNames.hint')}</p>
        </div>
        <div>
          <SegmentedControl
            label={t('settings.minorSolfege.label')}
            options={[
              { value: 'do', label: t('settings.minorSolfege.do') },
              { value: 'la', label: t('settings.minorSolfege.la') },
            ]}
            value={minorSolfege}
            onChange={setMinorSolfege}
          />
          <p className="mt-2 text-sm text-muted">{t('settings.minorSolfege.hint')}</p>
        </div>
        <p className="tabular rounded-control bg-surface-2 px-4 py-3 text-sm" aria-live="polite">
          {t('settings.degreePreview', {
            major: degreePreview(PREVIEW_MAJOR, DIATONIC.major),
            minor: degreePreview(PREVIEW_MINOR, DIATONIC.minor),
          })}
        </p>
        <div>
          <SegmentedControl
            label={t('settings.harmonyNames.label')}
            options={[
              { value: 'roman', label: t('settings.harmonyNames.roman') },
              { value: 'functions', label: t('settings.harmonyNames.functions') },
            ]}
            value={harmonyNames}
            onChange={setHarmonyNames}
          />
          <p className="mt-2 text-sm text-muted">{t('settings.harmonyNames.hint')}</p>
        </div>
        <p className="tabular rounded-control bg-surface-2 px-4 py-3 text-sm" aria-live="polite">
          {t('settings.harmonyPreview', {
            major: chordPreview('major'),
            minor: chordPreview('minor'),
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

function LearningCard() {
  const dailyGoal = useSettings((s) => s.dailyGoal);
  const autoAdvance = useSettings((s) => s.autoAdvance);
  const dailyMinutes = useSettings((s) => s.dailyMinutes);
  const { setDailyGoal, setAutoAdvance, setDailyMinutes } = useSettings.getState();
  return (
    <Card title={t('settings.learning')}>
      <div className="flex flex-col gap-6">
        <div>
          <SegmentedControl<string>
            label={t('settings.dailyGoal.label')}
            options={DAILY_GOALS.map((g) => ({
              value: String(g),
              label:
                g === 1 ? t('settings.dailyGoal.one') : t('settings.dailyGoal.value', { value: g }),
            }))}
            value={String(dailyGoal)}
            onChange={(v) => {
              const goal = DAILY_GOALS.find((g) => String(g) === v);
              if (goal) setDailyGoal(goal);
            }}
          />
          <p className="mt-2 text-sm text-muted">{t('settings.dailyGoal.hint')}</p>
        </div>
        <div>
          <SegmentedControl<string>
            label={t('settings.dailyMinutes.label')}
            options={DAILY_MINUTES.map((m) => ({
              value: String(m),
              label: t('settings.dailyMinutes.value', { value: m }),
            }))}
            value={String(dailyMinutes)}
            onChange={(v) => {
              const minutes = DAILY_MINUTES.find((m) => String(m) === v);
              if (minutes) setDailyMinutes(minutes);
            }}
          />
          <p className="mt-2 text-sm text-muted">{t('settings.dailyMinutes.hint')}</p>
        </div>
        <Switch
          label={t('settings.autoAdvance.label')}
          description={t('settings.autoAdvance.hint')}
          checked={autoAdvance}
          onChange={setAutoAdvance}
        />
      </div>
    </Card>
  );
}

function SingingCard() {
  const voiceRange = useSettings((s) => s.voiceRange);
  const tolerance = useSettings((s) => s.singTolerance);
  const octave = useSettings((s) => s.singOctave);
  const inDaily = useSettings((s) => s.singInDaily);
  const { setSingTolerance, setSingOctave, setSingInDaily } = useSettings.getState();
  const names = useNoteNames();
  return (
    <Card title={t('settings.singing')} description={t('settings.singingIntro')}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2" data-voice-range-setting>
          <p className="text-sm font-medium">{t('settings.voiceRangeLabel')}</p>
          <p className={voiceRange ? 'text-lg font-semibold' : 'text-sm text-muted'}>
            {voiceRange
              ? t('voiceRange.rangeValue', {
                  low: names.midi(voiceRange.low),
                  high: names.midi(voiceRange.high),
                  count: voiceRange.high - voiceRange.low,
                })
              : t('settings.voiceRangeNone')}
          </p>
          <div>
            <Link to="/ueben/stimmumfang" className={buttonClasses('secondary')}>
              <Mic aria-hidden="true" className="size-5" />
              {voiceRange ? t('settings.voiceRangeRemeasure') : t('settings.voiceRangeMeasure')}
            </Link>
          </div>
        </div>
        <div>
          <SegmentedControl<string>
            label={t('settings.singTolerance.label')}
            options={SING_TOLERANCES.map((v) => ({
              value: String(v),
              label: t('settings.singTolerance.value', { value: v }),
            }))}
            value={String(tolerance)}
            onChange={(v) => {
              const next = SING_TOLERANCES.find((x) => String(x) === v);
              if (next) setSingTolerance(next);
            }}
          />
          <p className="mt-2 text-sm text-muted">{t('settings.singTolerance.hint')}</p>
        </div>
        <Switch
          label={t('settings.singOctave.label')}
          description={t('settings.singOctave.hint')}
          checked={octave}
          onChange={setSingOctave}
        />
        <Switch
          label={t('settings.singInDaily.label')}
          description={t('settings.singInDaily.hint')}
          checked={inDaily}
          onChange={setSingInDaily}
        />
      </div>
    </Card>
  );
}

function download(name: string, text: string) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function DataCard() {
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [pending, setPending] = useState<BackupFile | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const replaceAll = useSettings((s) => s.replaceAll);

  useEffect(() => {
    let active = true;
    const check = async () => {
      const ok =
        typeof navigator !== 'undefined' && 'storage' in navigator
          ? await navigator.storage.persisted().catch(() => false)
          : false;
      if (active) setPersisted(ok);
    };
    void check();
    return () => {
      active = false;
    };
  }, []);

  const exportBackup = async () => {
    setBusy(true);
    try {
      const backup = await createBackup(currentSettings(), __APP_VERSION__);
      download(backupFileName(new Date()), JSON.stringify(backup));
      toast({ message: t('settings.exportDone'), tone: 'success' });
      const ok = await requestPersistentStorage();
      setPersisted(ok);
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    try {
      setPending(parseBackup(await file.text()));
    } catch (error) {
      const reason = error instanceof BackupError ? error.message : String(error);
      toast({ message: t('settings.importError', { reason }), tone: 'warning' });
    }
  };

  const confirmImport = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      await restoreBackup(pending);
      if (pending.settings !== undefined && pending.settings !== null) replaceAll(pending.settings);
      toast({ message: t('settings.importDone'), tone: 'success' });
      setPending(null);
    } catch (error) {
      toast({
        message: t('settings.importError', { reason: String(error) }),
        tone: 'warning',
      });
    } finally {
      setBusy(false);
    }
  };

  const exportedAt = pending?.exportedAt ? new Date(pending.exportedAt) : null;
  const dateText =
    exportedAt && !Number.isNaN(exportedAt.getTime())
      ? exportedAt.toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })
      : '?';

  return (
    <Card title={t('settings.data')} description={t('settings.dataIntro')}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            icon={<Download />}
            disabled={busy}
            onClick={() => void exportBackup()}
          >
            {t('settings.exportBackup')}
          </Button>
          <Button icon={<Upload />} disabled={busy} onClick={() => fileInput.current?.click()}>
            {t('settings.importBackup')}
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            tabIndex={-1}
            aria-hidden="true"
            data-testid="backup-file"
            onChange={(e) => void onFile(e)}
          />
        </div>
        {persisted === null ? null : (
          <Notice tone={persisted ? 'success' : 'warning'}>
            {persisted ? t('settings.persisted') : t('settings.notPersisted')}
          </Notice>
        )}
      </div>
      <Dialog
        open={pending !== null}
        onClose={() => setPending(null)}
        title={t('settings.importConfirmTitle')}
        footer={
          <>
            <Button onClick={() => setPending(null)}>{t('settings.cancel')}</Button>
            <Button variant="danger" disabled={busy} onClick={() => void confirmImport()}>
              {t('settings.importConfirm')}
            </Button>
          </>
        }
      >
        <p>{t('settings.importConfirmText', { date: dateText })}</p>
      </Dialog>
    </Card>
  );
}

function MoreCard() {
  return (
    <Card title={t('settings.more')}>
      <div className="flex flex-wrap gap-2">
        <Link to="/sound-check" className={buttonClasses('secondary')}>
          <AudioLines aria-hidden="true" className="size-5" />
          {t('nav.soundCheck')}
        </Link>
        <Link to="/ueber" className={buttonClasses('secondary')}>
          <Info aria-hidden="true" className="size-5" />
          {t('settings.aboutLink')}
        </Link>
      </div>
    </Card>
  );
}

export function SettingsPage() {
  return (
    <>
      <PageHeader title={t('settings.title')} intro={t('settings.intro')} />
      <div className="flex flex-col gap-4">
        <LearningCard />
        <AppearanceCard />
        <NamesCard />
        <SoundCard />
        <MidiCard />
        <LatencyCard />
        <SingingCard />
        <DataCard />
        <MoreCard />
      </div>
    </>
  );
}
