import { Link } from 'react-router';
import { songPath } from './paths';

/**
 * Titel eines Liedes in der Rückschau einer Runde (D-154): Er führt zur Liedseite, damit man ein
 * Lied, das danebenlag oder das man noch nicht kannte, gleich dort üben kann. So in allen
 * Werkzeugen ohne Klavier.
 */
export function ReviewSongTitle({ songId, title }: { songId: string; title: string }) {
  return (
    <Link
      to={songPath(songId)}
      className="underline decoration-border-strong underline-offset-4 hover:decoration-current"
      data-review-song-link=""
    >
      {title}
    </Link>
  );
}
