// One content file → what a page shows. Pure functions: the build uses them for every page, and the
// CMS preview uses the same ones on the entry being edited, so the preview is the page.
// Nothing here may import SvelteKit or Node.
import { marked } from 'marked';
import { link, playable } from './providers/index.js';
import { youtubeId } from './providers/youtube.js';

/** @typedef {Record<string, any>} Data */

export const KINDS = /** @type {const} */ (['album', 'ep', 'single', 'track', 'live', 'mix']);
/** What a project is: a band, a line-up of the artist (solo, duo, trio), a name the artist also releases under, a series of works, or a production (a film, a stage piece). */
export const PROJECT_KINDS = /** @type {const} */ (['band', 'lineup', 'alias', 'series', 'production']);
/** @typedef {typeof KINDS[number]} Kind */

/** A file's fields in one language: the default language's, with the translated ones on top. */
export function localize(/** @type {Data} */ file, /** @type {string} */ locale, /** @type {string} */ defaultLocale) {
	if (!file || typeof file !== 'object' || !(defaultLocale in file)) return file ?? {};
	const own = Object.fromEntries(Object.entries(file[locale] ?? {}).filter(([, v]) => v !== '' && v !== null && v !== undefined));
	return { ...file[defaultLocale], ...own };
}

export const html = (/** @type {string | undefined} */ markdown) => (markdown ? /** @type {string} */ (marked.parse(markdown, { async: false })) : '');
export const plain = (/** @type {string} */ value) => value.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const CHARACTERS = /** @type {Record<string, string>} */ ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" });
/** The start of a text, for search engines: its first words, up to about 160 characters. */
export function excerpt(/** @type {string} */ value, length = 160) {
	const text = plain(value.replace(/<\/(p|h\d|li)>/g, ' ')).replace(/&(?:amp|lt|gt|quot|#39);/g, (c) => CHARACTERS[c]);
	if (text.length <= length) return text;
	return `${text.slice(0, length).replace(/[\s,;:–-]+\S*$/, '')}…`;
}
const day = (/** @type {unknown} */ value) => (value ? String(value).slice(0, 10) : '');
const list = (/** @type {unknown} */ value) => (Array.isArray(value) ? value.filter((v) => typeof v === 'string' && v.trim()) : []);

/** Settings › Artist. */
export function artistOf(/** @type {Data} */ s) {
	return {
		name: s.name ?? 'Artist',
		role: s.role ?? '',
		genres: list(s.genres),
		location: s.location ?? '',
		tagline: s.tagline ?? '',
		bio: html(s.bio),
		image: s.image ?? '',
		imageAlt: s.imageAlt ?? '',
		/** What the home page shows first: records' or works' slugs, in this order. */
		featured: list(s.featured),
		email: s.email ?? '',
		links: list(s.links).map((url) => link(url)),
		theme: s.theme ?? {},
	};
}

/** Settings › Sections: each section's intro, and its title and description for search engines, all optional. */
export function sectionsOf(/** @type {Data} */ s) {
	/** @type {Record<string, { intro: string, description: string, searchTitle: string }>} */
	const out = {};
	for (const name of ['home', 'works', 'projects', 'musicians', 'music', 'dates', 'press', 'about', 'contact']) out[name] = { intro: s[name]?.intro ?? '', description: s[name]?.description ?? '', searchTitle: s[name]?.searchTitle ?? '' };
	return out;
}

/** A release: album, EP, single, track or mix. */
export function releaseOf(/** @type {string} */ slug, /** @type {Data} */ r) {
	const addresses = list(r.links);
	return {
		slug,
		title: r.title ?? slug,
		date: day(r.date),
		kind: /** @type {Kind} */ (KINDS.includes(r.kind) ? r.kind : 'album'),
		label: r.label ?? '',
		cover: r.cover ?? '',
		coverAlt: r.coverAlt ?? '',
		about: html(r.about),
		tracks: (Array.isArray(r.tracks) ? r.tracks : []).map((/** @type {Data} */ t) => ({ title: t.title ?? '', duration: t.duration ?? '', links: list(t.links).map((url) => link(url)), embed: playable(list(t.links)) })),
		links: addresses.map((url) => link(url, r)),
		embed: playable(addresses, r),
		projects: list(r.projects),
	};
}

/**
 * What a release's Play plays, in the player's list: the release as one entry (an album's own player), or each
 * of its tracks, when each has a player of its own and the release has none beyond its first track's (an EP whose
 * tracks are separate YouTube videos). Tracks that all name the album's player play as the album. Each one's slug says which: `release/2` is its second track.
 * @param {Release} r @param {string} href The release's page.
 * @returns {import('./player.svelte.js').Playing[]}
 */
export function playing(r, href = '') {
	const tracks = r.tracks.flatMap((t, i) => (t.embed ? [{ slug: `${r.slug}/${i + 1}`, title: `${r.title} – ${t.title}`, kind: r.kind, href, cover: r.cover, embed: t.embed }] : []));
	const own = new Set(tracks.map((t) => t.embed.src)).size === tracks.length;
	const byTrack = tracks.length > 1 && own && (!r.embed || tracks.some((t) => t.embed.src === r.embed?.src));
	if (byTrack) return tracks;
	return r.embed ? [{ slug: r.slug, title: r.title, kind: r.kind, href, cover: r.cover, embed: r.embed }] : [];
}

/** A project: a band, a line-up or an alias of the artist, with its page; releases, dates and videos name theirs (`projects`). */
export function projectOf(/** @type {string} */ slug, /** @type {Data} */ p) {
	return {
		slug,
		title: p.title ?? slug,
		kind: /** @type {typeof PROJECT_KINDS[number]} */ (PROJECT_KINDS.includes(p.kind) ? p.kind : 'band'),
		tagline: p.tagline ?? '',
		image: p.image ?? '',
		imageAlt: p.imageAlt ?? '',
		about: html(p.about),
		links: list(p.links).map((url) => link(url)),
		/** Who plays in it, in this order (`people`). */
		people: list(p.people),
		order: Number(p.order ?? 100),
	};
}

/** A musician: who plays in the projects, with their page. */
export function personOf(/** @type {string} */ slug, /** @type {Data} */ p) {
	return {
		slug,
		title: p.title ?? slug,
		instrument: p.instrument ?? '',
		image: p.image ?? '',
		imageAlt: p.imageAlt ?? '',
		about: html(p.about),
		links: list(p.links).map((url) => link(url)),
		order: Number(p.order ?? 100),
	};
}

const PICTURE = /\.(jpe?g|png|webp|avif|gif)$/i;
/**
 * A medium: what one watches or listens to besides the records: a video (YouTube…), a sound that plays in the page
 * (SoundCloud…), a photo (an uploaded file), or a link. Its kind is worked out from its address or its file, never asked.
 */
export function mediumOf(/** @type {string} */ slug, /** @type {Data} */ m) {
	const url = m.url ?? '';
	const file = m.file ?? '';
	// A sound file of the site (MP3…) plays in the browser's own player; an address, from where it is.
	const audio = m.audio ?? '';
	const embed = audio ? playable([audio]) : url ? playable([url]) : undefined;
	const kind = /** @type {typeof MEDIA_KINDS[number]} */ (PICTURE.test(file) ? 'photo' : embed?.video ? 'video' : embed ? 'sound' : 'link');
	return {
		slug,
		title: m.title ?? slug,
		date: day(m.date),
		kind,
		url: url || audio || file,
		/** What shows it in a list: the photo itself, or a video's thumbnail (kept on the site by artist sync). */
		picture: kind === 'photo' ? file : (m.thumbnail ?? ''),
		pictureAlt: m.fileAlt ?? '',
		embed,
		youtube: youtubeId(url),
		projects: list(m.projects),
	};
}
export const MEDIA_KINDS = /** @type {const} */ (['video', 'sound', 'photo', 'link']);

/** What a date is: a concert (the default), an exhibition, a performance, a screening, or a tour (its stops say `tour`). */
export const EVENT_KINDS = /** @type {const} */ (['concert', 'exhibition', 'performance', 'screening', 'tour']);

/** Where a place is on a map, when both are said and make sense. @returns {{ lat: number, lng: number } | null} */
const positionOf = (/** @type {unknown} */ lat, /** @type {unknown} */ lng) => {
	const [a, b] = [lat, lng].map((v) => (v === '' || v == null ? NaN : Number(v)));
	return Math.abs(a) <= 90 && Math.abs(b) <= 180 ? { lat: a, lng: b } : null;
};

/** A date. One that lasts (an exhibition) has an end, and stays coming until then. */
export function eventOf(/** @type {string} */ slug, /** @type {Data} */ e) {
	const date = day(e.date);
	const end = day(e.end);
	return {
		slug,
		title: e.title ?? '',
		kind: /** @type {typeof EVENT_KINDS[number]} */ (EVENT_KINDS.includes(e.kind) ? e.kind : 'concert'),
		date,
		/** The last day, or '' for a date of one day. */
		end: end > date ? end : '',
		venue: e.venue ?? '',
		city: e.city ?? '',
		country: e.country ?? '',
		/** Where the venue is on a map. */
		position: positionOf(e.lat, e.lng),
		/** The tour it is a stop of (the tour's slug), or ''. */
		tour: e.kind === 'tour' ? '' : String(e.tour ?? ''),
		url: e.url ?? '',
		projects: list(e.projects),
		/** The offer it is a date of (its slug), shown on its poster too; or ''. */
		offer: String(e.offer ?? ''),
	};
}

/**
 * An offer: what people can book or join, a concert, a workshop, a show (`src/content/offers`, Offers in the CMS). Its
 * kind says on which page it is (`offers` in artist.config.js). What it is in a few words and in a text, a picture, one
 * video or sound to play, who plays it (projects or musicians, by slug), what is good to know, and its button: the
 * words of an e-mail to the artist, with its title as subject.
 * @param {string} slug @param {Data} o @param {import('./config.js').OfferKind[]} kinds
 */
export function offerOf(slug, o, kinds) {
	const kind = kinds.find((k) => k.kind === o.kind) ?? kinds[0];
	const medium = o.medium ? mediumOf(`${slug}-medium`, { url: o.medium, title: o.title ?? slug }) : null;
	return {
		slug,
		title: /** @type {string} */ (o.title ?? slug),
		kind: kind?.kind ?? '',
		/** The page it is on (a page's address). */
		page: kind?.page ?? '',
		/** What it is for search engines. */
		type: kind?.type ?? '',
		summary: /** @type {string} */ (o.summary ?? ''),
		text: html(o.text),
		tags: list(o.tags),
		facts: (Array.isArray(o.facts) ? o.facts : []).filter((/** @type {Data} */ f) => f?.label && f?.value).map((/** @type {Data} */ f) => ({ label: String(f.label), value: String(f.value) })),
		action: /** @type {string} */ (o.action ?? ''),
		image: /** @type {string} */ (o.image ?? ''),
		imageAlt: /** @type {string} */ (o.imageAlt ?? ''),
		credit: /** @type {string} */ (o.credit ?? ''),
		/** One video or sound to play, when it has one. */
		medium: medium?.embed ? medium : null,
		/** Who plays it: projects or musicians, by slug (the site gives their names and pages, `who`). */
		players: list(o.players),
		order: Number(o.order ?? 100),
	};
}

/** An article about the artist: its title, where it was published, when, its address, and a few words of it. */
export function pressOf(/** @type {string} */ slug, /** @type {Data} */ p) {
	return { slug, title: p.title ?? slug, source: p.source ?? '', date: day(p.date), url: p.url ?? '', quote: p.quote ?? '' };
}

/** What an artwork is, when it's said. */
export const ARTWORK_KINDS = /** @type {const} */ (['painting', 'drawing', 'photograph', 'print', 'sculpture', 'installation']);

/**
 * An artwork: a painting, a drawing, a photograph… (`src/content/artworks`, Works in the CMS). Its picture, and more
 * when it has some (details, other views); what it is, made how, how large; the series (project) it belongs to.
 */
export function artworkOf(/** @type {string} */ slug, /** @type {Data} */ w) {
	const more = (Array.isArray(w.more) ? w.more : []).filter((/** @type {Data} */ m) => m?.image).map((/** @type {Data} */ m) => ({ src: String(m.image), alt: m.alt ?? '' }));
	return {
		slug,
		title: w.title ?? slug,
		/** A year (2024), a month or a day: only what is known. */
		date: day(w.date),
		kind: /** @type {typeof ARTWORK_KINDS[number] | ''} */ (ARTWORK_KINDS.includes(w.kind) ? w.kind : ''),
		technique: w.technique ?? '',
		size: w.size ?? '',
		image: w.image ?? '',
		imageAlt: w.imageAlt ?? '',
		/** Every picture, the main one first. */
		images: [...(w.image ? [{ src: String(w.image), alt: w.imageAlt ?? '' }] : []), ...more],
		about: html(w.about),
		projects: list(w.projects),
		order: Number(w.order ?? 100),
	};
}

/** Works in their order, then newest first. */
export const byOrder = (/** @type {{ order: number, date: string }} */ a, /** @type {{ order: number, date: string }} */ b) => a.order - b.order || b.date.localeCompare(a.date);

/** A free page. `place`: in the menu, on the dates page (for organisers), on the contact page, in the footer (legal notice, privacy), or only at its address. */
export function pageOf(/** @type {string} */ slug, /** @type {Data} */ p) {
	// Its address, in no language: its file's name, or the one it is given (about/charter), letters, digits, - and /.
	const given = String(p.path ?? '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
	const path = /^[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(given) ? given : slug;
	const place = ['menu', 'dates', 'contact', 'footer', 'none'].includes(p.place) ? p.place : p.menu === false ? 'none' : 'menu';
	return { slug, path, title: p.title ?? slug, body: html(p.body), searchTitle: p.searchTitle ?? '', description: p.description ?? '', place: /** @type {'menu' | 'dates' | 'contact' | 'footer' | 'none'} */ (place), order: Number(p.order ?? 100) };
}

/** A day as YYYY-MM-DD, in the time zone of whoever runs this (the visitor's browser, or the build). */
export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * Dates on a given day: what's coming, soonest first, and what's past, latest first. The build splits them on its
 * day, then the visitor's browser again on theirs (today.svelte.js): no site needs publishing again for a concert
 * to become past.
 * @template {{ date: string }} E @param {E[]} events @param {string} today
 */
export function split(events, today) {
	const all = [...events].sort((a, b) => a.date.localeCompare(b.date));
	/** Its last day: an exhibition is coming (or on) until it closes. */
	const last = (/** @type {E & { end?: string }} */ e) => e.end || e.date;
	return { upcoming: all.filter((e) => last(e) >= today), past: all.filter((e) => last(e) < today).reverse() };
}

/** Newest first. */
export const byDate = (/** @type {{ date: string }} */ a, /** @type {{ date: string }} */ b) => b.date.localeCompare(a.date);

/** Releases in groups of one kind, the group with the newest release first. */
export function groups(/** @type {ReturnType<typeof releaseOf>[]} */ releases) {
	/** @type {Map<Kind, ReturnType<typeof releaseOf>[]>} */
	const byKind = new Map();
	for (const r of [...releases].sort(byDate)) byKind.set(r.kind, [...(byKind.get(r.kind) ?? []), r]);
	return [...byKind].map(([kind, items]) => ({ kind, items }));
}

/** @typedef {ReturnType<typeof artistOf>} Artist */
/** @typedef {ReturnType<typeof releaseOf>} Release */
/** @typedef {ReturnType<typeof mediumOf>} Medium */
/** @typedef {ReturnType<typeof projectOf>} Project */
/** @typedef {ReturnType<typeof personOf>} Person */
/** @typedef {ReturnType<typeof eventOf>} Event */
/** @typedef {ReturnType<typeof pressOf>} Press */
/** @typedef {ReturnType<typeof artworkOf>} Artwork */
/** @typedef {ReturnType<typeof pageOf>} FreePage */
