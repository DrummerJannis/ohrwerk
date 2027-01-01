import { useEffect, useLayoutEffect, useRef, useState, ViewTransition } from 'react';
import { Outlet, useLocation, useMatches, useNavigate } from 'react-router';
import { t } from '@/content/i18n';
import { useSettings } from '@/state/settings-store';
import { Toaster } from '../components';
import { useHotkey } from '../hooks/useHotkey';
import { UpdatePrompt } from '../pwa/UpdatePrompt';
import { AppearanceSync } from './AppearanceSync';
import { PAGE_TITLE_ID } from './PageHeader';
import { wantsFocusLayout, wantsWideLayout } from './route-handle';
import { ShortcutHelp } from './ShortcutHelp';
import { Sidebar } from './Sidebar';
import { TabBar } from './TabBar';
import { cx } from '../cx';

const MAIN_ID = 'inhalt';

export function AppLayout() {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const { pathname } = useLocation();
  const firstRender = useRef(true);
  const matches = useMatches();
  const wide = wantsWideLayout(matches);
  const focus = wantsFocusLayout(matches);

  const navigate = useNavigate();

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

  // Nach einem Seitenwechsel: nach oben scrollen und die Überschrift fokussieren. Noch im
  // selben Zeichnen, damit der Seitenwechsel die neue Seite schon von oben zeigt.
  useLayoutEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    document.getElementById(PAGE_TITLE_ID)?.focus({ preventScroll: true });
  }, [pathname]);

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
      <main
        id={MAIN_ID}
        className={cx(
          'pt-safe pl-safe pr-safe min-w-0 flex-1 overflow-x-clip',
          focus
            ? 'pb-[calc(env(safe-area-inset-bottom)+2rem)]'
            : 'pb-[calc(env(safe-area-inset-bottom)+6rem)] lg:pb-12',
        )}
      >
        {/* Seitenrand am Handy fest 20 px wie bei iOS (D-180): Er wächst mit großer Schrift nicht
            mit, damit lange Wörter Platz haben. Kopf der Lektion und Sprungleiste der
            Einstellungen reichen mit demselben Maß bis an den Rand. */}
        <div
          className={cx(
            'mx-auto w-full px-[20px] sm:px-6 lg:px-10',
            focus ? 'pt-4 lg:pt-8' : 'pt-8 lg:pt-12',
            wide ? 'max-w-6xl' : 'max-w-3xl',
          )}
        >
          {/* Seitenwechsel (D-133): Die alte Seite weicht, die neue steigt auf (Richtung über
              data-nav, siehe page-transitions.ts). Änderungen innerhalb einer Seite bleiben
              ohne Übergang. */}
          <ViewTransition key={pathname} enter="page-enter" exit="page-exit" default="none">
            <div>
              <Outlet />
            </div>
          </ViewTransition>
        </div>
      </main>
      {focus ? null : <TabBar />}
      <ShortcutHelp open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <Toaster focus={focus} />
      <UpdatePrompt paused={focus} />
    </div>
  );
}
