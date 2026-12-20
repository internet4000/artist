#!/usr/bin/env node
// The `artist` command, run from a site's folder, with Node 22 or Bun.
//
//   artist build                   sync, then build the site (vite build), the images' widths, 404.html and the CMS preview
//   artist sync                    what the player and the cards need, fetched once and kept in the content:
//                                  Bandcamp records' player numbers, YouTube videos' thumbnails
//   artist import-bandcamp <url>   every release of a Bandcamp page, as entries in src/content/records
//   artist migrate                 a site made for 0.x, changed for 1.0 (records and media)
//   artist push <handle>           the site's content, as records in that atproto account (docs/atproto.md); the
//                                  account's app password in ARTIST_APP_PASSWORD. --dry-run says what it would write
//   artist import-atproto <handle> an account's records, as this site's content files and pictures
//   artist map                     where each kind of content is (folder, name in the CMS, page, how many), and the
//                                  entries that look like they are in the wrong place: for the artist or their agent
//
// Fetching is polite: one request at a time, a pause between them, a name that says who asks.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { playerOf } from '../src/lib/providers/bandcamp.js';
import { youtubeId } from '../src/lib/providers/youtube.js';
import { writeImages } from '../src/lib/images.js';
import { blobUrl, didDocument, fingerprint, layoutOf, linkedSiteOf, NS, readAccount, resolveHandle, serviceOf } from '../src/lib/atproto.js';
import { recordsOf } from '../src/lib/records.js';
import { redirectsFile } from '../src/lib/config.js';
import { mapText, siteMap } from '../src/lib/map.js';
import { cmsConfig } from '../src/lib/cms.js';

const CONTENT = 'src/content';
const MEDIA = 'static/media';
const AGENT = 'internet4000-artist (+https://github.com/internet4000/artist)';
const PAUSE = 1000;

const sleep = (/** @type {number} */ ms) => new Promise((done) => setTimeout(done, ms));
const say = (/** @type {string} */ line) => console.log(`artist: ${line}`);

async function get(/** @type {string} */ url) {
	await sleep(PAUSE);
	const response = await fetch(url, { headers: { 'user-agent': AGENT } });
	if (!response.ok) throw new Error(`${url}: ${response.status}`);
	return response;
}

async function siteConfig() {
	const file = path.resolve('artist.config.js');
	if (!fs.existsSync(file)) throw new Error('No artist.config.js here: run this from the site’s folder.');
	return (await import(pathToFileURL(file).href)).default;
}

const readJson = (/** @type {string} */ file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeJson = (/** @type {string} */ file, /** @type {unknown} */ data) => {
	fs.mkdirSync(path.dirname(file), { recursive: true });
	fs.writeFileSync(file, `${JSON.stringify(data, null, '\t')}\n`);
};
const entries = (/** @type {string} */ folder) =>
	fs.existsSync(`${CONTENT}/${folder}`) ? fs.readdirSync(`${CONTENT}/${folder}`).filter((f) => f.endsWith('.json')).map((f) => `${CONTENT}/${folder}/${f}`) : [];

// ---- sync

async function sync() {
	const { defaultLocale } = await siteConfig();
	let changed = 0;
	for (const file of entries('records')) {
		const data = readJson(file);
		const fields = data[defaultLocale] ?? data;
		const bandcamp = (fields.links ?? []).find((/** @type {string} */ u) => /bandcamp\.com\/(album|track)\//.test(u));
		if (!bandcamp || fields.player) continue;
		try {
			fields.player = playerOf(await (await get(bandcamp)).text());
			if (fields.player) {
				writeJson(file, data);
				changed++;
				say(`${path.basename(file)}: Bandcamp player ${fields.player}`);
			}
		} catch (e) {
			say(`${path.basename(file)}: Bandcamp didn’t answer (${/** @type {Error} */ (e).message}); it will only be linked.`);
		}
	}
	for (const file of entries('media')) {
		const data = readJson(file);
		const fields = data[defaultLocale] ?? data;
		const id = youtubeId(fields.url ?? '');
		const slug = path.basename(file, '.json');
		const target = `${MEDIA}/media/${slug}/youtube.jpg`;
		if (!id || (fields.thumbnail && fs.existsSync(`static${fields.thumbnail}`))) continue;
		try {
			const image = Buffer.from(await (await get(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`)).arrayBuffer());
			fs.mkdirSync(path.dirname(target), { recursive: true });
			fs.writeFileSync(target, image);
			fields.thumbnail = `/media/media/${slug}/youtube.jpg`;
			writeJson(file, data);
			changed++;
			say(`${slug}: thumbnail`);
		} catch (e) {
			say(`${slug}: no thumbnail (${/** @type {Error} */ (e).message}).`);
		}
	}
	say(changed ? `${changed} entries completed.` : 'nothing to fetch.');
}

// ---- import-bandcamp

const unescape = (/** @type {string} */ s) => s.replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
const slugOf = (/** @type {string} */ s) => s.replace(/['’]/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const duration = (/** @type {number} */ seconds) => (seconds ? `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}` : '');
const isoDate = (/** @type {string | undefined} */ s) => (s ? new Date(s).toISOString().slice(0, 10) : '');

async function importBandcamp(/** @type {string | undefined} */ address) {
	if (!address) throw new Error('Which Bandcamp page? artist import-bandcamp https://name.bandcamp.com');
	const { defaultLocale } = await siteConfig();
	const origin = new URL(address).origin;
	const response = await get(`${origin}/music`);
	// With one release only, Bandcamp sends /music to it: its own track links are not releases.
	const landed = new URL(response.url).pathname;
	const paths = /^\/(album|track)\//.test(landed)
		? [landed]
		: [...new Set([...(await response.text()).matchAll(/href="(\/(?:album|track)\/[^"?#]+)"/g)].map((m) => m[1]))];
	if (!paths.length) throw new Error(`No releases found on ${origin}/music.`);
	say(`${paths.length} releases on ${origin}.`);
	for (const releasePath of paths) {
		const url = `${origin}${releasePath}`;
		const html = await (await get(url)).text();
		const tralbum = html.match(/data-tralbum="([^"]+)"/)?.[1];
		if (!tralbum) {
			say(`${url}: not read (no release data).`);
			continue;
		}
		const t = JSON.parse(unescape(tralbum));
		const title = t.current?.title ?? releasePath.split('/').pop();
		const slug = slugOf(title) || slugOf(releasePath.split('/').pop() ?? 'release');
		const file = `${CONTENT}/records/${slug}.json`;
		if (fs.existsSync(file)) {
			say(`${slug}: already there, left as it is.`);
			continue;
		}
		const ogImage = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
		let cover = '';
		if (ogImage) {
			const image = Buffer.from(await (await get(ogImage.replace(/_\d+\.jpg$/, '_16.jpg'))).arrayBuffer());
			cover = `/media/records/${slug}/cover.jpg`;
			fs.mkdirSync(`${MEDIA}/records/${slug}`, { recursive: true });
			fs.writeFileSync(`static${cover}`, image);
		}
		const tracks = (t.trackinfo ?? []).map((/** @type {{ title: string, duration: number }} */ x) => ({ title: x.title, duration: duration(x.duration) }));
		const about = [t.current?.about, t.current?.credits].filter(Boolean).join('\n\n').replaceAll('\r\n', '\n').trim();
		writeJson(file, {
			[defaultLocale]: {
				title,
				date: isoDate(t.current?.release_date ?? t.album_release_date),
				kind: t.item_type === 'track' ? 'single' : 'album',
				cover,
				coverAlt: '',
				links: [url],
				...(about ? { about } : {}),
				tracks: t.item_type === 'track' ? [] : tracks,
				player: playerOf(html) ?? '',
			},
		});
		say(`${slug}: imported.`);
	}
}

// ---- migrate

/**
 * A 0.x site, changed for 1.0, in place (it's in git: look at the diff): releases become records, videos become
 * media, with their files; the videos' introduction and the 'videos' section go, as videos are on the music page.
 * Run it once; a second time finds nothing to do. The site's own code is only listed, to change by hand.
 */
function migrate() {
	let changed = 0;
	const move = (/** @type {string} */ from, /** @type {string} */ to) => {
		if (!fs.existsSync(from)) return;
		if (fs.existsSync(to)) throw new Error(`${from} and ${to} both exist: merge them by hand first.`);
		fs.renameSync(from, to);
		changed++;
		say(`${from} → ${to}`);
	};
	move(`${CONTENT}/releases`, `${CONTENT}/records`);
	move(`${CONTENT}/videos`, `${CONTENT}/media`);
	move(`${MEDIA}/releases`, `${MEDIA}/records`);
	move(`${MEDIA}/videos`, `${MEDIA}/media`);
	// Every content file's addresses of those files.
	const files = fs.readdirSync(CONTENT, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.json')).map((f) => `${CONTENT}/${f}`);
	for (const file of files) {
		const text = fs.readFileSync(file, 'utf8');
		const next = text.replaceAll('/media/releases/', '/media/records/').replaceAll('/media/videos/', '/media/media/');
		if (next !== text) {
			fs.writeFileSync(file, next);
			changed++;
			say(`${file}: file addresses`);
		}
	}
	const sections = `${CONTENT}/settings/sections.json`;
	if (fs.existsSync(sections)) {
		const data = readJson(sections);
		let dropped = false;
		for (const value of [data, ...Object.values(data)]) if (value && typeof value === 'object' && 'videos' in value) (delete value.videos, (dropped = true));
		if (dropped) {
			writeJson(sections, data);
			changed++;
			say(`${sections}: the videos page's introduction removed (videos are on the music page)`);
		}
	}
	const config = 'artist.config.js';
	if (fs.existsSync(config)) {
		const text = fs.readFileSync(config, 'utf8');
		const next = text.replace(/sections:\s*\[([^\]]*)\]/, (all, list) =>
			/'videos'/.test(list) ? `sections: [${list.split(',').map((/** @type {string} */ x) => x.trim()).filter((/** @type {string} */ x) => x && x !== "'videos'").join(', ')}]` : all,
		);
		if (next !== text) {
			fs.writeFileSync(config, next);
			changed++;
			say(`${config}: 'videos' left the sections (it's part of 'music')`);
		}
	}
	// The site's own code: what still says releases or videos, or reads the dates as split at build (pages now have
	// `events`, split by `split(events, today)`), to read by hand.
	// Its pages, its tests and its scripts (e2e/quality.js is savoir-faire's copy, never edited).
	const own = ['src', 'e2e', 'scripts']
		.filter((dir) => fs.existsSync(dir))
		.flatMap((dir) => fs.readdirSync(dir, { recursive: true, encoding: 'utf8' }).map((f) => `${dir}/${f}`))
		.filter((f) => /\.(js|ts|svelte|css)$/.test(f) && !f.startsWith('src/content') && !f.endsWith('quality.js') && fs.statSync(f).isFile());
	for (const file of own) {
		const lines = fs.readFileSync(file, 'utf8').split('\n');
		lines.forEach((line, i) => {
			if (/content\/(releases|videos)|media\/(releases|videos)|folder\('(releases|videos)'|artist-videos|\.videos\b|view === 'videos'|videoOf|(?<!ui)\.upcoming\b|(?<!ui)\.past\b/.test(line)) say(`to change by hand: ${file}:${i + 1}: ${line.trim().slice(0, 100)}`);
		});
	}
	say(changed ? `${changed} changes: look at them with git diff.` : 'nothing to change.');
}


// ---- atproto: a profile in an account (docs/atproto.md)

const TYPES = /** @type {Record<string, string>} */ ({ '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif' });

/** The site's content, as records in the account: each written whole (an entry deleted here stays there). */
async function push(/** @type {string | undefined} */ handle, dry = false) {
	if (!handle) throw new Error('Usage: ARTIST_APP_PASSWORD=… artist push <handle> [--dry-run]');
	const config = await siteConfig();
	const { readContent } = await import('../src/lib/vite.js');
	const drafts = recordsOf(readContent(), config);
	if (dry) {
		for (const d of drafts) say(`${NS}.${d.type}/${d.key}`);
		return say(`${drafts.length} records would be written to ${handle}.`);
	}
	const password = process.env.ARTIST_APP_PASSWORD;
	if (!password) throw new Error('Give the account\'s app password in ARTIST_APP_PASSWORD (Bluesky: Settings › Privacy and security › App passwords), not as an argument.');
	const did = await resolveHandle(handle);
	const { pds } = serviceOf(await didDocument(did));
	const login = await fetch(`${pds}/xrpc/com.atproto.server.createSession`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ identifier: did, password }) });
	if (!login.ok) throw new Error(`Login refused: ${login.status} ${await login.text()}`);
	const { accessJwt } = await login.json();
	const auth = { authorization: `Bearer ${accessJwt}` };
	/** @type {Map<string, unknown>} */
	const sent = new Map();
	const upload = async (/** @type {string} */ file) => {
		if (!sent.has(file)) {
			const type = TYPES[path.extname(file).toLowerCase()];
			if (!type || !fs.existsSync(`static${file}`)) return undefined;
			const response = await fetch(`${pds}/xrpc/com.atproto.repo.uploadBlob`, { method: 'POST', headers: { ...auth, 'content-type': type }, body: fs.readFileSync(`static${file}`) });
			if (!response.ok) throw new Error(`${file}: ${response.status} ${await response.text()}`);
			sent.set(file, (await response.json()).blob);
			say(`${file}: sent`);
		}
		return sent.get(file);
	};
	for (const d of drafts) {
		// Pictures, wherever they are in the record (an artwork's other pictures are in a list).
		const send = async (/** @type {any} */ value) => {
			if (!value || typeof value !== 'object') return value;
			if ('$file' in value) return upload(value.$file);
			for (const [key, inner] of Object.entries(value)) value[key] = await send(inner);
			return value;
		};
		d.value = await send(d.value);
		const response = await fetch(`${pds}/xrpc/com.atproto.repo.putRecord`, {
			method: 'POST',
			headers: { ...auth, 'content-type': 'application/json' },
			body: JSON.stringify({ repo: did, collection: `${NS}.${d.type}`, rkey: d.key, record: d.value }),
		});
		if (!response.ok) throw new Error(`${d.type}/${d.key}: ${response.status} ${await response.text()}`);
		say(`${d.type}/${d.key}`);
		await sleep(200);
	}
	say(`${drafts.length} records written. The page: https://artist.internet4000.com/@${handle.replace(/^@/, '')}/`);
}

/**
 * An account's records, as this site's content files; its pictures in static/media/atproto.
 * `linked`: for a site whose content stays in the account (`atproto` in artist.config.js), at each build: the content
 * is written anew, and settings/atproto.json says where the account is and what this build had of it, for visitors'
 * browsers to show what changed since (live.svelte.js).
 */
async function importAtproto(/** @type {string | undefined} */ handle, force = false, linked = false) {
	if (!handle) throw new Error('Usage: artist import-atproto <handle> [--force]');
	if (!force && fs.existsSync(CONTENT) && fs.globSync(`${CONTENT}/**/*.json`).length) throw new Error(`${CONTENT} has content already: --force writes over it.`);
	const account = await readAccount(handle);
	const { files, config } = linkedSiteOf(account, 'https://example.com');
	if (linked) fs.rmSync(CONTENT, { recursive: true, force: true });
	for (const [name, data] of Object.entries(files)) writeJson(path.join(CONTENT, name.replace('./content/', '')), data);
	/** @type {string[]} */
	const pictures = [];
	for (const file of new Set(JSON.stringify(files).match(/\/media\/atproto\/[a-z2-7]+\.\w+/g) ?? [])) {
		const cid = /** @type {string} */ (path.basename(file).split('.')[0]);
		pictures.push(cid);
		if (fs.existsSync(`static${file}`)) continue;
		const response = await get(blobUrl(account, cid));
		fs.mkdirSync(path.dirname(`static${file}`), { recursive: true });
		fs.writeFileSync(`static${file}`, Buffer.from(await response.arrayBuffer()));
		say(file);
	}
	if (linked) {
		const thumbnails = [...new Set(JSON.stringify(files).match(/youtube\.com\/watch\?v=[\w-]+|youtu\.be\/[\w-]+/g) ?? [])].map((u) => u.split(/[=/]/).pop());
		writeJson(`${CONTENT}/settings/atproto.json`, { did: account.did, handle: account.handle, pds: account.pds, fingerprint: fingerprint(account), pictures, thumbnails, layout: layoutOf(config) });
		say(`@${account.handle}: ${Object.keys(files).length} files, ${pictures.length} pictures.`);
		return;
	}
	say(`${Object.keys(files).length} files written. In artist.config.js: locales: ${JSON.stringify(config.locales)}${config.sections ? `, sections: ${JSON.stringify(config.sections)}` : ''}${Object.keys(config.paths).length ? `, paths: ${JSON.stringify(config.paths)}` : ''}.`);
}

// ---- build

async function build(linked = false) {
	const vite = spawnSync('vite', ['build'], { stdio: 'inherit' });
	if (vite.status !== 0) process.exit(vite.status ?? 1);
	// GitLab Pages serves 404.html for addresses that don't exist.
	fs.copyFileSync('build/not-found/index.html', 'build/404.html');
	// Old addresses that lead to new ones (redirects in artist.config.js).
	const moved = redirectsFile(await siteConfig());
	if (moved) for (const dir of ['build', '.svelte-kit/output/client']) fs.writeFileSync(`${dir}/_redirects`, moved);
	// vite preview serves SvelteKit's output, not build/: what's added to one goes to the other too.
	say(`${await writeImages(['build', '.svelte-kit/output/client'])} image files.`);
	if (linked) return say('built in build/.');
	// The CMS preview: the same components, for Sveltia's preview pane.
	const preview = spawnSync('vite', ['build', '--config', fileURLToPath(new URL('../src/lib/preview/build.js', import.meta.url))], { stdio: 'inherit' });
	if (preview.status !== 0) process.exit(preview.status ?? 1);
	fs.mkdirSync('.svelte-kit/output/client/admin', { recursive: true });
	for (const file of ['preview.js', 'preview.css']) fs.copyFileSync(`build/admin/${file}`, `.svelte-kit/output/client/admin/${file}`);
	say('built in build/.');
}

// ---- map
/** The site's content, its CMS (as built, with the site's own words, or the package's), and what looks misplaced. */
async function map() {
	const config = await siteConfig();
	const content = Object.fromEntries(
		fs.globSync(`${CONTENT}/**/*.json`).map((file) => [`./content/${path.relative(CONTENT, file).split(path.sep).join('/')}`, JSON.parse(fs.readFileSync(file, 'utf8'))]),
	);
	const built = path.resolve('build/admin/config.js');
	const cms = fs.existsSync(built) ? (await import(pathToFileURL(built).href)).default : cmsConfig(config);
	console.log(mapText(siteMap(config, content, cms.collections)));
}

const [command, ...args] = process.argv.slice(2);
const commands = /** @type {Record<string, () => unknown>} */ ({
	sync,
	'import-bandcamp': () => importBandcamp(args[0]),
	migrate,
	map,
	push: () => push(args.find((a) => !a.startsWith('--')), args.includes('--dry-run')),
	'import-atproto': () => importAtproto(args.find((a) => !a.startsWith('--')), args.includes('--force')),
	build: async () => {
		// A site whose content is in an atproto account reads it first.
		const { atproto } = await siteConfig();
		if (atproto) await importAtproto(atproto, true, true);
		await sync();
		await build(Boolean(atproto));
	},
});
if (!command || !(command in commands)) {
	console.log('Usage: artist build | artist sync | artist map | artist import-bandcamp https://name.bandcamp.com | artist migrate | artist push <handle> | artist import-atproto <handle>');
	console.log('A bug, or an idea for every artist: https://github.com/internet4000/artist/issues (people and agents welcome).');
	process.exit(command ? 1 : 0);
}
try {
	await commands[command]();
} catch (e) {
	console.error(`artist: ${/** @type {Error} */ (e).message}`);
	process.exit(1);
}
