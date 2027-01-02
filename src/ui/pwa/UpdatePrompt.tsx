import { useEffect, useRef, useState } from 'react';
import { t } from '@/content/i18n';
import { toast } from '../components';
import { isInstalledApp } from '../motion/relaunch';
import { applyWhenAway, loadResumeCheck, quietMoment, reloadIntoUpdate } from './quiet-update';
import { useRegisterSW } from './register-sw';
import { checkForUpdatesOnReturn } from './update-check';

export interface UpdatePromptProps {
  /** In einer Lektion oder Übung: Kein Hinweis verdeckt Knöpfe, kein Update unterbricht. */
  paused?: boolean;
  /** Die Seite erlaubt ein leises Update (D-187, `wantsQuietUpdate`). */
  quiet?: boolean;
}

/**
 * Meldet „offline bereit“ und neue Versionen. In der installierten App kommen neue Versionen leise,
 * sobald man die App verlässt (D-187, `quiet-update.ts`); im Browser-Tab dezent über einen Hinweis.
 * Während einer Lektion (`paused`) wartet beides bis danach. Nach neuen Versionen wird auch gefragt,
 * wenn die App aus dem Hintergrund zurückkommt (siehe `update-check.ts`).
 */
export function UpdatePrompt({ paused = false, quiet = false }: UpdatePromptProps) {
  const [installed] = useState(isInstalledApp);
  const quietPage = useRef(false);
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (registration) checkForUpdatesOnReturn(registration);
    },
    onNeedReload() {
      reloadIntoUpdate(installed);
    },
  });

  useEffect(() => {
    quietPage.current = quiet && !paused;
  }, [quiet, paused]);

  useEffect(() => {
    if (!offlineReady || paused) return;
    toast({ message: t('pwa.offlineReady'), tone: 'success' });
    setOfflineReady(false);
  }, [offlineReady, paused, setOfflineReady]);

  // Installierte App: leise übernehmen, sobald man sie an einer ruhigen Stelle verlässt und keine
  // unterbrochene Lektion aufs Weitermachen wartet.
  useEffect(() => {
    if (!needRefresh || !installed) return;
    let stop: (() => void) | undefined;
    let gone = false;
    loadResumeCheck().then(
      (resuming) => {
        if (gone) return;
        stop = applyWhenAway(
          () => void updateServiceWorker(true),
          () => quietMoment(quietPage.current) && !resuming(),
        );
      },
      // Lädt die Prüfung nicht, bringt eben der nächste Start die neue Version.
      () => undefined,
    );
    return () => {
      gone = true;
      stop?.();
    };
  }, [needRefresh, installed, updateServiceWorker]);

  // Browser-Tab: Hinweis mit „Neu laden“.
  useEffect(() => {
    if (!needRefresh || installed || paused) return;
    toast({
      message: t('pwa.updateAvailable'),
      duration: null,
      action: { label: t('pwa.reload'), onAction: () => void updateServiceWorker(true) },
    });
    setNeedRefresh(false);
  }, [needRefresh, installed, paused, setNeedRefresh, updateServiceWorker]);

  return null;
}
