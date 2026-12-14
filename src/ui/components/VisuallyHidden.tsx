import { type ReactNode } from 'react';

/** Nur für Screenreader sichtbar. */
export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className="sr-only">{children}</span>;
}
