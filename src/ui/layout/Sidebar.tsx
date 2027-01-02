import { Keyboard, Search } from 'lucide-react';
import { useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { t } from '@/content/i18n';
import { Kbd } from '../components';
import { cx } from '../cx';
import { holdKeyboard } from '../hooks/keyboard-handoff';
import { useTabNavigation } from '../motion/use-navigation';
import { LogoMark } from './LogoMark';
import { NAV_ITEMS } from './nav-items';
import { useNavSelection } from './use-nav-selection';
import { useGlide } from './use-glide';

export function Sidebar({ onOpenShortcuts }: { onOpenShortcuts: () => void }) {
  const { pathname } = useLocation();
  const openTab = useTabNavigation();
  const { current: active, shown } = useNavSelection();
  const slots = useRef<(HTMLElement | null)[]>([]);
  const marker = useRef<HTMLSpanElement>(null);
  useGlide(shown, slots, marker);
  return (
    <aside className="pt-safe pl-safe sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-rail shadow-[inset_-0.5px_0_0_var(--separator)] [view-transition-name:sidebar] lg:flex">
      <div className="flex items-center gap-3 px-6 pt-8 pb-7">
        <LogoMark className="size-9" />
        <span className="text-[1.375rem] font-bold tracking-[-0.02em]">{t('app.name')}</span>
      </div>
      <div className="px-3 pb-5">
        <Link
          to="/suche"
          aria-keyshortcuts="/"
          aria-current={pathname === '/suche' ? 'page' : undefined}
          // Am iPad kommt die Tastatur gleich mit der Suche (D-186).
          onClick={pathname === '/suche' ? undefined : holdKeyboard}
          className={cx(
            'flex min-h-11 items-center gap-3 rounded-full px-4 text-sm transition-colors duration-150',
            pathname === '/suche'
              ? 'bg-accent-soft text-fg'
              : 'bg-[var(--fill)] text-muted hover:bg-[var(--fill-hover)] hover:text-fg',
          )}
        >
          <Search aria-hidden="true" className="size-4 text-accent" />
          <span className="flex-1">{t('nav.searchHint')}</span>
          <span aria-hidden="true">
            <Kbd>/</Kbd>
          </span>
        </Link>
      </div>
      <nav aria-label={t('nav.label')} className="flex-1 px-3">
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map((item, i) => {
            const selected = i === shown;
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <Link
                  ref={(el) => {
                    slots.current[i] = el;
                  }}
                  to={item.to}
                  onClick={(event) => {
                    openTab(i, event);
                  }}
                  aria-current={i === active ? 'page' : undefined}
                  className={cx(
                    'relative isolate flex min-h-12 items-center gap-3 rounded-full px-4 font-medium transition-colors duration-150',
                    selected ? 'text-fg' : 'text-muted hover:bg-[var(--fill)] hover:text-fg',
                  )}
                >
                  {selected ? (
                    <span
                      ref={marker}
                      aria-hidden="true"
                      className="absolute inset-0 -z-10 rounded-full bg-[var(--fill)]"
                    />
                  ) : null}
                  <Icon
                    aria-hidden="true"
                    className={cx('size-[1.375rem] shrink-0', selected && 'text-accent')}
                  />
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
          className="flex min-h-11 w-full items-center gap-3 rounded-full px-4 text-sm text-muted transition-colors duration-150 hover:bg-[var(--fill)] hover:text-fg"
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
