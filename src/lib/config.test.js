import { describe, expect, it } from 'vitest';
import { defineArtist, redirectsFile } from './config.js';
import { PLAYERS, formTargets, playersIn, policy } from './vite.js';

const url = 'https://name.gitlab.io';

describe('forms', () => {
	it('send only to the site itself, unless it says otherwise', () => {
		expect(formTargets(defineArtist({ url }))).toEqual(['self']);
	});
	it('may send to the services the site names, whatever the address on them', () => {
		expect(formTargets(defineArtist({ url, forms: ['https://abc.sibforms.com/serve/xyz'] }))).toEqual(['self', 'https://abc.sibforms.com']);
	});
	it('never to everyone, nor unencrypted', () => {
		for (const address of ['*', 'https:', 'https://*.com', 'http://name.example', 'name.example']) expect(() => defineArtist({ url, forms: [address] }), address).toThrow('forms');
	});
});

describe('csp', () => {
	const c = (/** @type {any} */ csp) => policy(defineArtist({ url, csp }));
	it('is the package’s, unless the site adds to it', () => {
		expect(c(undefined)['frame-src']).toEqual(['self', ...PLAYERS]);
		expect(c(undefined)['worker-src']).toBeUndefined();
	});
	it('adds the hosts a site names, by kind', () => {
		const p = c({ 'worker-src': ['blob:'], 'img-src': ['blob:', 'https://tiles.example/x/{z}'] });
		expect(p['worker-src']).toEqual(['self', 'blob:']);
		expect(p['img-src']).toEqual(['self', 'data:', 'blob:', 'https://tiles.example']);
	});
	it('never opens to everyone, nor a kind it doesn’t know', () => {
		for (const address of ['*', 'https:', 'https://*.example', 'http://x.example', "'unsafe-eval'", 'unsafe-inline']) expect(() => c({ 'script-src': [address] }), address).toThrow('csp');
		expect(() => c({ 'default-src': ['https://x.example'] })).toThrow('csp');
	});
});

describe('redirects', () => {
	it('lead old addresses to new ones, for good', () => {
		expect(redirectsFile(defineArtist({ url, redirects: { '/vieille page/': '/nouvelle/', '/same/': '/same/', '/away/': 'https://elsewhere.example/' } }))).toBe('/vieille%20page/ /nouvelle/ 301\n/away/ https://elsewhere.example/ 301\n');
		expect(redirectsFile(defineArtist({ url }))).toBe('');
	});
	it('only from a path of the site, to a path or https', () => {
		expect(() => defineArtist({ url, redirects: { 'old/': '/new/' } })).toThrow('redirects');
		expect(() => defineArtist({ url, redirects: { '/old/': '//evil.example/' } })).toThrow('redirects');
		expect(() => defineArtist({ url, redirects: { '/old/': 'http://x.example/' } })).toThrow('redirects');
	});
});

describe('players in the policy', () => {
	const content = {
		'./content/records/a.json': { en: { title: 'A', links: ['https://a.bandcamp.com/album/a', 'https://www.youtube.com/watch?v=aaaaaaaaaaa'], player: 'album=1' } },
		'./content/settings/site.json': { en: { links: ['https://www.facebook.com/someone/', 'https://www.instagram.com/someone/'] } },
	};
	it('are the ones the content plays, nothing else', () => {
		expect(playersIn(content)).toEqual(['bandcamp', 'youtube']);
		const p = policy(defineArtist({ url }), { players: playersIn(content) });
		expect(p['frame-src']).toEqual(['self', 'https://bandcamp.com', 'https://www.youtube-nocookie.com', 'https://www.youtube.com']);
		expect(p['script-src']).toEqual(['self', 'https://www.youtube.com']);
		expect(p['frame-src'].join(' ')).not.toContain('facebook');
	});
	it('a Facebook video lets Facebook’s player in; a Bandcamp page without its player number does not', () => {
		const players = playersIn({ './content/media/v.json': { en: { url: 'https://www.facebook.com/x/videos/1/' } }, './content/records/b.json': { en: { links: ['https://b.bandcamp.com/album/b'] } } });
		expect(players).toEqual(['facebook']);
		expect(policy(defineArtist({ url }), { players })['frame-src']).toEqual(['self', 'https://www.facebook.com']);
		expect(policy(defineArtist({ url }), { players })['script-src']).toEqual(['self']);
	});
	it('without content, nothing plays from elsewhere', () => {
		expect(policy(defineArtist({ url }), { players: playersIn({}) })['frame-src']).toEqual(['self']);
	});
});
