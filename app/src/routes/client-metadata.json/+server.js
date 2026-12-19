import { json } from '@sveltejs/kit';
import { metadata } from '#lib/client.js';

export const trailingSlash = 'never';
/** What login servers read about this app before someone logs in to it. */
export const GET = ({ url }) => json(metadata(url.origin), { headers: { 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } });
