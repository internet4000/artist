import { defineParams } from '@sveltejs/kit/params';
import { localeParam } from '@hwww/artist/paths';
import config from '../artist.config.js';

// Only the other languages get a prefix (/fr/, /de/…); the first one lives at /.
export const params = defineParams({ locale: localeParam(config) });
