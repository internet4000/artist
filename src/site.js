// The site: its config and its content, read at build time.
import { createSite } from '@internet4000/artist';
import config from '../artist.config.js';

export const site = createSite(config, import.meta.glob('./content/**/*.json', { eager: true, import: 'default' }));
