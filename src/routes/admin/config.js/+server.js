import { cmsConfig } from '@internet4000/artist';
import { site } from '../../../site.js';

export const prerender = true;
export const trailingSlash = 'never';
export const GET = () =>
	new Response(`export default ${JSON.stringify(cmsConfig(site.config), null, '\t')};\n`, { headers: { 'content-type': 'text/javascript' } });
