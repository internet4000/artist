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

test('the player plays the records, then the media', () => {
	const site = createSite(config, {
		'./content/records/a.json': { en: { title: 'A', date: '2024-01-01', kind: 'album', links: ['https://www.youtube.com/watch?v=aaaaaaaaaaa'] } },
		'./content/media/b.json': { en: { title: 'B', url: 'https://www.youtube.com/watch?v=bbbbbbbbbbb', thumbnail: '/media/media/b/youtube.jpg' } },
	});
	expect(site.layout('en').queue.map((q) => [q.title, q.kind, q.cover])).toEqual([['A', 'album', ''], ['B', 'video', '/media/media/b/youtube.jpg']]);
});

test('projects: a page each, with the records, media and dates that name them; none without the section', () => {
	const content = {
		'./content/projects/duo.json': { en: { title: 'Duo', kind: 'lineup' } },
		'./content/projects/band.json': { en: { title: 'Band', order: 1 } },
		'./content/records/a.json': { en: { title: 'A', date: '2024-01-01', projects: ['duo', 'gone'] } },
		'./content/records/b.json': { en: { title: 'B', date: '2023-01-01', cover: '/b.jpg', projects: ['band'] } },
		'./content/media/v.json': { en: { title: 'V', url: 'https://www.youtube.com/watch?v=bbbbbbbbbbb', projects: ['duo'] } },
		'./content/events/2020-01-01-e.json': { en: { title: 'E', date: '2020-01-01', projects: ['band'] } },
	};
	const site = createSite(defineArtist({ url: 'https://a.example', sections: ['projects', 'music', 'dates'] }), content);
	expect(site.layout('en').nav.map((n) => n.section)).toEqual(['projects', 'music', 'dates']);
	const list = site.page('en', 'projects/');
	expect(list?.view === 'projects' && list.projects.map((p) => [p.slug, p.kind, p.image])).toEqual([['band', 'band', '/b.jpg'], ['duo', 'lineup', '']]);
	const duo = site.page('en', 'projects/duo/');
	expect(duo?.view === 'project' && [duo.groups.flatMap((g) => g.items).map((r) => r.title), duo.media.map((v) => v.title), duo.events.map((e) => e.title)]).toEqual([['A'], ['V'], []]);
	const release = site.page('en', 'music/a/');
	expect(release?.view === 'release' && release.by).toEqual([{ slug: 'duo', title: 'Duo' }]);
	expect(site.entries()).toContain('/projects/band/');
	expect(createSite(defineArtist({ url: 'https://a.example' }), content).entries().some((e) => e.includes('projects'))).toBe(false);
});

test('the music page names the bands it can be narrowed to: those with records or media there, none without projects', () => {
	const content = {
		'./content/projects/duo.json': { en: { title: 'Duo' } },
		'./content/projects/band.json': { en: { title: 'Band', order: 1 } },
		'./content/projects/quiet.json': { en: { title: 'Quiet' } },
		'./content/records/a.json': { en: { title: 'A', date: '2024-01-01', projects: ['band'] } },
		'./content/records/own.json': { en: { title: 'Own', date: '2023-01-01' } },
		'./content/media/v.json': { en: { title: 'V', url: 'https://www.youtube.com/watch?v=bbbbbbbbbbb', projects: ['duo'] } },
	};
	const music = createSite(defineArtist({ url: 'https://a.example', sections: ['projects', 'music'] }), content).page('en', 'music/');
	expect(music?.view === 'music' && music.bands).toEqual([{ slug: 'band', title: 'Band' }, { slug: 'duo', title: 'Duo' }]);
	const alone = createSite(defineArtist({ url: 'https://a.example', sections: ['music'] }), content).page('en', 'music/');
	expect(alone?.view === 'music' && alone.bands).toEqual([]);
});

test('the CMS has projects only on a site that has them', async () => {
	const { cmsConfig } = await import('./cms.js');
	const names = (/** @type {any} */ c) => c.collections.map((/** @type {any} */ x) => x.name);
	const fields = (/** @type {any} */ c, /** @type {string} */ name) => c.collections.find((/** @type {any} */ x) => x.name === name).fields.map((/** @type {any} */ f) => f.name);
	const without = cmsConfig(defineArtist({ url: 'https://a.example', cms: { repo: 'a/a' } }));
	const withProjects = cmsConfig(defineArtist({ url: 'https://a.example', cms: { repo: 'a/a' }, sections: ['projects', 'music', 'dates'] }));
	expect(names(without)).not.toContain('projects');
	expect(fields(without, 'records')).not.toContain('projects');
	expect(names(withProjects)[0]).toBe('projects');
	for (const name of ['records', 'events', 'media']) expect(fields(withProjects, name)).toContain('projects');
});

test('an EP of separate videos plays track by track; an album with its own player plays as one', () => {
	const yt = (/** @type {string} */ id) => [`https://www.youtube.com/watch?v=${id.repeat(11)}`];
	const site = createSite(config, {
		'./content/records/ep.json': { en: { title: 'EP', kind: 'ep', date: '2024-01-01', links: yt('a'), tracks: [{ title: 'One', links: yt('a') }, { title: 'Two', links: yt('b') }] } },
		'./content/records/album.json': { en: { title: 'Album', date: '2023-01-01', links: ['https://soundcloud.com/name/sets/album'], tracks: [{ title: 'Three', links: yt('c') }] } },
	});
	expect(site.layout('en').queue.map((q) => [q.slug, q.title])).toEqual([['ep/1', 'EP – One'], ['ep/2', 'EP – Two'], ['album', 'Album']]);
});

test('media: the kind comes from the address or the file; without records the music page is « Media »', () => {
	const site = createSite(config, {
		'./content/media/v.json': { en: { title: 'V', date: '2024-03-01', url: 'https://www.youtube.com/watch?v=bbbbbbbbbbb' } },
		'./content/media/s.json': { en: { title: 'S', date: '2024-02-01', url: 'https://soundcloud.com/name/song' } },
		'./content/media/p.json': { en: { title: 'P', date: '2024-01-01', file: '/media/media/p/photo.jpg', fileAlt: 'On stage' } },
		'./content/media/l.json': { en: { title: 'L', url: 'https://www.instagram.com/p/abc/' } },
	});
	const music = site.page('en', 'music/');
	expect(music?.view === 'music' && music.media.map((m) => [m.title, m.kind, m.picture])).toEqual([['V', 'video', ''], ['S', 'sound', ''], ['P', 'photo', '/media/media/p/photo.jpg'], ['L', 'link', '']]);
	expect(site.layout('en').nav.find((n) => n.section === 'music')?.label).toBe('Media');
	expect(site.layout('en').queue.map((q) => [q.title, q.kind])).toEqual([['V', 'video'], ['S', 'track']]);
});

test("a 0.x config with a 'videos' section says how to move on", () => {
	expect(() => defineArtist({ url: 'https://a.example', sections: /** @type {any} */ (['music', 'videos']) })).toThrow(/artist migrate/);
});

test('dates split on the day given: the build splits them, the browser again on its own day', async () => {
	const { split, localDay } = await import('./content.js');
	const events = [{ date: '2027-06-21' }, { date: '2025-05-01' }, { date: '2026-01-01' }];
	expect(split(events, '2026-01-01')).toEqual({ upcoming: [{ date: '2026-01-01' }, { date: '2027-06-21' }], past: [{ date: '2025-05-01' }] });
	expect(split(events, '2028-01-01').past.map((e) => e.date)).toEqual(['2027-06-21', '2026-01-01', '2025-05-01']);
	expect(localDay(new Date(2026, 0, 2, 23, 30))).toBe('2026-01-02');
});

test('musicians: a page each; on a project in its order, with the projects they play in; on About without projects', () => {
	const content = {
		'./content/people/ana.json': { en: { title: 'Ana', instrument: 'Voice', order: 2 } },
		'./content/people/leo.json': { en: { title: 'Leo', instrument: 'Drums', order: 1 } },
		'./content/projects/duo.json': { en: { title: 'Duo', people: ['ana', 'gone', 'leo'] } },
	};
	const site = createSite(defineArtist({ url: 'https://a.example', sections: ['projects', 'about'] }), content);
	const duo = site.page('en', 'projects/duo/');
	expect(duo?.view === 'project' && duo.musicians.map((m) => m.title)).toEqual(['Ana', 'Leo']);
	const ana = site.page('en', 'musicians/ana/');
	expect(ana?.view === 'musician' && [ana.musician.instrument, ana.projects]).toEqual(['Voice', [{ slug: 'duo', title: 'Duo' }]]);
	expect(site.entries()).toContain('/musicians/leo/');
	expect(site.layout('en').nav.map((n) => n.section)).not.toContain('musicians');
	const about = site.page('en', 'about/');
	expect(about?.view === 'about' && about.musicians).toEqual([]);
	const band = createSite(defineArtist({ url: 'https://a.example', sections: ['about', 'musicians'] }), content);
	const bandAbout = band.page('en', 'about/');
	expect(bandAbout?.view === 'about' && bandAbout.musicians.map((m) => m.title)).toEqual(['Leo', 'Ana']);
	expect(band.layout('en').nav.map((n) => n.section)).toEqual(['about', 'musicians']);
});

test("tracks that all name the album's player play as the album, and keep their own links", async () => {
	const { releaseOf, playing } = await import('./content.js');
	const album = 'https://open.spotify.com/album/3gJdEMd54cQkVfZU2SMV9N';
	const r = releaseOf('ep', { title: 'EP', kind: 'ep', links: [album], tracks: [{ title: 'One', links: [album] }, { title: 'Two', links: [album, 'https://www.beatport.com/track/two/1'] }] });
	expect(playing(r).map((p) => p.slug)).toEqual(['ep']);
	expect(r.tracks[1].links.map((l) => l.name)).toContain('Beatport');
});

test('analytics: off by default; when on, one script tag, its host allowed and nothing else', async () => {
	expect(createSite(config, files).layout('en').analytics).toBe('');
	const on = defineArtist({ url: 'https://a.example', analytics: { script: 'https://eu.umami.is/script.js', attributes: { 'data-website-id': 'a"b', 'on load': 'x' } } });
	const site = createSite(on, files);
	expect(site.layout('en').analytics).toBe('<script async src="https://eu.umami.is/script.js" data-website-id="a&quot;b"></script>');
	expect(site.preview().en.analytics).toBe('');
	expect(on.analytics?.origin).toBe('https://eu.umami.is');
	expect(() => defineArtist({ url: 'https://a.example', analytics: { script: 'http://x.example/s.js' } })).toThrow();
});

test('works: a page each, in their order then newest first; the home shows the newest when there are no records', () => {
	const site = createSite(defineArtist({ url: 'https://a.example', sections: ['works', 'dates', 'about', 'contact'] }), {
		'./content/artworks/old.json': { en: { title: 'Old', date: '2019', image: '/media/artworks/old.jpg', kind: 'painting', technique: 'Oil on canvas', size: '60 × 70 cm' } },
		'./content/artworks/new.json': { en: { title: 'New', date: '2024-03', image: '/media/artworks/new.jpg', more: [{ image: '/media/artworks/new-2.jpg', alt: 'A detail' }] } },
		'./content/artworks/first.json': { en: { title: 'First', date: '2010', order: 1 } },
		'./content/records/a.json': { en: { title: 'A record', date: '2025-01-01' } },
	});
	const works = site.page('en', 'works');
	expect(works?.view === 'works' && works.works.map((w) => w.title)).toEqual(['First', 'New', 'Old']);
	const piece = site.page('en', 'works/new');
	expect(piece?.view === 'artwork' && piece.work.images.map((i) => i.alt)).toEqual(['', 'A detail']);
	expect(piece?.view === 'artwork' && piece.others.map((w) => w.title)).toEqual(['Old', 'First']);
	expect(site.entries()).toContain('/works/old/');
	// No music section: its records aren't read, the home shows the newest work.
	const home = site.page('en', '');
	expect(home?.view === 'home' && [home.latest, home.work?.title]).toEqual([null, 'New']);
	expect(site.layout('en').nav.map((n) => n.label)).toEqual(['Works', 'About']);
	expect(site.llms()).toContain('[Old](https://a.example/works/old/) (painting, Oil on canvas, 60 × 70 cm, 2019)');
});

test('an exhibition stays coming until its last day', async () => {
	const { split, eventOf } = await import('./content.js');
	const show = eventOf('show', { title: 'Show', kind: 'exhibition', date: '2026-12-01', end: '2027-01-15' });
	expect(show.kind).toBe('exhibition');
	expect(split([show], '2026-12-19').upcoming).toHaveLength(1);
	expect(split([show], '2027-01-16').past).toHaveLength(1);
	// An end before the start is no end.
	expect(eventOf('x', { date: '2026-12-01', end: '2026-11-01' }).end).toBe('');
});

test("the CMS shows what the site uses, in its words: a painter's has works, no records or media; people only with projects", async () => {
	const { cmsConfig } = await import('./cms.js');
	const names = (/** @type {import('./config.js').ArtistOptions['sections']} */ sections) =>
		cmsConfig(defineArtist({ url: 'https://a.example', sections, cms: { repo: 'a/b' } })).collections.map((c) => `${c.name}:${c.label}`);
	expect(names(['works', 'dates', 'about', 'contact'])).toEqual(['artworks:Works', 'events:Dates', 'pages:Pages', 'settings:Settings']);
	expect(names(['music', 'dates', 'about', 'contact'])).toEqual(['records:Records', 'events:Dates', 'media:Media', 'pages:Pages', 'settings:Settings']);
	expect(names(['projects', 'music'])).toEqual(['projects:Projects', 'people:Musicians', 'records:Records', 'media:Media', 'pages:Pages', 'settings:Settings']);
	expect(names(['works', 'projects', 'about'])).toEqual(['projects:Series', 'artworks:Works', 'people:People', 'pages:Pages', 'settings:Settings']);
});

test('a language the package has no words for is named in itself', async () => {
	const { languageName } = await import('./i18n.js');
	expect([languageName('ko'), languageName('de'), languageName('zz')]).toEqual(['한국어', 'Deutsch', 'zz']);
});

test('the home page shows what the artist chose, in their order, else the newest three', () => {
	const records = {
		'./content/records/a.json': { en: { title: 'A', date: '2020-01-01' } },
		'./content/records/b.json': { en: { title: 'B', date: '2021-01-01', kind: 'live' } },
		'./content/records/c.json': { en: { title: 'C', date: '2022-01-01' } },
		'./content/records/d.json': { en: { title: 'D', date: '2023-01-01' } },
	};
	const titles = (/** @type {any} */ home) => home.featured.map((/** @type {any} */ f) => f.release.title);
	expect(titles(createSite(config, records).page('en', ''))).toEqual(['D', 'C', 'B']);
	const chosen = createSite(config, { ...records, './content/settings/site.json': { en: { name: 'X', featured: ['a', 'gone', 'c'] } } });
	expect(titles(chosen.page('en', ''))).toEqual(['A', 'C']);
	const music = chosen.page('en', 'music');
	expect(music?.view === 'music' && music.groups.map((g) => g.kind)).toEqual(['album', 'live']);
});

test('a site that names no sections is a musician’s: its CMS has no Works', async () => {
	const { cmsConfig } = await import('./cms.js');
	const names = cmsConfig(defineArtist({ url: 'https://a.example', cms: { repo: 'a/b' } })).collections.map((c) => c.name);
	expect(names).toEqual(['records', 'events', 'media', 'pages', 'settings']);
});

test('a page may have an address of its own, in every language', () => {
	const site = createSite(config, {
		'./content/pages/charter.json': { en: { title: 'Charter', path: '/about/charter/', place: 'footer' }, de: { title: 'Charta' } },
		'./content/pages/odd.json': { en: { title: 'Odd', path: '../Up Here' } },
	});
	expect(site.page('de', 'about/charter')).toMatchObject({ view: 'page', page: { title: 'Charta', path: 'about/charter' } });
	expect(site.layout('en').legal).toEqual([{ path: 'about/charter', label: 'Charter' }]);
	expect(site.entries()).toEqual(expect.arrayContaining(['/about/charter/', '/de/about/charter/', '/odd/']));
	expect(() => site.page('en', 'charter')).toThrow();
});
