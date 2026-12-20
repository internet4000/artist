// A profile in someone's atproto account (docs/atproto.md): its records, read from their PDS, turned into the
// content files and the config createSite already takes, so the same pages show it. No dependency: plain fetch,
// which the app's Worker, a browser and the `artist` command all have.

/** The record types, under this name (lexicons/). */
export const NS = 'com.internet4000.artist';
/** The record types a profile is made of, and the content folder each one becomes. */
export const COLLECTIONS = /** @type {const} */ ({ work: 'records', artwork: 'artworks', media: 'media', event: 'events', project: 'projects', person: 'people', page: 'pages', press: 'press' });
const SECTIONS = ['home', 'works', 'projects', 'musicians', 'music', 'dates', 'press', 'about', 'contact'];
const EXTENSIONS = /** @type {Record<string, string>} */ ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' });

/** @typedef {Record<string, any>} Data */
/** @typedef {{ uri: string, cid: string, value: Data }} Entry */
/** @typedef {{ did: string, handle: string, pds: string, profile: Data | null, records: Record<keyof typeof COLLECTIONS, Entry[]> }} Account */
/** @typedef {typeof fetch} Fetch */

/** A handle as people write it: without its leading at sign, in small letters. */
export const cleanHandle = (/** @type {string} */ handle) => handle.trim().replace(/^@/, '').toLowerCase();
const isHandle = (/** @type {string} */ h) => /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]([a-z0-9-]{0,61}[a-z0-9])?$/.test(h);
const isDid = (/** @type {string} */ d) => /^did:(plc|web):[a-zA-Z0-9._:%-]+$/.test(d);

async function json(/** @type {Fetch} */ get, /** @type {string} */ url) {
	const response = await get(url, { headers: { accept: 'application/json' } });
	if (!response.ok) throw new Error(`${url}: ${response.status}`);
	return response.json();
}

/** The account a handle names: from its own site, its DNS (over HTTPS), or, last, Bluesky's public service. */
export async function resolveHandle(/** @type {string} */ handle, get = fetch) {
	const h = cleanHandle(handle);
	if (isDid(h)) return h;
	if (!isHandle(h)) throw new Error(`Not a handle: ${handle}`);
	const tries = [
		async () => (await (await get(`https://${h}/.well-known/atproto-did`)).text()).trim(),
		async () => {
			const answer = await json(get, `https://cloudflare-dns.com/dns-query?name=_atproto.${h}&type=TXT`);
			const txt = (answer.Answer ?? []).map((/** @type {{ data: string }} */ a) => a.data.replace(/"/g, '')).find((/** @type {string} */ d) => d.startsWith('did='));
			return txt?.slice(4) ?? '';
		},
		async () => (await json(get, `https://public.api.bsky.app/xrpc/com.atproto.identity.resolveHandle?handle=${h}`)).did,
	];
	for (const attempt of tries) {
		const did = await attempt().catch(() => '');
		if (isDid(did)) return did;
	}
	throw new Error(`No account for ${handle}`);
}

/** An account's document: its server and its handles. */
export async function didDocument(/** @type {string} */ did, get = fetch) {
	if (did.startsWith('did:plc:')) return json(get, `https://plc.directory/${did}`);
	const host = decodeURIComponent(did.slice('did:web:'.length));
	return json(get, `https://${host}/.well-known/did.json`);
}

/** Where an account's data is (its PDS), and the handle it says it has. */
export function serviceOf(/** @type {Data} */ doc) {
	const service = (doc.service ?? []).find((/** @type {Data} */ s) => s.id === '#atproto_pds' || s.id === `${doc.id}#atproto_pds`);
	const handle = (doc.alsoKnownAs ?? []).find((/** @type {string} */ a) => a.startsWith('at://'))?.slice(5) ?? '';
	if (!service?.serviceEndpoint) throw new Error(`${doc.id} has no PDS`);
	return { pds: String(service.serviceEndpoint).replace(/\/$/, ''), handle };
}

/** Every record of one type in an account, a hundred at a time. */
export async function listRecords(/** @type {string} */ pds, /** @type {string} */ did, /** @type {string} */ collection, get = fetch) {
	/** @type {Entry[]} */
	const all = [];
	let cursor = '';
	do {
		const page = await json(get, `${pds}/xrpc/com.atproto.repo.listRecords?repo=${did}&collection=${collection}&limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`);
		all.push(...page.records);
		cursor = page.records.length === 100 ? page.cursor : '';
	} while (cursor && all.length < 2000);
	return all;
}

/**
 * Someone's profile and everything in it. The handle must be the account's own (its document says so), so that
 * nobody's records show under a handle that isn't theirs.
 * @param {string} handle @param {Fetch} [get]
 * @returns {Promise<Account>}
 */
export async function readAccount(handle, get = fetch) {
	const did = await resolveHandle(handle, get);
	const { pds, handle: own } = serviceOf(await didDocument(did, get));
	if (!handle.startsWith('did:') && own !== cleanHandle(handle)) throw new Error(`${handle} is not ${did}'s handle`);
	return readAgain({ did, handle: own || did, pds }, get);
}

/**
 * An account read again where it was found (a site that knows it already, since its build): its records only, no
 * handle to resolve. `sure`: only what the account answers counts (no profile: it said so); a request that fails
 * fails it all, so that a server out of reach is never taken for an empty account.
 * @param {{ did: string, handle: string, pds: string }} where @param {Fetch} [get]
 * @returns {Promise<Account>}
 */
export async function readAgain({ did, handle, pds }, get = fetch, sure = false) {
	const missing = (/** @type {Error} */ e) => {
		if (sure && !/: 400$/.test(e.message)) throw e;
		return null;
	};
	const none = (/** @type {Error} */ e) => {
		if (sure) throw e;
		return /** @type {Entry[]} */ ([]);
	};
	const [profile, ...lists] = await Promise.all([
		json(get, `${pds}/xrpc/com.atproto.repo.getRecord?repo=${did}&collection=${NS}.profile&rkey=self`).then((r) => r.value, missing),
		...Object.keys(COLLECTIONS).map((type) => listRecords(pds, did, `${NS}.${type}`, get).catch(none)),
	]);
	const records = /** @type {Account['records']} */ (Object.fromEntries(Object.keys(COLLECTIONS).map((type, i) => [type, lists[i]])));
	return { did, handle, pds, profile, records };
}

/** A short sign of what an account holds: the same records give the same sign, at the build and in a visitor's browser. */
export function fingerprint(/** @type {Pick<Account, 'profile' | 'records'>} */ account) {
	const text = JSON.stringify({ profile: account.profile, records: account.records });
	let hash = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
	return `${(hash >>> 0).toString(16).padStart(8, '0')}-${text.length.toString(16)}`;
}

/** A picture of the account, as a site downloads it at its build: `/media/atproto/<cid>.<ext>`. */
export const pictureFile = (/** @type {Data} */ blob) => blobPath('/media', blob).replace('/media/blob/', '/media/atproto/');

/** Where a picture is in its owner's account, for one added since the site's build. */
export const blobUrl = (/** @type {{ pds: string, did: string }} */ account, /** @type {string} */ cid) => `${account.pds}/xrpc/com.atproto.sync.getBlob?did=${account.did}&cid=${cid}`;

/**
 * The files and config of a site of its own built from an account (the build, then a visitor's browser): the pictures
 * the build downloaded are the site's (`/media/atproto/…`), and videos' thumbnails are where its build puts them
 * (`/media/media/<key>/youtube.jpg`). In the browser, `known` lists what the build had: a picture added since is shown
 * from the account; a video added since has no thumbnail until the next build.
 * @param {Account} account @param {string} url
 * @param {{ pictures: string[], thumbnails: string[] }} [known]
 */
export function linkedSiteOf(account, url, known) {
	const pictures = known && new Set(known.pictures);
	const thumbnails = known && new Set(known.thumbnails);
	/** @type {Record<string, string>} */
	const keys = {};
	for (const { uri, value } of account.records.media ?? []) {
		const id = youtubeOf(value?.url);
		if (id) keys[id] = keyOf(uri);
	}
	return siteOf(account, {
		url,
		prefix: '',
		blob: (b) => {
			const cid = b?.ref?.$link ?? '';
			if (!cid) return '';
			return !pictures || pictures.has(cid) ? pictureFile(b) : blobUrl(account, cid);
		},
		thumbnail: (id) => (keys[id] && (!thumbnails || thumbnails.has(id)) ? `/media/media/${keys[id]}/youtube.jpg` : ''),
	});
}

/** A YouTube video's id, from its address. */
const youtubeOf = (/** @type {unknown} */ url) => (typeof url === 'string' ? url.match(/(?:youtu\.be\/|[?&]v=|\/(?:shorts|embed|live)\/)([\w-]{6,})/)?.[1] : undefined);

/** What a profile says about the menu and the music page, over a site's config (its languages stay the site's: they need its build). */
export const layoutOf = (/** @type {{ sections?: string[], paths?: Record<string, string>, next?: boolean, musicView?: string | null }} */ c) => ({
	...(c.sections?.length ? { sections: c.sections } : {}),
	paths: c.paths ?? {},
	next: Boolean(c.next),
	musicView: c.musicView ?? null,
});

/** A record's key: the last part of its address. */
export const keyOf = (/** @type {string} */ uri) => /** @type {string} */ (uri.split('/').pop());

/** A blob's address on the app, with its file's extension (the pages tell a photo from its name). */
export const blobPath = (/** @type {string} */ prefix, /** @type {Data} */ blob) => {
	const cid = blob?.ref?.$link ?? blob?.cid;
	return cid ? `${prefix}/blob/${cid}.${EXTENSIONS[blob.mimeType] ?? 'jpg'}` : '';
};

/**
 * The profile as content files and config, the way a site made of files has them.
 * @param {Account} account
 * @param {{ url: string, prefix: string, blob?: (blob: Data) => string, thumbnail?: (youtubeId: string) => string }} where
 *   The profile's address (canonical links), what its addresses start with, and where its pictures and
 *   videos' thumbnails are served (by default on the app: `<prefix>/blob/<cid>.jpg`, `<prefix>/youtube/<id>.jpg`).
 */
export function siteOf(account, where) {
	const p = account.profile ?? { name: account.handle };
	const blob = where.blob ?? ((/** @type {Data} */ b) => blobPath(where.prefix, b));
	const thumbnail = where.thumbnail ?? ((/** @type {string} */ id) => `${where.prefix}/youtube/${id}.jpg`);
	const locales = (Array.isArray(p.locales) ? p.locales : []).filter((/** @type {unknown} */ l) => typeof l === 'string' && /^[a-z]{2,3}(-[A-Za-z0-9]+)*$/.test(l));
	const langs = locales.length ? locales : ['en'];
	const [lang] = langs;
	const translations = (/** @type {Data} */ r) => (Array.isArray(r.translations) ? r.translations : []).filter((/** @type {Data} */ t) => langs.includes(t.lang) && t.lang !== lang);
	/** A record in each language: its own fields first, the others' translated ones on top. */
	const languages = (/** @type {Data} */ base, /** @type {Data} */ r, map = (/** @type {Data} */ t) => t) =>
		Object.fromEntries([[lang, base], ...translations(r).map((/** @type {Data} */ { lang: l, ...t }) => [l, map(t)])]);
	const picture = (/** @type {Data} */ value) => (value && typeof value === 'object' ? blob(value) : '');

	/** @type {Record<string, unknown>} */
	const files = {};
	const put = (/** @type {string} */ path, /** @type {Data} */ data) => (files[`./content/${path}.json`] = data);

	const { translations: _t, sections: _s, locales: _l, next: _n, view: _v, words: _w, image, ...site } = p;
	put('settings/site', languages({ ...site, image: picture(image) }, p, ({ sections: _, words: __, ...t }) => t));
	const words = (/** @type {Data[] | undefined} */ list) =>
		Object.fromEntries((Array.isArray(list) ? list : []).filter((w) => typeof w?.name === 'string' && typeof w.text === 'string').map((w) => [w.name, w.text]));
	put('settings/ui', languages(words(p.words), p, (t) => words(t.words)));
	const sections = (Array.isArray(p.sections) ? p.sections : []).filter((/** @type {Data} */ s) => SECTIONS.includes(s.name));
	const texts = (/** @type {Data[]} */ list) => Object.fromEntries(list.map(({ name, intro, description, searchTitle }) => [name, { intro, description, searchTitle }]));
	put('settings/sections', languages(texts(sections), p, (t) => texts((t.sections ?? []).filter((/** @type {Data} */ s) => SECTIONS.includes(s.name)))));

	for (const [type, folder] of Object.entries(COLLECTIONS)) {
		// An account read before a type existed has none of it.
		for (const { uri, value } of account.records[/** @type {keyof typeof COLLECTIONS} */ (type)] ?? []) {
			const { translations: _, ...r } = value;
			if (type === 'work') Object.assign(r, { cover: picture(r.cover), tracks: r.parts ?? [], parts: undefined });
			if (type === 'media') {
				const id = youtubeOf(r.url);
				Object.assign(r, { file: picture(r.file), thumbnail: id ? thumbnail(id) : '' });
			}
			if (type === 'project' || type === 'person') r.image = picture(r.image);
			if (type === 'artwork') Object.assign(r, { image: picture(r.image), more: (Array.isArray(r.more) ? r.more : []).map((/** @type {Data} */ m) => ({ image: picture(m?.image), alt: m?.alt ?? '' })) });
			put(`${folder}/${keyOf(uri)}`, languages(r, value));
		}
	}

	return {
		files,
		config: {
			url: where.url,
			prefix: where.prefix,
			locales: langs,
			sections: sections.length ? sections.map((/** @type {Data} */ s) => s.name) : undefined,
			paths: Object.fromEntries(sections.filter((/** @type {Data} */ s) => s.path && s.name !== 'home').map((/** @type {Data} */ s) => [s.name, String(s.path).replace(/[^\w-]/g, '')])),
			next: Boolean(p.next),
			musicView: ['grid', 'list', 'slides'].includes(p.view) ? p.view : undefined,
		},
	};
}
