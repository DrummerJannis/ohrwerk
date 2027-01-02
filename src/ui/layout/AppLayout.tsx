import { useEffect, useLayoutEffect, useRef, useState, ViewTransition } from 'react';
import { Outlet, useLocation, useMatches, useNavigate } from 'react-router';
import { t } from '@/content/i18n';
import { useSettings } from '@/state/settings-store';
import { Toaster } from '../components';
import { useHotkey } from '../hooks/useHotkey';
import { keyboardHeld } from '../hooks/keyboard-handoff';
import { useKeepAwake } from '../hooks/keep-awake';
import { restoreScroll } from '../motion/scroll-restore';
import { takeScrollTarget } from '../motion/navigation';
import { RELAUNCH_FOLLOW_MS } from '../motion/relaunch';
import { UpdatePrompt } from '../pwa/UpdatePrompt';
import { AppearanceSync } from './AppearanceSync';
import { CompactTitle } from './CompactTitle';
import { useCompactTitle } from './compact-title';
import { PAGE_TITLE_ID } from './PageHeader';
import { wantsFocusLayout, wantsQuietUpdate, wantsWideLayout } from './route-handle';
import { ShortcutHelp } from './ShortcutHelp';
import { Sidebar } from './Sidebar';
import { TabBar } from './TabBar';
import { cx } from '../cx';

const MAIN_ID = 'inhalt';

export function AppLayout() {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const { pathname, key } = useLocation();
  const shownPath = useRef(pathname);
  const matches = useMatches();
  const wide = wantsWideLayout(matches);
  const focus = wantsFocusLayout(matches);
  // Hier darf eine neue Version leise übernehmen, sobald man die App verlässt (D-187).
  const quiet = wantsQuietUpdate(matches);

  const navigate = useNavigate();
  const compactTitle = useRef<HTMLDivElement>(null);
  // In Übungen und solange etwas klingt, bleibt der Bildschirm an (D-184).
  useKeepAwake(focus);

  useHotkey('?', () => setShortcutsOpen(true));
  // „/“ öffnet die Suche – nicht in Lektionen, dort zählt jede Taste zur Übung.
  useHotkey(
    '/',
    (event) => {
      event.preventDefault();
      void navigate('/suche');
    },
    { enabled: !focus && !shortcutsOpen },
  );

  // Einmal nach dem Start, wenn die Seite steht: Gold nachträglich vergeben (lädt die Datenbank)
  // und unterbrochene Sitzungen nachtragen, die nicht mehr weitergehen (D-163).
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void import('@/ui/learn/gold').then((m) => {
        m.refreshGoldOnce();
      });
      void import('@/ui/session/unfinished').then((m) => m.tidyUnfinished()).catch(() => undefined);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, []);

  // MIDI-Keyboard war schon einmal verbunden: still wieder verbinden (die Erlaubnis ist erteilt).
  useEffect(() => {
    if (!useSettings.getState().midiEnabled) return;
    void import('@/ui/midi/midi-store').then((m) => m.connectMidi());
  }, []);

  // Neustart der installierten App (D-182): einmal beim ersten Zeichnen an die gemerkte Stelle der
  // Seite, auch wenn ihr Inhalt erst nachlädt. Sonst gibt es beim Start keine Stelle.
  useLayoutEffect(() => {
    const y = takeScrollTarget(key);
    if (y !== null) restoreScroll(y, RELAUNCH_FOLLOW_MS);
    // Nur beim ersten Zeichnen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Nach einem Seitenwechsel: an die gemerkte Stelle (Zurück, Tab-Wechsel) oder nach oben
  // scrollen und die Überschrift fokussieren. Noch im selben Zeichnen, damit der Seitenwechsel die
  // neue Seite schon an ihrer Stelle zeigt (D-181).
  useLayoutEffect(() => {
    if (shownPath.current === pathname) return;
    shownPath.current = pathname;
    restoreScroll(takeScrollTarget(key) ?? 0);
    // Für den Grund der neuen Seite im Übergang (siehe --nav-old-y in navigation.ts).
    document.documentElement.style.setProperty('--nav-new-y', `${String(window.scrollY)}px`);
    // Hält schon ein Feld die Tastatur für das Suchfeld (iPhone, D-186), bleibt der Fokus dort:
    // Auf der Überschrift ginge die Tastatur wieder zu.
    if (!keyboardHeld()) document.getElementById(PAGE_TITLE_ID)?.focus({ preventScroll: true });
  }, [pathname, key]);
  // Danach, an der neuen Stelle: der kleine Titel oben (D-181).
  useCompactTitle(compactTitle, pathname);

  return (
    <div className="flex min-h-dvh">
      <AppearanceSync />
      <a
        href={`#${MAIN_ID}`}
        onClick={(event) => {
          event.preventDefault();
          document.getElementById(PAGE_TITLE_ID)?.focus();
        }}
        className="fixed top-3 left-3 z-50 -translate-y-24 rounded-control bg-accent px-4 py-2 font-medium text-accent-fg opacity-0 focus:translate-y-0 focus:opacity-100"
      >
        {t('app.skipToContent')}
      </a>
      {focus ? null : <Sidebar onOpenShortcuts={() => setShortcutsOpen(true)} />}
      <main id={MAIN_ID} className="min-w-0 flex-1 overflow-x-clip">
        {/* Seitenwechsel (D-181): Die ganze Seite wechselt, mindestens so hoch wie der Bildschirm
            und samt den Rändern unter Statusleiste und Tab-Leiste, am Handy wie in iOS (Art über
            data-nav, siehe navigation.ts). Änderungen innerhalb einer Seite bleiben ohne
            Übergang. */}
        <ViewTransition key={pathname} enter="page-enter" exit="page-exit" default="none">
          <div
            className={cx(
              'pt-safe pl-safe pr-safe min-h-dvh',
              focus
                ? 'pb-[calc(env(safe-area-inset-bottom)+2rem)]'
                : 'pb-[calc(env(safe-area-inset-bottom)+6rem)] lg:pb-12',
            )}
          >
            {/* Seitenrand am Handy fest 20 px wie bei iOS (D-180): Er wächst mit großer Schrift
                nicht mit, damit lange Wörter Platz haben. Kopf der Lektion und Sprungleiste der
                Einstellungen reichen mit demselben Maß bis an den Rand. */}
            <div
              className={cx(
                'mx-auto w-full px-[20px] sm:px-6 lg:px-10',
                focus ? 'pt-4 lg:pt-8' : 'pt-8 lg:pt-12',
                wide ? 'max-w-6xl' : 'max-w-3xl',
              )}
            >
              <Outlet />
            </div>
          </div>
        </ViewTransition>
      </main>
      {focus ? null : <CompactTitle ref={compactTitle} />}
      {focus ? null : <TabBar />}
      <ShortcutHelp open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <Toaster focus={focus} />
      <UpdatePrompt paused={focus} quiet={quiet} />
    </div>
  );
}
