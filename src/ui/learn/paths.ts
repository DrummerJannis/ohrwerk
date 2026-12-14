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

/** Anker einer Einheit im Lernpfad. */
export function unitAnchor(slug: string): string {
  return `einheit-${slug}`;
}
