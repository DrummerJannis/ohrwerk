import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useMatches } from 'react-router';
import { t } from '@/content/i18n';
import { Toaster } from '../components';
import { useHotkey } from '../hooks/useHotkey';
import { UpdatePrompt } from '../pwa/UpdatePrompt';
import { AppearanceSync } from './AppearanceSync';
import { PAGE_TITLE_ID } from './PageHeader';
import { wantsWideLayout } from './route-handle';
import { ShortcutHelp } from './ShortcutHelp';
import { Sidebar } from './Sidebar';
import { TabBar } from './TabBar';
import { cx } from '../cx';

const MAIN_ID = 'inhalt';

export function AppLayout() {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const { pathname } = useLocation();
  const firstRender = useRef(true);
  const wide = wantsWideLayout(useMatches());

  useHotkey('?', () => setShortcutsOpen(true));

  // Nach einem Seitenwechsel: nach oben scrollen und die Überschrift fokussieren.
  useEffect(() => {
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
      <Sidebar onOpenShortcuts={() => setShortcutsOpen(true)} />
      <main
        id={MAIN_ID}
        className="pt-safe pl-safe pr-safe min-w-0 flex-1 pb-[calc(env(safe-area-inset-bottom)+6rem)] lg:pb-12"
      >
        <div
          className={cx(
            'mx-auto w-full px-4 pt-8 sm:px-6 lg:px-10 lg:pt-12',
            wide ? 'max-w-6xl' : 'max-w-3xl',
          )}
        >
          <Outlet />
        </div>
      </main>
      <TabBar />
      <ShortcutHelp open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <Toaster />
      <UpdatePrompt />
    </div>
  );
}
