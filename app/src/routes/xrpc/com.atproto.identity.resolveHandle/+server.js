import { json } from '@sveltejs/kit';
import { resolveHandle } from '@internet4000/artist/atproto';

export const trailingSlash = 'never';
/** Which account a handle is: asked by the login in the browser, answered here so that handles aren't sent to a third party. */
export async function GET({ url }) {
	try {
		return json({ did: await resolveHandle(url.searchParams.get('handle') ?? '') }, { headers: { 'cache-control': 'public, max-age=300' } });
	} catch (e) {
		return json({ error: 'HandleNotFound', message: /** @type {Error} */ (e).message }, { status: 400 });
	}
}
