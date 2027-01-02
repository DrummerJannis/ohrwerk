import { useEffect, useRef, type CSSProperties, type RefObject } from 'react';
import { Link, useLocation } from 'react-router';
import { t } from '@/content/i18n';
import { cx } from '../cx';
import { useTabNavigation } from '../motion/use-navigation';
import { fitFont } from '../text-fit';
import { isNavActive, NAV_ITEMS } from './nav-items';
import { useGlide } from './use-glide';

/**
 * Die Leiste schwebt über dem unteren Rand. Solange sie zu sehen ist, hält die Seite dort Platz
 * frei: Was per Tastatur den Fokus bekommt, scrollt der Browser dann nie unter die Leiste
 * (WCAG 2.4.11, etwa am iPad mit Tastatur). Gezählt wird vom oberen Rand der Leiste bis zum
 * unteren Bildschirmrand, also samt dem Abstand, in dem sie schwebt.
 */
function useBottomScrollPadding(bar: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const root = document.documentElement;
    const update = () => {
      const covered = window.innerHeight - el.getBoundingClientRect().top;
      root.style.scrollPaddingBottom = el.offsetHeight > 0 ? `${String(covered + 16)}px` : '';
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      root.style.scrollPaddingBottom = '';
    };
  }, [bar]);
}

/**
 * Tab-Leiste für schmale Bildschirme (D-180): eine schwebende Glaskapsel über dem Inhalt wie in
 * iOS 26, mit gefüllten Zeichen. Unter dem gewählten Tab liegt eine helle Linse, die beim
 * Wechsel zum neuen Tab gleitet. Wie die Tab-Leisten von iOS wächst sie mit großer Schrift kaum
 * mit: Die Beschriftung bleibt in einer Zeile und wird nur so groß, dass das längste Wort
 * („Einstellungen“) in seine Spalte passt; Zeichen und Höhe sind gedeckelt. Jeder Tab merkt sich
 * seine letzte Seite, noch einmal angetippt geht es zum Anfang (D-181).
 */
export function TabBar() {
  const { pathname } = useLocation();
  const openTab = useTabNavigation();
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
      className="pl-safe pr-safe fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)*0.55+0.625rem)] z-40 px-3 lg:hidden"
    >
      <ul
        className="@container mx-auto flex max-w-lg rounded-full border-[0.5px] border-[var(--glass-edge)] bg-[var(--glass)] p-1 shadow-[var(--glass-shadow)] backdrop-blur-2xl backdrop-saturate-150 [view-transition-name:tabbar]"
        style={
          {
            '--tab-fit': fitFont(NAV_ITEMS.map((item) => t(item.label)).join(' '), {
              share: 100 / NAV_ITEMS.length,
              room: '6px',
              weight: 'medium',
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
                ref={(el) => {
                  slots.current[i] = el;
                }}
                to={item.to}
                onClick={(event) => {
                  openTab(i, event);
                }}
                aria-current={current ? 'page' : undefined}
                className={cx(
                  'relative isolate flex h-[min(3.375rem,60px)] flex-col items-center justify-center gap-[3px] rounded-full px-[3px] text-center text-[length:min(0.625rem,var(--tab-fit))] leading-none font-medium whitespace-nowrap transition-colors duration-150',
                  current ? 'text-accent' : 'text-fg hover:text-accent',
                )}
              >
                {current ? (
                  <span
                    ref={marker}
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 rounded-full bg-[var(--lens)]"
                  />
                ) : null}
                <Icon aria-hidden="true" className="size-[min(1.625rem,29px)] shrink-0" />
                {t(item.label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
