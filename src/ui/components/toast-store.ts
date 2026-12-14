import { create } from 'zustand';

export type ToastTone = 'info' | 'success' | 'warning';

export interface ToastInput {
  message: string;
  tone?: ToastTone;
  action?: { label: string; onAction: () => void };
  /** Anzeigedauer in ms. `null` = bleibt, bis man ihn schließt. */
  duration?: number | null;
}

export interface Toast extends ToastInput {
  id: number;
}

interface ToastState {
  toasts: Toast[];
  push: (toast: ToastInput) => number;
  dismiss: (id: number) => void;
}

let nextId = 1;
const MAX_TOASTS = 3;

export const useToasts = create<ToastState>()((set) => ({
  toasts: [],
  push: (toast) => {
    const id = nextId++;
    set((state) => ({ toasts: [...state.toasts, { id, ...toast }].slice(-MAX_TOASTS) }));
    return id;
  },
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));

/** Zeigt einen dezenten Hinweis an. Kann auch außerhalb von React aufgerufen werden. */
export function toast(input: ToastInput | string): number {
  return useToasts.getState().push(typeof input === 'string' ? { message: input } : input);
}
