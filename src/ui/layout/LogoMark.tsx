import { cx } from '../cx';

/** Bildmarke: Ohr mit Schallwellen. Farbe folgt dem Akzent. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="4 6 48 50"
      aria-hidden="true"
      className={cx('text-accent', className)}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g transform="translate(7.5 4.6) scale(0.84)" strokeWidth="5.2">
        <path d="M19 27 C19 17.5 25.5 11 33.5 11 C42 11 48 17.5 48 26 C48 33 43.5 36 41 40 C38.8 43.5 39.5 47.5 36.5 50.5 C33.5 53.5 28.5 53 26.5 49.5" />
        <path d="M26 28 C26 22.5 29.5 19 34 19 C38.5 19 41 22.5 40.5 26.5 C40 30.5 35.5 31.5 34.5 35.5 C34 38 32 39.5 30 39" />
      </g>
      <path d="M16.5 25 C14.6 27.8 14.6 32.2 16.5 35" strokeWidth="3.2" opacity="0.85" />
      <path d="M10.5 21.5 C6.9 26.6 6.9 33.4 10.5 38.5" strokeWidth="3.2" opacity="0.5" />
    </svg>
  );
}
