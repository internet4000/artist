// The Vite plugin a site uses instead of configuring SvelteKit itself: static pages for every entry,
// the address prefix GitLab Pages needs, a Content Security Policy, and the players' hosts.
// vite.config.ts: `plugins: [artist(config)]`.
import fs from 'node:fs';
import path from 'node:path';
import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';
import { createSite } from './site.js';
import { images } from './images.js';
import { SCRIPTS } from './controllers.js';

/** The content files, read from disk the way import.meta.glob gives them to the site. */
export function readContent(root = 'src/content') {
	if (!fs.existsSync(root)) return {};
	return Object.fromEntries(
		fs
			.globSync(`${root}/**/*.json`)
			.map((file) => [`./content/${path.relative(root, file).split(path.sep).join('/')}`, JSON.parse(fs.readFileSync(file, 'utf8'))]),
	);
}

/** The hosts embeds load from, once someone presses play. */
export const PLAYERS = ['https://bandcamp.com', 'https://w.soundcloud.com', 'https://www.youtube-nocookie.com', 'https://www.youtube.com', 'https://open.spotify.com', 'https://www.facebook.com'];

/** Where forms may send: the site itself, and what it allows. @param {Pick<import('./config.js').ArtistConfig, 'forms'>} config */
export const formTargets = (config) => ['self', ...config.forms];

/**
 * The Content Security Policy of the pages: the site itself, the players once someone presses play, visitor numbers
 * when the site turns them on, and what the site adds (`csp` in artist.config.js). Also for a site that configures
 * SvelteKit itself: `csp: { mode: 'hash', directives: policy(config) }`.
 * @param {Pick<import('./config.js').ArtistConfig, 'analytics' | 'forms' | 'csp'>} config
 * @param {string[]} [account] The origin of the site's atproto account, when it has one.
 */
export function policy(config, account = []) {
	const counted = config.analytics ? [config.analytics.origin] : [];
	/** @type {Record<string, string[]>} */
	const directives = {
		'default-src': ['self'],
		// The players' remote controls (SoundCloud, YouTube, Spotify), loaded at the first Play.
		'script-src': ['self', ...SCRIPTS, ...counted],
		'style-src': ['self', 'unsafe-inline'],
		'img-src': ['self', 'data:', ...account],
		// Sound and video files of the site itself, played in the browser's own player.
		'media-src': ['self'],
		// Visitor numbers, only when the site turns them on (`analytics`).
		'connect-src': ['self', ...counted, ...account],
		// The players, and the site's own pages (a theme's world drawn in a page of its own: 200ok records).
		'frame-src': ['self', ...PLAYERS],
		'object-src': ['none'],
		'base-uri': ['self'],
		// A form sends only where the site says it may (`forms` in artist.config.js).
		'form-action': formTargets(config),
	};
	for (const [directive, values] of Object.entries(config.csp ?? {})) {
		directives[directive] = [...new Set([...(directives[directive] ?? ['self']), ...values])];
	}
	return directives;
}

/**
 * @param {import('./config.js').ArtistConfig} config
 * @param {{ paths?: () => string[], files?: string[] }} [own] What the site adds: its own pages (addresses in no
 * language, the same as given to createSite), and files built by its own routes (`/rider.pdf`).
 */
export function artist(config, own = {}) {
	const content = readContent();
	const site = createSite(config, content, own);
	// A site linked to an atproto account: visitors' browsers read it again, and show pictures added since from it.
	const linked = /** @type {{ pds?: string } | undefined} */ (content['./content/settings/atproto.json']);
	const account = config.atproto && linked?.pds ? [new URL(linked.pds).origin] : [];
	const base = /** @type {'' | `/${string}`} */ (process.env.BASE_PATH?.replace(/\/$/, '') ?? '');
	const kit = sveltekit({
		adapter: adapter({ fallback: '404.html', strict: true }),
		paths: { base, relative: false },
		csp: /** @type {any} */ ({ mode: 'hash', directives: policy(config, account) }),
		prerender: {
			crawl: false,
			entries: /** @type {`/${string}`[]} */ ([...site.entries(), ...(own.files ?? []), '/sitemap.xml', '/robots.txt', '/llms.txt', ...(config.atproto ? [] : ['/admin/index.html', '/admin/config.js'])]),
			handleUnseenRoutes: 'ignore',
		},
	});
	return [images(), kit];
}

// For an app that serves profiles itself (app/): the images' module the pages use, and the players' scripts.
export { images } from './images.js';
export { SCRIPTS } from './controllers.js';
