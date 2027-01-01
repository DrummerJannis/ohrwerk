export interface LicenseEntry {
  name: string;
  license: string;
  url: string;
}

/** Bibliotheken, die im ausgelieferten Code stecken. Wird mit jeder Phase ergänzt. */
export const LICENSES: readonly LicenseEntry[] = [
  { name: 'React', license: 'MIT', url: 'https://react.dev' },
  { name: 'React Router', license: 'MIT', url: 'https://reactrouter.com' },
  { name: 'Zustand', license: 'MIT', url: 'https://github.com/pmndrs/zustand' },
  { name: 'tonal', license: 'MIT', url: 'https://github.com/tonaljs/tonal' },
  { name: 'Dexie.js', license: 'Apache-2.0', url: 'https://dexie.org' },
  { name: 'ts-fsrs', license: 'MIT', url: 'https://github.com/open-spaced-repetition/ts-fsrs' },
  { name: 'Lucide', license: 'ISC', url: 'https://lucide.dev' },
  { name: 'Phosphor Icons', license: 'MIT', url: 'https://phosphoricons.com' },
  { name: 'Tailwind CSS', license: 'MIT', url: 'https://tailwindcss.com' },
  { name: 'Workbox', license: 'MIT', url: 'https://developer.chrome.com/docs/workbox' },
  { name: 'VexFlow', license: 'MIT', url: 'https://www.vexflow.com' },
  { name: 'pitchy', license: 'MIT', url: 'https://github.com/ianprime0509/pitchy' },
  { name: 'fft.js', license: 'MIT', url: 'https://github.com/indutny/fft.js' },
  { name: 'Vite', license: 'MIT', url: 'https://vite.dev' },
];
