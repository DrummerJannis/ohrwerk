/** Millisekunden mit echtem Vorzeichen: „+12“, „−14“, „0“. */
export function signedMs(ms: number): string {
  const value = Math.round(ms);
  if (value === 0) return '0';
  return value > 0 ? `+${String(value)}` : `\u2212${String(-value)}`;
}
