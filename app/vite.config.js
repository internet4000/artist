// artist.internet4000.com: SvelteKit on a Cloudflare Worker. Profiles are rendered on request from people's
// atproto accounts; the editor and the feed run in the browser.
import { defineConfig } from 'vite';
import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-cloudflare';
import { images, PLAYERS, SCRIPTS } from '@internet4000/artist/vite';

export default defineConfig({
	plugins: [
		images(),
		sveltekit({
			adapter: adapter(),
			csp: /** @type {any} */ ({
				mode: 'auto',
				directives: {
					'default-src': ['self'],
					// The players' remote controls, loaded at the first Play.
					'script-src': ['self', ...SCRIPTS],
					'style-src': ['self', 'unsafe-inline'],
					// Pictures come through the app (/@handle/blob/…); blob: is a file chosen in the editor, before it's sent.
					'img-src': ['self', 'data:', 'blob:'],
					// The editor and the feed talk to people's own servers (PDS), wherever they are, and to the login's.
					'connect-src': ['self', 'https:'],
					'frame-src': ['self', ...PLAYERS],
					'object-src': ['none'],
					'base-uri': ['self'],
					'form-action': ['self', 'https:'],
				},
			}),
		}),
	],
});
