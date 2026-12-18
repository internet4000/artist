// The few settings that are code, not content: the site's address, its languages, its sections,
// where the CMS saves. Everything else (name, bio, colours, releases…) is content, edited in the CMS.

/** @typedef {'home' | 'projects' | 'music' | 'videos' | 'dates' | 'about' | 'contact'} Section */

/**
 * @typedef {object} ArtistOptions
 * @property {string} url The site's address, for canonical links and the sitemap (https://name.gitlab.io).
 * @property {string[]} [locales] Its languages; the first is the default, served at `/`, the others at `/<code>/`.
 * @property {Section[]} [sections] The menu, in order. A section without content (no dates yet) is left out until it has some.
 *   `home` puts the home page in the menu too. `projects` gives the artist's bands, line-ups and aliases a page each
 *   (Projects in the CMS), and lets releases, dates and videos say whose they are; without it, the site is one artist.
 * @property {Partial<Record<Exclude<Section, 'home'>, string>>} [paths] Another address for a section: `{ dates: 'events' }`.
 * @property {boolean} [next] Ends each page with a link to the next one in the menu.
 * @property {'grid' | 'list' | 'slides'} [musicView] The music page in this view only; without it, visitors choose.
 * @property {Record<string, string>} [dates] How a language writes dates, when its region matters: `{ en: 'en-GB' }` gives 16 March 2026.
 * @property {string[]} [forms] Where this site's own forms may send, besides itself: the address of each service
 *   (`https://xxxx.sibforms.com`). Without it, the browser blocks a form that sends elsewhere.
 * @property {{ repo: string, branch?: string, appId?: string, host?: string }} [cms] Where Sveltia CMS saves:
 *   the GitLab project (group/project), its branch, the OAuth application's id, and the GitLab host (gitlab.com by default).
 */

/** @typedef {ReturnType<typeof defineArtist>} ArtistConfig */

/** The site a form sends to, from any address on it; only a whole https address, so that no list opens the door to everyone. */
function origin(/** @type {string} */ address) {
	const url = URL.canParse(address) ? new URL(address) : null;
	if (url?.protocol !== 'https:' || url.hostname.includes('*')) throw new Error(`artist.config.js, forms: "${address}" must be an address like https://name.example`);
	return url.origin;
}

/** @param {ArtistOptions} options */
export function defineArtist(options) {
	const locales = options.locales?.length ? options.locales : ['en'];
	return {
		...options,
		url: options.url.replace(/\/$/, ''),
		locales,
		defaultLocale: locales[0],
		sections: options.sections ?? /** @type {Section[]} */ (['music', 'videos', 'dates', 'about', 'contact']),
		/** @type {Partial<Record<Exclude<Section, 'home'>, string>>} */
		paths: options.paths ?? {},
		next: options.next ?? false,
		musicView: options.musicView ?? null,
		/** @type {Record<string, string>} */
		dates: options.dates ?? {},
		forms: (options.forms ?? []).map(origin),
		cms: { branch: 'main', host: 'https://gitlab.com', appId: '', ...options.cms },
	};
}
