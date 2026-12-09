import { defineConfig } from 'vitest/config';

// The reference-set check: slow, so kept apart from the fast unit tests of `npm test`.
export default defineConfig({
  test: { include: ['checks/**/*.check.ts'] },
});
