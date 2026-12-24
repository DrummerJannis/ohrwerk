import { de, type Messages } from './strings.de';

type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];

/** Alle gültigen Text-Schlüssel, z. B. 'settings.theme.label'. */
export type StringKey = Leaves<Messages>;

export type TranslateParams = Record<string, string | number>;

const messages: Messages = de;

function lookup(key: string): string | undefined {
  let node: unknown = messages;
  for (const part of key.split('.')) {
    if (typeof node !== 'object' || node === null) return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string' ? node : undefined;
}

const numberFormat = new Intl.NumberFormat('de-DE');

/** Text zu einem zusammengesetzten Schlüssel, wenn es ihn gibt (für freiwillige Zusätze). */
export function optionalText(key: string): string | null {
  return lookup(key) ?? null;
}

/**
 * Trenner zwischen Angaben („2 fällig · 16 Fragen“). Das geschützte Leerzeichen hält den Punkt
 * am vorigen Wort: Eine Zeile fängt nie mit „·“ an (D-138).
 */
export const SEP = '\u00a0· ';

/** Liefert den Text zu einem Schlüssel und setzt Platzhalter wie „{version}“ ein. */
export function t(key: StringKey, params?: TranslateParams): string {
  const text = lookup(key);
  if (text === undefined) {
    if (import.meta.env.DEV) console.warn(`Fehlender Text: ${key}`);
    return key;
  }
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = params[name];
    if (value === undefined) return whole;
    return typeof value === 'number' ? numberFormat.format(value) : value;
  });
}
