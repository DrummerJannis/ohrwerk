import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

const background = '#0f0f15';

// Erzeugt die App-Symbole aus public/logo.svg (einmalig mit `npm run icons`, Ergebnis ist eingecheckt).
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    transparent: { ...minimal2023Preset.transparent, padding: 0 },
    maskable: { ...minimal2023Preset.maskable, padding: 0.12, resizeOptions: { background } },
    apple: { ...minimal2023Preset.apple, padding: 0.08, resizeOptions: { background } },
  },
  images: ['public/logo.svg'],
});
