import { createHashRouter } from 'react-router';
import { StartPage } from './pages/StartPage';
import { AppLayout } from './ui/layout/AppLayout';

/**
 * Hash-Routing (D-003): funktioniert auf GitHub Pages, offline und als installierte App.
 * Seiten außer der Startseite werden erst bei Bedarf geladen.
 */
export const router = createHashRouter([
  {
    path: '/',
    Component: AppLayout,
    children: [
      { index: true, Component: StartPage },
      {
        path: 'einstellungen',
        lazy: async () => ({ Component: (await import('./pages/SettingsPage')).SettingsPage }),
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
]);
