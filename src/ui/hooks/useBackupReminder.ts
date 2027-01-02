import { useMemo } from 'react';
import {
  backupReminder,
  practiceDays,
  readBackupSnooze,
  type BackupReminder,
} from '@/data/backup-reminder';
import { readLastBackup } from '@/data/last-backup';
import { practiceDaysQuery } from '@/ui/learn/use-learning';
import { dateOf } from '@/ui/stats/format';
import { useDayKey } from './useDayKey';
import { usePrimedQuery } from './usePrimedQuery';

export interface BackupReminderInfo extends BackupReminder {
  /** Mittag des heutigen Tages (ms): genügt für Abstände in Kalendertagen. */
  today: number;
}

/**
 * Fällige Erinnerung ans Sichern (D-149), null ohne, undefined solange die Übungstage laden.
 * Gerechnet wird mit dem Mittag des Tages, so gilt die Antwort für den ganzen Tag.
 */
export function useBackupReminder(): BackupReminderInfo | null | undefined {
  const records = usePrimedQuery(practiceDaysQuery);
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
