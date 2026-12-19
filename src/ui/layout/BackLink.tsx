import { ChevronLeft } from 'lucide-react';
import { Link } from 'react-router';

/** Link zurück zur übergeordneten Seite, über der Überschrift. */
export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm text-muted hover:text-fg"
    >
      <ChevronLeft aria-hidden="true" className="size-4" />
      {label}
    </Link>
  );
}
