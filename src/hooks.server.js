import { localeOf } from '@internet4000/artist/paths';
import config from '../artist.config.js';

/** Sets <html lang> on each page from its language prefix. @type {import('@sveltejs/kit/hooks').Handle} */
export const handle = ({ event, resolve }) =>
	resolve(event, { transformPageChunk: ({ html }) => html.replace('%lang%', localeOf(event.params.lang, config)) });
