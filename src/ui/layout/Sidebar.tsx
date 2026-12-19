import { Keyboard, Search } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { t } from '@/content/i18n';
import { Kbd } from '../components';
import { cx } from '../cx';
import { LogoMark } from './LogoMark';
import { isNavActive, NAV_ITEMS } from './nav-items';

export function Sidebar({ onOpenShortcuts }: { onOpenShortcuts: () => void }) {
  const { pathname } = useLocation();
  return (
    <aside className="pt-safe pl-safe sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-surface lg:flex">
      <div className="flex items-center gap-3 px-6 pt-7 pb-6">
        <LogoMark className="size-9" />
        <span className="text-xl font-semibold tracking-tight">{t('app.name')}</span>
      </div>
      <div className="px-3 pb-5">
        <Link
          to="/suche"
          aria-keyshortcuts="/"
          aria-current={pathname === '/suche' ? 'page' : undefined}
          className={cx(
            'flex min-h-11 items-center gap-3 rounded-control border px-3 text-sm transition-colors duration-150',
            pathname === '/suche'
              ? 'border-accent/50 bg-accent-soft text-accent'
              : 'border-border bg-surface-2 text-muted hover:border-border-strong hover:text-fg',
          )}
        >
          <Search aria-hidden="true" className="size-4" />
          <span className="flex-1">{t('nav.searchHint')}</span>
          <span aria-hidden="true">
            <Kbd>/</Kbd>
          </span>
        </Link>
      </div>
      <nav aria-label={t('nav.label')} className="flex-1 px-3">
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = isNavActive(item, pathname);
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={cx(
                    'flex min-h-11 items-center gap-3 rounded-control px-3 font-medium transition-colors duration-150',
                    active
                      ? 'bg-accent-soft text-accent'
                      : 'text-muted hover:bg-surface-2 hover:text-fg',
                  )}
                >
                  <Icon aria-hidden="true" className="size-5" />
                  {t(item.label)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="px-3 pb-6">
        <button
          type="button"
          onClick={onOpenShortcuts}
          aria-keyshortcuts="?"
          className="flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-sm text-muted transition-colors duration-150 hover:bg-surface-2 hover:text-fg"
        >
          <Keyboard aria-hidden="true" className="size-5" />
          <span className="flex-1 text-left">{t('shortcuts.title')}</span>
          <span aria-hidden="true">
            <Kbd>?</Kbd>
          </span>
        </button>
      </div>
    </aside>
  );
}
