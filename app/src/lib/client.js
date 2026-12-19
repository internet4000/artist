// This app as atproto login servers see it: what it may do, where the login returns. Read by the server
// (/client-metadata.json) and by the browser (oauth.js).
import { NS } from '@internet4000/artist/atproto';

/** What the app may do in an account: write its own record types and upload pictures; nothing else (no posts, no messages). */
export const SCOPE = ['atproto', ...['profile', 'work', 'artwork', 'media', 'event', 'project', 'person', 'page', 'follow'].map((t) => `repo:${NS}.${t}`), 'blob:image/*'].join(' ');
/** Where the login comes back to. */
export const RETURN = '/edit/';

/** The description of this app the login servers read (served at /client-metadata.json). */
export const metadata = (/** @type {string} */ origin) => ({
	client_id: `${origin}/client-metadata.json`,
	client_name: 'artist.internet4000.com',
	client_uri: origin,
	logo_uri: `${origin}/favicon.svg`,
	redirect_uris: [`${origin}${RETURN}`],
	scope: SCOPE,
	grant_types: ['authorization_code', 'refresh_token'],
	response_types: ['code'],
	token_endpoint_auth_method: 'none',
	application_type: 'web',
	dpop_bound_access_tokens: true,
});

