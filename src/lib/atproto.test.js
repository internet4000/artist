import { describe, expect, test } from 'vitest';
import fs from 'node:fs';
import { jsonToLex, Lexicons } from '@atproto/lexicon';
import { blobPath, cleanHandle, fingerprint, linkedSiteOf, NS, readAccount, readAgain, siteOf } from './atproto.js';
import { createSite } from './site.js';
import { defineArtist } from './config.js';

const did = 'did:plc:abcdefghijklmnopqrstuvwx';
const pds = 'https://pds.example.com';
const blob = (/** @type {string} */ cid, mimeType = 'image/jpeg') => ({ $type: 'blob', ref: { $link: cid }, mimeType, size: 100 });
const at = (/** @type {string} */ type, /** @type {string} */ key, /** @type {Record<string, unknown>} */ value) => ({ uri: `at://${did}/${NS}.${type}/${key}`, cid: 'bafy', value: { $type: `${NS}.${type}`, ...value } });
const profile = {
	$type: `${NS}.profile`,
	name: 'Ana Loop',
	role: 'Ceramicist & drummer',
	bio: 'Makes **pots** and noise.',
	image: blob('bafyface'),
	links: ['https://ana.bandcamp.com'],
	locales: ['en', 'de'],
	sections: [{ name: 'music', path: 'works', intro: 'What I made.' }, { name: 'dates' }, { name: 'about' }, { name: 'contact' }],
	translations: [{ lang: 'de', role: 'Keramikerin & Schlagzeugerin', sections: [{ name: 'music', intro: 'Was ich gemacht habe.' }] }],
};
const records = {
	work: [at('work', 'first-light', { title: 'First Light', date: '2014', kind: 'ep', cover: blob('bafycover', 'image/png'), parts: [{ title: 'Dawn', duration: '3:14' }], translations: [{ lang: 'de', title: 'Erstes Licht' }] })],
	media: [at('media', 'clay', { title: 'Clay', url: 'https://www.youtube.com/watch?v=aaaaaaaaaaa', date: '2020-01-02' }), at('media', 'kiln', { title: 'Kiln', file: blob('bafykiln') })],
	event: [at('event', 'opening', { title: 'Opening', date: '2027-06-21', city: 'Berlin' })],
	project: [],
	person: [],
	page: [at('page', 'imprint', { title: 'Imprint', body: 'Hello', place: 'footer' })],
};

/** A pretend network: the handle's DNS, its document, its PDS. */
const network = async (/** @type {string} */ url) => {
	const ok = (/** @type {unknown} */ body) => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
	if (url === 'https://ana.example.com/.well-known/atproto-did') return new Response(did);
	if (url === `https://plc.directory/${did}`) return ok({ id: did, alsoKnownAs: ['at://ana.example.com'], service: [{ id: '#atproto_pds', type: 'AtprotoPersonalDataServer', serviceEndpoint: pds }] });
	if (url.startsWith(`${pds}/xrpc/com.atproto.repo.getRecord`)) return ok({ uri: `at://${did}/${NS}.profile/self`, value: profile });
	if (url.startsWith(`${pds}/xrpc/com.atproto.repo.listRecords`)) {
		const type = /** @type {string} */ (new URL(url).searchParams.get('collection')).split('.').pop();
		return ok({ records: records[/** @type {keyof typeof records} */ (type)] ?? [] });
	}
	return new Response('', { status: 404 });
};

describe('a profile in an atproto account', () => {
	test('the record types are valid lexicons', () => {
		// The pretend pictures' ids aren't real ones: a real one stands in for each.
		const real = (/** @type {unknown} */ v) => jsonToLex(JSON.parse(JSON.stringify(v).replace(/"\$link":"[^"]+"/g, '"$link":"bafkreihdwdcefgh4dqkjv67uzcmw7ojee6xedzdetojuzjevtenxquvyku"')));
		const lex = new Lexicons();
		for (const file of fs.readdirSync('lexicons')) lex.add(JSON.parse(fs.readFileSync(`lexicons/${file}`, 'utf8')));
		expect(() => lex.assertValidRecord(`${NS}.profile`, real(profile))).not.toThrow();
		for (const [type, list] of Object.entries(records)) for (const r of list) expect(() => lex.assertValidRecord(`${NS}.${type}`, real(r.value))).not.toThrow();
		expect(() => lex.assertValidRecord(`${NS}.work`, { $type: `${NS}.work` })).toThrow();
	});

	test('is read from the handle, and must be the account’s own', async () => {
		expect(cleanHandle(' @Ana.Example.com ')).toBe('ana.example.com');
		const account = await readAccount('@ana.example.com', /** @type {typeof fetch} */ (network));
		expect(account).toMatchObject({ did, pds, handle: 'ana.example.com' });
		expect(account.records.work).toHaveLength(1);
		const liar = async (/** @type {string} */ url) => (url.includes('plc.directory') ? new Response(JSON.stringify({ id: did, alsoKnownAs: ['at://someone.else'], service: [{ id: '#atproto_pds', serviceEndpoint: pds }] })) : network(url));
		await expect(readAccount('ana.example.com', /** @type {typeof fetch} */ (liar))).rejects.toThrow(/not/);
	});

	test('shows as a site: its sections in order, its languages, its pictures served by the app', async () => {
		const account = await readAccount('ana.example.com', /** @type {typeof fetch} */ (network));
		const { files, config } = siteOf(account, { url: 'https://artist.internet4000.com/@ana.example.com', prefix: '/@ana.example.com' });
		const site = createSite(defineArtist(config), files);
		expect(site.config.sections).toEqual(['music', 'dates', 'about', 'contact']);
		const layout = site.layout('de');
		expect(layout.prefix).toBe('/@ana.example.com');
		expect(layout.artist).toMatchObject({ name: 'Ana Loop', role: 'Keramikerin & Schlagzeugerin', image: '/@ana.example.com/blob/bafyface.jpg' });
		expect(layout.nav.map((n) => n.path)).toEqual(['works', 'dates', 'about', 'contact']);
		expect(layout.legal).toEqual([{ path: 'imprint', label: 'Imprint' }]);
		const music = site.page('de', 'works');
		if (music.view !== 'music') throw new Error(music.view);
		expect(music.text.intro).toBe('Was ich gemacht habe.');
		expect(music.groups[0].items[0]).toMatchObject({ title: 'Erstes Licht', date: '2014', kind: 'ep', cover: '/@ana.example.com/blob/bafycover.png', tracks: [{ title: 'Dawn', duration: '3:14' }] });
		expect(music.media.map((m) => [m.title, m.kind, m.picture])).toEqual([
			['Clay', 'video', '/@ana.example.com/youtube/aaaaaaaaaaa.jpg'],
			['Kiln', 'photo', '/@ana.example.com/blob/bafykiln.jpg'],
		]);
		const release = site.page('en', 'works/first-light');
		if (release.view !== 'release') throw new Error(release.view);
		expect(release.release.title).toBe('First Light');
		expect(site.llms()).toContain('https://artist.internet4000.com/@ana.example.com/works/first-light/');
	});

	test('a profile without its record yet still has a page, by its handle', () => {
		const { config, files } = siteOf({ did, handle: 'new.example.com', pds, profile: null, records: { work: [], artwork: [], media: [], event: [], project: [], person: [], page: [], press: [] } }, { url: 'https://x', prefix: '/@new.example.com' });
		expect(createSite(defineArtist(config), files).layout('en').artist.name).toBe('new.example.com');
		expect(blobPath('/@a', { ref: { $link: 'c' }, mimeType: 'image/webp' })).toBe('/@a/blob/c.webp');
	});
});

describe('a site made of files, as records', async () => {
	const { recordsOf } = await import('./records.js');
	const { readContent } = await import('./vite.js');
	const config = (await import('../../artist.config.js')).default;
	const drafts = recordsOf(readContent(), config);
	const picture = { $type: 'blob', ref: { $link: 'bafkreihdwdcefgh4dqkjv67uzcmw7ojee6xedzdetojuzjevtenxquvyku' }, mimeType: 'image/jpeg', size: 1 };
	/** Its pictures as if uploaded. */
	const sent = (/** @type {unknown} */ v) => JSON.parse(JSON.stringify(v), (_, x) => (x && typeof x === 'object' && '$file' in x ? picture : x));

	test('every record is valid', () => {
		const lex = new Lexicons();
		for (const file of fs.readdirSync('lexicons')) lex.add(JSON.parse(fs.readFileSync(`lexicons/${file}`, 'utf8')));
		expect(drafts.filter((d) => d.type === 'profile')).toHaveLength(1);
		for (const d of drafts) expect(() => lex.assertValidRecord(`${NS}.${d.type}`, jsonToLex(sent(d.value))), `${d.type}/${d.key}`).not.toThrow();
	});

	test('and shows as the same site', () => {
		const account = {
			did,
			handle: 'demo.example.com',
			pds,
			profile: sent(drafts.find((d) => d.type === 'profile')?.value),
			records: /** @type {any} */ (Object.fromEntries(['work', 'artwork', 'media', 'event', 'project', 'person', 'page', 'press'].map((t) => [t, drafts.filter((d) => d.type === t).map((d) => ({ uri: `at://${did}/${NS}.${t}/${d.key}`, cid: 'x', value: sent(d.value) }))]))),
		};
		const { files, config: again } = siteOf(account, { url: 'https://x/@demo.example.com', prefix: '/@demo.example.com' });
		const before = createSite(config, readContent());
		const after = createSite(defineArtist(again), files);
		for (const locale of config.locales) {
			const strip = (/** @type {any} */ l) => ({ nav: l.nav, name: l.artist.name, tagline: l.artist.tagline, legal: l.legal, queue: l.queue.map((/** @type {any} */ q) => q.title) });
			expect(strip(after.layout(locale))).toEqual(strip(before.layout(locale)));
		}
		expect(after.paths()).toEqual(before.paths());
	});
});

describe('a site of its own, linked to an account', () => {
	test('its own words, in each language, go both ways', async () => {
		const { recordsOf } = await import('./records.js');
		const files = { './content/settings/ui.json': { en: { projects: 'Artists' }, de: { projects: 'Künstler' } }, './content/settings/site.json': { en: { name: 'A label' } } };
		const [p] = recordsOf(files, { locales: ['en', 'de'], sections: ['music', 'projects'], paths: {} });
		expect(p.value.words).toEqual([{ name: 'projects', text: 'Artists' }]);
		expect(p.value.translations).toEqual([{ lang: 'de', words: [{ name: 'projects', text: 'Künstler' }] }]);
		const { files: back } = siteOf({ did, handle: 'x', pds, profile: p.value, records: /** @type {any} */ ({ work: [], media: [], event: [], project: [], person: [], page: [] }) }, { url: 'https://x', prefix: '' });
		expect(back['./content/settings/ui.json']).toEqual({ en: { projects: 'Artists' }, de: { projects: 'Künstler' } });
		expect(back['./content/settings/site.json']).toEqual({ en: expect.objectContaining({ name: 'A label' }), de: {} });
	});

	test('a visitor reading it again finds what the build had, by the same sign', async () => {
		const built = await readAccount('ana.example.com', /** @type {any} */ (network));
		const again = await readAgain(built, /** @type {any} */ (network));
		expect(fingerprint(again)).toBe(fingerprint(built));
		expect(fingerprint({ ...again, profile: { ...again.profile, name: 'Ana' } })).not.toBe(fingerprint(built));
	});

	test('a server out of reach is not an empty account: the built pages stay', async () => {
		const built = await readAccount('ana.example.com', /** @type {any} */ (network));
		const down = /** @type {any} */ (async (/** @type {string} */ url) => (url.includes('listRecords') ? Promise.reject(new TypeError('Failed to fetch')) : network(url)));
		await expect(readAgain(built, down, true)).rejects.toThrow('Failed to fetch');
		const busy = /** @type {any} */ (async () => new Response('', { status: 503 }));
		await expect(readAgain(built, busy, true)).rejects.toThrow('503');
		// No profile yet, said by the account itself: that is an answer.
		const none = /** @type {any} */ (async (/** @type {string} */ url) => (url.includes('getRecord') ? new Response('{}', { status: 400 }) : network(url)));
		expect((await readAgain(built, none, true)).profile).toBeNull();
	});

	test('pictures the build downloaded are the site’s; one added since comes from the account', async () => {
		const account = await readAccount('ana.example.com', /** @type {any} */ (network));
		const atBuild = linkedSiteOf(account, 'https://ana.example.com');
		expect(JSON.stringify(atBuild.files)).toContain('/media/atproto/bafycover.png');
		expect(/** @type {any} */ (atBuild.files['./content/media/clay.json']).en.thumbnail).toBe('/media/media/clay/youtube.jpg');
		const later = linkedSiteOf(account, 'https://ana.example.com', { pictures: ['bafyface'], thumbnails: [] });
		const text = JSON.stringify(later.files);
		expect(text).toContain('/media/atproto/bafyface.jpg');
		expect(text).toContain(`${pds}/xrpc/com.atproto.sync.getBlob?did=${did}&cid=bafycover`);
		expect(/** @type {any} */ (later.files['./content/media/clay.json']).en.thumbnail).toBe('');
	});

	test('its pages say where the account is; its menu is the account’s', () => {
		const files = { './content/settings/atproto.json': { did, handle: 'ana.example.com', pds, fingerprint: 'f', pictures: [], thumbnails: [], layout: { sections: ['music', 'contact'], paths: { music: 'works' }, next: false, musicView: null } } };
		const site = createSite(defineArtist({ url: 'https://ana.example.com', atproto: 'ana.example.com', sections: ['music', 'dates', 'about', 'contact'] }), files);
		const layout = site.layout('en');
		expect(layout.live).toMatchObject({ did, pds, fingerprint: 'f' });
		expect(layout.paths.music).toBe('works');
		const unlinked = createSite(defineArtist({ url: 'https://ana.example.com' }), files);
		expect(unlinked.layout('en').live).toBeNull();
	});
});
