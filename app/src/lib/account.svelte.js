// Who is logged in, for every page of the app: read from this browser, without loading the login (only the editor,
// the feed and Follow load it). Logging out forgets the session here at once, then asks the account's server to
// end it, without waiting long for its answer.
const DID = 'artist:did';
const HANDLE = 'artist:handle';
/** Where the login library keeps whose session to restore. */
const RESTORE = '@@atproto/oauth-client-browser(sub)';

class Account {
	did = $state('');
	handle = $state('');
}
export const account = new Account();

/** Reads this browser's memory (on the first page). */
export function remember() {
	if (typeof localStorage === 'undefined') return;
	account.did = localStorage.getItem(DID) ?? '';
	account.handle = localStorage.getItem(HANDLE) ?? '';
}

/** Logged in, now with a handle to show. */
export function known(/** @type {string} */ did, /** @type {string} */ handle) {
	localStorage.setItem(DID, did);
	localStorage.setItem(HANDLE, handle);
	account.did = did;
	account.handle = handle;
}

/** Logged out: here at once; the server is told, two seconds at most. Then the home page. */
export async function logOut() {
	const did = account.did;
	for (const key of [DID, HANDLE, RESTORE]) localStorage.removeItem(key);
	account.did = '';
	account.handle = '';
	// The login library runs only in a browser, and only once needed: loaded here, not with every page.
	const told = import('./oauth.js').then(({ login }) => login()).then(({ client }) => (did ? client.revoke(did) : undefined));
	await Promise.race([told.catch(() => {}), new Promise((done) => setTimeout(done, 2000))]);
	location.href = '/';
}
