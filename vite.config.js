import { defineConfig } from 'vite';
import { artist } from '@hwww/artist/vite';
import config from './artist.config.js';

export default defineConfig({ plugins: [artist(config)] });
