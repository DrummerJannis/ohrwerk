import js from '@eslint/js';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** Reine Logik (Theorie, Generatoren, Lernsystem) darf weder Audio noch UI kennen. */
const PURE_LOGIC = ['src/theory/**', 'src/generators/**', 'src/learning/**'];

export default defineConfig([
  globalIgnores(['dist', 'dev-dist', 'coverage', 'playwright-report', 'test-results', 'public']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      reactHooks.configs.flat['recommended-latest'],
      jsxA11y.flatConfigs.recommended,
    ],
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
      '@typescript-eslint/no-misused-promises': [
        'error',
        { checksVoidReturn: { attributes: false } },
      ],
      eqeqeq: ['error', 'smart'],
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  {
    files: ['src/**/*.tsx'],
    extends: [reactRefresh.configs.vite],
  },
  {
    files: PURE_LOGIC,
    rules: {
      // Typ-Importe sind erlaubt: Sie verschwinden beim Bauen und koppeln nichts zur Laufzeit.
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react-dom', 'react-router', 'tone', 'dexie', 'zustand'],
              message: 'Reine Logik darf keine UI-, Audio- oder Speicher-Bibliotheken importieren.',
            },
            {
              group: ['@/ui/*', '@/pages/*', '@/state/*', '@/data/*'],
              message: 'Reine Logik darf UI, State und Datenbank nicht importieren.',
            },
            {
              group: ['@/audio/*', '@/exercises/*'],
              allowTypeImports: true,
              message: 'Reine Logik darf Audio und Übungen nur als Typ importieren.',
            },
          ],
        },
      ],
      'no-restricted-globals': ['error', 'window', 'document', 'navigator', 'AudioContext'],
    },
  },
  {
    // Übungslogik ist rein, darf aber Musik beschreiben (Abspielpläne, Klangfarben).
    files: ['src/exercises/**/*.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react-dom', 'react-router', 'dexie', 'zustand'],
              message: 'Übungslogik darf keine UI- oder Speicher-Bibliotheken importieren.',
            },
            {
              group: ['@/ui/*', '@/pages/*', '@/state/*', '@/data/*'],
              message: 'Übungslogik darf UI, State und Datenbank nicht importieren.',
            },
            {
              // Erlaubt: Abspielpläne, Klangfarben, Effekte als Daten (Tontechnik) und die reine
              // Auswertung gesungener Töne.
              group: [
                '@/audio/*',
                '!@/audio/plan',
                '!@/audio/types',
                '!@/audio/effects',
                '!@/audio/pitch',
                '@/audio/pitch/*',
                '!@/audio/pitch/analysis',
                '!@/audio/pitch/match',
              ],
              message:
                'Übungslogik beschreibt Musik nur (plan, types) und spielt sie nicht selbst.',
            },
          ],
        },
      ],
      'no-restricted-globals': ['error', 'window', 'document', 'navigator', 'AudioContext'],
    },
  },
  {
    files: ['src/**/*.test.{ts,tsx}', 'src/test/**'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
  {
    files: ['*.config.{js,ts}', 'e2e/**', 'scripts/**'],
    languageOptions: { globals: globals.node },
  },
  {
    // Playwright-Fixtures heißen `use`, das ist kein React-Hook.
    files: ['e2e/**'],
    rules: { 'react-hooks/rules-of-hooks': 'off' },
  },
  {
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },
]);
