import { ChevronLeft } from 'lucide-react';
import { Link } from 'react-router';
import { useBackLink } from '../motion/use-navigation';

/**
 * Link zurück zur übergeordneten Seite, über der Überschrift: wie der Zurück-Knopf in iOS in der
 * Akzentfarbe, mit kräftigem Winkel, der optisch bündig mit dem Seitenrand steht (D-180). Kam man
 * von dort, geht es im Verlauf zurück, an die alte Scrollstelle (D-181). Die Leiste oben mit dem
 * kleinen Titel zeigt ihn beim Scrollen noch einmal und benutzt dabei diesen Link.
 */
export function BackLink({ to, label }: { to: string; label: string }) {
  const onClick = useBackLink(to);
  return (
    <Link
      to={to}
      onClick={onClick}
      data-back-link=""
      className="-ms-1.5 mb-1 inline-flex min-h-11 max-w-full items-center gap-0.5 text-accent transition-opacity duration-150 hover:opacity-75"
    >
      <ChevronLeft aria-hidden="true" className="size-[1.375rem] shrink-0" strokeWidth={2.5} />
      <span className="min-w-0 truncate">{label}</span>
    </Link>
  );
}
