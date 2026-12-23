import { useEffect, useRef, type RefObject } from 'react';
import { Link, useLocation } from 'react-router';
import { t } from '@/content/i18n';
import { cx } from '../cx';
import { isNavActive, NAV_ITEMS } from './nav-items';
import { useGlide } from './use-glide';

/**
 * Die Leiste liegt fest über dem unteren Rand. Solange sie zu sehen ist, hält die Seite dort
 * Platz frei: Was per Tastatur den Fokus bekommt, scrollt der Browser dann nie unter die Leiste
 * (WCAG 2.4.11, etwa am iPad mit Tastatur).
 */
function useBottomScrollPadding(bar: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const root = document.documentElement;
    const update = () => {
      root.style.scrollPaddingBottom = el.offsetHeight > 0 ? `${el.offsetHeight + 16}px` : '';
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.scrollPaddingBottom = '';
    };
  }, [bar]);
}

/** Tab-Leiste am unteren Rand für schmale Bildschirme (Daumenreichweite). */
export function TabBar() {
  const { pathname } = useLocation();
  const active = NAV_ITEMS.findIndex((item) => isNavActive(item, pathname));
  const slots = useRef<(HTMLElement | null)[]>([]);
  const marker = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLElement>(null);
  useGlide(active, slots, marker);
  useBottomScrollPadding(bar);
  return (
    <nav
      ref={bar}
      aria-label={t('nav.label')}
      className="pb-safe pl-safe pr-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-rail/95 backdrop-blur-md [view-transition-name:tabbar] lg:hidden"
    >
      <ul className="mx-auto flex max-w-lg">
        {NAV_ITEMS.map((item, i) => {
          const current = i === active;
          const Icon = item.icon;
          return (
            <li key={item.to} className="flex-1">
              <Link
                to={item.to}
                aria-current={current ? 'page' : undefined}
                className={cx(
                  'group flex min-h-16 flex-col items-center justify-center gap-1 px-0.5 text-center text-[0.6875rem] leading-tight font-semibold hyphens-auto transition-colors duration-150',
                  current ? 'text-fg' : 'text-muted hover:text-fg',
                )}
              >
                <span
                  ref={(el) => {
                    slots.current[i] = el;
                  }}
                  aria-hidden="true"
                  className={cx(
                    'relative flex h-7 w-14 items-center justify-center rounded-full transition-colors duration-150',
                    current ? 'text-accent' : 'group-hover:bg-surface/60',
                  )}
                >
                  {current ? (
                    <span ref={marker} className="absolute inset-0 rounded-full bg-accent-soft" />
                  ) : null}
                  <Icon className="relative size-[1.375rem]" />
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
