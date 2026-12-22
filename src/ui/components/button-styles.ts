import { cx } from '../cx';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

// Runde Knöpfe wie die Platten der Klangfiguren. Messing (primary) trägt eine feine Lichtkante
// und einen echten, weichen Schatten; alles andere bleibt ruhig auf der Fläche. Ein gesperrter
// Messingknopf wird zur stillen Fläche statt zu trübem Braun – er leuchtet erst, wenn es losgeht.
const base =
  'inline-flex max-w-full items-center justify-center gap-2 rounded-full font-semibold select-none transition-[background-color,box-shadow,transform] duration-150 active:translate-y-px disabled:cursor-not-allowed disabled:active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-accent-fg shadow-[inset_0_1px_0_oklch(1_0_0/0.35),0_1px_2px_oklch(0.15_0.03_210/0.35),0_8px_20px_-10px_oklch(0.55_0.12_75/0.7)] hover:bg-accent-hover disabled:bg-surface-2 disabled:text-muted disabled:shadow-[inset_0_0_0_1px_var(--border)] disabled:hover:bg-surface-2',
  secondary:
    'bg-surface-2 text-fg shadow-[inset_0_0_0_1px_var(--border)] hover:bg-surface-3 disabled:opacity-45 disabled:hover:bg-surface-2',
  ghost: 'text-fg hover:bg-surface-2 disabled:opacity-45 disabled:hover:bg-transparent',
  danger:
    'bg-surface-2 text-danger shadow-[inset_0_0_0_1px_var(--border)] hover:bg-danger-soft disabled:opacity-45 disabled:hover:bg-surface-2',
};

// Mindesthöhe 44 px (Apple-Empfehlung für Touch-Ziele) ab Größe „md“.
const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3.5 text-sm',
  md: 'min-h-11 px-5 text-[0.9375rem]',
  lg: 'min-h-14 px-7 text-base',
};

export function buttonClasses(
  variant: ButtonVariant = 'secondary',
  size: ButtonSize = 'md',
  fullWidth = false,
): string {
  return cx(base, variants[variant], sizes[size], fullWidth && 'w-full');
}
