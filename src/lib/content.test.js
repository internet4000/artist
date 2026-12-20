import { describe, expect, test } from 'vitest';
import { eventOf, excerpt, groups, localize, pageOf, releaseOf } from './content.js';

describe('content', () => {
	test('a translation fills only what it says, over the default language', () => {
		expect(localize({ en: { title: 'Hi', about: 'Text' }, fr: { about: 'Texte', title: '' } }, 'fr', 'en')).toEqual({ title: 'Hi', about: 'Texte' });
	});
	test('a release keeps its label, its kind, and its tracks’ own links', () => {
		const r = releaseOf('x', { title: 'X', kind: 'mix', label: 'Echolette', tracks: [{ title: 'A', links: ['https://www.beatport.com/track/a/1'] }], links: ['https://soundcloud.com/a/b'] });
		expect(r).toMatchObject({ kind: 'mix', label: 'Echolette', embed: { provider: 'soundcloud' } });
		expect(r.tracks[0].links[0]).toMatchObject({ provider: 'beatport', name: 'Beatport' });
	});
	test('releases group by kind, the newest group first', () => {
		const list = [releaseOf('a', { kind: 'album', date: '2020-01-01' }), releaseOf('b', { kind: 'track', date: '2026-01-01' }), releaseOf('c', { kind: 'album', date: '2024-01-01' })];
		expect(groups(list).map((g) => [g.kind, g.items.map((i) => i.slug)])).toEqual([['track', ['b']], ['album', ['c', 'a']]]);
	});
	test('a page without a place is in the menu, unless it said menu: false', () => {
		expect(pageOf('a', {}).place).toBe('menu');
		expect(pageOf('a', { menu: false }).place).toBe('none');
		expect(pageOf('a', { place: 'dates' }).place).toBe('dates');
	});
});

test('an excerpt ends at a word, and has no code in it', () => {
	expect(excerpt('<p>Rock &amp; roll</p>\n<p>Two</p>')).toBe('Rock & roll Two');
	expect(excerpt('<p>One two three, four</p>', 16)).toBe('One two three…');
});

test('a date says where it is on a map, and which tour it is a stop of', () => {
	expect(eventOf('a', { date: '2025-06-14', lat: 44.4236, lng: '2.6156', tour: 'first-tour' })).toMatchObject({ position: { lat: 44.4236, lng: 2.6156 }, tour: 'first-tour', kind: 'concert' });
	expect(eventOf('b', { date: '2025-06-14', lat: 44 })).toMatchObject({ position: null, tour: '' });
	expect(eventOf('c', { date: '2025-06-14', lat: 'x', lng: 2 }).position).toBeNull();
	expect(eventOf('t', { date: '2025-06-13', end: '2025-06-30', kind: 'tour', tour: 'itself' })).toMatchObject({ kind: 'tour', tour: '', end: '2025-06-30' });
});
