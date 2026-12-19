// A profile, read from its owner's atproto account and turned into a site (@internet4000/artist), kept a minute in
// this Worker's memory: a visit doesn't ask their server again, and a change shows within a minute.
import { error } from '@sveltejs/kit';
import { createSite, defineArtist } from '@internet4000/artist';
import { cleanHandle, readAccount, siteOf } from '@internet4000/artist/atproto';
import { DEMO, demoAccount } from './demo.js';

const TTL = 60_000;
/** Profiles read lately, kept as values: a Worker may not share a promise between requests (one that is still
 * waiting when its request ends can never settle in another). Two visits at once may each read the account. */
/** @type {Map<string, { at: number, value: { account: import('@internet4000/artist/atproto').Account, site: import('@internet4000/artist/site').Site } }>} */
const kept = new Map();

/** Someone's profile, as a site served under /@handle. @param {string} handle @param {string} origin */
export async function profile(handle, origin) {
	const key = cleanHandle(handle);
	const hit = kept.get(key);
	if (hit && Date.now() - hit.at < TTL) return hit.value;
	const account = key === DEMO ? demoAccount() : await readAccount(key);
	const prefix = `/@${account.handle}`;
	const { files, config } = siteOf(account, { url: `${origin}${prefix}`, prefix });
	const value = { account, site: createSite(defineArtist(config), files) };
	// A handle that isn't found isn't kept: it is asked again next time.
	kept.set(key, { at: Date.now(), value });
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

export { where } from '../where.js';
