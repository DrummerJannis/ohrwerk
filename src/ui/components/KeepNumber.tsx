/**
 * Text, in dem eine Nummer mit geschütztem Leerzeichen am Wort davor hängt („Kennenlernen 2“,
 * D-138). Die Nummer rückt nie allein in die nächste Zeile, und das Wort davor darf trotzdem mit
 * Strich getrennt werden (D-151): Mit dem geschützten Leerzeichen allein sieht der Browser
 * „Kennenlernen 2“ als ein Wort mit Ziffer, trennt es nicht und bricht es bei großer Schrift ohne
 * Strich um („Kennenlerne“ über „n 2“). Hier steht die Nummer mit normalem Leerzeichen in einem
 * Stück, das nicht umbricht; so bleibt „Kennen-“ über „lernen 2“.
 */
export function KeepNumber({ children }: { children: string }) {
  const parts = children.split(/\u00a0(\d+)/u);
  if (parts.length === 1) return children;
  return parts.map((part, i) =>
    i % 2 === 1 ? <span key={i} className="whitespace-nowrap">{` ${part}`}</span> : part,
  );
}
