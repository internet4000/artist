import { error } from '@sveltejs/kit';

export const trailingSlash = 'never';
/** A YouTube video's picture, through us: the page contacts YouTube only once someone presses Play. */
export async function GET({ params }) {
	const id = params.file.replace(/\.jpg$/, '');
	if (!/^[\w-]{6,20}$/.test(id)) error(404, 'Not found');
	const upstream = await fetch(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`);
	if (!upstream.ok) error(404, 'Not found');
	return new Response(upstream.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=604800', 'x-content-type-options': 'nosniff' } });
}
