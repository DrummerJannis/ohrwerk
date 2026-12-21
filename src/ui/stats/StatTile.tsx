import type { ReactNode } from 'react';

export interface StatTileProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
}

/**
 * Kennzahl (innerhalb einer `<dl>`): offen gesetzt, mit feiner Linie links statt eigenem Kasten,
 * damit Kennzahlen auch in Karten nie zu Kästen in Kästen werden.
 */
export function StatTile({ label, value, hint }: StatTileProps) {
  return (
    <div className="min-w-0 border-l border-border-strong/40 pl-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-2xl leading-tight font-bold tracking-tight tabular-nums">{value}</dd>
      {hint ? <dd className="mt-0.5 text-sm text-muted">{hint}</dd> : null}
    </div>
  );
}
