/** Hochgestellte Ziffern, wie sie die Stufennamen tragen (I⁷, V⁶₅ …). */
const RAISED_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const RAISED = /([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/;

/** Hochgestellte Ziffern als normale Ziffern: für `<sup>` und für den Screenreader („I7“). */
export function plainDigits(text: string): string {
  return text.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => String(RAISED_DIGITS.indexOf(c)));
}
