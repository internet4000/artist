// A site whose content is in an atproto account (`atproto` in artist.config.js) is built from it, then each visitor's
// browser reads the account once more: when it holds something the build didn't (a new release, a corrected date), the
// pages show it at once, without waiting for the next build. The same functions make the site at the build and here,
// so the two give the same pages. Without JavaScript, or when the account can't be reached, the built pages stay.
import { resolve } from '$app/paths';
import { createSite } from './site.js';
import { fingerprint, layoutOf, linkedSiteOf, readAgain } from './atproto.js';

/** @typedef {ReturnType<typeof createSite>} Site */
/** @typedef {{ did: string, handle: string, pds: string, fingerprint: string, pictures: string[], thumbnails: string[], config: import('./config.js').ArtistConfig }} Linked */

class Live {
	/** The site as the account is now, once it differs from the build. @type {Site | null} */
	site = $state.raw(null);
}
export const live = new Live();

let asked = false;

/** Reads the account once per visit (the layout calls it on every page: only the first asks). @param {Linked | null | undefined} linked */
export function follow(linked) {
	if (asked || !linked || typeof window === 'undefined') return;
	asked = true;
	readAgain(linked, fetch, true)
		.then((account) => {
			if (fingerprint(account) === linked.fingerprint) return;
			const { files, config } = linkedSiteOf(account, linked.config.url, linked);
			live.site = createSite(/** @type {import('./config.js').ArtistConfig} */ ({ ...linked.config, ...layoutOf(config) }), files);
		})
		.catch(() => {});
}

/**
 * A page as the account is now, from its address (`/fr/music/x/`), with its layout's data; null when it has none.
 * Also for an address the build didn't make (a release added since): the host's 404 page shows it.
 * @param {Site} site @param {string} pathname
 */
export function pageAt(site, pathname) {
	const base = resolve(/** @type {any} */ ('/')).replace(/\/$/, '');
	const parts = pathname.slice(pathname.startsWith(base) ? base.length : 0).split('/').filter(Boolean);
	const { locales, defaultLocale } = site.config;
	const locale = parts[0] && parts[0] !== defaultLocale && locales.includes(parts[0]) ? /** @type {string} */ (parts.shift()) : defaultLocale;
	try {
		return { ...site.layout(locale), ...site.page(locale, parts.join('/')) };
	} catch {
		return null;
	}
}
