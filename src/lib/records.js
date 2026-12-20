// A site made of files, as the records of a profile (docs/atproto.md): what `artist push` sends to an account.
// The reverse of atproto.js's siteOf. Pictures are left as `{ $file: '/media/…' }` for the caller to upload.
import { COLLECTIONS, NS } from './atproto.js';

/** @typedef {Record<string, any>} Data */
/** @typedef {{ type: string, key: string, value: Data }} Draft A record to write: its type, its key, its fields. */

const SECTIONS = ['home', 'works', 'projects', 'musicians', 'music', 'dates', 'press', 'about', 'contact'];
const FOLDERS = /** @type {Record<string, string>} */ (Object.fromEntries(Object.entries(COLLECTIONS).map(([type, folder]) => [folder, type])));
/** Fields that hold a picture, by record type. */
const PICTURES = /** @type {Record<string, string[]>} */ ({ profile: ['image'], work: ['cover'], artwork: ['image'], media: ['file'], project: ['image'], person: ['image'] });
/** Fields a translation may hold, by record type (lexicons' #translation). */
const TRANSLATED = /** @type {Record<string, string[]>} */ ({
	profile: ['role', 'location', 'tagline', 'bio', 'imageAlt'],
	work: ['title', 'coverAlt', 'about'],
	artwork: ['title', 'technique', 'imageAlt', 'about'],
	media: ['title', 'fileAlt'],
	event: ['title'],
	project: ['tagline', 'imageAlt', 'about'],
	person: ['instrument', 'imageAlt', 'about'],
	page: ['title', 'body', 'searchTitle', 'description'],
	press: ['quote'],
});
/** Each type's fields, so that nothing else (a thumbnail the build fetched, an old field) is sent. */
const FIELDS = /** @type {Record<string, string[]>} */ ({
	profile: ['name', 'role', 'location', 'tagline', 'bio', 'genres', 'image', 'imageAlt', 'featured', 'email', 'links', 'theme'],
	work: ['title', 'date', 'kind', 'label', 'cover', 'coverAlt', 'about', 'parts', 'links', 'player', 'projects'],
	artwork: ['title', 'date', 'kind', 'technique', 'size', 'image', 'imageAlt', 'more', 'about', 'projects', 'order'],
	media: ['title', 'url', 'file', 'fileAlt', 'date', 'projects'],
	event: ['title', 'kind', 'date', 'end', 'venue', 'city', 'country', 'lat', 'lng', 'tour', 'url', 'projects'],
	project: ['title', 'kind', 'tagline', 'image', 'imageAlt', 'about', 'links', 'people', 'order'],
	person: ['title', 'instrument', 'image', 'imageAlt', 'about', 'links', 'order'],
	page: ['title', 'body', 'place', 'order', 'path', 'searchTitle', 'description'],
	press: ['title', 'source', 'date', 'url', 'quote'],
});

const empty = (/** @type {unknown} */ v) => v === '' || v === null || v === undefined || (Array.isArray(v) && !v.length);
const only = (/** @type {Data} */ data, /** @type {string[]} */ keys) => Object.fromEntries(keys.filter((k) => !empty(data[k])).map((k) => [k, data[k]]));

/** One entry's fields in its first language, and its translations. */
function record(/** @type {string} */ type, /** @type {Data} */ file, /** @type {string[]} */ locales) {
	const [lang, ...others] = locales;
	const base = file && lang in file ? file[lang] : (file ?? {});
	const value = only(type === 'work' ? { ...base, parts: base.tracks?.map((/** @type {Data} */ t) => only(t, ['title', 'duration', 'links'])) } : base, FIELDS[type]);
	for (const key of PICTURES[type] ?? []) if (typeof value[key] === 'string') value[key] = value[key].startsWith('/') ? { $file: value[key] } : undefined;
	// An artwork's other pictures: each one a picture too.
	if (Array.isArray(value.more)) value.more = value.more.filter((/** @type {Data} */ m) => typeof m?.image === 'string' && m.image.startsWith('/')).map((/** @type {Data} */ m) => only({ image: { $file: m.image }, alt: m.alt }, ['image', 'alt']));
	if (value.kind === 'concert' && type === 'event') delete value.kind;
	if (typeof value.order === 'string') value.order = Number(value.order);
	// atproto has no fractions: a position is written as text.
	for (const key of ['lat', 'lng']) if (typeof value[key] === 'number') value[key] = String(value[key]);
	const translations = others.flatMap((l) => {
		const t = only(file?.[l] ?? {}, TRANSLATED[type] ?? []);
		return Object.keys(t).length ? [{ lang: l, ...t }] : [];
	});
	return only({ $type: `${NS}.${type}`, ...value, translations }, ['$type', ...FIELDS[type], 'translations']);
}

/**
 * The records of a site made of files.
 * @param {Record<string, unknown>} files As createSite takes them (`./content/records/x.json` → its data).
 * @param {{ locales: string[], sections: string[], paths: Record<string, string>, next?: boolean, musicView?: string | null }} config
 * @returns {Draft[]}
 */
export function recordsOf(files, config) {
	const read = (/** @type {string} */ name) => /** @type {Data} */ (Object.entries(files).find(([p]) => p.endsWith(`/content/${name}.json`))?.[1] ?? {});
	const [lang, ...others] = config.locales;
	const texts = read('settings/sections');
	const sectionText = (/** @type {string} */ l, /** @type {string} */ name) => only((lang in texts ? texts[l] : texts)?.[name] ?? {}, ['intro', 'description', 'searchTitle']);
	const profile = record('profile', read('settings/site'), config.locales);
	profile.locales = config.locales;
	profile.sections = config.sections.filter((s) => SECTIONS.includes(s)).map((name) => ({ name, ...(config.paths[name] ? { path: config.paths[name] } : {}), ...sectionText(lang, name) }));
	for (const l of others) {
		const sections = config.sections.map((name) => ({ name, ...sectionText(l, name) })).filter((s) => Object.keys(s).length > 1);
		if (!sections.length) continue;
		profile.translations ??= [];
		const t = profile.translations.find((/** @type {Data} */ x) => x.lang === l);
		if (t) t.sections = sections;
		else profile.translations.push({ lang: l, sections });
	}
	// The site's own words (settings/ui: "Artists" for projects), in each language.
	const ui = read('settings/ui');
	const wordsIn = (/** @type {string} */ l) =>
		Object.entries((lang in ui ? ui[l] : l === lang ? ui : null) ?? {})
			.filter(([, text]) => typeof text === 'string' && text)
			.map(([name, text]) => ({ name, text }));
	if (wordsIn(lang).length) profile.words = wordsIn(lang);
	for (const l of others) {
		const words = wordsIn(l);
		if (!words.length) continue;
		profile.translations ??= [];
		const t = profile.translations.find((/** @type {Data} */ x) => x.lang === l);
		if (t) t.words = words;
		else profile.translations.push({ lang: l, words });
	}
	if (config.next) profile.next = true;
	if (config.musicView) profile.view = config.musicView;
	/** @type {Draft[]} */
	const drafts = [{ type: 'profile', key: 'self', value: profile }];
	for (const [path, data] of Object.entries(files)) {
		const [, folder, name] = path.match(/\/content\/([^/]+)\/([^/]+)\.json$/) ?? [];
		const type = FOLDERS[folder];
		if (!type || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(name)) continue;
		drafts.push({ type, key: name, value: record(type, /** @type {Data} */ (data), config.locales) });
	}
	return drafts;
}
