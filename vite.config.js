import { defineConfig } from 'vite';
import { artist } from '@internet4000/artist/vite';
import config from './artist.config.js';

export default defineConfig({ plugins: [artist(config)] });
