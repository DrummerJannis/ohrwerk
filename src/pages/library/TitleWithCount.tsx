/**
 * Titel mit einer Anzahl dahinter („124 Klänge“, „22 Lieder“), leise, damit der Name führt. Zahl
 * und Wort bleiben zusammen und rutschen bei großer Schrift gemeinsam in die nächste Zeile (D-138).
 */
export function TitleWithCount({ title, label }: { title: string; label: string }) {
  return (
    <>
      {title}
      <span className="ml-2 text-sm font-normal whitespace-nowrap text-muted">{label}</span>
    </>
  );
}
