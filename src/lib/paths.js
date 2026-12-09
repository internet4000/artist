// Addresses: the default language at `/`, the others under their code; every page ends with a slash.

/** A page's path in a language, from the site root: `('fr', 'music')` → `fr/music/`, `('en', '')` → ``. */
export function pathIn(/** @type {string} */ locale, /** @type {string} */ defaultLocale, path = '') {
	const prefix = locale === defaultLocale ? '' : `${locale}/`;
	const rest = path.replace(/^\/|\/$/g, '');
	return `${prefix}${rest}${rest ? '/' : ''}`;
}

/** The language a `[[lang]]` parameter names: the default one when there is none. */
export const localeOf = (/** @type {string | undefined} */ param, /** @type {{ locales: string[], defaultLocale: string }} */ config) =>
	param && config.locales.includes(param) ? param : config.defaultLocale;

/** The `[[lang=locale]]` matcher: only the other languages have a prefix. */
export const localeParam = (/** @type {{ locales: string[], defaultLocale: string }} */ config) => (/** @type {string} */ param) =>
	config.locales.includes(param) && param !== config.defaultLocale ? param : undefined;
