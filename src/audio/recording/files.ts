/**
 * Heraushören (D-142): welche Dateien Ohrwerk annimmt und wie sie heißen. Die Datei bleibt auf
 * dem Gerät; abgespielt wird sie vom Browser selbst, deshalb gehen auch Videos (nur der Ton).
 */

/** Größte Datei: Ein Lied hat meist unter 15 MB, ein kurzes Video passt noch. */
export const MAX_RECORDING_BYTES = 100 * 1024 * 1024;

const EXTENSIONS = new Set([
  'mp3',
  'm4a',
  'aac',
  'wav',
  'aif',
  'aiff',
  'caf',
  'flac',
  'ogg',
  'oga',
  'opus',
  'weba',
  'webm',
  'mp4',
  'm4v',
  'mov',
]);

/** Für den Dateidialog: Audio und gängige Videos (am iPhone auch aus der Mediathek). */
export const RECORDING_ACCEPT = [
  'audio/*',
  'video/mp4',
  'video/quicktime',
  'video/webm',
  ...[...EXTENSIONS].map((e) => `.${e}`),
].join(',');

export type FileProblem = 'empty' | 'type' | 'size';

function extension(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
}

/** Warum eine Datei nicht geht, oder null. Der Browser prüft danach noch, ob er sie abspielen kann. */
export function fileProblem(file: {
  name: string;
  type: string;
  size: number;
}): FileProblem | null {
  if (file.size <= 0) return 'empty';
  const type = file.type.toLowerCase();
  const media = type.startsWith('audio/') || type.startsWith('video/');
  // Manche Browser kennen den Typ nicht (leer oder „application/octet-stream“): dann die Endung.
  if (!media && !EXTENSIONS.has(extension(file.name))) return 'type';
  if (file.size > MAX_RECORDING_BYTES) return 'size';
  return null;
}

/** Aus „02_Mein-Lied (live).m4a“ wird „02 Mein-Lied (live)“. */
export function recordingName(fileName: string, fallback: string): string {
  const dot = fileName.lastIndexOf('.');
  const base = dot > 0 ? fileName.slice(0, dot) : fileName;
  const name = base.replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
  if (name === '') return fallback;
  return name.length > 80 ? `${name.slice(0, 79).trimEnd()}…` : name;
}

/** Name nach dem Umbenennen: getrimmt, nicht leer, höchstens 80 Zeichen. */
export function cleanName(name: string, previous: string): string {
  const trimmed = name.replace(/\s+/g, ' ').trim();
  if (trimmed === '') return previous;
  return trimmed.slice(0, 80);
}

/** 12_345_678 → „11,8 MB“. */
export function formatSize(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  if (mb >= 10) return `${String(Math.round(mb))} MB`;
  if (mb >= 0.1) return `${mb.toFixed(1).replace('.', ',')} MB`;
  return `${String(Math.max(1, Math.round(bytes / 1024)))} KB`;
}
