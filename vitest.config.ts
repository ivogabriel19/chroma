import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/lib/**/*.ts'],
      exclude: ['src/lib/supabase.ts', 'src/lib/palettes.ts'],
      reporter: ['text', 'json-summary'],
      thresholds: { lines: 60 },
    },
  },
});
