import { cx } from '../cx';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const base =
  'inline-flex max-w-full items-center justify-center gap-2 rounded-control font-medium select-none transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-fg hover:bg-accent-hover disabled:hover:bg-accent',
  secondary:
    'border border-border bg-surface-2 text-fg hover:bg-surface-3 disabled:hover:bg-surface-2',
  ghost: 'text-fg hover:bg-surface-2 disabled:hover:bg-transparent',
  danger:
    'border border-border bg-surface-2 text-danger hover:bg-danger-soft disabled:hover:bg-surface-2',
};

// Mindesthöhe 44 px (Apple-Empfehlung für Touch-Ziele) ab Größe „md“.
const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3 text-sm',
  md: 'min-h-11 px-4 text-[0.9375rem]',
  lg: 'min-h-14 px-6 text-base',
};

export function buttonClasses(
  variant: ButtonVariant = 'secondary',
  size: ButtonSize = 'md',
  fullWidth = false,
): string {
  return cx(base, variants[variant], sizes[size], fullWidth && 'w-full');
}
