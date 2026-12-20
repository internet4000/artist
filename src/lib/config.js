// The few settings that are code, not content: the site's address, its languages, its sections,
// where the CMS saves. Everything else (name, bio, colours, releases…) is content, edited in the CMS.

/** @typedef {'home' | 'works' | 'projects' | 'musicians' | 'music' | 'dates' | 'press' | 'about' | 'contact'} Section */

/**
 * @typedef {object} ArtistOptions
 * @property {string} url The site's address, for canonical links and the sitemap (https://name.gitlab.io).
 * @property {string[]} [locales] Its languages; the first is the default, served at `/`, the others at `/<code>/`.
 * @property {Section[]} [sections] The menu, in order. A section without content (no dates yet) is left out until it has some.
 *   `home` puts the home page in the menu too. `projects` gives the artist's bands, line-ups and aliases a page each
 *   (Projects in the CMS), and lets records, media and dates say whose they are; without it, the site is one artist.
 *   `musicians` lists the musicians on a page of its own: without it, each still has a page, reached from their projects
 *   (or from About, on a site without projects). `works` shows artworks (paintings, drawings, photographs…), Works in the
 *   CMS; `music` shows records and media. A site without `music` has no records, media or player in its CMS, and
 *   says People where a musician's site says Musicians. `press` lists what was written about the artist (Press in the CMS).
 * @property {Partial<Record<Exclude<Section, 'home'>, string>>} [paths] Another address for a section: `{ dates: 'events' }`.
 * @property {boolean} [next] Ends each page with a link to the next one in the menu.
 * @property {'grid' | 'list' | 'slides'} [musicView] The music page in this view only; without it, visitors choose.
 * @property {Record<string, string>} [dates] How a language writes dates, when its region matters: `{ en: 'en-GB' }` gives 16 March 2026.
 * @property {string[]} [forms] Where this site's own forms may send, besides itself: the address of each service
 *   (`https://xxxx.sibforms.com`). Without it, the browser blocks a form that sends elsewhere.
 * @property {Partial<Record<CspDirective, string[]>>} [csp] What the pages may load besides what the package allows, by kind:
 *   `{ 'frame-src': ['https://www.facebook.com'], 'worker-src': ['blob:'] }`. Each is a whole https address (its host is
 *   kept), or 'self', 'blob:' or 'data:'. Never a wildcard: the policy is what keeps other sites out of the pages.
 * @property {Record<string, string>} [redirects] Old addresses that lead to new ones, `{ '/old-page/': '/new/' }`: a
 *   `_redirects` file (GitLab Pages, Netlify, Cloudflare), written by `artist build`. The new one is a path or https.
 * @property {Record<string, string | { page: string, type?: string }>} [offers] What people can book or join (Offers in the CMS),
 *   by kind, each shown as a poster on its page: `{ concert: 'live', workshop: 'workshop' }` puts a concert on the page
 *   src/content/pages/live.json, and a workshop on workshop.json; the first of each kind, in this order, is also on the
 *   home page. `type` says what it is for search engines (`'Percussion workshop'`; by default the kind, as a word).
 * @property {{ script: string, attributes?: Record<string, string> }} [analytics] Visitor numbers, when the site wants them
 *   (off by default): the script of a cookieless service, such as Umami (`{ script: 'https://eu.umami.is/script.js',
 *   attributes: { 'data-website-id': '…' } }`). Its host is the only one added to what the pages may load and send to.
 * @property {string} [prefix] What every address of the site starts with, inside its host: `/@handle` for a profile served
 *   by the app (artist.internet4000.com/@handle/…). A static site under a prefix uses BASE_PATH instead.
 * @property {string} [atproto] An atproto account whose records are this site's content (its handle or DID), instead of
 *   files: read at each build, and again by visitors' browsers, which show what changed since. It is edited where the
 *   account is (artist.internet4000.com/edit/); the CMS is then not built. Its languages stay here.
 * @property {{ repo: string, branch?: string, appId?: string, host?: string, locale?: string, widgets?: string }} [cms] Where Sveltia CMS saves:
 *   the GitLab project (group/project), its branch, the OAuth application's id, and the GitLab host (gitlab.com by default);
 *   the language it speaks (en, fr, de, es), by default the site's first one when it is among them, else English;
 *   and the site's own widgets: a module in static/admin/ (`widgets: 'venue.js'`) whose default export is given `CMS` to register them.
 */

/** @typedef {'script-src' | 'style-src' | 'img-src' | 'media-src' | 'font-src' | 'connect-src' | 'frame-src' | 'worker-src'} CspDirective */
/** The kinds of things a site may add hosts for (`csp`). */
export const CSP_DIRECTIVES = /** @type {CspDirective[]} */ (['script-src', 'style-src', 'img-src', 'media-src', 'font-src', 'connect-src', 'frame-src', 'worker-src']);

/** @typedef {ReturnType<typeof defineArtist>} ArtistConfig */

/** The site a form sends to, from any address on it; only a whole https address, so that no list opens the door to everyone. */
function origin(/** @type {string} */ address, what = 'forms') {
	const url = URL.canParse(address) ? new URL(address) : null;
	if (url?.protocol !== 'https:' || url.hostname.includes('*')) throw new Error(`artist.config.js, ${what}: "${address}" must be an address like https://name.example`);
	return url.origin;
}

/** A source a site adds to its policy: a whole https address's origin, or one of the few keywords that open no other site. */
function source(/** @type {string} */ value, /** @type {string} */ directive) {
	if (['self', 'blob:', 'data:'].includes(value)) return value;
	return origin(value, `csp ${directive}`);
}

/** @param {ArtistOptions['csp']} csp */
function cspOf(csp = {}) {
	/** @type {Partial<Record<CspDirective, string[]>>} */
	const out = {};
	for (const [directive, values] of Object.entries(csp)) {
		if (!CSP_DIRECTIVES.includes(/** @type {CspDirective} */ (directive))) throw new Error(`artist.config.js, csp: "${directive}" is not one of ${CSP_DIRECTIVES.join(', ')}`);
		out[/** @type {CspDirective} */ (directive)] = (values ?? []).map((v) => source(v, directive));
	}
	return out;
}

/** @typedef {{ kind: string, page: string, type: string }} OfferKind */
/** The kinds of offers, in their order, each with its page. @param {ArtistOptions['offers']} offers @returns {OfferKind[]} */
function offersOf(offers = {}) {
	return Object.entries(offers).map(([kind, value]) => {
		const { page, type } = typeof value === 'string' ? { page: value, type: undefined } : (value ?? {});
		if (!/^[a-z0-9-]+$/.test(kind)) throw new Error(`artist.config.js, offers: "${kind}" must be a word in small letters, like workshop`);
		if (typeof page !== 'string' || !/^[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(page)) throw new Error(`artist.config.js, offers: the page of "${kind}" must be a page's address, like live`);
		return { kind, page, type: type || kind[0].toUpperCase() + kind.slice(1).replace(/-/g, ' ') };
	});
}

/** @param {ArtistOptions['redirects']} redirects */
function redirectsOf(redirects = {}) {
	return Object.entries(redirects).map(([from, to]) => {
		if (!from.startsWith('/') || /[\r\n]/.test(from)) throw new Error(`artist.config.js, redirects: "${from}" must be a path of the site, like /old-page/`);
		if ((!(to.startsWith('/') && !to.startsWith('//')) && !to.startsWith('https://')) || /\s/.test(to)) throw new Error(`artist.config.js, redirects: "${to}" must be a path, or an https address`);
		return { from, to };
	});
}

/** The `_redirects` file: one line per old address, moved for good (301). @param {{ redirects: { from: string, to: string }[] }} config */
export const redirectsFile = (config) => config.redirects.filter((r) => r.from !== r.to).map((r) => `${encodeURI(r.from)} ${r.to} 301\n`).join('');

/** @param {ArtistOptions} options */
export function defineArtist(options) {
	const locales = options.locales?.length ? options.locales : ['en'];
	// 1.0: videos are media, on the music page. `artist migrate` changes this file too.
	if (/** @type {string[]} */ (options.sections ?? []).includes('videos')) throw new Error("artist.config.js, sections: 'videos' is part of 'music' since 1.0 (run artist migrate)");
	return {
		...options,
		url: options.url.replace(/\/$/, ''),
		locales,
		defaultLocale: locales[0],
		// Without sections: a musician's site, as before 1.0.0-next.8. Works only on a site that asks for them.
		sections: options.sections ?? /** @type {Section[]} */ (['music', 'dates', 'about', 'contact']),
		/** @type {Partial<Record<Exclude<Section, 'home'>, string>>} */
		paths: options.paths ?? {},
		next: options.next ?? false,
		musicView: options.musicView ?? null,
		/** @type {Record<string, string>} */
		dates: options.dates ?? {},
		forms: (options.forms ?? []).map((a) => origin(a)),
		csp: cspOf(options.csp),
		redirects: redirectsOf(options.redirects),
		offers: offersOf(options.offers),
		analytics: options.analytics ? { script: options.analytics.script, origin: origin(options.analytics.script, 'analytics'), attributes: options.analytics.attributes ?? {} } : null,
		cms: { branch: 'main', host: 'https://gitlab.com', appId: '', ...options.cms },
		prefix: (options.prefix ?? '').replace(/\/$/, ''),
	};
}
