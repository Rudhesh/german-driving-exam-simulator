import js from '@eslint/js';
import next from '@next/eslint-plugin-next';
import { defineConfig, globalIgnores } from 'eslint/config';
import hooks from 'eslint-plugin-react-hooks';
import ts from 'typescript-eslint';

export default defineConfig([
  globalIgnores([
    'play-build/**',
    '.next/**',
    'out/**',
    'dist/**',
    'coverage/**',
    'next-env.d.ts',
  ]),
  js.configs.recommended,
  {
    files: ['tests/**/*.mjs', 'play.mjs'],
    languageOptions: {
      globals: { URL: 'readonly', process: 'readonly', console: 'readonly' },
    },
  },
  {
    files: ['**/*.{ts,tsx,mts}'],
    extends: [
      ts.configs.recommended,
      next.configs['core-web-vitals'],
      hooks.configs.flat.recommended,
    ],
  },
]);
