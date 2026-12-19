import { Link, useLocation } from 'react-router';
import { t } from '@/content/i18n';
import { cx } from '../cx';
import { isNavActive, NAV_ITEMS } from './nav-items';

/** Tab-Leiste am unteren Rand für schmale Bildschirme (Daumenreichweite). */
export function TabBar() {
  const { pathname } = useLocation();
  return (
    <nav
      aria-label={t('nav.label')}
      className="pb-safe pl-safe pr-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 backdrop-blur-md lg:hidden"
    >
      <ul className="mx-auto flex max-w-lg">
        {NAV_ITEMS.map((item) => {
          const active = isNavActive(item, pathname);
          const Icon = item.icon;
          return (
            <li key={item.to} className="flex-1">
              <Link
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'flex min-h-16 flex-col items-center justify-center gap-1 px-0.5 text-center text-[0.6875rem] leading-tight font-medium hyphens-auto transition-colors duration-150',
                  active ? 'text-accent' : 'text-muted hover:text-fg',
                )}
              >
                <Icon aria-hidden="true" className="size-6" />
                {t(item.label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
