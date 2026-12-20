import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import Page from './Page.svelte';
import { createSite } from '../site.js';
import { defineArtist } from '../config.js';

// Built on 1 January 2026, with what Romeo's site has: a concert on /live/, two workshops on /workshop/.
const config = defineArtist({ url: 'https://name.example', locales: ['en', 'de'], sections: ['music', 'dates', 'about', 'contact'], offers: { concert: 'live', workshop: { page: 'workshop', type: 'Percussion workshop' } } });
const files = {
	'./content/settings/site.json': { en: { name: 'Romeo', email: 'romeo@name.example' } },
	'./content/pages/live.json': { en: { title: 'Live', place: 'menu' } },
	'./content/pages/workshop.json': { en: { title: 'Workshop', place: 'menu' } },
	'./content/offers/fusion.json': { en: { title: 'Cultural Fusion', kind: 'concert', text: 'Percussion **live**.', action: 'Book it', medium: 'https://www.youtube.com/watch?v=aaaaaaaaaaa', facts: [{ label: 'Length', value: '60 min' }] } },
	'./content/offers/darbuka.json': { en: { title: 'Darbuka', kind: 'workshop', text: 'Learn it.', order: 1 }, de: { title: 'Darbuka', text: 'Lerne es.' } },
	'./content/offers/daf.json': { en: { title: 'Daf', kind: 'workshop', text: 'Frame drum.', order: 2 } },
	'./content/events/2025-12-01-past.json': { en: { title: 'Past', date: '2025-12-01', offer: 'darbuka', venue: 'Old' } },
	'./content/events/2099-03-01-next.json': { en: { title: 'Next', date: '2099-03-01', offer: 'darbuka', venue: 'Studio', city: 'Berlin', url: 'https://tickets.example' } },
};
const site = createSite(config, files);
const shown = (/** @type {string} */ locale, /** @type {string} */ path) => render(Page, { props: { data: /** @type {any} */ ({ ...site.layout(locale), ...site.page(locale, path) }) } }).body;

describe('offers', () => {
	it('are on the page of their kind, in their order, each a poster', () => {
		const page = site.page('en', 'workshop');
		expect(page && 'offers' in page && page.offers?.map((o) => o.slug)).toEqual(['darbuka', 'daf']);
		const body = shown('en', 'workshop');
		expect(body.match(/<artist-offer id="(\w+)"/g)).toEqual(['<artist-offer id="darbuka"', '<artist-offer id="daf"']);
		expect(body).toContain('<span aria-hidden="true">01</span>');
	});
	it('show their dates still to come, a play button for their medium, and the button that writes to the artist', () => {
		const body = shown('en', 'workshop');
		expect(body).toContain('Studio, Berlin');
		expect(body).not.toContain('Old');
		const live = shown('en', 'live');
		expect(live).toContain('data-play');
		expect(live).toContain('href="mailto:romeo@name.example?subject=Cultural%20Fusion"');
		expect(live).toContain('<dt>Length</dt><dd>60 min</dd>');
	});
	it('the home page has the first of each kind, in the order of the config, leading to its page', () => {
		const home = site.page('en', '');
		expect(home && 'offers' in home && home.offers?.map((o) => o.slug)).toEqual(['fusion', 'darbuka']);
		const body = shown('en', '');
		expect(body).toContain('href="/live/"');
		expect(body).not.toContain('mailto:romeo@name.example?subject');
	});
	it('are said to search engines as services of the artist, of their type', () => {
		const page = site.page('de', 'workshop');
		const things = page && 'head' in page ? page.head?.things ?? [] : [];
		expect(things.map((t) => [t.serviceType, t.url])).toEqual([['Percussion workshop', 'https://name.example/de/workshop/#darbuka'], ['Percussion workshop', 'https://name.example/de/workshop/#daf']]);
	});
	it('are drawn by the site’s own view, when its theme has one (views.offers)', async () => {
		const { default: Own } = await import('../test/Offers.svelte');
		const data = /** @type {any} */ ({ ...site.layout('en'), ...site.page('en', 'live') });
		const body = render(Page, { props: { data }, context: new Map([['artist:views', () => ({ offers: Own })]]) }).body;
		expect(body).not.toContain('<artist-offer');
		expect(body).toContain('<li>Cultural Fusion</li>');
	});
	it('need a kind the config knows, and a page', () => {
		expect(() => defineArtist({ url: 'https://a.example', offers: { Concert: 'live' } })).toThrow(/small letters/);
		expect(() => defineArtist({ url: 'https://a.example', offers: { concert: '/live/' } })).toThrow(/page’s address|page's address/);
		expect(defineArtist({ url: 'https://a.example' }).offers).toEqual([]);
	});
});
