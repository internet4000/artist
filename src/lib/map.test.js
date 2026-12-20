import { expect, test } from 'vitest';
import { defineArtist } from './config.js';
import { isProfile, mapText, siteMap } from './map.js';

const config = defineArtist({ url: 'https://band.example', locales: ['en', 'de'], sections: ['music', 'projects', 'dates'], paths: { projects: 'bands' }, offers: { workshop: 'workshop' } });
const collections = [
	{ name: 'projects', label: 'Bands', folder: 'src/content/projects' },
	{ name: 'records', label: 'Records', folder: 'src/content/records' },
	{ name: 'media', label: 'Media', folder: 'src/content/media' },
	{ name: 'events', label: 'Dates', folder: 'src/content/events' },
	{ name: 'offers', label: 'Workshops', folder: 'src/content/offers' },
	{ name: 'settings', label: 'Settings', files: [{ file: 'src/content/settings/site.json' }] },
];

test('a profile or a website is told from one recording', () => {
	expect(isProfile('https://name.bandcamp.com/')).toBe(true);
	expect(isProfile('https://name.bandcamp.com/album/first-light')).toBe(false);
	expect(isProfile('https://soundcloud.com/band')).toBe(true);
	expect(isProfile('https://soundcloud.com/band/a-song')).toBe(false);
	expect(isProfile('https://www.youtube.com/watch?v=HJh_k7Xl3i4')).toBe(false);
	expect(isProfile('https://www.youtube.com/@band')).toBe(true);
	expect(isProfile('https://band.wixsite.com/music')).toBe(true);
	expect(isProfile('not an address')).toBe(false);
});

test('each collection: its name in the CMS, its folder, its page, how many', () => {
	const { map } = siteMap(config, { './content/projects/trio.json': { en: { title: 'Trio' } }, './content/records/one.json': { en: { title: 'One', kind: 'track' } } }, collections, 2026);
	expect(map.find((m) => m.name === 'projects')).toEqual({ name: 'projects', label: 'Bands', folder: 'src/content/projects', address: '/bands/<name>/', count: 1 });
	expect(map.find((m) => m.name === 'records')?.address).toBe('/music/<name>/');
	expect(map.find((m) => m.name === 'events')?.address).toBe('/dates/');
	expect(map.find((m) => m.name === 'offers')?.address).toBe('/workshop/');
	expect(map.find((m) => m.name === 'settings')?.count).toBe(1);
});

test('what looks out of place: a band entered as an album, a profile as a medium, a far date, a tool’s sentence', () => {
	const content = {
		'./content/records/band.json': { en: { title: 'Band', kind: 'album', links: ['https://band.wixsite.com/music'] } },
		'./content/records/real.json': { en: { title: 'Real', kind: 'album', links: ['https://name.bandcamp.com/album/real'] } },
		'./content/records/empty.json': { en: { title: 'Empty', kind: 'album', links: [] } },
		'./content/records/old.json': { en: { title: 'Old', kind: 'track', date: '1924-02-03', links: ['https://www.youtube.com/watch?v=HJh_k7Xl3i4'] } },
		'./content/media/profile.json': { en: { title: 'Profile', url: 'https://band.bandcamp.com/' } },
		'./content/media/video.json': { en: { title: 'Video', url: 'https://www.youtube.com/watch?v=HJh_k7Xl3i4' } },
		'./content/records/translated.json': { en: { title: 'T', kind: 'track' }, de: { about: 'Hier ist die Übersetzung deines Textes ins Deutsche:\n\nText' } },
	};
	const { doubts } = siteMap(config, content, collections, 2026);
	expect(doubts.map((d) => d.file).sort()).toEqual(['src/content/media/profile.json', 'src/content/records/band.json', 'src/content/records/empty.json', 'src/content/records/old.json', 'src/content/records/translated.json']);
	expect(mapText({ map: [], doubts }).split('\n').length).toBeGreaterThan(4);
	expect(siteMap(config, { './content/records/real.json': content['./content/records/real.json'] }, collections, 2026).doubts).toEqual([]);
});
