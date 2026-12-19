/** Sets <html lang>: the profile's language for this page (set by its layout), English on the app's own pages. @type {import('@sveltejs/kit/hooks').Handle} */
export const handle = ({ event, resolve }) =>
	resolve(event, { transformPageChunk: ({ html }) => html.replace('%lang%', /** @type {any} */ (event.locals).lang ?? 'en') });
