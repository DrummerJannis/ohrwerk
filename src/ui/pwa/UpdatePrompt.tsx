import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { t } from '@/content/i18n';
import { toast } from '../components';

/** Meldet „offline bereit“ und neue Versionen dezent über einen Hinweis. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    if (!offlineReady) return;
    toast({ message: t('pwa.offlineReady'), tone: 'success' });
    setOfflineReady(false);
  }, [offlineReady, setOfflineReady]);

  useEffect(() => {
    if (!needRefresh) return;
    toast({
      message: t('pwa.updateAvailable'),
      duration: null,
      action: { label: t('pwa.reload'), onAction: () => void updateServiceWorker(true) },
    });
    setNeedRefresh(false);
  }, [needRefresh, setNeedRefresh, updateServiceWorker]);

  return null;
}
