import { cx } from '@/ui/cx';

/**
 * Zahlen mit gleich breiten Ziffern, etwa für Uhren, die weiterzählen, und Spalten in Tabellen.
 * Die App-Schrift macht mit `tabular-nums` auch Komma, Punkt und Doppelpunkt so breit wie eine
 * Ziffer („1 , 9 s“, „12 : 34“). Diese Zeichen bleiben hier schmal (D-138).
 */
export function Figures({ children, className }: { children: string; className?: string }) {
  const parts = children.split(/([.,:])/);
  return (
    <span className={cx('tabular-nums', className)}>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span key={`${String(i)}${part}`} className="normal-nums">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </span>
  );
}
