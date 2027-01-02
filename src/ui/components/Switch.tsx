import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useSettings } from '@/state/settings-store';
import { cx } from '../cx';
import { haptic, ticksBySwitch } from '../feedback/haptics';
import { fitEm } from '../text-fit';

export interface SwitchProps {
  label: string;
  description?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Ein/Aus-Schalter mit Beschriftung (ARIA-Rolle „switch“). Beschriftung und Schalter stehen in einer
 * Zeile, die Beschreibung darunter über die ganze Breite. Passt das längste Wort der Beschriftung
 * nicht neben den Schalter (kleines Handy mit großer Schrift), rückt der Schalter unter die
 * Beschriftung, wie am iPhone bei sehr großer Schrift. Vorher blieb neben ihm eine Spalte von
 * Handbreite, und „Bewegung“ brach als „Bewegun-g“ um.
 *
 * Wie der Schalter in iOS (D-181): Beim Drücken dehnt sich der Knopf zur Mitte hin, beim Umschalten
 * tickt es fühlbar. Bedient wird ein echtes Kontrollkästchen, unsichtbar über dem gezeichneten
 * Schalter (D-182). Safari macht es zum Schalter von iOS, der beim Umschalten mit dem Finger von
 * selbst tickt, auch ab iOS 26.5, das Ticks per Skript nicht mehr zulässt. Ist „Vibration“ aus,
 * bleibt es ein stilles Kästchen. Android tickt über die Vibration API.
 */
export function Switch({
  label,
  description,
  checked,
  onChange,
  disabled = false,
  className,
}: SwitchProps) {
  const labelId = useId();
  const descriptionId = useId();
  const inputId = `${labelId}-switch`;
  const input = useRef<HTMLInputElement>(null);
  const haptics = useSettings((s) => s.haptics);
  useLayoutEffect(() => {
    input.current?.toggleAttribute('switch', haptics);
  }, [haptics]);
  return (
    <div className={cx('flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5', className)}>
      <label
        id={labelId}
        htmlFor={inputId}
        className="min-w-0 grow font-medium hyphenate"
        style={{ flexBasis: `${fitEm(label, { weight: 'medium' }).toFixed(2)}em` }}
      >
        {label}
      </label>
      <span
        className={cx(
          'group relative inline-flex h-[1.9375rem] w-[3.1875rem] shrink-0 items-center rounded-full border transition-colors duration-200 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent',
          checked ? 'border-accent bg-accent' : 'border-border-strong bg-surface-2',
          disabled && 'opacity-45',
        )}
      >
        <input
          ref={input}
          id={inputId}
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          aria-describedby={description ? descriptionId : undefined}
          onChange={(event) => {
            // Am iPhone tickt der Schalter selbst; sonst kein zweiter Tick.
            if (!ticksBySwitch()) haptic('select');
            onChange(event.currentTarget.checked);
          }}
          className="absolute inset-0 m-0 size-full cursor-pointer appearance-none rounded-full opacity-0 disabled:cursor-not-allowed"
        />
        <span
          aria-hidden="true"
          className={cx(
            'switch-knob pointer-events-none inline-block h-[1.6875rem] w-[1.6875rem] rounded-full shadow-[0_2px_4px_oklch(0_0_0/0.25)]',
            checked ? 'translate-x-[1.3125rem] bg-accent-fg' : 'translate-x-[0.0625rem] bg-fg',
            // Gedrückt dehnt sich der Knopf zur Mitte; gesperrt bleibt er stehen.
            !disabled && 'group-active:w-[2.0625rem]',
            !disabled && checked && 'group-active:translate-x-[0.9375rem]',
          )}
        />
      </span>
      {description ? (
        <div id={descriptionId} className="-mt-1 basis-full text-sm text-muted">
          {description}
        </div>
      ) : null}
    </div>
  );
}
