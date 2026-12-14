import { createHashRouter } from 'react-router';
import { StartPage } from './pages/StartPage';
import { AppLayout } from './ui/layout/AppLayout';
import { PageFallback } from './ui/layout/PageFallback';
import type { RouteHandle } from './ui/layout/route-handle';

/**
 * Hash-Routing (D-003): funktioniert auf GitHub Pages, offline und als installierte App.
 * Seiten außer der Startseite werden erst bei Bedarf geladen. Die pfadlose Zwischenroute
 * zeigt beim allerersten Aufruf einer solchen Seite das Layout samt Platzhalter statt
 * einer leeren Seite.
 */
export const router = createHashRouter([
  {
    path: '/',
    Component: AppLayout,
    children: [
      {
        HydrateFallback: PageFallback,
        children: [
          { index: true, Component: StartPage },
          {
            path: 'einstellungen',
            lazy: async () => ({ Component: (await import('./pages/SettingsPage')).SettingsPage }),
          },
          {
            path: 'sound-check',
            handle: { wide: true } satisfies RouteHandle,
            lazy: async () => ({
              Component: (await import('./pages/sound-check/SoundCheckPage')).SoundCheckPage,
            }),
          },
          {
            path: 'ueber',
            lazy: async () => ({ Component: (await import('./pages/AboutPage')).AboutPage }),
          },
          {
            path: 'gestaltung',
            lazy: async () => ({ Component: (await import('./pages/DesignPage')).DesignPage }),
          },
          {
            path: '*',
            lazy: async () => ({ Component: (await import('./pages/NotFoundPage')).NotFoundPage }),
          },
        ],
      },
    ],
  },
]);
