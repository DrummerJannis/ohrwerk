import { ChevronLeft } from 'lucide-react';
import { Link } from 'react-router';

/**
 * Link zurück zur übergeordneten Seite, über der Überschrift: wie der Zurück-Knopf in iOS in der
 * Akzentfarbe, mit kräftigem Winkel, der optisch bündig mit dem Seitenrand steht (D-180).
 */
export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="-ms-1.5 mb-1 inline-flex min-h-11 max-w-full items-center gap-0.5 text-accent transition-opacity duration-150 hover:opacity-75"
    >
      <ChevronLeft aria-hidden="true" className="size-[1.375rem] shrink-0" strokeWidth={2.5} />
      <span className="min-w-0 truncate">{label}</span>
    </Link>
  );
}
