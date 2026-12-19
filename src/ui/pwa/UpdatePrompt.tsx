import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { t } from '@/content/i18n';
import { toast } from '../components';
import { checkForUpdatesOnReturn } from './update-check';

/**
 * Meldet „offline bereit“ und neue Versionen dezent über einen Hinweis. Während einer Lektion
 * (`paused`) wartet der Hinweis bis danach, damit er keine Knöpfe verdeckt. Nach neuen Versionen
 * wird auch gefragt, wenn die App aus dem Hintergrund zurückkommt (siehe `update-check.ts`).
 */
export function UpdatePrompt({ paused = false }: { paused?: boolean }) {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (registration) checkForUpdatesOnReturn(registration);
    },
  });

  useEffect(() => {
    if (!offlineReady || paused) return;
    toast({ message: t('pwa.offlineReady'), tone: 'success' });
    setOfflineReady(false);
  }, [offlineReady, paused, setOfflineReady]);

  useEffect(() => {
    if (!needRefresh || paused) return;
    toast({
      message: t('pwa.updateAvailable'),
      duration: null,
      action: { label: t('pwa.reload'), onAction: () => void updateServiceWorker(true) },
    });
    setNeedRefresh(false);
  }, [needRefresh, paused, setNeedRefresh, updateServiceWorker]);

  return null;
}
