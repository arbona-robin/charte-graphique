import { defineConfig, mergeConfig } from 'vitest/config';
import vite from './vite.config.ts';

// Style sheets are loaded as they are written, so that a test can read the font-face rules.
export default mergeConfig(vite, defineConfig({ test: { css: true } }));
