import { backupFileName, createBackup } from '@/data/backup';
import { writeLastBackup } from '@/data/last-backup';
import { currentSettings } from '@/state/settings-store';
import { downloadFile } from './download';

/**
 * Speichert alle Daten und Einstellungen als Backup-Datei und merkt sich den Zeitpunkt
 * (D-138). Die Einstellungen und die Erinnerung auf der Startseite (D-149) teilen sich das.
 * Gibt den Zeitpunkt zurück.
 */
export async function saveBackup(): Promise<number> {
  const backup = await createBackup(currentSettings(), __APP_VERSION__);
  downloadFile(backupFileName(new Date()), JSON.stringify(backup), 'application/json');
  const at = Date.now();
  writeLastBackup(at);
  return at;
}
