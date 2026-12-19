import { error, json } from '@sveltejs/kit';

const all = import.meta.glob('../../../../../lexicons/*.json', { eager: true, import: 'default' });
const byName = Object.fromEntries(Object.entries(all).map(([path, lexicon]) => [/** @type {string} */ (path.split('/').pop()), lexicon]));

export const trailingSlash = 'never';
/** The record types a profile is made of (com.internet4000.artist.*.json), for any client or agent to read. */
export function GET({ params }) {
	if (!(params.file in byName)) error(404, 'Not found');
	return json(byName[params.file], { headers: { 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } });
}
