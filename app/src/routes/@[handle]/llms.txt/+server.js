import { profileOr404 } from '#lib/server/profiles.js';

export const trailingSlash = 'never';
/** The profile in plain words, for agents. */
export const GET = async ({ params, url }) =>
	new Response((await profileOr404(params.handle, url.origin)).site.llms(), { headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=60' } });
