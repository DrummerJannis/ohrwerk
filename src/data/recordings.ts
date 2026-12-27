import { db, type RecordingRecord } from './db';
import { requestPersistentStorage } from './repos';

/**
 * Heraushören (D-142): eigene Aufnahmen. Stand und Datei liegen in zwei Tabellen, damit das
 * Merken der Stelle nicht jedes Mal die ganze Datei neu schreibt. Nichts davon geht ins Backup.
 */

export type NewRecording = Pick<RecordingRecord, 'name' | 'type' | 'size' | 'duration'>;

/** Was sich an einer Aufnahme ändern lässt. */
export type RecordingChanges = Partial<
  Pick<
    RecordingRecord,
    | 'name'
    | 'duration'
    | 'peaks'
    | 'sections'
    | 'position'
    | 'rate'
    | 'loop'
    | 'looping'
    | 'gap'
    | 'notes'
    | 'key'
    | 'bpm'
  >
>;

/** Speichern ging nicht (meist ist der Speicher voll). */
export class RecordingSaveError extends Error {
  constructor(cause: unknown) {
    super('Aufnahme konnte nicht gespeichert werden', { cause });
    this.name = 'RecordingSaveError';
  }
}

/** Neue Aufnahme samt Datei in einem Schritt speichern; gibt die neue id zurück. */
export async function addRecording(
  input: NewRecording,
  blob: Blob,
  now = Date.now(),
): Promise<number> {
  let id: number;
  try {
    id = await db.transaction('rw', db.recordings, db.recordingFiles, async () => {
      const added = await db.recordings.add({
        ...input,
        createdAt: now,
        openedAt: now,
        sections: [],
        position: 0,
        rate: 1,
        loop: null,
        looping: false,
        gap: 'none',
        notes: '',
      });
      if (added === undefined) throw new Error('Keine id');
      await db.recordingFiles.add({ id: added, blob });
      return added;
    });
  } catch (error) {
    throw new RecordingSaveError(error);
  }
  // Eigene Dateien sollen nicht einfach verschwinden, wenn der Browser aufräumt.
  void requestPersistentStorage();
  return id;
}

/** Alle Aufnahmen, die zuletzt geöffnete zuerst. */
export async function recordingsByRecent(): Promise<RecordingRecord[]> {
  return db.recordings.orderBy('openedAt').reverse().toArray();
}

export async function recordingFile(id: number): Promise<Blob | null> {
  return (await db.recordingFiles.get(id))?.blob ?? null;
}

/** Beim Öffnen: nach oben in der Liste. */
export async function markRecordingOpened(id: number, now = Date.now()): Promise<void> {
  await db.recordings.update(id, { openedAt: now });
}

export async function updateRecording(id: number, changes: RecordingChanges): Promise<void> {
  await db.recordings.update(id, changes);
}

/** Aufnahme und Datei löschen. */
export async function deleteRecording(id: number): Promise<void> {
  await db.transaction('rw', db.recordings, db.recordingFiles, async () => {
    await db.recordings.delete(id);
    await db.recordingFiles.delete(id);
  });
}
