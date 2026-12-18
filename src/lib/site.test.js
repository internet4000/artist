import { expect, test } from 'vitest';
import { createSite } from './site.js';
import { defineArtist } from './config.js';

const config = defineArtist({ url: 'https://a.example', locales: ['en', 'de'], paths: { dates: 'events' } });
const files = {
	'./content/settings/ui.json': { en: { dates: 'Events' } },
	'./content/events/2020-01-01-a.json': { en: { title: 'A', date: '2020-01-01' } },
};

test('a word changed in one language stays in it', () => {
	const site = createSite(config, files);
	expect(site.layout('en').ui.dates).toBe('Events');
	expect(site.layout('de').ui.dates).toBe('Termine');
});

test('a section lives at the address the config gives it', () => {
	const site = createSite(config, files);
	expect(site.layout('en').nav.find((n) => n.section === 'dates')?.path).toBe('events');
	expect(site.page('de', 'events/')?.view).toBe('dates');
	expect(site.entries()).toContain('/de/events/');
});

test('the player plays the music, then the videos', () => {
	const site = createSite(config, {
		'./content/releases/a.json': { en: { title: 'A', date: '2024-01-01', kind: 'album', links: ['https://www.youtube.com/watch?v=aaaaaaaaaaa'] } },
		'./content/videos/b.json': { en: { title: 'B', url: 'https://www.youtube.com/watch?v=bbbbbbbbbbb', thumbnail: '/media/videos/b/youtube.jpg' } },
	});
	expect(site.layout('en').queue.map((q) => [q.title, q.kind, q.cover])).toEqual([['A', 'album', ''], ['B', 'video', '/media/videos/b/youtube.jpg']]);
});
