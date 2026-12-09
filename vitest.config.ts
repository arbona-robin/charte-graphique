import { defineConfig } from 'vitest/config';

// Style sheets are loaded as they are written, so that a test can read the font-face rules.
export default defineConfig({
  test: { css: true },
});
