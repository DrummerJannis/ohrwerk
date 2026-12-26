import { useEffect, useRef, type CSSProperties, type RefObject } from 'react';
import { Link, useLocation } from 'react-router';
import { t } from '@/content/i18n';
import { cx } from '../cx';
import { fitFont } from '../text-fit';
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

/**
 * Tab-Leiste am unteren Rand für schmale Bildschirme (Daumenreichweite). Wie die Tab-Leisten von
 * iOS wächst sie mit großer Schrift kaum mit: Die Beschriftung bleibt in einer Zeile und wird nur
 * so groß, dass das längste Wort („Einstellungen“) in seine Spalte passt; Zeichen und Höhe sind
 * gedeckelt, damit die Leiste nicht den halben Bildschirm frisst.
 */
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
      <ul
        className="@container mx-auto flex max-w-lg"
        style={
          {
            '--tab-fit': fitFont(NAV_ITEMS.map((item) => t(item.label)).join(' '), {
              share: 100 / NAV_ITEMS.length,
              room: '4px',
              weight: 'semibold',
            }),
          } as CSSProperties
        }
      >
        {NAV_ITEMS.map((item, i) => {
          const current = i === active;
          const Icon = item.icon;
          return (
            <li key={item.to} className="min-w-0 flex-1">
              <Link
                to={item.to}
                aria-current={current ? 'page' : undefined}
                className={cx(
                  'group flex min-h-[min(4rem,72px)] flex-col items-center justify-center gap-1 px-[2px] text-center text-[length:min(0.6875rem,var(--tab-fit))] leading-tight font-semibold whitespace-nowrap transition-colors duration-150',
                  current ? 'text-fg' : 'text-muted hover:text-fg',
                )}
              >
                <span
                  ref={(el) => {
                    slots.current[i] = el;
                  }}
                  aria-hidden="true"
                  className={cx(
                    'relative flex h-[min(1.75rem,32px)] w-full max-w-[min(3.5rem,64px)] items-center justify-center rounded-full transition-colors duration-150',
                    current ? 'text-accent' : 'group-hover:bg-surface/60',
                  )}
                >
                  {current ? (
                    <span ref={marker} className="absolute inset-0 rounded-full bg-accent-soft" />
                  ) : null}
                  <Icon className="relative size-[min(1.375rem,26px)]" />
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
