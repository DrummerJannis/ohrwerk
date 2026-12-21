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
      className="pb-safe pl-safe pr-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-rail/95 backdrop-blur-md lg:hidden"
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
                  'group flex min-h-16 flex-col items-center justify-center gap-1 px-0.5 text-center text-[0.6875rem] leading-tight font-semibold hyphens-auto transition-colors duration-150',
                  active ? 'text-fg' : 'text-muted hover:text-fg',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cx(
                    'flex h-7 w-14 items-center justify-center rounded-full transition-colors duration-150',
                    active ? 'bg-accent-soft text-accent' : 'group-hover:bg-surface/60',
                  )}
                >
                  <Icon className="size-[1.375rem]" />
                </span>
                {t(item.label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
