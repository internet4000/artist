import { localeOf } from '@internet4000/artist/paths';
import { site } from '../../../site.js';

// Copied to 404.html, which is served at any unknown address: no client app there, only links.
export const csr = false;
export const load = ({ params }) => site.page(localeOf(params.lang, site.config), 'not-found');
