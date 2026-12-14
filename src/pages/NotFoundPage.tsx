import { Link } from 'react-router';
import { t } from '@/content/i18n';
import { buttonClasses } from '@/ui/components';
import { PageHeader } from '@/ui/layout/PageHeader';

export function NotFoundPage() {
  return (
    <>
      <PageHeader title={t('notFound.title')} intro={t('notFound.text')} />
      <Link to="/" className={buttonClasses('primary')}>
        {t('notFound.back')}
      </Link>
    </>
  );
}
