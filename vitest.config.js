import { defineConfig } from 'vitest/config';

// Unit tests of the plain modules; the pages are tested in the browser (e2e/).
export default defineConfig({ test: { include: ['src/**/*.test.js'] } });
