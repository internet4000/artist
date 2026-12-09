import { localeOf } from '@hwww/artist/paths';
import { site } from '../../site.js';

export const load = ({ params }) => site.layout(localeOf(params.lang, site.config));
