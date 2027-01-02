import { AudioLines, Info, Mic, Monitor, Moon, Play, RotateCcw, Sun } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { render, toneMusical } from '@/audio/plan';
import { PITCHED_VOICES } from '@/audio/types';
import { t } from '@/content/i18n';
import type { KeyContext } from '@/exercises/degrees/context';
import { DIATONIC, type DegreeId } from '@/exercises/degrees/items';
import { DIATONIC_TRIADS } from '@/generators/progression';
import type { BaseQuestion } from '@/exercises/types';
import { DAILY_MINUTES } from '@/learning/daily';
import { DAILY_GOALS } from '@/learning/streak';
import {
  A4_RANGE,
  FONT_SCALE,
  SING_TOLERANCES,
  useSettings,
  type ThemePreference,
  type VolumeSettings,
} from '@/state/settings-store';
import { ensureEngine } from '@/ui/audio/use-audio';
import { compactTitleHeight } from '@/ui/layout/compact-title';
import { MidiCard } from '@/ui/midi/MidiCard';
import { LatencyCard } from '@/ui/rhythm/LatencyCard';
import { useLabeler } from '@/ui/session/labels';
import {
  Button,
  buttonClasses,
  chipClasses,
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
import { useFontScale, useSystemTextScale } from '@/ui/theme/system-text';
import { DataCard } from './settings/DataCard';
import { PracticeTimeSetting } from './settings/PracticeTimeSetting';
import { SETTINGS_SECTIONS, settingsSectionAnchor } from './settings/sections';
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
  const shownScale = useFontScale();
  const systemScale = useSystemTextScale();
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
          description={
            // Am iPhone mit größerer Systemschrift: sagen, warum es größer ist (D-183).
            systemScale !== null && systemScale > 1.004
              ? t('settings.fontScale.device', {
                  device: /iPad|Macintosh/.test(navigator.userAgent)
                    ? t('settings.fontScale.iPad')
                    : t('settings.fontScale.iPhone'),
                  value: Math.round(shownScale * 100),
                })
              : t('settings.fontScale.hint')
          }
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
        <p className="rounded-control bg-surface-2 px-4 py-3 text-sm" aria-live="polite">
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
        <p className="rounded-control bg-surface-2 px-4 py-3 text-sm" aria-live="polite">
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
        <p className="rounded-control bg-surface-2 px-4 py-3 text-sm" aria-live="polite">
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
  const haptics = useSettings((s) => s.haptics);
  const defaultVoice = useSettings((s) => s.defaultVoice);
  const { setA4, setVolume, setDefaultVoice, setHaptics, resetSound } = useSettings.getState();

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
            {...(bus === 'feedback' ? { description: t('settings.volumes.feedbackHint') } : {})}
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
        <Switch
          label={t('settings.haptics.label')}
          description={t('settings.haptics.hint')}
          checked={haptics}
          onChange={setHaptics}
        />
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
  const replaySolution = useSettings((s) => s.replaySolution);
  const dailyHelpers = useSettings((s) => s.dailyHelpers);
  const listenSpeak = useSettings((s) => s.listenSpeak);
  const {
    setDailyGoal,
    setAutoAdvance,
    setDailyMinutes,
    setReplaySolution,
    setDailyHelpers,
    setListenSpeak,
  } = useSettings.getState();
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
        <Switch
          label={t('settings.replaySolution.label')}
          description={t('settings.replaySolution.hint')}
          checked={replaySolution}
          onChange={setReplaySolution}
        />
        <Switch
          label={t('settings.dailyHelpers.label')}
          description={t('settings.dailyHelpers.hint')}
          checked={dailyHelpers}
          onChange={setDailyHelpers}
        />
        <Switch
          label={t('settings.listenSpeak.label')}
          description={t('settings.listenSpeak.hint')}
          checked={listenSpeak}
          onChange={setListenSpeak}
        />
        <PracticeTimeSetting />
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

const CARDS: Record<string, () => ReactNode> = {
  lernen: LearningCard,
  darstellung: AppearanceCard,
  notennamen: NamesCard,
  klang: SoundCard,
  midi: MidiCard,
  rhythmus: LatencyCard,
  singen: SingingCard,
  daten: DataCard,
  mehr: MoreCard,
};

const NAV_ID = 'einstellungen-bereiche';

/** Abstand zum oberen Rand, damit nichts unter der Sprungleiste landet. */
function navOffset(): number {
  // Auf breiten Bildschirmen klebt die Sprungleiste oben; ihre Höhe hängt davon ab, wie oft
  // sie umbricht. Darum den Abstand messen, statt ihn fest zu schätzen. Am Handy liegt dort die
  // Leiste mit dem kleinen Titel (D-181).
  const nav = document.getElementById(NAV_ID);
  const sticky = nav !== null && getComputedStyle(nav).position === 'sticky';
  return (sticky ? nav.offsetHeight : 0) + compactTitleHeight() + 16;
}

/** Springt zu einem Bereich und setzt den Fokus dorthin (für Tastatur und Screenreader). */
function jumpTo(id: string, smooth: boolean) {
  const el = document.getElementById(settingsSectionAnchor(id));
  if (!el) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Selbst gerechnet statt scrollIntoView: Der Seitenabstand oben (useNavScrollPadding) käme
  // dort noch einmal dazu.
  window.scrollTo({
    top: el.getBoundingClientRect().top + window.scrollY - navOffset(),
    behavior: smooth && !reduced ? 'smooth' : 'auto',
  });
  el.focus({ preventScroll: true });
}

/**
 * Solange die Sprungleiste oben klebt, hält die Seite darunter Platz frei: Was per Tastatur den
 * Fokus bekommt, scrollt der Browser dann nie unter die Leiste (WCAG 2.4.11).
 */
function useNavScrollPadding() {
  useEffect(() => {
    const nav = document.getElementById(NAV_ID);
    if (!nav) return;
    const root = document.documentElement;
    const update = () => {
      root.style.scrollPaddingTop = `${navOffset()}px`;
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(nav);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      root.style.scrollPaddingTop = '';
    };
  }, []);
}

/** Sprungmarken zu allen Bereichen, damit die lange Seite übersichtlich bleibt (D-127). */
function SectionNav() {
  return (
    <nav
      id={NAV_ID}
      aria-label={t('settings.jumpTo')}
      className="z-10 -mx-[20px] mb-6 bg-canvas sand px-[20px] py-2 sm:-mx-6 sm:px-6 lg:sticky lg:top-0 lg:-mx-2 lg:px-2"
    >
      <ul className="flex flex-wrap gap-2">
        {SETTINGS_SECTIONS.map((section) => (
          <li key={section.id}>
            <button
              type="button"
              onClick={() => jumpTo(section.id, true)}
              className={chipClasses()}
            >
              {t(section.title)}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SettingsPage() {
  const [params] = useSearchParams();
  const target = params.get('bereich');
  useNavScrollPadding();

  // Aus der Suche: gleich zum gesuchten Bereich (nach dem Nach-oben-Scrollen des Seitenwechsels).
  useEffect(() => {
    if (!target) return;
    const frame = requestAnimationFrame(() => jumpTo(target, false));
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return (
    <>
      <PageHeader
        title={t('settings.title')}
        intro={t('settings.intro')}
        search
        figure="settings"
      />
      <SectionNav />
      <div className="flex flex-col gap-4">
        {SETTINGS_SECTIONS.map((section) => {
          const SectionCard = CARDS[section.id];
          return (
            <div
              key={section.id}
              id={settingsSectionAnchor(section.id)}
              tabIndex={-1}
              className="rounded-card outline-none"
            >
              {SectionCard ? <SectionCard /> : null}
            </div>
          );
        })}
      </div>
    </>
  );
}
