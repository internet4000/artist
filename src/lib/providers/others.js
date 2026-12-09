// Places that are linked to, not played in the page.
/** @param {string} id @param {string} name @param {RegExp} host @param {(url: URL) => string | undefined} [handle] @returns {import('./index.js').Provider} */
const site = (id, name, host, handle) => ({ id, name, match: (url) => host.test(url.hostname), handle });
const first = (/** @type {URL} */ url) => url.pathname.split('/').filter(Boolean)[0];

export default [
	site('applemusic', 'Apple Music', /^music\.apple\.com$/),
	site('deezer', 'Deezer', /(^|\.)deezer\.com$/),
	site('tidal', 'Tidal', /(^|\.)tidal\.com$/),
	site('mixcloud', 'Mixcloud', /(^|\.)mixcloud\.com$/, first),
	site('instagram', 'Instagram', /(^|\.)instagram\.com$/, (url) => first(url) && `@${first(url)}`),
	site('facebook', 'Facebook', /(^|\.)(facebook|fb)\.com$/, first),
	site('tiktok', 'TikTok', /(^|\.)tiktok\.com$/, first),
	site('bluesky', 'Bluesky', /^bsky\.app$/, (url) => url.pathname.match(/^\/profile\/([^/]+)/)?.[1]),
	site('mastodon', 'Mastodon', /^(mastodon\.\w+|[\w.-]+\.social)$/, (url) => first(url)?.startsWith('@') ? `${first(url)}@${url.hostname}` : undefined),
	site('linkedin', 'LinkedIn', /(^|\.)linkedin\.com$/),
	site('residentadvisor', 'Resident Advisor', /(^|\.)ra\.co$/, (url) => url.pathname.match(/^\/dj\/([^/]+)/)?.[1]),
	site('beatport', 'Beatport', /(^|\.)beatport\.com$/),
	site('discogs', 'Discogs', /(^|\.)discogs\.com$/),
];
