import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import {
  backupReminder,
  practiceDays,
  readBackupSnooze,
  type BackupReminder,
} from '@/data/backup-reminder';
import { db } from '@/data/db';
import { readLastBackup } from '@/data/last-backup';
import { dateOf } from '@/ui/stats/format';
import { useDayKey } from './useDayKey';

export interface BackupReminderInfo extends BackupReminder {
  /** Mittag des heutigen Tages (ms): genügt für Abstände in Kalendertagen. */
  today: number;
}

/**
 * Fällige Erinnerung ans Sichern (D-149), null ohne, undefined solange die Übungstage laden.
 * Gerechnet wird mit dem Mittag des Tages, so gilt die Antwort für den ganzen Tag.
 */
export function useBackupReminder(): BackupReminderInfo | null | undefined {
  const records = useLiveQuery(() => db.daily.toArray(), []);
  const day = useDayKey();
  return useMemo(() => {
    if (!records) return undefined;
    const today = dateOf(day).getTime();
    const reminder = backupReminder(
      practiceDays(records),
      readLastBackup(),
      readBackupSnooze(),
      today,
    );
    return reminder ? { ...reminder, today } : null;
  }, [records, day]);
}
