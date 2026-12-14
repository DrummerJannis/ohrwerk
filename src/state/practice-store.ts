import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  DEFAULT_PRACTICE,
  sanitizePracticeConfig,
  type PracticeConfig,
} from '@/exercises/practice';

export const PRACTICE_STORAGE_KEY = 'ohrwerk.practice';
const PRACTICE_VERSION = 1;

interface PracticeActions {
  update: (change: Partial<PracticeConfig>) => void;
  reset: () => void;
}

/** Zuletzt benutzte Einstellung fürs freie Üben (nur auf diesem Gerät). */
export const usePractice = create<PracticeConfig & PracticeActions>()(
  persist(
    (set) => ({
      ...DEFAULT_PRACTICE,
      update: (change) => set((s) => sanitizePracticeConfig({ ...pick(s), ...change })),
      reset: () => set(DEFAULT_PRACTICE),
    }),
    {
      name: PRACTICE_STORAGE_KEY,
      version: PRACTICE_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => pick(state),
      migrate: (stored) => sanitizePracticeConfig(stored),
      merge: (stored, current) => ({ ...current, ...sanitizePracticeConfig(stored) }),
    },
  ),
);

function pick(state: PracticeConfig): PracticeConfig {
  return {
    exercise: state.exercise,
    intervals: state.intervals,
    directions: state.directions,
    levels: state.levels,
    chainLengths: state.chainLengths,
    voice: state.voice,
    register: state.register,
    count: state.count,
  };
}

/** Die aktuelle Übungseinstellung ohne Aktionen. */
export function currentPractice(): PracticeConfig {
  return pick(usePractice.getState());
}
