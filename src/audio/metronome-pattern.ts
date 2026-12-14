import type { DrumVoice } from './types';

export type MetronomeSound = 'click' | 'woodblock' | 'hihat';

export interface MetronomeConfig {
  /** Schläge pro Minute, bezogen auf die Zähleinheit (Viertel bei 4/4, Achtel bei 7/8). */
  tempo: number;
  /** Zählzeiten pro Takt. */
  beatsPerBar: number;
  /** Unterteilung jeder Zählzeit: 1 = keine, 2 = Achtel, 3 = Triolen, 4 = Sechzehntel. */
  subdivision: 1 | 2 | 3 | 4;
  /** Betonung der Eins. */
  accent: boolean;
  /** Gruppierung für ungerade Takte, z. B. [2, 2, 3] bei 7/8. Gruppenanfänge werden leicht betont. */
  grouping?: readonly number[];
  /** Swing 0 (gerade) bis 1 (volle Triolen-Swing) für Unterteilung 2 und 4. */
  swing?: number;
  sound?: MetronomeSound;
}

export type TickKind = 'accent' | 'group' | 'beat' | 'sub';

export interface Tick {
  /** Sekunden ab Taktanfang. */
  offset: number;
  kind: TickKind;
  /** Zählzeit 0-basiert. */
  beat: number;
  /** Unterteilung innerhalb der Zählzeit, 0 = auf der Zählzeit. */
  sub: number;
  vel: number;
  voice: DrumVoice;
}

export interface MetronomeBar {
  ticks: Tick[];
  duration: number;
}

export const TEMPO_LIMITS = { min: 30, max: 300 } as const;

export function clampTempo(tempo: number): number {
  if (!Number.isFinite(tempo)) return 90;
  return Math.min(TEMPO_LIMITS.max, Math.max(TEMPO_LIMITS.min, Math.round(tempo)));
}

/** Gruppenanfänge (Zählzeiten-Indizes) aus einer Gruppierung. */
export function groupStarts(
  grouping: readonly number[] | undefined,
  beatsPerBar: number,
): Set<number> {
  const starts = new Set<number>();
  if (!grouping || grouping.length === 0) return starts;
  const total = grouping.reduce((a, b) => a + b, 0);
  if (total !== beatsPerBar)
    throw new Error(
      `Gruppierung ${grouping.join('+')} passt nicht zu ${String(beatsPerBar)} Zählzeiten`,
    );
  let pos = 0;
  for (const g of grouping) {
    starts.add(pos);
    pos += g;
  }
  return starts;
}

/** Ein Takt des Metronoms als reine Daten. */
export function metronomeBar(config: MetronomeConfig): MetronomeBar {
  const tempo = clampTempo(config.tempo);
  const beat = 60 / tempo;
  const swing = Math.min(1, Math.max(0, config.swing ?? 0));
  const sound = config.sound ?? 'click';
  const starts = groupStarts(config.grouping, config.beatsPerBar);
  const ticks: Tick[] = [];

  for (let b = 0; b < config.beatsPerBar; b++) {
    for (let s = 0; s < config.subdivision; s++) {
      let pos = s / config.subdivision;
      if (swing > 0 && (config.subdivision === 2 || config.subdivision === 4) && s % 2 === 1) {
        // Zweite Note jedes Paares rückt Richtung Triolen-Position (½ → ⅔ des Paares).
        const pair = 2 / config.subdivision;
        const pairStart = (s - 1) / config.subdivision;
        pos = pairStart + pair * (0.5 + swing / 6);
      }
      let kind: TickKind;
      if (s > 0) kind = 'sub';
      else if (b === 0 && config.accent) kind = 'accent';
      else if (starts.has(b) && b !== 0) kind = 'group';
      else kind = 'beat';

      ticks.push({
        offset: (b + pos) * beat,
        kind,
        beat: b,
        sub: s,
        vel: kind === 'accent' ? 1 : kind === 'group' ? 0.85 : kind === 'beat' ? 0.7 : 0.4,
        voice: voiceFor(kind, sound),
      });
    }
  }
  return { ticks, duration: config.beatsPerBar * beat };
}

function voiceFor(kind: TickKind, sound: MetronomeSound): DrumVoice {
  if (sound === 'woodblock') return 'woodblock';
  if (sound === 'hihat') return 'hihat';
  if (kind === 'accent') return 'clickAccent';
  if (kind === 'sub') return 'clickSub';
  return 'click';
}

/** Häufige Taktarten mit Zähleinheit und Gruppierung. */
export const METERS = [
  { id: '2/4', beatsPerBar: 2, unit: 4 },
  { id: '3/4', beatsPerBar: 3, unit: 4 },
  { id: '4/4', beatsPerBar: 4, unit: 4 },
  { id: '6/8', beatsPerBar: 6, unit: 8, grouping: [3, 3] },
  { id: '5/8', beatsPerBar: 5, unit: 8, grouping: [3, 2] },
  { id: '7/8', beatsPerBar: 7, unit: 8, grouping: [2, 2, 3] },
  { id: '9/8', beatsPerBar: 9, unit: 8, grouping: [3, 3, 3] },
  { id: '12/8', beatsPerBar: 12, unit: 8, grouping: [3, 3, 3, 3] },
  { id: '5/4', beatsPerBar: 5, unit: 4, grouping: [3, 2] },
] as const;

export type MeterId = (typeof METERS)[number]['id'];
