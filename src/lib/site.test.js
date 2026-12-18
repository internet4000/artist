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

test('projects: a page each, with the music, videos and dates that name them; none without the section', () => {
	const content = {
		'./content/projects/duo.json': { en: { title: 'Duo', kind: 'lineup' } },
		'./content/projects/band.json': { en: { title: 'Band', order: 1 } },
		'./content/releases/a.json': { en: { title: 'A', date: '2024-01-01', projects: ['duo', 'gone'] } },
		'./content/releases/b.json': { en: { title: 'B', date: '2023-01-01', cover: '/b.jpg', projects: ['band'] } },
		'./content/videos/v.json': { en: { title: 'V', url: 'https://www.youtube.com/watch?v=bbbbbbbbbbb', projects: ['duo'] } },
		'./content/events/2020-01-01-e.json': { en: { title: 'E', date: '2020-01-01', projects: ['band'] } },
	};
	const site = createSite(defineArtist({ url: 'https://a.example', sections: ['projects', 'music', 'videos', 'dates'] }), content);
	expect(site.layout('en').nav.map((n) => n.section)).toEqual(['projects', 'music', 'videos', 'dates']);
	const list = site.page('en', 'projects/');
	expect(list?.view === 'projects' && list.projects.map((p) => [p.slug, p.kind, p.image])).toEqual([['band', 'band', '/b.jpg'], ['duo', 'lineup', '']]);
	const duo = site.page('en', 'projects/duo/');
	expect(duo?.view === 'project' && [duo.groups.flatMap((g) => g.items).map((r) => r.title), duo.videos.map((v) => v.title), duo.past]).toEqual([['A'], ['V'], []]);
	const release = site.page('en', 'music/a/');
	expect(release?.view === 'release' && release.by).toEqual([{ slug: 'duo', title: 'Duo' }]);
	expect(site.entries()).toContain('/projects/band/');
	expect(createSite(defineArtist({ url: 'https://a.example' }), content).entries().some((e) => e.includes('projects'))).toBe(false);
});

test('the CMS has projects only on a site that has them', async () => {
	const { cmsConfig } = await import('./cms.js');
	const names = (/** @type {any} */ c) => c.collections.map((/** @type {any} */ x) => x.name);
	const fields = (/** @type {any} */ c, /** @type {string} */ name) => c.collections.find((/** @type {any} */ x) => x.name === name).fields.map((/** @type {any} */ f) => f.name);
	const without = cmsConfig(defineArtist({ url: 'https://a.example', cms: { repo: 'a/a' } }));
	const withProjects = cmsConfig(defineArtist({ url: 'https://a.example', cms: { repo: 'a/a' }, sections: ['projects', 'music'] }));
	expect(names(without)).not.toContain('projects');
	expect(fields(without, 'releases')).not.toContain('projects');
	expect(names(withProjects)[0]).toBe('projects');
	for (const name of ['releases', 'events', 'videos']) expect(fields(withProjects, name)).toContain('projects');
});

test('an EP of separate videos plays track by track; an album with its own player plays as one', () => {
	const yt = (/** @type {string} */ id) => [`https://www.youtube.com/watch?v=${id.repeat(11)}`];
	const site = createSite(config, {
		'./content/releases/ep.json': { en: { title: 'EP', kind: 'ep', date: '2024-01-01', links: yt('a'), tracks: [{ title: 'One', links: yt('a') }, { title: 'Two', links: yt('b') }] } },
		'./content/releases/album.json': { en: { title: 'Album', date: '2023-01-01', links: ['https://soundcloud.com/name/sets/album'], tracks: [{ title: 'Three', links: yt('c') }] } },
	});
	expect(site.layout('en').queue.map((q) => [q.slug, q.title])).toEqual([['ep/1', 'EP – One'], ['ep/2', 'EP – Two'], ['album', 'Album']]);
});
