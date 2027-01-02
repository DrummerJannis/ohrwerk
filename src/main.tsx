import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { router } from './router';
import { warmRoutes } from './ui/motion/warm-routes';
import '@fontsource-variable/inter/opsz.css';
import './styles/index.css';

const container = document.getElementById('root');
if (!container) throw new Error('#root fehlt in index.html');

createRoot(container).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);

// Safari zeigt den Druckzustand (:active) erst, wenn die Seite Berührungen abhört (D-181).
document.addEventListener('touchstart', () => undefined, { passive: true });

// Sobald alles steht, laden die Seiten vor, die man mit einem Tipp erreicht (D-181).
if (document.readyState === 'complete') warmRoutes(router.routes);
else
  window.addEventListener(
    'load',
    () => {
      warmRoutes(router.routes);
    },
    { once: true },
  );
