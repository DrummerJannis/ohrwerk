/** Adressen der Lernbereiche (Hash-Routing). */

export function coursePath(courseId: string): string {
  return `/lernen/${courseId}`;
}

export function unitPath(courseId: string, slug: string): string {
  return `/lernen/${courseId}/${slug}`;
}

export function lessonPath(courseId: string, slug: string, lessonId: string): string {
  return `/lernen/${courseId}/${slug}/${lessonId}`;
}

/** Nebenbei hören mit den Klängen einer Einheit (D-135). */
export function listenPath(courseId: string, slug: string): string {
  return `/ueben/nebenbei?kurs=${encodeURIComponent(courseId)}&einheit=${encodeURIComponent(slug)}`;
}

/** Anker einer Einheit im Lernpfad. */
export function unitAnchor(slug: string): string {
  return `einheit-${slug}`;
}
