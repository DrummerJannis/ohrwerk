import { cx } from '../cx';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

// Runde Knöpfe wie in iOS (D-180). Messing (primary) ist die eine Handlung, flach und ohne
// Schatten; zweite Knöpfe liegen als weiche Füllung auf der Fläche, Textknöpfe sind Messing. Ein
// gesperrter Messingknopf wird zur stillen Fläche statt zu trübem Braun – er leuchtet erst, wenn
// es losgeht. Alle Knöpfe haben Tastenhub (key-travel, D-134): Sie sinken ein und federn zurück.
const base =
  'key-travel inline-flex max-w-full items-center justify-center gap-2 rounded-full font-semibold select-none disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-accent-fg hover:bg-accent-hover active:opacity-80 disabled:bg-surface-2 disabled:text-muted disabled:hover:bg-surface-2',
  secondary:
    'bg-[var(--fill)] text-fg hover:bg-[var(--fill-hover)] active:opacity-75 disabled:opacity-45',
  ghost:
    'text-accent hover:bg-accent-soft active:opacity-70 disabled:opacity-45 disabled:hover:bg-transparent',
  danger: 'bg-[var(--fill)] text-danger hover:bg-danger-soft active:opacity-75 disabled:opacity-45',
};

// Mindesthöhe 44 px (Apple-Empfehlung für Touch-Ziele) ab Größe „md“; groß wie iOS: 50 px.
const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3.5 text-[0.9375rem]',
  md: 'min-h-11 px-5 text-[1.0625rem]',
  lg: 'min-h-[3.125rem] px-6 text-[1.0625rem]',
};

export function buttonClasses(
  variant: ButtonVariant = 'secondary',
  size: ButtonSize = 'md',
  fullWidth = false,
): string {
  return cx(base, variants[variant], sizes[size], fullWidth && 'w-full');
}

/**
 * Chip (D-180): eine weiche Kapsel ohne Rand, wie Filter und Vorschläge in iOS. Gewählt wird sie
 * zur Messingfläche; wer sie nutzt, zeigt den Zustand zusätzlich mit einem Haken (nie nur Farbe).
 */
export function chipClasses(selected = false): string {
  return cx(
    'inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
    selected
      ? 'bg-accent-soft text-accent'
      : 'bg-[var(--fill)] text-fg hover:bg-[var(--fill-hover)]',
  );
}
