// The Vite plugin a site uses instead of configuring SvelteKit itself: static pages for every entry,
// the address prefix GitLab Pages needs, a Content Security Policy, and the players' hosts.
// vite.config.ts: `plugins: [artist(config)]`.
import fs from 'node:fs';
import path from 'node:path';
import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';
import { createSite } from './site.js';
import { images } from './images.js';
import { link } from './providers/index.js';

/** The content files, read from disk the way import.meta.glob gives them to the site. */
export function readContent(root = 'src/content') {
	if (!fs.existsSync(root)) return {};
	return Object.fromEntries(
		fs
			.globSync(`${root}/**/*.json`)
			.map((file) => [`./content/${path.relative(root, file).split(path.sep).join('/')}`, JSON.parse(fs.readFileSync(file, 'utf8'))]),
	);
}

/** Each player: the hosts its frame loads from once someone presses play, and its remote control's script. */
export const HOSTS = /** @type {Record<string, { frames: string[], scripts: string[] }>} */ ({
	bandcamp: { frames: ['https://bandcamp.com'], scripts: [] },
	soundcloud: { frames: ['https://w.soundcloud.com'], scripts: ['https://w.soundcloud.com'] },
	youtube: { frames: ['https://www.youtube-nocookie.com', 'https://www.youtube.com'], scripts: ['https://www.youtube.com'] },
	spotify: { frames: ['https://open.spotify.com'], scripts: [] },
	facebook: { frames: ['https://www.facebook.com'], scripts: [] },
	file: { frames: [], scripts: [] },
});
/** Every player the package has. */
export const ALL_PLAYERS = Object.keys(HOSTS);
/** The hosts embeds load from, once someone presses play: of every player. */
export const PLAYERS = [...new Set(ALL_PLAYERS.flatMap((p) => HOSTS[p].frames))];

/**
 * The players a site's content uses: each address in it (a record's, a medium's, a profile's…) that plays in the page,
 * read with the entry it is in (a Bandcamp release's player number). Whatever the content's shape.
 * @param {Record<string, unknown>} content As readContent gives it.
 */
export function playersIn(content) {
	/** @type {Set<string>} */
	const used = new Set();
	const walk = (/** @type {unknown} */ value, /** @type {Record<string, unknown>} */ entry) => {
		if (typeof value === 'string') {
			if (/^https?:\/\//.test(value) || value.startsWith('/')) {
				const embed = link(value, /** @type {{ player?: string }} */ (entry)).embed;
				if (embed) used.add(embed.provider);
			}
		} else if (Array.isArray(value)) value.forEach((v) => walk(v, entry));
		else if (value && typeof value === 'object') Object.values(value).forEach((v) => walk(v, /** @type {Record<string, unknown>} */ (value)));
	};
	walk(content, {});
	return ALL_PLAYERS.filter((p) => used.has(p));
}

/** Where forms may send: the site itself, and what it allows. @param {Pick<import('./config.js').ArtistConfig, 'forms'>} config */
export const formTargets = (config) => ['self', ...config.forms];

/**
 * The Content Security Policy of the pages: the site itself, the players once someone presses play, visitor numbers
 * when the site turns them on, and what the site adds (`csp` in artist.config.js). Also for a site that configures
 * SvelteKit itself: `csp: { mode: 'hash', directives: policy(config) }`.
 * Only the players the site's content uses may load: `policy(config, { players: playersIn(readContent()) })`.
 * @param {Pick<import('./config.js').ArtistConfig, 'analytics' | 'forms' | 'csp'>} config
 * @param {{ account?: string[], players?: string[] }} [options] The origin of the site's atproto account, when it has one;
 *   the players its content uses (all of them without it).
 */
export function policy(config, { account = [], players = ALL_PLAYERS } = {}) {
	const counted = config.analytics ? [config.analytics.origin] : [];
	const hosts = players.flatMap((p) => HOSTS[p] ?? { frames: [], scripts: [] });
	/** @type {Record<string, string[]>} */
	const directives = {
		'default-src': ['self'],
		// The players' remote controls (SoundCloud, YouTube, Spotify), loaded at the first Play.
		'script-src': ['self', ...new Set(hosts.flatMap((h) => h.scripts)), ...counted],
		'style-src': ['self', 'unsafe-inline'],
		'img-src': ['self', 'data:', ...account],
		// Sound and video files of the site itself, played in the browser's own player.
		'media-src': ['self'],
		// Visitor numbers, only when the site turns them on (`analytics`).
		'connect-src': ['self', ...counted, ...account],
		// The players, and the site's own pages (a theme's world drawn in a page of its own: 200ok records).
		'frame-src': ['self', ...new Set(hosts.flatMap((h) => h.frames))],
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
		// Only the players the content uses; all of them for a site whose content is also read live from its account.
		csp: /** @type {any} */ ({ mode: 'hash', directives: policy(config, { account, players: config.atproto ? ALL_PLAYERS : playersIn(content) }) }),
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
