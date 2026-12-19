import { profileOr404, where } from '#lib/server/profiles.js';

export async function load({ params, url }) {
	const { site } = await profileOr404(params.handle, url.origin);
	const { locale, path } = where(site, params.rest);
	return site.page(locale, path);
}
