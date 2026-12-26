import { plainDigits, RAISED } from './degree';

/**
 * Stufenname mit echter Hochstellung: Die Hausschrift hat keine hochgestellten Ziffern, und der
 * Browser nähme dafür sonst eine fremde Schrift, oft für das ganze Wort.
 */
export function DegreeLabel({ label }: { label: string }) {
  return (
    <>
      {label
        .split(RAISED)
        .map((part, i) =>
          i % 2 === 1 ? <sup key={`${String(i)}${part}`}>{plainDigits(part)}</sup> : part,
        )}
    </>
  );
}
