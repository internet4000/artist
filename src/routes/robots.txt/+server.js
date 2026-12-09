import { site } from '../../site.js';

export const prerender = true;
export const trailingSlash = 'never';
export const GET = () => new Response(site.robots(), { headers: { 'content-type': 'text/plain' } });
