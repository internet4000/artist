import { localeOf } from '@internet4000/artist/paths';
import { site } from '../../../site.js';

export const load = ({ params }) => site.page(localeOf(params.lang, site.config), params.path);
