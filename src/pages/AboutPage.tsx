import { ArrowRight, ExternalLink } from 'lucide-react';
import { Link } from 'react-router';
import { t } from '@/content/i18n';
import { LICENSES } from '@/content/licenses';
import { Card } from '@/ui/components';
import { BackLink } from '@/ui/layout/BackLink';
import { PageHeader } from '@/ui/layout/PageHeader';

const buildDate = new Intl.DateTimeFormat('de-DE', { dateStyle: 'long' }).format(
  new Date(__BUILD_DATE__),
);

export function AboutPage() {
  return (
    <>
      <BackLink to="/einstellungen" label={t('settings.title')} />
      <PageHeader title={t('about.title')} intro={t('about.intro')} />
      <div className="flex flex-col gap-4">
        <Card title={t('about.privacyTitle')}>
          <p className="text-sm">{t('about.privacy')}</p>
        </Card>

        <Card title={t('about.licensesTitle')} description={t('about.licensesIntro')}>
          <ul className="divide-y-[0.5px] divide-[var(--separator)]">
            {LICENSES.map((entry) => (
              // Name und Lizenz in einer Zeile; ist sie zu schmal (große Schrift, kleines Handy),
              // rückt die Lizenz darunter nach rechts, statt „Apache-2.0“ zu zerbrechen.
              <li
                key={entry.name}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 py-2.5 text-sm"
              >
                <a
                  href={entry.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-accent underline-offset-4 hover:underline"
                >
                  {entry.name}
                  <ExternalLink aria-hidden="true" className="size-3.5" />
                </a>
                <span className="ms-auto whitespace-nowrap text-muted">{entry.license}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title={t('about.assetsTitle')}>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm">
            <li>{t('about.assetsIcon')}</li>
            <li>{t('about.assetsIcons')}</li>
            <li>{t('about.assetsPiano')}</li>
            <li>{t('about.assetsSynths')}</li>
            <li>{t('about.assetsSongs')}</li>
            <li>{t('about.assetsFonts')}</li>
          </ul>
        </Card>

        <Card title={t('about.versionTitle')}>
          <p className="text-sm">
            {t('about.version', { version: __APP_VERSION__, date: buildDate })}
          </p>
          <Link
            to="/gestaltung"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent underline-offset-4 hover:underline"
          >
            {t('about.designLink')}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </Card>
      </div>
    </>
  );
}
