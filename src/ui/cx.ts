/** Verbindet CSS-Klassen, ignoriert leere Werte. */
export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}
