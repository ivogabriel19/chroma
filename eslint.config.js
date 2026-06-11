import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist/', '.astro/', 'node_modules/',
      'playwright-report/', 'test-results/',
      '**/*.astro',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
);
