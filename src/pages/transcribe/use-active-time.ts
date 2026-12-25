import { useCallback, useEffect, useRef } from 'react';
import type { SessionType } from '@/data/db';
import { recordPracticeTime } from '@/data/repos';

/** So lange nach einem Ton auf der Klaviatur zählt die Zeit noch als geübt. */
export const ACTIVE_GRACE_MS = 20_000;

/**
 * Ehrliche Übungszeit für Werkzeuge ohne Fragen (Heraushören, D-142): Gezählt wird nur, solange die
 * Seite sichtbar ist und Musik läuft, und bis {@link ACTIVE_GRACE_MS} nach jedem eigenen Ton.
 * Eine offen liegen gelassene Seite zählt nicht. Gespeichert wird beim Verlassen und beim
 * Wechsel in eine andere App.
 */
export function useActiveTime(type: SessionType, running: boolean): () => void {
  const state = useRef({
    running: false,
    until: 0,
    total: 0,
    last: 0,
    startedAt: 0,
    timer: null as number | null,
  });

  /** Zeit seit dem letzten Blick dazuzählen, soweit geübt wurde. */
  const settle = useCallback(() => {
    const s = state.current;
    const now = Date.now();
    if (s.last > 0) {
      const upTo = s.running ? now : Math.min(now, s.until);
      if (upTo > s.last) s.total += upTo - s.last;
    }
    // Unsichtbar zählt nicht, auch wenn die Musik im Hintergrund weiterläuft: Gezählt wird erst
    // wieder ab dem Moment, in dem die Seite sichtbar ist.
    s.last = document.visibilityState === 'hidden' ? 0 : now;
    if (!s.running && now >= s.until && s.timer !== null) {
      window.clearInterval(s.timer);
      s.timer = null;
    }
  }, []);

  const ensureTimer = useCallback(() => {
    const s = state.current;
    if (document.visibilityState === 'hidden') return;
    if (s.startedAt === 0) s.startedAt = Date.now();
    if (s.timer === null) {
      s.last = Date.now();
      s.timer = window.setInterval(settle, 1000);
    }
  }, [settle]);

  const flush = useCallback(() => {
    settle();
    const s = state.current;
    if (s.total >= 1000) void recordPracticeTime(type, s.startedAt || Date.now(), s.total);
    s.total = 0;
    s.startedAt = 0;
  }, [settle, type]);

  // Läuft die Musik?
  useEffect(() => {
    settle();
    state.current.running = running;
    if (running) ensureTimer();
  }, [running, settle, ensureTimer]);

  // Andere App: speichern und nicht weiterzählen; zurück: weiter, falls Musik läuft.
  useEffect(() => {
    const onVisibility = () => {
      const s = state.current;
      if (document.visibilityState === 'hidden') {
        flush();
        if (s.timer !== null) window.clearInterval(s.timer);
        s.timer = null;
        s.last = 0;
        s.until = 0;
      } else if (s.running) {
        ensureTimer();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [flush, ensureTimer]);

  // Beim Verlassen speichern.
  useEffect(
    () => () => {
      flush();
      const s = state.current;
      if (s.timer !== null) window.clearInterval(s.timer);
      s.timer = null;
    },
    [flush],
  );

  /** Ein eigener Ton: Die nächsten Sekunden zählen als geübt. */
  return useCallback(() => {
    settle();
    state.current.until = Date.now() + ACTIVE_GRACE_MS;
    ensureTimer();
  }, [settle, ensureTimer]);
}
