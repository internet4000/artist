// The atproto login, in the browser: the session stays in this browser (IndexedDB), never on our server. Loaded
// only where it's used (the editor, the feed, a Follow pressed), never by a profile's visitors who don't log in.
import { atprotoLoopbackClientMetadata, BrowserOAuthClient } from '@atproto/oauth-client-browser';
import { Agent } from '@atproto/api';
import { metadata, RETURN, SCOPE } from './client.js';

export { SCOPE, RETURN };
const SIGNED = 'artist:did';

/** @type {Promise<{ client: BrowserOAuthClient, agent: Agent | null, did: string, state?: string }> | undefined} */
let started;

/** The login, started once per page: the session this browser keeps, or the one a login just brought back. */
export function login() {
	started ??= (async () => {
		const loopback = ['127.0.0.1', '[::1]', 'localhost'].includes(location.hostname);
		const client = new BrowserOAuthClient({
			// Handles are resolved by this app (/xrpc/…), so they aren't sent to a third party.
			handleResolver: location.origin,
			clientMetadata: loopback
				? // On this computer (vite dev): login servers know this client without reading a description.
					atprotoLoopbackClientMetadata(`http://localhost?redirect_uri=${encodeURIComponent(`http://127.0.0.1:${location.port}${RETURN}`)}&scope=${encodeURIComponent(SCOPE)}`)
				: /** @type {any} */ (metadata(location.origin)),
		});
		const result = await client.init();
		if (result?.session) localStorage.setItem(SIGNED, result.session.sub);
		else localStorage.removeItem(SIGNED);
		return { client, agent: result ? new Agent(result.session) : null, did: result?.session.sub ?? '', state: /** @type {any} */ (result)?.state };
	})();
	return started;
}

/** Whether this browser has logged in here, without loading the login. */
export const signedIn = () => typeof localStorage !== 'undefined' && Boolean(localStorage.getItem(SIGNED));

/** Goes to the account's login; comes back to the editor, with `state` (what to do then). */
export async function signIn(/** @type {string} */ handle, state = '') {
	const { client } = await login();
	await client.signIn(handle.trim().replace(/^@/, ''), { scope: SCOPE, state });
}

export async function signOut() {
	const { client, did } = await login();
	localStorage.removeItem(SIGNED);
	if (did) await client.revoke(did).catch(() => {});
}
