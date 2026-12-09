// The few settings that are code, not content: the site's address, its languages, where the CMS saves.
// Everything else (name, bio, colours, releases…) is content, edited in the CMS.

/**
 * @typedef {object} ArtistOptions
 * @property {string} url The site's address, for canonical links and the sitemap (https://name.gitlab.io).
 * @property {string[]} [locales] Its languages; the first is the default, served at `/`, the others at `/<code>/`.
 * @property {{ repo: string, branch?: string, appId?: string, host?: string }} [cms] Where Sveltia CMS saves:
 *   the GitLab project (group/project), its branch, the OAuth application's id, and the GitLab host (gitlab.com by default).
 */

/** @typedef {ReturnType<typeof defineArtist>} ArtistConfig */

/** @param {ArtistOptions} options */
export function defineArtist(options) {
	const locales = options.locales?.length ? options.locales : ['en'];
	return {
		...options,
		url: options.url.replace(/\/$/, ''),
		locales,
		defaultLocale: locales[0],
		cms: { branch: 'main', host: 'https://gitlab.com', appId: '', ...options.cms },
	};
}
