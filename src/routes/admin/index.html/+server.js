import { cmsPage } from '@internet4000/artist';
import config from '../../../../artist.config.js';

export const prerender = true;
export const trailingSlash = 'never';
// In the CMS's language (cms.locale, or the site's first).
export const GET = () => new Response(cmsPage(config), { headers: { 'content-type': 'text/html' } });
