/**
 * Wann auf diesem Gerät zuletzt ein Backup gespeichert wurde (D-138). Der Zeitpunkt liegt in
 * localStorage und nicht in der Datenbank: Er gehört zum Gerät und kommt nicht mit ins Backup.
 */
export const LAST_BACKUP_KEY = 'ohrwerk.lastBackup';

/** Zeitpunkt in ms oder null, wenn hier noch kein Backup gespeichert wurde. */
export function readLastBackup(): number | null {
  try {
    const raw = localStorage.getItem(LAST_BACKUP_KEY);
    if (raw === null) return null;
    const at = Number(raw);
    return Number.isFinite(at) && at > 0 ? at : null;
  } catch {
    return null;
  }
}

export function writeLastBackup(at: number): void {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, String(at));
  } catch {
    // Ohne Speicher (z. B. beim privaten Surfen) fehlt nur diese Anzeige.
  }
}
