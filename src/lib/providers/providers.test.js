import { describe, expect, it } from 'vitest';
import { link, playable } from './index.js';
import { playerOf } from './bandcamp.js';
import { pathIn, localeParam } from '../paths.js';

describe('addresses', () => {
	it('names the place and the handle', () => {
		expect(link('https://ketupec.bandcamp.com/')).toMatchObject({ provider: 'bandcamp', name: 'Bandcamp', handle: 'ketupec' });
		expect(link('https://www.youtube.com/@ketupec2235')).toMatchObject({ provider: 'youtube', handle: '@ketupec2235' });
		expect(link('https://www.instagram.com/someone/')).toMatchObject({ provider: 'instagram', handle: '@someone' });
		expect(link('https://www.example.org/')).toMatchObject({ provider: 'website', name: 'example.org' });
	});

	it('plays what can be played, in order', () => {
		expect(playable(['https://www.linkedin.com/in/x', 'https://open.spotify.com/artist/6V3yydiDF0ysLmbD0YoG9P'])?.src).toBe('https://open.spotify.com/embed/artist/6V3yydiDF0ysLmbD0YoG9P');
		expect(playable(['https://youtu.be/abcdefghijk'])).toMatchObject({ src: expect.stringContaining('youtube-nocookie.com/embed/abcdefghijk'), video: true });
		expect(playable(['https://soundcloud.com/ketupec'])?.src).toContain('w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fketupec');
	});

	it('plays Bandcamp only once its number is known', () => {
		const url = 'https://ketupec.bandcamp.com/album/naturlove';
		expect(playable([url])).toBeUndefined();
		expect(playable([url], { player: 'album=123' })?.src).toContain('EmbeddedPlayer/album=123/');
	});

	it('reads the number from a Bandcamp page', () => {
		const html = '<meta name="bc-page-properties" content="{&quot;item_type&quot;:&quot;a&quot;,&quot;item_id&quot;:4242}">';
		expect(playerOf(html)).toBe('album=4242');
		expect(playerOf('<html></html>')).toBeUndefined();
	});
});

describe('paths', () => {
	it('puts the default language at the root', () => {
		expect(pathIn('en', 'en', 'music')).toBe('music/');
		expect(pathIn('fr', 'en', '')).toBe('fr/');
		expect(pathIn('fr', 'en', 'music/x')).toBe('fr/music/x/');
	});

	it('matches only the other languages', () => {
		const match = localeParam({ locales: ['en', 'fr'], defaultLocale: 'en' });
		expect(match('fr')).toBe('fr');
		expect(match('en')).toBeUndefined();
		expect(match('xx')).toBeUndefined();
	});
});
