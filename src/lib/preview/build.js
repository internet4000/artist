// The CMS preview's build (a Vite config), run by `artist build` in the site's folder, after the site's:
// build/admin/preview.js and preview.css, the site's components and theme, with the layout of each
// language as built (the menu, the words, the latest release), for the entries to be shown in.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { createSite } from '../site.js';
import { readContent } from '../vite.js';
import { images } from '../images.js';

const here = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(async () => {
	const config = (await import(pathToFileURL(path.resolve('artist.config.js')).href)).default;
	const site = createSite(config, readContent());
	const layouts = Object.fromEntries(Object.entries(site.preview()).map(([locale, layout]) => [locale, { ...layout, home: site.page(locale, '') }]));
	const own = path.resolve('src/theme.js');
	const theme = fs.existsSync(own) ? own : path.join(here, 'no-theme.js');
	return /** @type {import('vite').UserConfig} */ ({
		configFile: false,
		plugins: [images(), svelte({ configFile: false, compilerOptions: { css: 'external' } })],
		resolve: {
			alias: {
				'$app/paths': path.join(here, 'paths.js'),
				'$app/state': path.join(here, 'state.js'),
				'virtual:artist-theme': theme,
			},
		},
		define: {
			__ARTIST_PREVIEW__: JSON.stringify(layouts),
			__ARTIST_BASE__: JSON.stringify(process.env.BASE_PATH?.replace(/\/$/, '') ?? ''),
		},
		publicDir: false,
		logLevel: 'warn',
		build: {
			outDir: 'build/admin',
			emptyOutDir: false,
			minify: true,
			lib: { entry: path.join(here, 'entry.svelte.js'), formats: ['es'], fileName: () => 'preview.js', cssFileName: 'preview' },
		},
	});
});
