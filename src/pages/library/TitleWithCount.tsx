/**
 * Titel mit einer Anzahl dahinter („124 Klänge“, „22 Lieder“), leise, damit der Name führt. Zahl
 * und Wort bleiben zusammen und rutschen bei großer Schrift gemeinsam in die nächste Zeile (D-138),
 * dort ohne Einzug: Der Abstand steht nur zwischen Titel und Anzahl in derselben Zeile.
 */
export function TitleWithCount({ title, label }: { title: string; label: string }) {
  return (
    <span className="flex flex-wrap items-baseline gap-x-2">
      <span>{title}</span>
      <span className="text-sm font-normal whitespace-nowrap text-muted">{label}</span>
    </span>
  );
}
