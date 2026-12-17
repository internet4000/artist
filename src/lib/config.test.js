import { describe, expect, it } from 'vitest';
import { defineArtist } from './config.js';
import { formTargets } from './vite.js';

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
