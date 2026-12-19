/** Fenstertitel; weiche Trennzeichen (für den Umbruch auf der Seite) gehören nicht hinein. */
export function windowTitle(title: string): string {
  return `${title.replaceAll('\u00AD', '')} · Ohrwerk`;
}
