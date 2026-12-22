import type { CSSProperties } from 'react';

/** Höchstzahl an Spalten je Breite: Handy, ab sm, ab md, ab lg. */
export type ColumnLimits = readonly [base: number, sm: number, md: number, lg: number];

/**
 * So viele Spalten wie nötig, aber gleich volle Reihen: 4 Antworten bei höchstens 3 Spalten
 * werden 2 × 2 statt 3 + 1, 7 bei höchstens 4 werden 4 + 3.
 */
export function balancedColumns(count: number, max: number): number {
  if (count <= 0) return 1;
  const limit = Math.max(1, Math.floor(max));
  const rows = Math.ceil(count / limit);
  return Math.ceil(count / rows);
}

/** CSS-Variablen für die Utility `answer-grid` (Spalten je Breite). */
export function answerGridStyle(count: number, limits: ColumnLimits): CSSProperties {
  const [base, sm, md, lg] = limits.map((max) => balancedColumns(count, max));
  return {
    '--cols-base': String(base),
    '--cols-sm': String(sm),
    '--cols-md': String(md),
    '--cols-lg': String(lg),
  } as CSSProperties;
}
