// Links and assets inside the site, through SvelteKit's paths (the site may live under a prefix).
import { asset, resolve } from '$app/paths';
import { pathIn } from './paths.js';

/** @typedef {{ locale: string, defaultLocale: string, prefix?: string }} Where */

/** A page of the site in a language: `href(data, 'music')`. A profile's pages start with its prefix (`/@handle`). */
export const href = (/** @type {Where} */ where, path = '', locale = where.locale) =>
	/** @type {(p: string) => string} */ (resolve)(`${where.prefix ?? ''}/${pathIn(locale, where.defaultLocale, path)}`);

/** A file of the site (`/media/...`), or an outside address as it is. */
export const media = (/** @type {string} */ src) => (src.startsWith('/') ? /** @type {(p: string) => string} */ (asset)(src) : src);

/** Its year: on cards and in lists of covers, where the day doesn't matter. */
export const year = (/** @type {string} */ date) => date.slice(0, 4);

/**
 * A date in the page's language. A record known only by its year (2013) or its month (2013-03) is written so, never
 * with a day nobody gave it.
 */
/** From one day to another, as the language writes it: 7 Dec 2024 – 12 Jan 2025, or 3 – 9 March 2026. */
export function dateRange(/** @type {string} */ from, /** @type {string} */ to, /** @type {string} */ locale) {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return [longDate(from, locale), longDate(to, locale)].filter(Boolean).join(' – ');
	const at = (/** @type {string} */ d) => new Date(`${d}T00:00:00Z`);
	return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).formatRange(at(from), at(to));
}

export function longDate(/** @type {string} */ date, /** @type {string} */ locale) {
	if (!date) return '';
	if (/^\d{4}$/.test(date)) return date;
	const month = /^\d{4}-\d{2}$/.test(date);
	const options = /** @type {Intl.DateTimeFormatOptions} */ (month ? { year: 'numeric', month: 'long', timeZone: 'UTC' } : { dateStyle: 'long', timeZone: 'UTC' });
	return new Intl.DateTimeFormat(locale, options).format(new Date(`${month ? `${date}-01` : date}T00:00:00Z`));
}
