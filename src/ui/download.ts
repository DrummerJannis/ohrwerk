/**
 * Bietet einen Text als Datei zum Herunterladen an: am Mac im Download-Ordner, am iPhone in
 * „Dateien“. Kalenderdateien öffnen iPhone und Mac direkt im Kalender.
 */
export function downloadFile(name: string, text: string, type: string): void {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
