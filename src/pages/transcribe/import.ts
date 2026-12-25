import { fileProblem, recordingName, type FileProblem } from '@/audio/recording/files';
import { t } from '@/content/i18n';
import { addRecording, RecordingSaveError } from '@/data/recordings';

/** Wie lange Ohrwerk auf die Länge wartet. Manche Browser laden sie erst beim Abspielen. */
const PROBE_MS = 6000;

export type ImportProblem = FileProblem | 'unplayable' | 'save';

export class ImportError extends Error {
  readonly problem: ImportProblem;
  constructor(problem: ImportProblem) {
    super(problem);
    this.name = 'ImportError';
    this.problem = problem;
  }
}

/**
 * Länge einer Datei über ein Audio-Element: Spielt der Browser sie nicht ab, gibt es einen Fehler.
 * Kommt die Länge nicht rechtzeitig (iPhone lädt manchmal erst beim Abspielen), ist sie 0 und wird
 * beim ersten Abspielen nachgetragen.
 */
export function probeDuration(blob: Blob): Promise<number> {
  return new Promise((resolve, reject) => {
    const audio = new Audio();
    const url = URL.createObjectURL(blob);
    let timer = 0;
    const finish = (settle: () => void) => {
      window.clearTimeout(timer);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('error', onError);
      audio.removeAttribute('src');
      audio.load();
      URL.revokeObjectURL(url);
      settle();
    };
    const onMeta = () => {
      const d = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
      finish(() => resolve(d));
    };
    const onError = () => {
      finish(() => reject(new ImportError('unplayable')));
    };
    timer = window.setTimeout(() => finish(() => resolve(0)), PROBE_MS);
    audio.preload = 'metadata';
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('error', onError);
    audio.src = url;
    audio.load();
  });
}

/** Datei prüfen, Länge holen, speichern; gibt die id der neuen Aufnahme zurück. */
export async function importRecording(file: File): Promise<number> {
  const problem = fileProblem(file);
  if (problem) throw new ImportError(problem);
  const duration = await probeDuration(file);
  // Als schlichter Blob speichern: Manche Browser hatten Mühe mit File-Objekten in IndexedDB.
  const blob = file.slice(0, file.size, file.type);
  try {
    return await addRecording(
      {
        name: recordingName(file.name, t('transcribe.untitled')),
        type: file.type,
        size: file.size,
        duration,
      },
      blob,
    );
  } catch (error) {
    if (error instanceof RecordingSaveError) throw new ImportError('save');
    throw error;
  }
}
