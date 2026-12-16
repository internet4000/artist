// Links and assets inside the site, through SvelteKit's paths (the site may live under a prefix).
import { asset, resolve } from '$app/paths';
import { pathIn } from './paths.js';

/** @typedef {{ locale: string, defaultLocale: string }} Where */

/** A page of the site in a language: `href(data, 'music')`. */
export const href = (/** @type {Where} */ where, path = '', locale = where.locale) =>
	/** @type {(p: string) => string} */ (resolve)(pathIn(locale, where.defaultLocale, path));

/** A file of the site (`/media/...`), or an outside address as it is. */
export const media = (/** @type {string} */ src) => (src.startsWith('/') ? /** @type {(p: string) => string} */ (asset)(src) : src);

/** Its year: on cards and in lists of covers, where the day doesn't matter. */
export const year = (/** @type {string} */ date) => date.slice(0, 4);

/** A date in the page's language. */
export const longDate = (/** @type {string} */ date, /** @type {string} */ locale) =>
	date ? new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`)) : '';
