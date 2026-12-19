import { error } from '@sveltejs/kit';
import { profileOr404 } from '$lib/server/profiles.js';

export const trailingSlash = 'never';
/**
 * A picture of the profile, from its owner's server: visitors' browsers ask only us. Only pictures: a blob of
 * another kind is refused, so nothing but an image is ever served from this address. A blob never changes.
 */
export async function GET({ params, url }) {
	const cid = params.file.replace(/\.\w+$/, '');
	if (!/^[a-z2-7]{50,70}$/.test(cid)) error(404, 'Not found');
	const { account } = await profileOr404(params.handle, url.origin);
	const upstream = await fetch(`${account.pds}/xrpc/com.atproto.sync.getBlob?did=${account.did}&cid=${cid}`);
	const type = upstream.headers.get('content-type') ?? '';
	if (!upstream.ok || !/^image\/(png|jpeg|webp|gif|avif)$/.test(type)) error(404, 'Not found');
	return new Response(upstream.body, {
		headers: { 'content-type': type, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox" },
	});
}
