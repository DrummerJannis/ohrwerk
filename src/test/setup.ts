import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

// jsdom kennt matchMedia nicht.
if (!('matchMedia' in window)) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  });
}

// jsdom implementiert <dialog> nur teilweise.
const dialogProto = HTMLDialogElement.prototype;
if (!('showModal' in dialogProto)) {
  Object.assign(dialogProto, {
    showModal(this: HTMLDialogElement) {
      this.setAttribute('open', '');
    },
  });
}
if (!('close' in dialogProto)) {
  Object.assign(dialogProto, {
    close(this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    },
  });
}
