import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { fileURLToPath } from 'node:url';

// Unit tests of the plain modules, and a few components rendered on the server; the pages are tested in the browser (e2e/).
export default defineConfig({
	plugins: [svelte(), { name: 'no-images', resolveId: (id) => (id === 'virtual:artist-images' ? '\0no-images' : undefined), load: (id) => (id === '\0no-images' ? 'export default {}' : undefined) }],
	resolve: { alias: { '$app/state': fileURLToPath(new URL('./src/lib/test/app-state.js', import.meta.url)), '$app/paths': fileURLToPath(new URL('./src/lib/test/app-paths.js', import.meta.url)) } },
	test: { include: ['src/**/*.test.js'] },
});
