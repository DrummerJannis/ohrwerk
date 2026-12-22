import { describe, expect, it } from 'vitest';
import { meanAmplitude, PLATE_RADIUS, pathMode } from './chladni';
import { LOOSEN_MS, SandSim, SETTLE_MS, WAVE_MS, WAVE_TAIL, waveFront } from './plate-sim';

/** Lässt die Simulation in 60-Hz-Schritten laufen. */
function run(sim: SandSim, from: number, ms: number): number {
  let now = from;
  for (; now <= from + ms; now += 1000 / 60) sim.tick(now);
  return now;
}

function inside(sim: SandSim): boolean {
  for (let i = 0; i < sim.count; i++) {
    if (Math.hypot(sim.pos[i * 2] ?? 0, sim.pos[i * 2 + 1] ?? 0) > PLATE_RADIUS + 1e-6)
      return false;
  }
  return true;
}

describe('waveFront', () => {
  it('läuft von der Mitte bis zum Rand und wird dabei langsamer', () => {
    expect(waveFront(0)).toBe(0);
    expect(waveFront(1)).toBeCloseTo(PLATE_RADIUS);
    expect(waveFront(0.25)).toBeGreaterThan(PLATE_RADIUS * 0.25);
    expect(waveFront(0.5)).toBeLessThan(waveFront(0.75));
  });
});

describe('SandSim', () => {
  it('Eine Welle wirft die Körner hoch, danach liegt alles wieder', () => {
    const sim = new SandSim(400, 3);
    sim.wave(0);
    run(sim, 0, WAVE_MS * 0.5);
    expect(sim.z.some((z) => z > 0)).toBe(true);
    run(sim, WAVE_MS * 0.5, WAVE_MS * (1 + WAVE_TAIL) + 600);
    expect(sim.busy).toBe(false);
    expect(sim.waves).toHaveLength(0);
    expect(inside(sim)).toBe(true);
  });

  it('rüttelt sich sichtbar in die Figur', () => {
    const sim = new SandSim(500, 5);
    const mode = pathMode(4);
    const before = meanAmplitude(mode, sim.pos);
    sim.settleInto(mode, 1, 0, 9);
    run(sim, 0, SETTLE_MS + 50);
    expect(sim.busy).toBe(false);
    expect(meanAmplitude(mode, sim.pos)).toBeLessThan(before / 4);
    expect(inside(sim)).toBe(true);
  });

  it('legt bei einem Anteil nur so viele Körner in die Figur', () => {
    const sim = new SandSim(300, 7);
    sim.settleNow(pathMode(6), 0.5, 2);
    let moved = 0;
    for (let i = 0; i < sim.count; i++) {
      if (sim.pos[i * 2] !== sim.home[i * 2] || sim.pos[i * 2 + 1] !== sim.home[i * 2 + 1]) moved++;
    }
    expect(moved).toBeGreaterThan(100);
    expect(moved).toBeLessThanOrEqual(150);
  });

  it('springt für die nächste Frage zurück ins lose Streubild', () => {
    const sim = new SandSim(300, 11);
    sim.settleNow(pathMode(3), 1, 4);
    sim.loosen(0);
    run(sim, 0, LOOSEN_MS + 50);
    expect(sim.busy).toBe(false);
    expect(Array.from(sim.pos)).toEqual(Array.from(sim.home));
  });

  it('summt beim Klingen und hält dabei den Sand auf der Platte', () => {
    const sim = new SandSim(300, 13);
    sim.shiver = true;
    run(sim, 0, 1500);
    expect(sim.busy).toBe(true);
    expect(inside(sim)).toBe(true);
    sim.shiver = false;
    run(sim, 1500, 800);
    expect(sim.busy).toBe(false);
  });
});
