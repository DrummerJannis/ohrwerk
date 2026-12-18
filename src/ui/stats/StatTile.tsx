import type { ReactNode } from 'react';

export interface StatTileProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
}

/** Kennzahl-Kachel (innerhalb einer `<dl>`). */
export function StatTile({ label, value, hint }: StatTileProps) {
  return (
    <div className="rounded-card border border-border bg-surface p-4 shadow-card">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd>
      {hint ? <dd className="mt-0.5 text-sm text-muted">{hint}</dd> : null}
    </div>
  );
}
