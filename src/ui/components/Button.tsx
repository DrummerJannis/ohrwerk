import { type ButtonHTMLAttributes, type ReactNode, type Ref } from 'react';
import { cx } from '../cx';
import { buttonClasses, type ButtonSize, type ButtonVariant } from './button-styles';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Symbol vor dem Text. */
  icon?: ReactNode;
  fullWidth?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  fullWidth = false,
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(buttonClasses(variant, size, fullWidth), className)}
      {...rest}
    >
      {icon ? (
        <span aria-hidden="true" className="shrink-0 [&>svg]:size-[1.15em]">
          {icon}
        </span>
      ) : null}
      {children}
    </button>
  );
}
