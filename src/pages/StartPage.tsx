import { ArrowRight, Ear, Gauge, GitCompareArrows, Repeat2, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { t, type StringKey } from '@/content/i18n';
import { buttonClasses, Card, Notice } from '@/ui/components';
import { useMediaQuery } from '@/ui/hooks/useMediaQuery';
import { PageHeader } from '@/ui/layout/PageHeader';

const PRINCIPLES: { key: 'context' | 'contrast' | 'spacing' | 'speed'; icon: LucideIcon }[] = [
  { key: 'context', icon: Ear },
  { key: 'contrast', icon: GitCompareArrows },
  { key: 'spacing', icon: Repeat2 },
  { key: 'speed', icon: Gauge },
];

function isStandalone(displayModeStandalone: boolean): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return displayModeStandalone || nav.standalone === true;
}

export function StartPage() {
  const standalone = isStandalone(useMediaQuery('(display-mode: standalone)'));

  return (
    <>
      <PageHeader title={t('start.title')} intro={t('start.intro')} />

      <section aria-labelledby="principles-title" className="mb-8">
        <h2 id="principles-title" className="mb-4 text-lg font-semibold">
          {t('start.principlesTitle')}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {PRINCIPLES.map(({ key, icon: Icon }) => (
            <li key={key} className="rounded-card border border-border bg-surface p-5">
              <div className="mb-3 inline-flex size-10 items-center justify-center rounded-full bg-accent-soft text-accent">
                <Icon aria-hidden="true" className="size-5" />
              </div>
              <h3 className="font-semibold">{t(`start.principles.${key}.title` as StringKey)}</h3>
              <p className="mt-1 text-sm text-muted">
                {t(`start.principles.${key}.text` as StringKey)}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {standalone ? (
        <Notice tone="success" className="mb-8">
          {t('start.installedHint')}
        </Notice>
      ) : (
        <Card
          title={t('start.installTitle')}
          description={t('start.installIntro')}
          className="mb-8"
        >
          <ul className="flex list-disc flex-col gap-2 pl-5 text-sm">
            <li>{t('start.installIphone')}</li>
            <li>{t('start.installMac')}</li>
          </ul>
          <Notice tone="warning" className="mt-4">
            {t('start.installNote')}
          </Notice>
        </Card>
      )}

      <Link to="/einstellungen" className={buttonClasses('secondary', 'md')}>
        {t('start.settingsCta')}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </>
  );
}
