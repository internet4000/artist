import { site } from '../../site.js';

export const prerender = true;
export const trailingSlash = 'never';
export const GET = () => new Response(site.llms(), { headers: { 'content-type': 'text/markdown; charset=utf-8' } });
