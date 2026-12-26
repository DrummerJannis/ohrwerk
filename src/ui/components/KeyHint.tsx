import { cx } from '../cx';

/**
 * Tastenkürzel klein oben rechts in einem Antwortknopf, nur mit Maus oder Trackpad (dort gibt es
 * meist eine Tastatur). Der Knopf braucht `relative`. Eine Zeile hoch (`leading-none`), damit es
 * nicht in den Text darunter reicht. `narrow="hide"`: In schmalen Knöpfen (kleines Fenster, große
 * Schrift) fällt es weg, statt über dem Text zu liegen; dafür braucht der Knopf `@container`.
 */
export function KeyHint({ label, narrow = 'show' }: { label: string; narrow?: 'show' | 'hide' }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        'absolute top-1 right-1.5 hidden font-mono text-[0.625rem] leading-none text-muted',
        narrow === 'hide'
          ? '[@media(pointer:fine)]:@min-[5rem]:block'
          : '[@media(pointer:fine)]:block',
      )}
    >
      {label}
    </span>
  );
}
