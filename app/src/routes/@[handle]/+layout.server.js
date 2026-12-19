import { redirect } from '@sveltejs/kit';
import { profileOr404, where } from '$lib/server/profiles.js';

export const trailingSlash = 'always';

/** The profile's frame: its name, menu, words and player, in the language the address names. */
export async function load({ params, url, setHeaders, locals }) {
	const { account, site } = await profileOr404(params.handle, url.origin);
	// One address per profile: its handle, as its account says it, in small letters.
	if (params.handle !== account.handle) redirect(301, url.pathname.replace(`/@${params.handle}`, `/@${account.handle}`) + url.search);
	const { locale } = where(site, url.pathname.slice(`/@${account.handle}`.length));
	/** @type {any} */ (locals).lang = locale;
	setHeaders({ 'cache-control': 'public, max-age=60' });
	return { ...site.layout(locale), did: account.did, handle: account.handle };
}
