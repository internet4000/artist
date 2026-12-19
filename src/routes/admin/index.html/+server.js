import { cmsPage } from '@internet4000/artist';

export const prerender = true;
export const trailingSlash = 'never';
export const GET = () => new Response(cmsPage(), { headers: { 'content-type': 'text/html' } });
