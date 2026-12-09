// The site, read from its content files: what each page shows, in each language.
// The site passes its files (import.meta.glob on src/content) and its config; the routes ask for
// the layout and the page, and everything is resolved at build time: no content ships as JavaScript.
import { error } from '@sveltejs/kit';
import { marked } from 'marked';
import { link, playable } from './providers/index.js';
import { youtubeId } from './providers/youtube.js';
import { messages } from './i18n.js';
import { pathIn } from './paths.js';
import { languageNames } from './i18n.js';

/** @typedef {import('./config.js').ArtistConfig} ArtistConfig */
/** @typedef {Record<string, any>} Data */

const KINDS = ['album', 'ep', 'single', 'track'];

/** A file's fields in one language: the default language's, with the translated ones on top. */
function localize(/** @type {Data} */ file, /** @type {string} */ locale, /** @type {string} */ defaultLocale) {
	if (!file || typeof file !== 'object' || !(defaultLocale in file)) return file ?? {};
	const own = Object.fromEntries(Object.entries(file[locale] ?? {}).filter(([, v]) => v !== '' && v !== null && v !== undefined));
	return { ...file[defaultLocale], ...own };
}

const html = (/** @type {string | undefined} */ markdown) => (markdown ? /** @type {string} */ (marked.parse(markdown, { async: false })) : '');
const text = (/** @type {string} */ value) => value.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const day = (/** @type {unknown} */ value) => (value ? String(value).slice(0, 10) : '');

/**
 * @param {ArtistConfig} config
 * @param {Record<string, unknown>} files The site's content: `import.meta.glob('./content/**\/*.json', { eager: true, import: 'default' })`.
 */
export function createSite(config, files) {
	const { defaultLocale } = config;

	/** The entries of a folder, each with its file name as slug. */
	const folder = (/** @type {string} */ name) =>
		Object.entries(files)
			.filter(([path]) => path.includes(`/content/${name}/`))
			.map(([path, data]) => ({ slug: /** @type {string} */ (path.split('/').pop()).replace(/\.json$/, ''), data: /** @type {Data} */ (data) }));
	const file = (/** @type {string} */ name) => /** @type {Data} */ (Object.entries(files).find(([path]) => path.endsWith(`/content/${name}.json`))?.[1] ?? {});

	// ---- Each kind of entry, as the pages use it.

	const settings = (/** @type {string} */ locale) => {
		const s = localize(file('settings/site'), locale, defaultLocale);
		return {
			name: s.name ?? 'Artist',
			tagline: s.tagline ?? '',
			bio: html(s.bio),
			location: s.location ?? '',
			email: s.email ?? '',
			image: s.image ?? '',
			imageAlt: s.imageAlt ?? '',
			links: /** @type {string[]} */ (s.links ?? []).map((url) => link(url)),
			theme: s.theme ?? {},
		};
	};

	const releases = (/** @type {string} */ locale) =>
		folder('releases')
			.map(({ slug, data }) => {
				const r = localize(data, locale, defaultLocale);
				const addresses = /** @type {string[]} */ (r.links ?? []);
				return {
					slug,
					title: r.title ?? slug,
					date: day(r.date),
					kind: /** @type {'album' | 'ep' | 'single' | 'track'} */ (KINDS.includes(r.kind) ? r.kind : 'album'),
					cover: r.cover ?? '',
					coverAlt: r.coverAlt ?? '',
					about: html(r.about),
					tracks: (r.tracks ?? []).map((/** @type {Data} */ t) => ({ title: t.title ?? '', duration: t.duration ?? '' })),
					links: addresses.map((url) => link(url, r)),
					embed: playable(addresses, r),
				};
			})
			.sort((a, b) => b.date.localeCompare(a.date));

	const videos = (/** @type {string} */ locale) =>
		folder('videos')
			.map(({ slug, data }) => {
				const v = localize(data, locale, defaultLocale);
				return { slug, title: v.title ?? slug, date: day(v.date), url: v.url ?? '', thumbnail: v.thumbnail ?? '', embed: playable([v.url ?? '']), youtube: youtubeId(v.url ?? '') };
			})
			.sort((a, b) => b.date.localeCompare(a.date));

	const events = (/** @type {string} */ locale) => {
		const today = new Date().toISOString().slice(0, 10);
		const all = folder('events')
			.map(({ slug, data }) => {
				const e = localize(data, locale, defaultLocale);
				return { slug, title: e.title ?? '', date: day(e.date), venue: e.venue ?? '', city: e.city ?? '', country: e.country ?? '', url: e.url ?? '' };
			})
			.sort((a, b) => a.date.localeCompare(b.date));
		return { upcoming: all.filter((e) => e.date >= today), past: all.filter((e) => e.date < today).reverse() };
	};

	const pages = (/** @type {string} */ locale) =>
		folder('pages')
			.map(({ slug, data }) => {
				const p = localize(data, locale, defaultLocale);
				return { slug, title: p.title ?? slug, body: html(p.body), menu: p.menu !== false, order: Number(p.order ?? 100) };
			})
			.sort((a, b) => a.order - b.order);

	// ---- What exists decides the menu and the addresses: an empty section has no page.

	const RESERVED = ['music', 'videos', 'dates', 'about', 'admin', 'not-found'];
	const sections = () => {
		const e = events(defaultLocale);
		return {
			music: releases(defaultLocale).length > 0,
			videos: videos(defaultLocale).length > 0,
			dates: e.upcoming.length + e.past.length > 0,
			about: true,
		};
	};

	/** Every page's path, in no language: '', 'music', 'music/<slug>'… */
	function paths() {
		const s = sections();
		return [
			'',
			...(s.music ? ['music', ...releases(defaultLocale).map((r) => `music/${r.slug}`)] : []),
			...(s.videos ? ['videos'] : []),
			...(s.dates ? ['dates'] : []),
			'about',
			'not-found',
			...pages(defaultLocale).filter((p) => !RESERVED.includes(p.slug)).map((p) => p.slug),
		];
	}

	// ---- What the routes ask for.

	/** The layout's data: the site, its menu, its words and its languages. */
	function layout(/** @type {string} */ locale) {
		const ui = messages(locale, localize(file('settings/ui'), locale, defaultLocale));
		const s = sections();
		const nav = [
			...(s.music ? [{ path: 'music', label: ui.music }] : []),
			...(s.videos ? [{ path: 'videos', label: ui.videos }] : []),
			...(s.dates ? [{ path: 'dates', label: ui.dates }] : []),
			{ path: 'about', label: ui.about },
			...pages(locale)
				.filter((p) => p.menu && !RESERVED.includes(p.slug))
				.map((p) => ({ path: p.slug, label: p.title })),
		];
		return {
			locale,
			defaultLocale,
			locales: config.locales.map((code) => ({ code, name: languageNames[code] ?? code })),
			url: config.url,
			site: settings(locale),
			ui,
			nav,
		};
	}

	/** One page's data, from its path in no language. */
	function page(/** @type {string} */ locale, path = '') {
		const parts = path.replace(/^\/|\/$/g, '').split('/').filter(Boolean);
		const s = sections();
		const [section, slug] = parts;
		if (parts.length === 0) {
			const r = releases(locale);
			return { view: /** @type {const} */ ('home'), path: '', releases: r.slice(0, 6), upcoming: events(locale).upcoming.slice(0, 3), videos: videos(locale).slice(0, 3) };
		}
		if (section === 'music' && s.music && parts.length === 1) return { view: /** @type {const} */ ('music'), path: 'music', releases: releases(locale) };
		if (section === 'music' && s.music && parts.length === 2) {
			const all = releases(locale);
			const release = all.find((r) => r.slug === slug);
			if (release) return { view: /** @type {const} */ ('release'), path: `music/${slug}`, release, others: all.filter((r) => r.slug !== slug).slice(0, 4) };
		}
		if (section === 'videos' && s.videos && parts.length === 1) return { view: /** @type {const} */ ('videos'), path: 'videos', videos: videos(locale) };
		if (section === 'dates' && s.dates && parts.length === 1) return { view: /** @type {const} */ ('dates'), path: 'dates', ...events(locale) };
		if (section === 'about' && parts.length === 1) return { view: /** @type {const} */ ('about'), path: 'about' };
		// Built once, then copied to 404.html (artist build), which GitLab Pages serves for unknown addresses.
		if (section === 'not-found' && parts.length === 1) return { view: /** @type {const} */ ('notfound'), path: 'not-found' };
		if (parts.length === 1 && !RESERVED.includes(section)) {
			const free = pages(locale).find((p) => p.slug === section);
			if (free) return { view: /** @type {const} */ ('page'), path: section, page: free };
		}
		error(404, 'Not found');
	}

	/** Every address, in every language, for prerendering. */
	const entries = () => config.locales.flatMap((locale) => paths().map((path) => `/${pathIn(locale, defaultLocale, path)}`));

	/** sitemap.xml, with each page's other languages. */
	function sitemap() {
		const url = (/** @type {string} */ locale, /** @type {string} */ path) => `${config.url}/${pathIn(locale, defaultLocale, path)}`;
		const pagesXml = paths().filter((p) => p !== 'not-found').flatMap((path) =>
			config.locales.map(
				(locale) =>
					`<url><loc>${url(locale, path)}</loc>${config.locales.map((other) => `<xhtml:link rel="alternate" hreflang="${other}" href="${url(other, path)}"/>`).join('')}</url>`,
			),
		);
		return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${pagesXml.join('\n')}\n</urlset>\n`;
	}

	/** llms.txt: the same site, in plain words, for agents. */
	function llms() {
		const s = settings(defaultLocale);
		const url = (/** @type {string} */ path) => `${config.url}/${pathIn(defaultLocale, defaultLocale, path)}`;
		const lines = [`# ${s.name}`, '', s.tagline && `> ${s.tagline}`, '', text(s.bio), ''];
		const r = releases(defaultLocale);
		if (r.length) lines.push('## Music', '', ...r.map((x) => `- [${x.title}](${url(`music/${x.slug}`)}) (${x.kind}, ${x.date})`), '');
		const e = events(defaultLocale).upcoming;
		if (e.length) lines.push('## Upcoming dates', '', ...e.map((x) => `- ${x.date}: ${x.title}${x.city ? `, ${x.city}` : ''}`), '');
		if (s.links.length) lines.push('## Elsewhere', '', ...s.links.map((l) => `- [${l.name}](${l.url})`), '');
		if (s.email) lines.push('## Contact', '', `- ${s.email}`, '');
		return lines.filter((l) => l !== false && l !== undefined).join('\n');
	}

	/** robots.txt: everything may be read; the sitemap says where. */
	const robots = () => `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${config.url}/sitemap.xml\n`;

	return { config, layout, page, entries, paths, sitemap, llms, robots, releases, videos, events, settings };
}

/** @typedef {ReturnType<typeof createSite>} Site */
/** @typedef {ReturnType<Site['layout']>} LayoutData */
/** @typedef {NonNullable<ReturnType<Site['page']>>} PageData */
/** @typedef {ReturnType<Site['releases']>[number]} Release */
/** @typedef {ReturnType<Site['videos']>[number]} Video */
/** @typedef {ReturnType<Site['events']>['upcoming'][number]} Event */
