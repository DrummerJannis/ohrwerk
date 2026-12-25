/** Heraushören (D-142): Liste der eigenen Aufnahmen und eine einzelne Aufnahme. */
export const TRANSCRIBE_PATH = '/ueben/heraushoeren';

export function recordingPath(id: number): string {
  return `${TRANSCRIBE_PATH}/${String(id)}`;
}
