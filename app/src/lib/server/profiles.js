// A profile, read from its owner's atproto account and turned into a site (@internet4000/artist), kept a minute in
// this Worker's memory: a visit doesn't ask their server again, and a change shows within a minute.
import { error } from '@sveltejs/kit';
import { createSite, defineArtist } from '@internet4000/artist';
import { cleanHandle, readAccount, siteOf } from '@internet4000/artist/atproto';
import { DEMO, demoAccount } from './demo.js';

const TTL = 60_000;
/** @type {Map<string, { at: number, value: Promise<{ account: import('@internet4000/artist/atproto').Account, site: import('@internet4000/artist/site').Site }> }>} */
const kept = new Map();

/** Someone's profile, as a site served under /@handle. @param {string} handle @param {string} origin */
export function profile(handle, origin) {
	const key = cleanHandle(handle);
	const now = Date.now();
	const hit = kept.get(key);
	if (hit && now - hit.at < TTL) return hit.value;
	const value = (key === DEMO ? Promise.resolve(demoAccount()) : readAccount(key)).then((account) => {
		const prefix = `/@${account.handle}`;
		const { files, config } = siteOf(account, { url: `${origin}${prefix}`, prefix });
		return { account, site: createSite(defineArtist(config), files) };
	});
	kept.set(key, { at: now, value });
	// A handle that isn't found is asked again next time, not kept.
	value.catch(() => kept.delete(key));
	if (kept.size > 500) kept.delete(/** @type {string} */ (kept.keys().next().value));
	return value;
}

/** The same, or a 404 page that says why. */
export async function profileOr404(/** @type {string} */ handle, /** @type {string} */ origin) {
	try {
		return await profile(handle, origin);
	} catch (e) {
		error(404, `No profile at @${cleanHandle(handle)}: ${/** @type {Error} */ (e).message}`);
	}
}

/** The language and the page an address names, after /@handle: `/de/works/` → de, works. */
export function where(/** @type {import('@internet4000/artist/site').Site} */ site, /** @type {string} */ rest) {
	const parts = rest.split('/').filter(Boolean);
	const { locales, defaultLocale } = site.config;
	const locale = parts[0] && parts[0] !== defaultLocale && locales.includes(parts[0]) ? /** @type {string} */ (parts.shift()) : defaultLocale;
	return { locale, path: parts.join('/') };
}
