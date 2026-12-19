import { json } from '@sveltejs/kit';
import { profileOr404 } from '#lib/server/profiles.js';

export const trailingSlash = 'never';
/** The profile's records as they are in the account (public there too), for agents and other sites. */
export async function GET({ params, url }) {
	const { account } = await profileOr404(params.handle, url.origin);
	return json(account, { headers: { 'cache-control': 'public, max-age=60', 'access-control-allow-origin': '*' } });
}
