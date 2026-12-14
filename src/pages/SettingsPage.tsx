import { Monitor, Moon, RotateCcw, Sun } from 'lucide-react';
import { t } from '@/content/i18n';
import { FONT_SCALE, useSettings, type ThemePreference } from '@/state/settings-store';
import { Button, Card, SegmentedControl, Slider, Switch, toast } from '@/ui/components';
import { useMediaQuery } from '@/ui/hooks/useMediaQuery';
import { PageHeader } from '@/ui/layout/PageHeader';

const THEME_OPTIONS = [
  { value: 'dark', label: t('settings.theme.dark'), icon: <Moon /> },
  { value: 'light', label: t('settings.theme.light'), icon: <Sun /> },
  { value: 'system', label: t('settings.theme.system'), icon: <Monitor /> },
] as const satisfies readonly { value: ThemePreference; label: string; icon: React.ReactNode }[];

export function SettingsPage() {
  const theme = useSettings((s) => s.theme);
  const fontScale = useSettings((s) => s.fontScale);
  const reduceMotion = useSettings((s) => s.reduceMotion);
  const { setTheme, setFontScale, setReduceMotion, resetAppearance } = useSettings.getState();
  const systemReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  return (
    <>
      <PageHeader title={t('settings.title')} intro={t('settings.intro')} />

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
    </>
  );
}
