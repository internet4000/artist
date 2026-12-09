import { cmsPage } from '@hwww/artist';

export const prerender = true;
export const trailingSlash = 'never';
export const GET = () => new Response(cmsPage(), { headers: { 'content-type': 'text/html' } });
