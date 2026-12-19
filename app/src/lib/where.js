// The language and the page an address names, after /@handle: `/de/works/` → de, works. On the server (a visit)
// and in the editor's preview (a link pressed in it).

/** @param {{ config: { locales: string[], defaultLocale: string } }} site @param {string} rest */
export function where(site, rest) {
	const parts = rest.split('/').filter(Boolean);
	const { locales, defaultLocale } = site.config;
	const locale = parts[0] && parts[0] !== defaultLocale && locales.includes(parts[0]) ? /** @type {string} */ (parts.shift()) : defaultLocale;
	return { locale, path: parts.join('/') };
}
