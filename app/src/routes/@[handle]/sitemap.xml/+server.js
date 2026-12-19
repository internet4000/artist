import { profileOr404 } from '$lib/server/profiles.js';

export const trailingSlash = 'never';
export const GET = async ({ params, url }) =>
	new Response((await profileOr404(params.handle, url.origin)).site.sitemap(), { headers: { 'content-type': 'application/xml', 'cache-control': 'public, max-age=60' } });
